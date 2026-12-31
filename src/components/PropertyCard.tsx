import { useState } from 'react';
import { Bookmark, Home } from 'lucide-react';
import type { PropertyListing } from '../types/property';
import { formatInr } from '../utils/distance';

interface PropertyCardProps {
  listing: PropertyListing;
  isSelected: boolean;
  isHovered: boolean;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

export function PropertyCard({
  listing,
  isSelected,
  isHovered,
  isSaved = false,
  onToggleSave,
  onSelect,
  onHover,
}: PropertyCardProps) {
  const [imageError, setImageError] = useState(false);
  const coverImage = listing.images[0];

  return (
    <article
      onMouseEnter={() => onHover(listing.id)}
      onMouseLeave={() => onHover(null)}
      className={`relative rounded-xl border bg-white transition-colors ${
        isSelected
          ? 'border-[#0F2942] ring-1 ring-[#0F2942]'
          : isHovered
            ? 'border-emerald-700'
            : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(listing.id)}
        className="flex w-full flex-col sm:flex-row gap-3.5 p-3.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] rounded-xl"
      >
        <div className="relative h-40 w-full sm:h-28 sm:w-36 shrink-0 overflow-hidden rounded-lg bg-slate-100">
          {coverImage && !imageError ? (
            <img
              src={coverImage.url}
              alt={coverImage.alt}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400">
              <Home className="h-6 w-6" aria-hidden="true" />
              <span className="text-[11px] font-medium text-slate-500">
                {listing.isDemo
                  ? 'Sample photo unavailable'
                  : 'No photos uploaded'}
              </span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5 pr-7">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className={`truncate font-semibold ${
                  listing.isDemo ? 'text-amber-800' : 'text-slate-500'
                }`}
              >
                {listing.isDemo
                  ? 'DEMO DATA · Sample listing'
                  : 'Published listing'}
              </span>
              <span
                className={`shrink-0 font-semibold ${
                  listing.available ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {listing.available ? 'Available' : 'Occupied'}
              </span>
            </div>

            <h3 className="mt-1 font-display text-sm font-semibold text-[#0F2942] line-clamp-1">
              {listing.title}
            </h3>

            <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">
              {listing.locality} · {listing.bhk} · {listing.propertyType} ·{' '}
              {listing.furnishing}
            </p>
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-1">
            <div className="font-mono-tabular text-base font-bold text-[#0F2942]">
              {formatInr(listing.monthlyRent)}
              <span className="font-sans text-xs font-normal text-slate-500">
                /mo
              </span>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">
              Deposit {formatInr(listing.securityDeposit)}
            </span>
          </div>
        </div>
      </button>

      {onToggleSave && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(listing.id);
          }}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove from saved homes' : 'Save home'}
          className={`absolute right-2.5 top-2.5 rounded-lg p-1.5 transition-colors cursor-pointer ${
            isSaved
              ? 'text-[#0F2942] bg-slate-100'
              : 'text-slate-400 hover:text-[#0F2942] hover:bg-slate-100'
          }`}
        >
          <Bookmark
            className="h-4 w-4"
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
        </button>
      )}
    </article>
  );
}
