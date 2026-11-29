import { AlertCircle, ShieldCheck, X } from 'lucide-react';

export type ActiveInfoModal = 'privacy' | 'demo' | null;

interface InfoModalProps {
  modal: ActiveInfoModal;
  onClose: () => void;
}

export function InfoModal({ modal, onClose }: InfoModalProps) {
  if (!modal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-lg font-bold text-[#0F2942]">
            {modal === 'privacy'
              ? 'Location & Contact Privacy'
              : 'Demo Data & Map Attribution'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 text-sm text-slate-600 space-y-4">
          {modal === 'privacy' ? (
            <>
              <div className="flex items-start gap-2.5 text-[#0F2942]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <p className="font-medium">
                  PalamNest protects homeowners and tenants by separating map
                  discovery from private residential details.
                </p>
              </div>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>Approximate Palam coordinates:</strong> Map pins mark
                  neighbourhood zones (Raj Nagar, Sadh Nagar, Manglapuri,
                  Mahavir Enclave), never exact plot or house numbers.
                </li>
                <li>
                  <strong>No public phone numbers:</strong> Owners&apos; private
                  contact information is withheld by default until they accept a
                  contact request.
                </li>
                <li>
                  <strong>Honest nearby facility data:</strong> Nearby places
                  are queried on demand from OpenStreetMap and distances are
                  explicitly shown as approximate straight-line values.
                </li>
              </ul>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5 text-amber-900">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <p className="font-medium">
                  All rental properties currently shown are clearly labelled
                  DEMO DATA for Milestone 1 discovery testing.
                </p>
              </div>
              <p>
                No sample record represents a verified real property or live
                vacancy. Real owner onboarding, authentication, and database
                Row Level Security belong to Milestone 2.
              </p>
              <p className="text-xs text-slate-500">
                Base map tiles &amp; facility lookups use OpenStreetMap (&copy;
                OpenStreetMap contributors).
              </p>
            </>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
