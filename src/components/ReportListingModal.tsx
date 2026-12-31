import { useState, type FormEvent } from 'react';
import { CheckCircle2, Flag, Lock, X } from 'lucide-react';
import type {
  ListingReportReason,
  PropertyListing,
  UserProfile,
} from '../types/property';
import { submitListingReport } from '../services/propertyRepository';
import { ModalShell } from './ModalShell';

interface ReportListingModalProps {
  listing: PropertyListing | null;
  profile: UserProfile | null;
  onClose: () => void;
  onRequireAuth: () => void;
}

const REPORT_REASONS: Array<{ value: ListingReportReason; label: string }> = [
  { value: 'broker_or_spam', label: 'Broker / spam listing' },
  { value: 'already_rented', label: 'Already rented / unavailable' },
  { value: 'incorrect_info', label: 'Incorrect rent, photos, or details' },
  { value: 'privacy_concern', label: 'Exposes private address or phone' },
  { value: 'other', label: 'Other issue' },
];

export function ReportListingModal({
  listing,
  profile,
  onClose,
  onRequireAuth,
}: ReportListingModalProps) {
  const [reason, setReason] = useState<ListingReportReason>('already_rented');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!listing) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitListingReport({
        listingId: listing.id,
        reason,
        details,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="report-modal-title"
      maxWidthClass="max-w-md"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-red-700" aria-hidden="true" />
          <h2
            id="report-modal-title"
            className="font-display text-lg font-bold text-[#0F2942]"
          >
            Report listing
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report dialog"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!profile ? (
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" />
            <p className="text-sm text-slate-600">
              Please sign in before reporting a listing so admins can follow up
              and prevent abuse.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      ) : submitted ? (
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2942]">
                Report submitted
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Thank you for helping keep PalamNest trustworthy. Our admin team
                will review this listing.
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600">
            Reporting: <strong className="text-[#0F2942]">{listing.title}</strong>
          </p>

          <div>
            <label
              htmlFor="report-reason"
              className="block text-xs font-semibold text-slate-700"
            >
              Reason
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ListingReportReason)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942]"
            >
              {REPORT_REASONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="report-details"
              className="block text-xs font-semibold text-slate-700"
            >
              Details (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share what seems inaccurate or concerning..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
