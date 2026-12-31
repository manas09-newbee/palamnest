import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  parseUrlState,
  serializeUrlState,
} from '../urlState';

describe('urlState serialization', () => {
  it('returns empty string for default state', () => {
    expect(
      serializeUrlState({
        filters: DEFAULT_FILTERS,
        selectedId: null,
        activeView: 'discover',
      }),
    ).toBe('');
  });

  it('round-trips filters, selected listing, and view safely', () => {
    const state = {
      filters: {
        search: 'Raj Nagar',
        rentRange: '10k-15k' as const,
        bhk: '2 BHK' as const,
        propertyType: 'Builder Floor' as const,
        furnishing: 'Semi-Furnished' as const,
        onlyAvailable: false,
        sort: 'rent-asc' as const,
        onlySaved: true,
      },
      selectedId: 'demo-palam-01',
      activeView: 'owner-dashboard' as const,
    };

    const qs = serializeUrlState(state);
    expect(parseUrlState(qs)).toEqual(state);
  });

  it('ignores invalid enum values in query parameters', () => {
    const parsed = parseUrlState(
      '?rent=bogus&bhk=9+BHK&sort=magic&view=hack&saved=0',
    );
    expect(parsed.filters.rentRange).toBe('all');
    expect(parsed.filters.bhk).toBe('all');
    expect(parsed.filters.sort).toBe('newest');
    expect(parsed.activeView).toBe('discover');
    expect(parsed.filters.onlySaved).toBe(false);
  });
});
