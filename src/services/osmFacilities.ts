import type { FacilityCategory, NearbyFacility } from '../types/property';
import { calculateStraightLineDistanceKm } from '../utils/distance';

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

interface NearbyApiResponse {
  facilities?: NearbyFacility[];
  error?: string;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
] as const;

const SEARCH_RADIUS_METERS = 1400;
const clientCache = new Map<string, NearbyFacility[]>();

function snapCoord(value: number): number {
  return Math.round(value * 500) / 500;
}

function cacheKeyFor(
  lat: number,
  lng: number,
  category: FacilityCategory,
): string {
  return `${category}:${snapCoord(lat).toFixed(3)}:${snapCoord(lng).toFixed(3)}`;
}

export function clearNearbyFacilitiesCache(): void {
  clientCache.clear();
}

function buildOverpassQuery(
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

async function fetchDirectOverpass(
  approxLat: number,
  approxLng: number,
  category: FacilityCategory,
  signal?: AbortSignal,
): Promise<NearbyFacility[]> {
  const query = buildOverpassQuery(approxLat, approxLng, category);
  let lastError: unknown = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      });

      if (!response.ok) {
        lastError = new Error(
          `OpenStreetMap Overpass returned status ${response.status}`,
        );
        continue;
      }

      const data = (await response.json()) as OverpassResponse;
      const elements = data.elements ?? [];
      const seenNames = new Set<string>();
      const results: NearbyFacility[] = [];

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
          distanceKm: calculateStraightLineDistanceKm(
            approxLat,
            approxLng,
            lat,
            lng,
          ),
        });
      }

      return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to reach OpenStreetMap Overpass API.');
}

/**
 * Fetches real nearby places from OpenStreetMap via the cached /api/nearby proxy
 * when available, falling back to direct Overpass mirrors on static-only hosts.
 * Never fabricates places or distances.
 */
export async function fetchNearbyOsmFacilities(
  approxLat: number,
  approxLng: number,
  category: FacilityCategory,
  signal?: AbortSignal,
): Promise<NearbyFacility[]> {
  const key = cacheKeyFor(approxLat, approxLng, category);
  const cached = clientCache.get(key);
  if (cached) {
    return cached;
  }

  try {
    const params = new URLSearchParams({
      lat: String(approxLat),
      lng: String(approxLng),
      category,
    });
    const proxyRes = await fetch(`/api/nearby?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal,
    });

    const contentType = proxyRes.headers.get('content-type') ?? '';
    if (proxyRes.ok && contentType.includes('application/json')) {
      const data = (await proxyRes.json()) as NearbyApiResponse;
      if (Array.isArray(data.facilities)) {
        clientCache.set(key, data.facilities);
        return data.facilities;
      }
    } else if (proxyRes.status >= 500 && contentType.includes('application/json')) {
      const data = (await proxyRes.json()) as NearbyApiResponse;
      throw new Error(
        data.error ?? `Nearby lookup proxy returned status ${proxyRes.status}`,
      );
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Proxy failed or unavailable; fall through to direct Overpass mirrors
  }

  const direct = await fetchDirectOverpass(
    approxLat,
    approxLng,
    category,
    signal,
  );
  clientCache.set(key, direct);
  return direct;
}
