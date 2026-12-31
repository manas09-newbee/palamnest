import { useState } from 'react';
import { Bookmark, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type {
  BhkOption,
  FurnishingOption,
  PropertyFilters,
  PropertySortOption,
  PropertyType,
  RentRangeOption,
} from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';

interface FilterBarProps {
  mode: DataSourceMode;
  filters: PropertyFilters;
  onChange: (next: PropertyFilters) => void;
  onReset: () => void;
  totalCount: number;
  filteredCount: number;
  savedCount: number;
}

const BHK_OPTIONS: Array<BhkOption | 'all'> = [
  'all',
  '1 RK',
  '1 BHK',
  '2 BHK',
  '3 BHK',
];
const TYPE_OPTIONS: Array<PropertyType | 'all'> = [
  'all',
  'Builder Floor',
  'Independent Floor',
  'Apartment',
  'PG / Room',
];
const FURNISHING_OPTIONS: Array<FurnishingOption | 'all'> = [
  'all',
  'Furnished',
  'Semi-Furnished',
  'Unfurnished',
];

export function FilterBar({
  mode,
  filters,
  onChange,
  onReset,
  totalCount,
  filteredCount,
  savedCount,
}: FilterBarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (filters.rentRange !== 'all' ? 1 : 0) +
    (filters.bhk !== 'all' ? 1 : 0) +
    (filters.propertyType !== 'all' ? 1 : 0) +
    (filters.furnishing !== 'all' ? 1 : 0) +
    (!filters.onlyAvailable ? 1 : 0) +
    (filters.sort !== 'newest' ? 1 : 0) +
    (filters.onlySaved ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || filters.search.trim() !== '';

  return (
    <section
      aria-label="Search and rental filters"
      className="border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-60 lg:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Search locality or amenity (e.g. lift)..."
              aria-label="Search Palam locality, amenity, or property"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-[#0F2942] placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 lg:hidden cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>

        <div
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden'
          } flex-wrap items-center gap-2 lg:flex`}
        >
          <select
            aria-label="Monthly rent range"
            value={filters.rentRange}
            onChange={(e) =>
              onChange({
                ...filters,
                rentRange: e.target.value as RentRangeOption,
              })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
          >
            <option value="all">Any Rent</option>
            <option value="under-10k">Under ₹10,000</option>
            <option value="10k-15k">₹10,000 – ₹15,000</option>
            <option value="15k-20k">₹15,000 – ₹20,000</option>
            <option value="above-20k">Above ₹20,000</option>
          </select>

          <select
            aria-label="BHK configuration"
            value={filters.bhk}
            onChange={(e) =>
              onChange({ ...filters, bhk: e.target.value as BhkOption | 'all' })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
          >
            {BHK_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All BHK' : opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Property type"
            value={filters.propertyType}
            onChange={(e) =>
              onChange({
                ...filters,
                propertyType: e.target.value as PropertyType | 'all',
              })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'All Types' : opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Furnishing status"
            value={filters.furnishing}
            onChange={(e) =>
              onChange({
                ...filters,
                furnishing: e.target.value as FurnishingOption | 'all',
              })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
          >
            {FURNISHING_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'all' ? 'Any Furnishing' : opt}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort listings"
            value={filters.sort}
            onChange={(e) =>
              onChange({
                ...filters,
                sort: e.target.value as PropertySortOption,
              })
            }
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
          >
            <option value="newest">Newest confirmed</option>
            <option value="rent-asc">Rent: Low → High</option>
            <option value="rent-desc">Rent: High → Low</option>
            <option value="area-desc">Largest area</option>
          </select>

          <label className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-[#0F2942] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.onlyAvailable}
              onChange={(e) =>
                onChange({ ...filters, onlyAvailable: e.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
            />
            <span className="whitespace-nowrap">Available</span>
          </label>

          <button
            type="button"
            onClick={() =>
              onChange({ ...filters, onlySaved: !filters.onlySaved })
            }
            aria-pressed={filters.onlySaved}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filters.onlySaved
                ? 'border-[#0F2942] bg-[#0F2942] text-white'
                : 'border-slate-300 bg-white text-[#0F2942] hover:bg-slate-50'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={filters.onlySaved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>Saved ({savedCount})</span>
          </button>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        <div className="hidden 2xl:flex items-center gap-2 text-xs text-slate-600 tabular-nums shrink-0">
          <span className="font-semibold text-[#0F2942]">
            {filteredCount} of {totalCount} homes
          </span>
          <span aria-hidden="true">·</span>
          {mode === 'demo' ? (
            <span className="font-semibold text-amber-800">DEMO DATA</span>
          ) : (
            <span className="font-semibold text-emerald-700">Live data</span>
          )}
        </div>
      </div>
    </section>
  );
}
