import { AlertCircle, ShieldCheck, X } from 'lucide-react';
import { ModalShell } from './ModalShell';

export type ActiveInfoModal = 'privacy' | 'demo' | null;

interface InfoModalProps {
  modal: ActiveInfoModal;
  onClose: () => void;
}

export function InfoModal({ modal, onClose }: InfoModalProps) {
  if (!modal) return null;

  return (
    <ModalShell onClose={onClose} ariaLabelledBy="info-modal-title">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2
          id="info-modal-title"
          className="font-display text-lg font-bold text-[#0F2942]"
        >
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
                <strong>Approximate Palam coordinates:</strong> Public map pins
                are rounded and offset to neighbourhood zones (Raj Nagar, Sadh
                Nagar, Manglapuri, Mahavir Enclave), never exact plot or house
                numbers.
              </li>
              <li>
                <strong>No public phone numbers:</strong> Owners&apos; private
                contact information is withheld by default until they choose to
                share it in response to an inquiry.
              </li>
              <li>
                <strong>Honest nearby facility data:</strong> Nearby places are
                queried on demand from OpenStreetMap (via a cached proxy when
                available) and distances are shown as approximate straight-line
                values.
              </li>
              <li>
                <strong>Moderation &amp; re-review:</strong> Live owner listings
                require admin approval, and content edits return a listing to
                pending review before republishing.
              </li>
            </ul>
          </>
        ) : (
          <>
            <div className="flex items-start gap-2.5 text-amber-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <p className="font-medium">
                Demo Mode is active because Supabase credentials are not
                configured for this environment.
              </p>
            </div>
            <p>
              All six listings shown in Demo Mode are clearly labelled sample
              records for testing map discovery, filters, shortlisting, and the
              contact workflow. They do not represent verified properties or
              live vacancies.
            </p>
            <p className="text-xs text-slate-500">
              When Supabase is configured, PalamNest switches to live data with
              Row Level Security, owner submissions, two-way inquiries, and
              admin moderation—without silently falling back to sample records.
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
    </ModalShell>
  );
}
