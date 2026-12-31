export interface CoordinateItem {
  id: string;
  approxLat: number;
  approxLng: number;
}

/**
 * Returns display positions keyed by listing ID, spreading coincident pins
 * (within ~15m) evenly around a ~45m ring so overlapping locality-preset
 * markers remain individually clickable without distorting neighbourhood context.
 */
export function computeDisplayPositions<T extends CoordinateItem>(
  items: T[],
): Map<string, [number, number]> {
  const positions = new Map<string, [number, number]>();
  const groups: T[][] = [];
  const COINCIDENT_THRESHOLD_DEG = 0.00014; // ~15m

  for (const item of items) {
    let matchedGroup: T[] | undefined;
    for (const group of groups) {
      const anchor = group[0];
      if (
        Math.abs(item.approxLat - anchor.approxLat) <= COINCIDENT_THRESHOLD_DEG &&
        Math.abs(item.approxLng - anchor.approxLng) <= COINCIDENT_THRESHOLD_DEG
      ) {
        matchedGroup = group;
        break;
      }
    }

    if (matchedGroup) {
      matchedGroup.push(item);
    } else {
      groups.push([item]);
    }
  }

  for (const group of groups) {
    if (group.length === 1) {
      positions.set(group[0].id, [group[0].approxLat, group[0].approxLng]);
      continue;
    }

    // Sort deterministically by id BEFORE summing floats so output is bit-exact across input orders
    const sorted = [...group].sort((a, b) => a.id.localeCompare(b.id));

    const avgLat =
      sorted.reduce((sum, item) => sum + item.approxLat, 0) / sorted.length;
    const avgLng =
      sorted.reduce((sum, item) => sum + item.approxLng, 0) / sorted.length;

    // Slightly widen ring for larger groups so price pills stay readable
    const latRadius = 0.00042 + Math.max(0, sorted.length - 4) * 0.00008;
    const cosLat = Math.max(0.2, Math.cos((avgLat * Math.PI) / 180));
    const lngRadius = latRadius / cosLat;

    sorted.forEach((item, idx) => {
      const angle = (2 * Math.PI * idx) / sorted.length - Math.PI / 2;
      positions.set(item.id, [
        avgLat + Math.sin(angle) * latRadius,
        avgLng + Math.cos(angle) * lngRadius,
      ]);
    });
  }

  return positions;
}
