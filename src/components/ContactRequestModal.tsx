import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import type {
  ContactRequestPayload,
  PropertyListing,
  UserProfile,
} from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';
import { formatInr } from '../utils/distance';
import { ModalShell } from './ModalShell';

interface ContactRequestModalProps {
  mode: DataSourceMode;
  profile: UserProfile | null;
  listing: PropertyListing | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onSubmit: (payload: ContactRequestPayload) => Promise<void> | void;
}

export function ContactRequestModal({
  mode,
  profile,
  listing,
  onClose,
  onRequireAuth,
  onSubmit,
}: ContactRequestModalProps) {
  const [renterName, setRenterName] = useState(profile?.fullName ?? '');
  const [moveInWindow, setMoveInWindow] = useState('Within 15 days');
  const [householdType, setHouseholdType] = useState('Working professional');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (profile?.fullName && !renterName) {
      setRenterName(profile.fullName);
    }
  }, [profile?.fullName, renterName]);

  if (!listing) return null;

  const requiresAuth = mode === 'supabase' && !profile;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (requiresAuth || !renterName.trim() || !message.trim() || submitting) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        listingId: listing.id,
        listingTitle: listing.title,
        renterName: renterName.trim(),
        moveInWindow,
        householdType,
        message: message.trim(),
        submittedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not send contact request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} ariaLabelledBy="contact-modal-title">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="contact-modal-title"
            className="font-display text-lg font-bold text-[#0F2942]"
          >
            Request owner contact
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {listing.isDemo ? 'DEMO DATA · ' : ''}
            {listing.title} · {formatInr(listing.monthlyRent)}/mo
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {requiresAuth ? (
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Lock
              className="mt-0.5 h-6 w-6 shrink-0 text-[#0F2942]"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2942]">
                Sign in required to contact owners
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                To protect property owners from spam and keep enquiries private,
                please sign in or create a renter account before sending a
                contact request.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
            >
              Sign In / Register
            </button>
          </div>
        </div>
      ) : submitted ? (
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2942]">
                {mode === 'supabase'
                  ? 'Contact request sent'
                  : 'Demo contact request recorded'}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {mode === 'supabase'
                  ? 'Your enquiry has been saved securely and is visible only to you and the property owner. Check Inquiries for the owner’s reply.'
                  : "This preview demonstrates PalamNest's privacy-conscious inquiry workflow. Because this is DEMO DATA, no message was sent to an external owner."}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-[#0F2942]">
              <ShieldCheck
                className="h-4 w-4 text-emerald-700"
                aria-hidden="true"
              />
              Protected contact workflow
            </div>
            <p className="mt-1">
              Owner phone numbers and exact flat numbers are kept private by
              default. Your introduction is shared first before an owner decides
              to respond and optionally share their contact number.
            </p>
          </div>

          <div>
            <label
              htmlFor="renter-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Your name
            </label>
            <input
              id="renter-name"
              type="text"
              required
              maxLength={100}
              value={renterName}
              onChange={(e) => setRenterName(e.target.value)}
              placeholder="e.g. Aarav Verma"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="move-in-window"
                className="block text-xs font-semibold text-slate-700"
              >
                Target move-in
              </label>
              <select
                id="move-in-window"
                value={moveInWindow}
                onChange={(e) => setMoveInWindow(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
              >
                <option>Immediately</option>
                <option>Within 15 days</option>
                <option>Next month</option>
                <option>Just exploring Palam</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="household-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Who will stay
              </label>
              <select
                id="household-type"
                value={householdType}
                onChange={(e) => setHouseholdType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
              >
                <option>Working professional</option>
                <option>Family</option>
                <option>Student</option>
                <option>Flatmates</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-slate-700"
              >
                Introduction &amp; preferred viewing time
              </label>
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {message.length}/2000
              </span>
            </div>
            <textarea
              id="contact-message"
              required
              rows={3}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share your workplace/college area, preferred visit time, and any questions."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send contact request'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
