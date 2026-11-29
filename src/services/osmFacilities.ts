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

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const SEARCH_RADIUS_METERS = 1400;

function buildOverpassQuery(
  lat: number,
  lng: number,
  category: FacilityCategory,
): string {
  const around = `around:${SEARCH_RADIUS_METERS},${lat.toFixed(5)},${lng.toFixed(5)}`;

  switch (category) {
    case 'transit':
      return `[out:json][timeout:10];(
        node["railway"="station"]["name"](${around});
        node["station"="subway"]["name"](${around});
        node["public_transport"="station"]["name"](${around});
        node["highway"="bus_stop"]["name"](${around});
      );out center 25;`;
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
    tags.station === 'subway'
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

/**
 * Fetches real nearby places from OpenStreetMap via the Overpass API.
 * Never fabricates places or distances.
 */
export async function fetchNearbyOsmFacilities(
  approxLat: number,
  approxLng: number,
  category: FacilityCategory,
  signal?: AbortSignal,
): Promise<NearbyFacility[]> {
  const query = buildOverpassQuery(approxLat, approxLng, category);

  const response = await fetch(OVERPASS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
    },
    body: `data=${encodeURIComponent(query)}`,
    signal,
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap Overpass returned status ${response.status}`);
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

    const distanceKm = calculateStraightLineDistanceKm(
      approxLat,
      approxLng,
      lat,
      lng,
    );

    results.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      category,
      kindLabel: getKindLabel(el.tags),
      lat,
      lng,
      distanceKm,
    });
  }

  return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6);
}
