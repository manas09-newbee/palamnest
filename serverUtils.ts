export type DataSourceMode = 'demo' | 'supabase';
export type FacilityCategory =
  | 'transit'
  | 'healthcare'
  | 'markets'
  | 'education';

export interface ResolvedSupabaseConfig {
  configured: boolean;
  mode: DataSourceMode;
  supabaseUrl: string | null;
  supabasePublishableKey: string | null;
  error?: string;
}

export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface NormalizedNearbyFacility {
  id: string;
  name: string;
  category: FacilityCategory;
  kindLabel: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export const URL_ENV_CANDIDATES = [
  'SUPABASE_URL',
  'VITE_SUPABASE_URL',
] as const;

export const PUBLISHABLE_KEY_ENV_CANDIDATES = [
  'SUPABASE_PUBLISHABLE_KEY',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
] as const;

export const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
] as const;

const SEARCH_RADIUS_METERS = 1400;
const EARTH_RADIUS_KM = 6371;

export const VALID_FACILITY_CATEGORIES = new Set<FacilityCategory>([
  'transit',
  'healthcare',
  'markets',
  'education',
]);

export function firstNonEmptyEnv(
  env: Record<string, string | undefined>,
  names: readonly string[],
): { name: string; value: string } | null {
  for (const name of names) {
    const raw = env[name];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return { name, value: raw.trim() };
    }
  }
  return null;
}

export function isServiceRoleOrSecretKey(
  key: string,
  env: Record<string, string | undefined> = {},
): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }

  const serviceRoleEnv = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const secretEnv = env.SUPABASE_SECRET_KEY?.trim();
  if ((serviceRoleEnv && key === serviceRoleEnv) || (secretEnv && key === secretEnv)) {
    return true;
  }

  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const decoded = Buffer.from(padded, 'base64').toString('utf8');
      const payload = JSON.parse(decoded) as { role?: unknown };
      if (payload?.role === 'service_role') {
        return true;
      }
    } catch {
      // Not a standard JSON JWT; ignore
    }
  }

  return false;
}

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveSupabaseConfig(
  env: Record<string, string | undefined>,
): ResolvedSupabaseConfig {
  const urlMatch = firstNonEmptyEnv(env, URL_ENV_CANDIDATES);
  const keyMatch = firstNonEmptyEnv(env, PUBLISHABLE_KEY_ENV_CANDIDATES);

  if (!urlMatch && !keyMatch) {
    const hasOnlySecret = Boolean(
      env.SUPABASE_SERVICE_ROLE_KEY?.trim() || env.SUPABASE_SECRET_KEY?.trim(),
    );

    if (hasOnlySecret) {
      return {
        configured: false,
        mode: 'demo',
        supabaseUrl: null,
        supabasePublishableKey: null,
        error:
          'Only a server secret/service_role key was found. Configure the Supabase Project URL and Publishable (anon) key to enable Supabase mode.',
      };
    }

    return {
      configured: false,
      mode: 'demo',
      supabaseUrl: null,
      supabasePublishableKey: null,
    };
  }

  if (!urlMatch || !keyMatch) {
    return {
      configured: false,
      mode: 'demo',
      supabaseUrl: null,
      supabasePublishableKey: null,
      error: !urlMatch
        ? 'Supabase Publishable key is set, but the Supabase Project URL is missing.'
        : 'Supabase Project URL is set, but the Supabase Publishable (anon) key is missing.',
    };
  }

  if (!isValidHttpUrl(urlMatch.value)) {
    return {
      configured: false,
      mode: 'demo',
      supabaseUrl: null,
      supabasePublishableKey: null,
      error: 'Configured Supabase Project URL is not a valid HTTPS URL.',
    };
  }

  if (isServiceRoleOrSecretKey(keyMatch.value, env)) {
    return {
      configured: false,
      mode: 'demo',
      supabaseUrl: null,
      supabasePublishableKey: null,
      error:
        'A secret or service_role key was configured instead of a Supabase Publishable (anon) key. For security, PalamNest refuses to expose it to the browser.',
    };
  }

  return {
    configured: true,
    mode: 'supabase',
    supabaseUrl: urlMatch.value,
    supabasePublishableKey: keyMatch.value,
  };
}

export function buildSecurityHeaders(
  isProd: boolean,
  supabaseUrl: string | null = null,
): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=()',
  };

  if (isProd) {
    let extraOrigin = '';
    let extraWsOrigin = '';
    if (supabaseUrl) {
      try {
        const parsed = new URL(supabaseUrl);
        extraOrigin = ` ${parsed.origin}`;
        const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
        extraWsOrigin = ` ${wsProtocol}//${parsed.host}`;
      } catch {
        // Ignore invalid URL
      }
    }

    headers['Content-Security-Policy'] = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      `img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.supabase.co${extraOrigin}`,
      `connect-src 'self' https://*.supabase.co wss://*.supabase.co${extraOrigin}${extraWsOrigin} https://overpass-api.de https://overpass.kumi.systems`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');
  }

  return headers;
}

/** Snap coordinates to a ~200m grid to improve cache hits and preserve privacy. */
export function snapCoordinate(value: number): number {
  return Math.round(value * 500) / 500;
}

export function isWithinDelhiPalamBounds(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 28.4 &&
    lat <= 28.88 &&
    lng >= 76.84 &&
    lng <= 77.35
  );
}

export function buildOverpassQuery(
  lat: number,
  lng: number,
  category: FacilityCategory,
): string {
  const around = `around:${SEARCH_RADIUS_METERS},${lat.toFixed(5)},${lng.toFixed(5)}`;

  switch (category) {
    case 'transit':
      return `[out:json][timeout:10];(
        node["railway"~"^(station|subway_entrance)$"]["name"](${around});
        way["railway"="station"]["name"](${around});
        relation["railway"="station"]["name"](${around});
        node["station"="subway"]["name"](${around});
        way["station"="subway"]["name"](${around});
        relation["station"="subway"]["name"](${around});
        node["public_transport"="station"]["name"](${around});
        way["public_transport"="station"]["name"](${around});
        relation["public_transport"="station"]["name"](${around});
        node["highway"="bus_stop"]["name"](${around});
      );out center 30;`;
    case 'healthcare':
      return `[out:json][timeout:10];(
        node["amenity"~"^(hospital|clinic|pharmacy|doctors)$"]["name"](${around});
        way["amenity"~"^(hospital|clinic|pharmacy)$"]["name"](${around});
      );out center 25;`;
    case 'markets':
      return `[out:json][timeout:10];(
        node["shop"~"^(supermarket|convenience|greengrocer|department_store)$"]["name"](${around});
        node["amenity"="marketplace"]["name"](${around});
        way["amenity"="marketplace"]["name"](${around});
      );out center 25;`;
    case 'education':
      return `[out:json][timeout:10];(
        node["amenity"~"^(school|college|library)$"]["name"](${around});
        way["amenity"~"^(school|college|library)$"]["name"](${around});
      );out center 25;`;
  }
}

function getKindLabel(tags: Record<string, string> | undefined): string {
  if (!tags) return 'Place';
  const raw =
    tags.railway === 'subway_entrance'
      ? 'Metro Gate'
      : tags.station === 'subway'
        ? 'Metro Station'
        : tags.railway === 'station'
          ? 'Railway Station'
          : tags.highway === 'bus_stop'
            ? 'Bus Stop'
            : tags.amenity || tags.shop || 'Facility';

  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function straightLineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function normalizeOverpassElements(
  elements: OverpassElement[],
  originLat: number,
  originLng: number,
  category: FacilityCategory,
): NormalizedNearbyFacility[] {
  const seenNames = new Set<string>();
  const results: NormalizedNearbyFacility[] = [];

  for (const el of elements) {
    const name = el.tags?.name?.trim();
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;

    if (!name || lat === undefined || lng === undefined) continue;

    const normalized = name.toLowerCase();
    if (seenNames.has(normalized)) continue;
    seenNames.add(normalized);

    results.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category,
      kindLabel: getKindLabel(el.tags),
      lat,
      lng,
      distanceKm: straightLineKm(originLat, originLng, lat, lng),
    });
  }

  return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6);
}

export class TtlCache<T> {
  private readonly store = new Map<string, { value: T; expiresAt: number }>();

  constructor(
    private readonly ttlMs: number = 30 * 60 * 1000,
    private readonly maxEntries: number = 500,
    private readonly now: () => number = () => Date.now(),
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= this.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, { value, expiresAt: this.now() + this.ttlMs });
  }
}
