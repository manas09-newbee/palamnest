import { describe, expect, it } from 'vitest';
import { computeDisplayPositions } from '../mapPositions';

describe('computeDisplayPositions', () => {
  it('keeps isolated markers at their exact input coordinates', () => {
    const positions = computeDisplayPositions([
      { id: 'a', approxLat: 28.5878, approxLng: 77.0819 },
      { id: 'b', approxLat: 28.5978, approxLng: 77.0828 },
    ]);

    expect(positions.get('a')).toEqual([28.5878, 77.0819]);
    expect(positions.get('b')).toEqual([28.5978, 77.0828]);
  });

  it('spreads coincident locality-preset pins deterministically onto distinct points', () => {
    const items = [
      { id: 'p2', approxLat: 28.5878, approxLng: 77.0819 },
      { id: 'p1', approxLat: 28.5878, approxLng: 77.0819 },
      { id: 'p3', approxLat: 28.58781, approxLng: 77.08191 },
    ];

    const first = computeDisplayPositions(items);
    const second = computeDisplayPositions([...items].reverse());

    const coords = items.map((item) => first.get(item.id)!.join(','));
    expect(new Set(coords).size).toBe(3);

    // Deterministic regardless of input order
    expect(first.get('p1')).toEqual(second.get('p1'));
    expect(first.get('p2')).toEqual(second.get('p2'));
    expect(first.get('p3')).toEqual(second.get('p3'));
  });
});
