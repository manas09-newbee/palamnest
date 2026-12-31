import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  Flag,
  Home,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  ApprovalStatus,
  DatabasePropertyStatus,
  ListingReportRecord,
  ListingReportStatus,
  OwnerPropertyRecord,
  UserProfile,
} from '../types/property';
import {
  adminModerateProperty,
  adminResolveReport,
  fetchAdminProperties,
  fetchAdminReports,
} from '../services/propertyRepository';
import { formatInr } from '../utils/distance';

interface AdminDashboardProps {
  profile: UserProfile;
  onBackToMap: () => void;
  onListingsMutated: () => void;
}

type AdminTab = 'listings' | 'reports';
type ListingStatusFilter = 'all' | ApprovalStatus;

export function AdminDashboard({
  profile,
  onBackToMap,
  onListingsMutated,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('listings');
  const [statusFilter, setStatusFilter] =
    useState<ListingStatusFilter>('pending');

  const [properties, setProperties] = useState<OwnerPropertyRecord[]>([]);
  const [reports, setReports] = useState<ListingReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [propsData, reportsData] = await Promise.all([
        fetchAdminProperties(),
        fetchAdminReports(),
      ]);
      setProperties(propsData);
      setReports(reportsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load moderation data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile.profileVerified && profile.accountType === 'admin') {
      void loadAll();
    }
  }, [profile.profileVerified, profile.accountType, loadAll]);

  if (!profile.profileVerified || profile.accountType !== 'admin') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h1 className="font-display text-xl font-bold text-[#0F2942]">
            Admin access required
          </h1>
          <p className="text-sm text-slate-600">
            Moderation tools are restricted to verified administrator accounts.
          </p>
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Palam map
          </button>
        </div>
      </main>
    );
  }

  const handleModerate = async (
    item: OwnerPropertyRecord,
    nextStatus: DatabasePropertyStatus,
  ) => {
    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const note = notesById[item.id] ?? item.moderationNote ?? '';
      await adminModerateProperty(item.id, nextStatus, note);
      setFeedback(`Updated "${item.title}" to ${nextStatus}.`);
      await loadAll();
      onListingsMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveReport = async (
    report: ListingReportRecord,
    nextStatus: ListingReportStatus,
  ) => {
    setBusyId(report.id);
    setError(null);
    setFeedback(null);
    try {
      await adminResolveReport(report.id, nextStatus);
      setFeedback(`Marked report as ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Report update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const visibleProperties =
    statusFilter === 'all'
      ? properties
      : properties.filter((item) => item.approvalStatus === statusFilter);
  const pendingCount = properties.filter(
    (item) => item.approvalStatus === 'pending',
  ).length;
  const openReportCount = reports.filter((r) => r.status === 'open').length;

  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 overflow-y-auto px-4 py-6 sm:px-6 space-y-5">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] hover:underline underline-offset-4 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Palam Discovery Map
          </button>
          <h1 className="mt-1.5 flex items-center gap-2 font-display text-2xl font-bold text-[#0F2942]">
            <ShieldCheck className="h-6 w-6 text-emerald-700" aria-hidden="true" />
            Admin Moderation Queue
          </h1>
          <p className="text-sm text-slate-600">
            Review submitted properties and resolve renter reports. All actions
            are enforced server-side via admin RPCs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh queue
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('listings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'listings'
              ? 'bg-[#0F2942] text-white'
              : 'border border-slate-300 bg-white text-[#0F2942]'
          }`}
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Listings ({pendingCount} pending)
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer ${
            tab === 'reports'
              ? 'bg-[#0F2942] text-white'
              : 'border border-slate-300 bg-white text-[#0F2942]'
          }`}
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          Reports ({openReportCount} open)
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : tab === 'listings' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 max-w-xl">
            {(
              ['pending', 'approved', 'rejected', 'archived', 'all'] as ListingStatusFilter[]
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                {status === 'approved' ? 'Published' : status}
              </button>
            ))}
          </div>

          {visibleProperties.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No listings match this moderation status.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleProperties.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {item.images[0] ? (
                          <img
                            src={item.images[0].url}
                            alt={item.images[0].alt}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Home className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold uppercase text-slate-500">
                            {item.approvalStatus === 'approved'
                              ? 'published'
                              : item.approvalStatus}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-slate-500">
                            {item.approxLat.toFixed(4)}, {item.approxLng.toFixed(4)}
                          </span>
                        </div>
                        <h2 className="font-display text-base font-semibold text-[#0F2942]">
                          {item.title}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {item.locality} ({item.landmarkHint}) · {item.bhk} ·{' '}
                          {item.propertyType} ·{' '}
                          <span className="font-mono-tabular font-semibold text-[#0F2942]">
                            {formatInr(item.monthlyRent)}/mo
                          </span>
                        </p>
                        {item.description && (
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={notesById[item.id] ?? item.moderationNote ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional moderation note (shown to owner if rejected)"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F2942]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleModerate(item, 'published')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Publish
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleModerate(item, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleModerate(item, 'archived')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        Archive
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No listing reports submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article
              key={report.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#0F2942]">
                    {report.listingTitle}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold capitalize text-slate-700">
                    {report.status}
                  </span>
                </div>
                <p className="text-slate-600">
                  Reason: <strong>{report.reason.replace(/_/g, ' ')}</strong> ·{' '}
                  {report.createdAt.slice(0, 10)}
                </p>
                {report.details && (
                  <p className="text-slate-700">{report.details}</p>
                )}
              </div>

              {report.status === 'open' && (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => void handleResolveReport(report, 'reviewed')}
                    className="rounded-lg bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    Mark Reviewed
                  </button>
                  <button
                    type="button"
                    disabled={busyId === report.id}
                    onClick={() => void handleResolveReport(report, 'dismissed')}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default AdminDashboard;
