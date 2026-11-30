import { useEffect, useState } from 'react';
import { Inbox, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type {
  ContactRequestPayload,
  ContactRequestRecord,
  UserProfile,
} from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';
import { fetchMyContactRequests } from '../services/propertyRepository';

interface InquiriesModalProps {
  isOpen: boolean;
  mode: DataSourceMode;
  profile: UserProfile | null;
  demoRequests: ContactRequestPayload[];
  onClose: () => void;
}

export function InquiriesModal({
  isOpen,
  mode,
  profile,
  demoRequests,
  onClose,
}: InquiriesModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<ContactRequestRecord[]>([]);

  const loadInquiries = async () => {
    if (mode !== 'supabase' || !profile) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyContactRequests();
      setRecords(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load contact requests.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && mode === 'supabase' && profile) {
      void loadInquiries();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, profile?.id]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiries-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="inquiries-modal-title"
              className="font-display text-lg font-bold text-[#0F2942]"
            >
              Contact Inquiries
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {profile?.accountType === 'owner'
                ? 'Private enquiries visible only to you and the inquiring renter.'
                : 'Your submitted property contact requests.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiries dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-[#0F2942]">
              <ShieldCheck
                className="h-4 w-4 text-emerald-700"
                aria-hidden="true"
              />
              Private contact records
            </div>
            <p className="mt-1">
              Row Level Security restricts contact requests exclusively to the
              renter who sent the request and the property owner.
            </p>
          </div>

          {mode === 'demo' ? (
            demoRequests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Inbox className="h-8 w-8 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#0F2942]">
                  No demo requests sent in this session
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Select any sample listing to test sending a contact request.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {demoRequests.map((req, idx) => (
                  <li key={`${req.listingId}-${idx}`} className="p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-semibold text-[#0F2942]">
                      <span>{req.listingTitle}</span>
                      <span className="text-slate-500">{req.submittedAt}</span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {req.renterName} · {req.householdType} · {req.moveInWindow}
                    </p>
                    <p className="mt-1.5 text-slate-700">{req.message}</p>
                  </li>
                ))}
              </ul>
            )
          ) : loading ? (
            <div className="space-y-2.5">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadInquiries()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Inbox className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#0F2942]">
                No contact requests yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {profile?.accountType === 'owner'
                  ? 'Enquiries from interested renters will appear here.'
                  : 'Contact requests you send from property details will appear here.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {records.map((item) => {
                const isIncoming = profile?.id === item.ownerId;
                return (
                  <li key={item.id} className="p-3.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0F2942]">
                        {item.listingTitle}
                      </span>
                      <span className="font-medium text-emerald-700">
                        {isIncoming ? 'Incoming inquiry' : 'Sent inquiry'}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      {item.renterName} · {item.householdType} ·{' '}
                      {item.moveInWindow} ·{' '}
                      <span className="tabular-nums">
                        {item.createdAt.slice(0, 10)}
                      </span>
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {item.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
