import type {
  BhkOption,
  FurnishingOption,
  PropertyFilters,
  PropertySortOption,
  PropertyType,
  RentRangeOption,
} from '../types/property';

export type AppActiveView = 'discover' | 'owner-dashboard' | 'admin-dashboard';

export const DEFAULT_FILTERS: PropertyFilters = {
  search: '',
  rentRange: 'all',
  bhk: 'all',
  propertyType: 'all',
  furnishing: 'all',
  onlyAvailable: true,
  sort: 'newest',
  onlySaved: false,
};

const VALID_RENT_RANGES = new Set<RentRangeOption>([
  'all',
  'under-10k',
  '10k-15k',
  '15k-20k',
  'above-20k',
]);

const VALID_BHK = new Set<BhkOption | 'all'>([
  'all',
  '1 RK',
  '1 BHK',
  '2 BHK',
  '3 BHK',
]);

const VALID_TYPES = new Set<PropertyType | 'all'>([
  'all',
  'Builder Floor',
  'Independent Floor',
  'Apartment',
  'PG / Room',
]);

const VALID_FURNISHING = new Set<FurnishingOption | 'all'>([
  'all',
  'Furnished',
  'Semi-Furnished',
  'Unfurnished',
]);

const VALID_SORTS = new Set<PropertySortOption>([
  'newest',
  'rent-asc',
  'rent-desc',
  'area-desc',
]);

const VALID_VIEWS = new Set<AppActiveView>([
  'discover',
  'owner-dashboard',
  'admin-dashboard',
]);

export interface ParsedUrlState {
  filters: PropertyFilters;
  selectedId: string | null;
  activeView: AppActiveView;
}

export function parseUrlState(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);

  const rawRent = params.get('rent') as RentRangeOption | null;
  const rawBhk = params.get('bhk') as BhkOption | 'all' | null;
  const rawType = params.get('type') as PropertyType | 'all' | null;
  const rawFurnishing = params.get('furnishing') as FurnishingOption | 'all' | null;
  const rawSort = params.get('sort') as PropertySortOption | null;
  const rawView = params.get('view') as AppActiveView | null;
  const rawListing = params.get('listing')?.trim() || null;

  return {
    filters: {
      search: params.get('q') ?? '',
      rentRange: rawRent && VALID_RENT_RANGES.has(rawRent) ? rawRent : 'all',
      bhk: rawBhk && VALID_BHK.has(rawBhk) ? rawBhk : 'all',
      propertyType: rawType && VALID_TYPES.has(rawType) ? rawType : 'all',
      furnishing:
        rawFurnishing && VALID_FURNISHING.has(rawFurnishing)
          ? rawFurnishing
          : 'all',
      onlyAvailable: params.get('available') !== '0',
      sort: rawSort && VALID_SORTS.has(rawSort) ? rawSort : 'newest',
      onlySaved: params.get('saved') === '1',
    },
    selectedId: rawListing,
    activeView: rawView && VALID_VIEWS.has(rawView) ? rawView : 'discover',
  };
}

export function serializeUrlState(state: ParsedUrlState): string {
  const params = new URLSearchParams();
  const { filters, selectedId, activeView } = state;

  if (activeView !== 'discover') params.set('view', activeView);
  if (selectedId) params.set('listing', selectedId);
  if (filters.search.trim()) params.set('q', filters.search.trim());
  if (filters.rentRange !== 'all') params.set('rent', filters.rentRange);
  if (filters.bhk !== 'all') params.set('bhk', filters.bhk);
  if (filters.propertyType !== 'all') params.set('type', filters.propertyType);
  if (filters.furnishing !== 'all') params.set('furnishing', filters.furnishing);
  if (!filters.onlyAvailable) params.set('available', '0');
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.onlySaved) params.set('saved', '1');

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
