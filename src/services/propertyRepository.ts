import type {
  ApprovalStatus,
  ContactRequestPayload,
  ContactRequestRecord,
  OwnerPropertyInput,
  OwnerPropertyRecord,
  PropertyListing,
} from '../types/property';
import type { DataSourceMode } from './supabaseConfig';
import { getSupabaseClient } from './supabaseClient';
import { isSafeHttpUrl } from '../utils/html';

const PROPERTY_IMAGES_BUCKET = 'property-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export interface PropertyRepository {
  readonly mode: DataSourceMode;
  fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]>;
  submitContactRequest(payload: ContactRequestPayload): Promise<void>;
}

export interface RawPropertyRow {
  id: string;
  owner_id?: string;
  title: string;
  locality: string;
  landmark_hint?: string | null;
  landmark?: string | null;
  monthly_rent: number;
  security_deposit: number;
  bhk: PropertyListing['bhk'];
  property_type: PropertyListing['propertyType'];
  furnishing: PropertyListing['furnishing'];
  available: boolean;
  availability_confirmed_at?: string | null;
  approx_lat: number;
  approx_lng: number;
  area_sq_ft?: number | null;
  area?: number | null;
  floor_label?: string | null;
  floor?: string | null;
  preferred_tenants?: string | null;
  amenities?: string[] | null;
  description?: string | null;
  image_urls?: string[] | null;
  status?: string | null;
  approval_status?: string | null;
  moderation_note?: string | null;
  created_at?: string | null;
}

export function normalizeApprovalStatus(
  raw: string | null | undefined,
): ApprovalStatus {
  if (raw === 'published' || raw === 'approved') return 'approved';
  if (raw === 'rejected') return 'rejected';
  if (raw === 'archived') return 'archived';
  return 'pending';
}

export function mapRowToPropertyListing(row: RawPropertyRow): PropertyListing {
  const imageUrls = Array.isArray(row.image_urls)
    ? row.image_urls.filter(
        (u): u is string => typeof u === 'string' && isSafeHttpUrl(u),
      )
    : [];

  const rawArea = row.area_sq_ft ?? row.area;
  const areaSqFt =
    typeof rawArea === 'number' && Number.isFinite(rawArea) && rawArea > 0
      ? rawArea
      : null;

  const confirmedAt = row.availability_confirmed_at
    ? row.availability_confirmed_at.slice(0, 10)
    : null;

  return {
    id: row.id,
    title: row.title,
    locality: row.locality,
    landmarkHint:
      row.landmark_hint ??
      row.landmark ??
      `Approximate area · ${row.locality}`,
    monthlyRent: Number(row.monthly_rent),
    securityDeposit: Number(row.security_deposit),
    bhk: row.bhk,
    propertyType: row.property_type,
    furnishing: row.furnishing,
    available: Boolean(row.available),
    availabilityConfirmedAt: confirmedAt,
    approxLat: Number(row.approx_lat),
    approxLng: Number(row.approx_lng),
    areaSqFt,
    floorLabel: row.floor_label ?? row.floor ?? '',
    preferredTenants: row.preferred_tenants ?? '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    description: row.description ?? '',
    images: imageUrls.map((url, idx) => ({
      url,
      alt: `${row.title} photo ${idx + 1}`,
      caption: `Photo ${idx + 1}`,
    })),
    isDemo: false,
  };
}

export function mapRowToOwnerProperty(
  row: RawPropertyRow,
): OwnerPropertyRecord {
  const base = mapRowToPropertyListing(row);
  return {
    ...base,
    ownerId: row.owner_id ?? '',
    approvalStatus: normalizeApprovalStatus(row.approval_status ?? row.status),
    moderationNote: row.moderation_note?.trim() || undefined,
    createdAt: row.created_at ?? undefined,
  };
}

class DemoPropertyRepository implements PropertyRepository {
  readonly mode: DataSourceMode = 'demo';

  async fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]> {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const [{ SAMPLE_LISTINGS }] = await Promise.all([
      import('../data/palamData'),
      new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, 120);
        signal?.addEventListener(
          'abort',
          () => {
            window.clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true },
        );
      }),
    ]);

    return SAMPLE_LISTINGS;
  }

  async submitContactRequest(payload: ContactRequestPayload): Promise<void> {
    void payload;
  }
}

class SupabasePropertyRepository implements PropertyRepository {
  readonly mode: DataSourceMode = 'supabase';

  async fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Supabase client is not initialized.');
    }

    let query = client
      .from('public_properties')
      .select('*')
      .order('availability_confirmed_at', { ascending: false, nullsFirst: false });

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(
        `Failed to load listings from public_properties: ${error.message}`,
      );
    }

    return ((data ?? []) as RawPropertyRow[]).map(mapRowToPropertyListing);
  }

  async submitContactRequest(payload: ContactRequestPayload): Promise<void> {
    const client = getSupabaseClient();
    if (!client) {
      throw new Error('Supabase client is not initialized.');
    }

    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();

    if (authError || !user) {
      throw new Error('Please sign in to send a contact request.');
    }

    // Never send owner_id or renter_id from frontend; database triggers populate both.
    const { error } = await client.from('contact_requests').insert({
      listing_id: payload.listingId,
      renter_name: payload.renterName,
      move_in_window: payload.moveInWindow,
      household_type: payload.householdType,
      message: payload.message,
    });

    if (error) {
      throw new Error(`Could not save contact request: ${error.message}`);
    }
  }
}

export function createPropertyRepository(
  mode: DataSourceMode,
): PropertyRepository {
  if (mode === 'supabase' && getSupabaseClient()) {
    return new SupabasePropertyRepository();
  }
  return new DemoPropertyRepository();
}

export async function fetchOwnerProperties(
  ownerId: string,
): Promise<OwnerPropertyRecord[]> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data, error } = await client
    .from('properties')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load your properties: ${error.message}`);
  }

  return ((data ?? []) as RawPropertyRow[]).map(mapRowToOwnerProperty);
}

export async function createOwnerProperty(
  ownerId: string,
  input: OwnerPropertyInput,
): Promise<OwnerPropertyRecord> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const propertyId = input.id ?? crypto.randomUUID();

  // Do NOT send status/approval_status so the database default ('pending') applies
  const { data, error } = await client
    .from('properties')
    .insert({
      id: propertyId,
      owner_id: ownerId,
      title: input.title.trim(),
      locality: input.locality.trim(),
      landmark_hint: input.landmarkHint.trim(),
      monthly_rent: Math.round(input.monthlyRent),
      security_deposit: Math.round(input.securityDeposit),
      bhk: input.bhk,
      property_type: input.propertyType,
      furnishing: input.furnishing,
      floor_label: input.floorLabel.trim(),
      area_sq_ft: input.areaSqFt !== null ? Math.round(input.areaSqFt) : null,
      preferred_tenants: input.preferredTenants.trim(),
      amenities: input.amenities,
      description: input.description.trim(),
      approx_lat: input.approxLat,
      approx_lng: input.approxLng,
      available: input.available,
      availability_confirmed_at: new Date().toISOString(),
      image_urls: input.imageUrls,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Could not submit property: ${error?.message ?? 'Unknown error'}`,
    );
  }

  return mapRowToOwnerProperty(data as RawPropertyRow);
}

export async function updateOwnerProperty(
  ownerId: string,
  propertyId: string,
  input: OwnerPropertyInput,
): Promise<OwnerPropertyRecord> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data, error } = await client
    .from('properties')
    .update({
      title: input.title.trim(),
      locality: input.locality.trim(),
      landmark_hint: input.landmarkHint.trim(),
      monthly_rent: Math.round(input.monthlyRent),
      security_deposit: Math.round(input.securityDeposit),
      bhk: input.bhk,
      property_type: input.propertyType,
      furnishing: input.furnishing,
      floor_label: input.floorLabel.trim(),
      area_sq_ft: input.areaSqFt !== null ? Math.round(input.areaSqFt) : null,
      preferred_tenants: input.preferredTenants.trim(),
      amenities: input.amenities,
      description: input.description.trim(),
      approx_lat: input.approxLat,
      approx_lng: input.approxLng,
      available: input.available,
      availability_confirmed_at: new Date().toISOString(),
      image_urls: input.imageUrls,
    })
    .eq('id', propertyId)
    .eq('owner_id', ownerId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Could not update property: ${error?.message ?? 'Unknown error'}`,
    );
  }

  return mapRowToOwnerProperty(data as RawPropertyRow);
}

export async function toggleOwnerPropertyAvailability(
  ownerId: string,
  propertyId: string,
  available: boolean,
): Promise<OwnerPropertyRecord> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data, error } = await client
    .from('properties')
    .update({
      available,
      availability_confirmed_at: new Date().toISOString(),
    })
    .eq('id', propertyId)
    .eq('owner_id', ownerId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Could not update availability: ${error?.message ?? 'Unknown error'}`,
    );
  }

  return mapRowToOwnerProperty(data as RawPropertyRow);
}

export async function deleteOwnerProperty(
  ownerId: string,
  propertyId: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  // Delete the database row FIRST so a DB failure never leaves broken image URLs
  const { error } = await client
    .from('properties')
    .delete()
    .eq('id', propertyId)
    .eq('owner_id', ownerId);

  if (error) {
    throw new Error(`Could not delete property: ${error.message}`);
  }

  // Clean up stored photos best-effort after the DB row is removed
  try {
    const folderPath = `${ownerId}/${propertyId}`;
    const { data: listedFiles } = await client.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .list(folderPath);

    if (listedFiles && listedFiles.length > 0) {
      const paths = listedFiles.map((file) => `${folderPath}/${file.name}`);
      await client.storage.from(PROPERTY_IMAGES_BUCKET).remove(paths);
    }
  } catch {
    // Non-fatal: row is already deleted; orphaned files can be swept later
  }
}

export function validatePropertyImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return `"${file.name}" is not a supported image format. Allowed: JPG, JPEG, PNG, WebP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 5 MB per-image limit.`;
  }
  return null;
}

export async function uploadPropertyImages(
  ownerId: string,
  propertyId: string,
  files: File[],
): Promise<string[]> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  for (const file of files) {
    const validationError = validatePropertyImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }
  }

  const uploadedUrls: string[] = [];

  for (const file of files) {
    const rawExt = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt)
      ? rawExt
      : 'jpg';
    const uniqueFileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${safeExt}`;
    const objectPath = `${ownerId}/${propertyId}/${uniqueFileName}`;

    const { error: uploadError } = await client.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .upload(objectPath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      throw new Error(
        `Failed to upload "${file.name}": ${uploadError.message}`,
      );
    }

    const {
      data: { publicUrl },
    } = client.storage.from(PROPERTY_IMAGES_BUCKET).getPublicUrl(objectPath);

    uploadedUrls.push(publicUrl);
  }

  return uploadedUrls;
}

export async function deletePropertyImageByUrl(
  ownerId: string,
  propertyId: string,
  publicUrl: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const marker = `/${PROPERTY_IMAGES_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;

  const objectPath = decodeURIComponent(
    publicUrl.slice(idx + marker.length).split('?')[0],
  );
  const expectedPrefix = `${ownerId}/${propertyId}/`;
  if (!objectPath.startsWith(expectedPrefix)) return;

  const { error } = await client.storage
    .from(PROPERTY_IMAGES_BUCKET)
    .remove([objectPath]);

  if (error) {
    throw new Error(`Could not remove image from storage: ${error.message}`);
  }
}

interface RawContactRequestRow {
  id: string;
  listing_id: string;
  renter_id: string;
  owner_id: string;
  renter_name: string;
  move_in_window: string;
  household_type: string;
  message: string;
  created_at: string;
}

export async function fetchMyContactRequests(): Promise<ContactRequestRecord[]> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data, error } = await client
    .from('contact_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load contact requests: ${error.message}`);
  }

  const rows = (data ?? []) as RawContactRequestRow[];
  const listingIds = Array.from(new Set(rows.map((r) => r.listing_id)));
  const titleMap = new Map<string, string>();

  if (listingIds.length > 0) {
    const { data: pubRows } = await client
      .from('public_properties')
      .select('id, title')
      .in('id', listingIds);
    for (const item of (pubRows ?? []) as Array<{ id: string; title: string }>) {
      titleMap.set(item.id, item.title);
    }

    const { data: ownRows } = await client
      .from('properties')
      .select('id, title')
      .in('id', listingIds);
    for (const item of (ownRows ?? []) as Array<{ id: string; title: string }>) {
      titleMap.set(item.id, item.title);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    listingId: row.listing_id,
    listingTitle: titleMap.get(row.listing_id) ?? 'PalamNest Property',
    renterId: row.renter_id,
    ownerId: row.owner_id,
    renterName: row.renter_name,
    moveInWindow: row.move_in_window,
    householdType: row.household_type,
    message: row.message,
    createdAt: row.created_at,
  }));
}
