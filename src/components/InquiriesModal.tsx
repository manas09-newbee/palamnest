import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Inbox,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  ContactRequestPayload,
  ContactRequestRecord,
  ContactRequestStatus,
  UserProfile,
} from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';
import {
  fetchMyContactRequests,
  respondToContactRequest,
} from '../services/propertyRepository';
import { ModalShell } from './ModalShell';

interface InquiriesModalProps {
  isOpen: boolean;
  mode: DataSourceMode;
  profile: UserProfile | null;
  demoRequests: ContactRequestPayload[];
  onClose: () => void;
}

type StatusFilter = 'all' | ContactRequestStatus;

function statusBadge(status: ContactRequestStatus): {
  label: string;
  className: string;
} {
  if (status === 'responded') {
    return {
      label: 'Responded',
      className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    };
  }
  if (status === 'closed') {
    return {
      label: 'Closed',
      className: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  }
  return {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  };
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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sharePhone, setSharePhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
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
  }, [mode, profile]);

  useEffect(() => {
    if (isOpen && mode === 'supabase' && profile) {
      void loadInquiries();
    } else if (!isOpen) {
      setReplyingId(null);
      setReplyError(null);
    }
  }, [isOpen, mode, profile, loadInquiries]);

  if (!isOpen) return null;

  const filteredRecords =
    statusFilter === 'all'
      ? records
      : records.filter((item) => item.status === statusFilter);

  const startReply = (item: ContactRequestRecord) => {
    setReplyingId(item.id);
    setReplyText(item.ownerReply || '');
    setSharePhone(Boolean(item.ownerSharedPhone || profile?.phone));
    setPhoneInput(item.ownerSharedPhone ?? profile?.phone ?? '');
    setReplyError(null);
  };

  const handleSubmitReply = async (
    item: ContactRequestRecord,
    nextStatus: 'responded' | 'closed',
  ) => {
    setReplyError(null);
    setSavingReply(true);
    try {
      const finalReply =
        nextStatus === 'responded'
          ? replyText.trim()
          : replyText.trim() || item.ownerReply;

      if (nextStatus === 'responded' && !finalReply) {
        throw new Error('Please write a brief reply before sending.');
      }

      await respondToContactRequest({
        requestId: item.id,
        status: nextStatus,
        ownerReply: finalReply,
        ownerSharedPhone: sharePhone ? phoneInput.trim() || null : null,
      });

      setReplyingId(null);
      await loadInquiries();
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : 'Could not send response.',
      );
    } finally {
      setSavingReply(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="inquiries-modal-title"
      maxWidthClass="max-w-2xl"
    >
      <div className="flex max-h-[88vh] w-full flex-col">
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
                : 'Your submitted property contact requests and owner replies.'}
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
              Private two-way workflow
            </div>
            <p className="mt-1">
              Row Level Security restricts each request strictly to the renter
              and property owner. Phone numbers are only visible when an owner
              chooses to share one in a reply.
            </p>
          </div>

          {mode === 'supabase' && records.length > 0 && (
            <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
              {(['all', 'pending', 'responded', 'closed'] as StatusFilter[]).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-white text-[#0F2942] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F2942]'
                    }`}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>
          )}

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
                  className="h-24 animate-pulse rounded-xl bg-slate-100"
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
          ) : filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Inbox className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#0F2942]">
                {records.length === 0
                  ? 'No contact requests yet'
                  : `No ${statusFilter} inquiries`}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {profile?.accountType === 'owner'
                  ? 'Enquiries from interested renters will appear here.'
                  : 'Contact requests you send from property details will appear here.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
              {filteredRecords.map((item) => {
                const isIncoming = profile?.id === item.ownerId;
                const badge = statusBadge(item.status);
                const isEditingReply = replyingId === item.id;

                return (
                  <li key={item.id} className="p-4 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0F2942]">
                        {item.listingTitle}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-500">
                          {isIncoming ? 'Incoming' : 'Sent'}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-600">
                      {item.renterName} · {item.householdType} ·{' '}
                      {item.moveInWindow} ·{' '}
                      <span className="tabular-nums">
                        {item.createdAt.slice(0, 10)}
                      </span>
                    </p>

                    <p className="rounded-lg bg-slate-50 p-2.5 text-slate-700 leading-relaxed">
                      {item.message}
                    </p>

                    {item.ownerReply && !isEditingReply && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-emerald-700"
                            aria-hidden="true"
                          />
                          Owner response
                          {item.respondedAt && (
                            <span className="font-normal text-emerald-700 tabular-nums">
                              · {item.respondedAt.slice(0, 10)}
                            </span>
                          )}
                        </div>
                        <p className="text-emerald-950 leading-relaxed">
                          {item.ownerReply}
                        </p>
                        {item.ownerSharedPhone && (
                          <a
                            href={`tel:${item.ownerSharedPhone}`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-mono-tabular font-semibold text-emerald-800 hover:bg-emerald-50"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            {item.ownerSharedPhone}
                          </a>
                        )}
                      </div>
                    )}

                    {isIncoming && !isEditingReply && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startReply(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0F2942] px-3 py-1.5 font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
                        >
                          <Send className="h-3 w-3" aria-hidden="true" />
                          {item.status === 'pending'
                            ? 'Reply / Share Phone'
                            : 'Update Reply'}
                        </button>
                        {item.status !== 'closed' && (
                          <button
                            type="button"
                            disabled={savingReply}
                            onClick={() =>
                              void handleSubmitReply(item, 'closed')
                            }
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Close Inquiry
                          </button>
                        )}
                      </div>
                    )}

                    {isIncoming && isEditingReply && (
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
                        <div>
                          <label
                            htmlFor={`reply-${item.id}`}
                            className="block font-semibold text-slate-700"
                          >
                            Your reply
                          </label>
                          <textarea
                            id={`reply-${item.id}`}
                            rows={2}
                            maxLength={1000}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Share viewing availability, house rules, or next steps..."
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="inline-flex items-center gap-2 font-medium text-[#0F2942] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sharePhone}
                              onChange={(e) => setSharePhone(e.target.checked)}
                              className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                            />
                            Opt in to share my phone number with this renter
                          </label>

                          {sharePhone && (
                            <input
                              type="tel"
                              value={phoneInput}
                              onChange={(e) => setPhoneInput(e.target.value)}
                              placeholder="e.g. +91 98XXXXXXXX"
                              maxLength={20}
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono-tabular text-xs text-[#0F2942]"
                            />
                          )}
                        </div>

                        {replyError && (
                          <p
                            role="alert"
                            className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-amber-900"
                          >
                            {replyError}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingId(null)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingReply}
                            onClick={() =>
                              void handleSubmitReply(item, 'responded')
                            }
                            className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
                          >
                            {savingReply ? 'Saving...' : 'Send Reply'}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
