import { SAMPLE_LISTINGS } from '../data/palamData';
import type { ContactRequestPayload, PropertyListing } from '../types/property';
import { getSupabaseConfig, type DataSourceMode } from './supabaseConfig';
import palamExteriorImg from '../assets/images/palam_builder_exterior_1795935963209.jpg';

export interface PropertyRepository {
  readonly mode: DataSourceMode;
  fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]>;
  submitContactRequest(payload: ContactRequestPayload): Promise<void>;
}

/**
 * Local Demo Data Repository used automatically whenever Supabase env vars are absent.
 */
class DemoPropertyRepository implements PropertyRepository {
  readonly mode: DataSourceMode = 'demo';

  async fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]> {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    // Brief async boundary so loading, empty, and error states behave identically to remote fetching
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(resolve, 120);
      signal?.addEventListener(
        'abort',
        () => {
          window.clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });

    return SAMPLE_LISTINGS;
  }

  async submitContactRequest(payload: ContactRequestPayload): Promise<void> {
    // Recorded in local component state only during demo mode
    void payload;
  }
}

interface SupabasePropertyRow {
  id: string;
  title: string;
  locality: string;
  landmark_hint?: string;
  monthly_rent: number;
  security_deposit: number;
  bhk: PropertyListing['bhk'];
  property_type: PropertyListing['propertyType'];
  furnishing: PropertyListing['furnishing'];
  available: boolean;
  availability_confirmed_at?: string;
  approx_lat: number;
  approx_lng: number;
  area_sq_ft?: number;
  floor_label?: string;
  preferred_tenants?: string;
  amenities?: string[];
  description?: string;
  image_urls?: string[];
}

/**
 * Modular Supabase REST adapter for Milestone 2+.
 * Activated only when both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 */
class SupabasePropertyRepository implements PropertyRepository {
  readonly mode: DataSourceMode = 'supabase';
  private readonly url: string;
  private readonly anonKey: string;

  constructor(url: string, anonKey: string) {
    this.url = url.replace(/\/+$/, '');
    this.anonKey = anonKey;
  }

  async fetchProperties(signal?: AbortSignal): Promise<PropertyListing[]> {
    const endpoint = `${this.url}/rest/v1/public_properties?select=*&order=availability_confirmed_at.desc`;
    const response = await fetch(endpoint, {
      headers: {
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
      },
      signal,
    });

    if (!response.ok) {
      throw new Error(`Supabase query failed with status ${response.status}`);
    }

    const rows = (await response.json()) as SupabasePropertyRow[];
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      locality: row.locality,
      landmarkHint: row.landmark_hint ?? `Approximate area · ${row.locality}`,
      monthlyRent: row.monthly_rent,
      securityDeposit: row.security_deposit,
      bhk: row.bhk,
      propertyType: row.property_type,
      furnishing: row.furnishing,
      available: row.available,
      availabilityConfirmedAt:
        row.availability_confirmed_at ?? new Date().toISOString().slice(0, 10),
      approxLat: row.approx_lat,
      approxLng: row.approx_lng,
      areaSqFt: row.area_sq_ft ?? 600,
      floorLabel: row.floor_label ?? 'Residential floor',
      preferredTenants: row.preferred_tenants ?? 'All tenants',
      amenities: row.amenities ?? [],
      description: row.description ?? '',
      images:
        row.image_urls && row.image_urls.length > 0
          ? row.image_urls.map((imgUrl, idx) => ({
              url: imgUrl,
              alt: `${row.title} photo ${idx + 1}`,
              caption: `Photo ${idx + 1}`,
            }))
          : [
              {
                url: palamExteriorImg,
                alt: `${row.title} exterior`,
                caption: 'Exterior view',
              },
            ],
      isDemo: false,
    }));
  }

  async submitContactRequest(payload: ContactRequestPayload): Promise<void> {
    const endpoint = `${this.url}/rest/v1/contact_requests`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
      },
      body: JSON.stringify({
        listing_id: payload.listingId,
        renter_name: payload.renterName,
        move_in_window: payload.moveInWindow,
        household_type: payload.householdType,
        message: payload.message,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to submit contact request (status ${response.status})`,
      );
    }
  }
}

export function createPropertyRepository(): PropertyRepository {
  const config = getSupabaseConfig();
  if (config.configured && config.url && config.anonKey) {
    return new SupabasePropertyRepository(config.url, config.anonKey);
  }
  return new DemoPropertyRepository();
}
