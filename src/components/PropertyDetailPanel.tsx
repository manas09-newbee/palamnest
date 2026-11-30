import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Home,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type {
  FacilityCategory,
  NearbyFacility,
  PropertyListing,
} from '../types/property';
import { fetchNearbyOsmFacilities } from '../services/osmFacilities';
import { formatInr, formatStraightLineDistance } from '../utils/distance';

interface PropertyDetailPanelProps {
  listing: PropertyListing;
  onClose: () => void;
  onRequestContact: (listing: PropertyListing) => void;
  onFacilitiesLoaded: (facilities: NearbyFacility[]) => void;
  alreadyRequested: boolean;
}

const FACILITY_CATEGORIES: Array<{
  id: FacilityCategory;
  label: string;
}> = [
  { id: 'transit', label: 'Transit' },
  { id: 'healthcare', label: 'Healthcare' },
  { id: 'markets', label: 'Markets' },
  { id: 'education', label: 'Schools' },
];

type LookupStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export function PropertyDetailPanel({
  listing,
  onClose,
  onRequestContact,
  onFacilitiesLoaded,
  alreadyRequested,
}: PropertyDetailPanelProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const [selectedCategory, setSelectedCategory] =
    useState<FacilityCategory | null>(null);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const [lookupError, setLookupError] = useState('');
  const [facilities, setFacilities] = useState<NearbyFacility[]>([]);

  // Reset gallery & nearby facilities when switching properties
  useEffect(() => {
    setActiveImageIndex(0);
    setFailedImages({});
    setSelectedCategory(null);
    setLookupStatus('idle');
    setLookupError('');
    setFacilities([]);
    onFacilitiesLoaded([]);
  }, [listing.id, onFacilitiesLoaded]);

  const loadOsmCategory = async (category: FacilityCategory) => {
    setSelectedCategory(category);
    setLookupStatus('loading');
    setLookupError('');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const results = await fetchNearbyOsmFacilities(
        listing.approxLat,
        listing.approxLng,
        category,
        controller.signal,
      );
      window.clearTimeout(timeoutId);
      setFacilities(results);
      onFacilitiesLoaded(results);
      setLookupStatus(results.length === 0 ? 'empty' : 'success');
    } catch (err) {
      window.clearTimeout(timeoutId);
      setFacilities([]);
      onFacilitiesLoaded([]);
      setLookupStatus('error');
      setLookupError(
        err instanceof Error
          ? err.message
          : 'Unable to reach OpenStreetMap Overpass API.',
      );
    }
  };

  const handleClearFacilities = () => {
    setSelectedCategory(null);
    setLookupStatus('idle');
    setLookupError('');
    setFacilities([]);
    onFacilitiesLoaded([]);
  };

  const currentImage = listing.images[activeImageIndex] ?? listing.images[0];
  const isCurrentImageBroken = Boolean(failedImages[activeImageIndex]);

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to results
        </button>

        <span
          className={`text-xs font-semibold ${
            listing.isDemo ? 'text-amber-800' : 'text-emerald-700'
          }`}
        >
          {listing.isDemo ? 'DEMO DATA · Sample property' : 'Approved property'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
        {/* Photo gallery */}
        <div className="space-y-2">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {currentImage && !isCurrentImageBroken ? (
              <img
                src={currentImage.url}
                alt={currentImage.alt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({
                    ...prev,
                    [activeImageIndex]: true,
                  }))
                }
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 text-slate-400">
                <Home className="h-8 w-8" aria-hidden="true" />
                <span className="text-xs font-medium text-slate-500">
                  Sample photo unavailable
                </span>
              </div>
            )}
          </div>

          {listing.images.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {listing.images.map((img, idx) => (
                <button
                  key={`${img.caption}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`View photo ${idx + 1}: ${img.caption}`}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-colors cursor-pointer ${
                    idx === activeImageIndex
                      ? 'border-[#0F2942] ring-1 ring-[#0F2942]'
                      : 'border-slate-200 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Heading & status */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span
              className={`font-semibold ${
                listing.isDemo ? 'text-amber-800' : 'text-[#0F2942]'
              }`}
            >
              {listing.isDemo ? 'DEMO DATA' : 'Verified listing'}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                listing.available
                  ? 'font-semibold text-emerald-700'
                  : 'font-medium text-slate-500'
              }
            >
              {listing.available ? 'Available' : 'Marked occupied'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              Confirmed {listing.availabilityConfirmedAt}
            </span>
          </div>

          <h2 className="mt-1.5 font-display text-xl font-bold text-[#0F2942]">
            {listing.title}
          </h2>

          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin
              className="h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              {listing.locality} — {listing.landmarkHint}
            </span>
          </p>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-3.5 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-500">Monthly Rent</div>
            <div className="mt-0.5 font-mono-tabular text-base font-bold text-[#0F2942]">
              {formatInr(listing.monthlyRent)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Deposit</div>
            <div className="mt-0.5 font-mono-tabular text-base font-semibold text-[#0F2942]">
              {formatInr(listing.securityDeposit)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Layout</div>
            <div className="mt-0.5 text-sm font-semibold text-[#0F2942]">
              {listing.bhk} · {listing.areaSqFt} sq ft
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Type &amp; Furnishing</div>
            <div className="mt-0.5 text-sm font-semibold text-[#0F2942]">
              {listing.propertyType} · {listing.furnishing}
            </div>
          </div>
        </div>

        {/* Overview */}
        <div className="space-y-2">
          <h3 className="font-display text-sm font-semibold text-[#0F2942]">
            Overview
          </h3>
          <p className="text-sm leading-relaxed text-slate-600">
            {listing.description}
          </p>
          <div className="text-xs text-slate-500">
            {listing.floorLabel} · Preferred tenants: {listing.preferredTenants}
          </div>
        </div>

        {/* Amenities */}
        <div className="space-y-2">
          <h3 className="font-display text-sm font-semibold text-[#0F2942]">
            Amenities
          </h3>
          <ul className="grid grid-cols-1 gap-1.5 text-sm text-slate-700 sm:grid-cols-2">
            {listing.amenities.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-700"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Nearby Facilities Control (Live OpenStreetMap Overpass — never invented) */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F2942]">
                Nearby Facilities (OpenStreetMap)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Select a category to fetch live OpenStreetMap places near this
                approximate zone.
              </p>
            </div>
            {selectedCategory && (
              <button
                type="button"
                onClick={handleClearFacilities}
                className="text-xs font-semibold text-slate-600 hover:text-[#0F2942] underline underline-offset-2 cursor-pointer shrink-0"
              >
                Clear pins
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
            {FACILITY_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => void loadOsmCategory(cat.id)}
                  className={`flex-1 min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0F2942] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/70 hover:text-[#0F2942]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {lookupStatus === 'idle' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              No places pre-loaded or invented. Choose a category above to query
              OpenStreetMap within 1.4 km of this neighbourhood.
            </div>
          )}

          {lookupStatus === 'loading' && (
            <div
              className="space-y-2 rounded-xl border border-slate-200 p-3.5"
              aria-live="polite"
            >
              <div className="text-xs font-medium text-[#0F2942]">
                Querying OpenStreetMap near {listing.locality}...
              </div>
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200" />
            </div>
          )}

          {lookupStatus === 'empty' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
              OpenStreetMap returned no named places for this category within
              1.4 km. Try another category above.
            </div>
          )}

          {lookupStatus === 'error' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2 font-medium">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  OpenStreetMap Overpass lookup failed ({lookupError}). No
                  fallback or invented distances are shown.
                </span>
              </div>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => void loadOsmCategory(selectedCategory)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry OpenStreetMap lookup
                </button>
              )}
            </div>
          )}

          {lookupStatus === 'success' && facilities.length > 0 && (
            <div className="space-y-2">
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {facilities.map((facility) => (
                  <div
                    key={facility.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#0F2942]">
                        {facility.name}
                      </div>
                      <div className="truncate text-xs text-slate-500">
                        {facility.kindLabel} · OpenStreetMap
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-xs font-semibold text-emerald-700">
                      {formatStraightLineDistance(facility.distanceKm)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Approximate straight-line distance from OpenStreetMap
                coordinates — not walking or driving route distance.
              </p>
            </div>
          )}
        </div>

        {/* Privacy note */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-[#0F2942]">
            <ShieldCheck
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            Privacy-conscious location &amp; contact
          </div>
          <p className="mt-1">
            Only an approximate Palam zone is shown publicly. Owner phone
            numbers and exact residential addresses are never disclosed in
            public listings.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white p-4">
        <button
          type="button"
          onClick={() => onRequestContact(listing)}
          disabled={!listing.available}
          className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            listing.available
              ? 'bg-[#0F2942] text-white hover:bg-[#173B5E]'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          {!listing.available
            ? 'Currently marked occupied'
            : alreadyRequested
              ? 'Contact request sent (send another)'
              : 'Request owner contact'}
        </button>
      </div>
    </div>
  );
}
