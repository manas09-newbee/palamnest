import { describe, expect, it } from 'vitest';
import {
  calculateStraightLineDistanceKm,
  formatInr,
  formatStraightLineDistance,
} from '../distance';

describe('distance utilities', () => {
  it('returns 0 km for identical coordinates', () => {
    expect(
      calculateStraightLineDistanceKm(28.5892, 77.0846, 28.5892, 77.0846),
    ).toBeCloseTo(0, 5);
  });

  it('computes reasonable straight-line distance within Palam', () => {
    const km = calculateStraightLineDistanceKm(
      28.5878,
      77.0819,
      28.5978,
      77.0828,
    );
    expect(km).toBeGreaterThan(1.0);
    expect(km).toBeLessThan(1.3);
  });

  it('never labels distances as walking or driving', () => {
    expect(formatStraightLineDistance(0.05)).toBe('~100 m straight-line');
    expect(formatStraightLineDistance(0.47)).toBe('~450 m straight-line');
    expect(formatStraightLineDistance(1.24)).toBe('~1.2 km straight-line');
  });

  it('formats INR amounts with Indian grouping', () => {
    expect(formatInr(16500)).toBe('₹16,500');
    expect(formatInr(125000)).toBe('₹1,25,000');
  });
});
