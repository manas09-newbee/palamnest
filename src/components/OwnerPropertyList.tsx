import { Edit3, Home, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { OwnerPropertyRecord } from '../types/property';
import { formatInr } from '../utils/distance';

interface OwnerPropertyListProps {
  properties: OwnerPropertyRecord[];
  loading: boolean;
  loadError: string | null;
  confirmDeleteId: string | null;
  onRetry: () => void;
  onAddNew: () => void;
  onToggleAvailability: (item: OwnerPropertyRecord) => void;
  onEdit: (item: OwnerPropertyRecord) => void;
  onConfirmDeleteChange: (id: string | null) => void;
  onDelete: (item: OwnerPropertyRecord) => void;
}

function approvalLabel(status: OwnerPropertyRecord['approvalStatus']): {
  text: string;
  className: string;
} {
  if (status === 'approved') {
    return {
      text: 'Approved & live on map',
      className: 'text-emerald-700',
    };
  }
  if (status === 'rejected') {
    return {
      text: 'Needs review / rejected',
      className: 'text-red-700',
    };
  }
  if (status === 'archived') {
    return {
      text: 'Archived (hidden from map)',
      className: 'text-slate-600',
    };
  }
  return {
    text: 'Pending admin approval',
    className: 'text-amber-800',
  };
}

export function OwnerPropertyList({
  properties,
  loading,
  loadError,
  confirmDeleteId,
  onRetry,
  onAddNew,
  onToggleAvailability,
  onEdit,
  onConfirmDeleteChange,
  onDelete,
}: OwnerPropertyListProps) {
  if (loading) {
    return (
      <div className="mt-6 space-y-3">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 space-y-2">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
        <Home className="h-8 w-8 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 font-display text-base font-semibold text-[#0F2942]">
          No properties submitted yet
        </h2>
        <p className="mt-1 max-w-md text-xs text-slate-600">
          Add your Palam rental home with approximate zone coordinates and
          photographs. Once approved, it will appear on the public map.
        </p>
        <button
          type="button"
          onClick={onAddNew}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Submit your first property
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {properties.map((item) => {
        const approval = approvalLabel(item.approvalStatus);
        const cover = item.images[0];
        return (
          <article
            key={item.id}
            className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {cover ? (
                  <img
                    src={cover.url}
                    alt={cover.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-400">
                    <Home className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`font-semibold ${approval.className}`}>
                    {approval.text}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      item.available
                        ? 'font-semibold text-emerald-700'
                        : 'text-slate-500'
                    }
                  >
                    {item.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <h3 className="font-display text-base font-semibold text-[#0F2942] truncate">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-600">
                  {item.locality} · {item.bhk} · {item.propertyType} ·{' '}
                  <span className="font-mono-tabular font-semibold text-[#0F2942]">
                    {formatInr(item.monthlyRent)}/mo
                  </span>
                </p>

                {item.moderationNote && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                    <strong>Moderator note:</strong> {item.moderationNote}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleAvailability(item)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
              >
                {item.available ? 'Mark Unavailable' : 'Mark Available'}
              </button>

              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </button>

              {confirmDeleteId === item.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfirmDeleteChange(null)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onConfirmDeleteChange(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
