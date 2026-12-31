import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Plus } from 'lucide-react';
import type {
  OwnerPropertyInput,
  OwnerPropertyRecord,
  UserProfile,
} from '../types/property';
import { LOCALITY_PRESETS } from '../data/palamConstants';
import {
  createOwnerProperty,
  deleteOwnerProperty,
  deletePropertyImageByUrl,
  fetchOwnerProperties,
  toggleOwnerPropertyAvailability,
  updateOwnerProperty,
} from '../services/propertyRepository';
import { OwnerListingForm, type OwnerFormState } from './OwnerListingForm';
import { OwnerPropertyList } from './OwnerPropertyList';

interface OwnerDashboardProps {
  profile: UserProfile;
  onBackToMap: () => void;
  onListingsMutated: () => void;
}

const DEFAULT_LOCALITY = LOCALITY_PRESETS[0];

function createInitialFormState(): OwnerFormState {
  return {
    propertyId: crypto.randomUUID(),
    editingId: null,
    wasPublished: false,
    title: '',
    locality: DEFAULT_LOCALITY.name,
    landmarkHint: '',
    monthlyRent: '14000',
    securityDeposit: '14000',
    bhk: '2 BHK',
    propertyType: 'Builder Floor',
    furnishing: 'Semi-Furnished',
    floorLabel: '2nd Floor',
    areaSqFt: '750',
    preferredTenants: 'Families or working professionals',
    amenities: ['Balcony', 'Two-wheeler parking'],
    customAmenity: '',
    description: '',
    approxLat: String(DEFAULT_LOCALITY.lat),
    approxLng: String(DEFAULT_LOCALITY.lng),
    available: true,
    imageUrls: [],
  };
}

function formStateFromRecord(item: OwnerPropertyRecord): OwnerFormState {
  return {
    propertyId: item.id,
    editingId: item.id,
    wasPublished: item.approvalStatus === 'approved',
    title: item.title,
    locality: item.locality,
    landmarkHint: item.landmarkHint,
    monthlyRent: String(item.monthlyRent),
    securityDeposit: String(item.securityDeposit),
    bhk: item.bhk,
    propertyType: item.propertyType,
    furnishing: item.furnishing,
    floorLabel: item.floorLabel,
    areaSqFt: item.areaSqFt !== null ? String(item.areaSqFt) : '',
    preferredTenants: item.preferredTenants,
    amenities: item.amenities,
    customAmenity: '',
    description: item.description,
    approxLat: String(item.approxLat),
    approxLng: String(item.approxLng),
    available: item.available,
    imageUrls: item.images
      .map((img) => img.url)
      .filter((u) => u.startsWith('http')),
  };
}

export function OwnerDashboard({
  profile,
  onBackToMap,
  onListingsMutated,
}: OwnerDashboardProps) {
  const [properties, setProperties] = useState<OwnerPropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [formState, setFormState] = useState<OwnerFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadOwnerListings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchOwnerProperties(profile.id);
      setProperties(rows);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load your properties.',
      );
    } finally {
      setLoading(false);
    }
  }, [profile.id]);

  useEffect(() => {
    void loadOwnerListings();
  }, [loadOwnerListings]);

  const cleanupStorageUrls = async (propertyId: string, urls: string[]) => {
    await Promise.allSettled(
      urls.map((url) => deletePropertyImageByUrl(profile.id, propertyId, url)),
    );
  };

  const handleOpenNewForm = () => {
    setFormState(createInitialFormState());
    setFeedbackError(null);
    setFeedbackSuccess(null);
  };

  const handleEditProperty = (item: OwnerPropertyRecord) => {
    setFormState(formStateFromRecord(item));
    setFeedbackError(null);
    setFeedbackSuccess(null);
  };

  const handleCancelForm = (newlyUploadedUrls: string[]) => {
    if (formState && newlyUploadedUrls.length > 0) {
      // Remove orphaned uploads when user cancels without saving
      void cleanupStorageUrls(formState.propertyId, newlyUploadedUrls);
    }
    setFormState(null);
    setFeedbackError(null);
  };

  const handleSaveForm = async (
    payload: OwnerPropertyInput,
    options: { removedUrls: string[]; unusedNewUrls: string[] },
  ) => {
    if (!formState) return;
    setSaving(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      if (formState.editingId) {
        const updated = await updateOwnerProperty(
          profile.id,
          formState.editingId,
          payload,
        );
        setFeedbackSuccess(
          updated.approvalStatus === 'pending' && formState.wasPublished
            ? 'Property updated and returned to Pending for admin re-review.'
            : 'Property details updated.',
        );
      } else {
        await createOwnerProperty(profile.id, payload);
        setFeedbackSuccess(
          'Property submitted with Pending status. It will appear on the public Palam map once approved by an admin.',
        );
      }

      // Clean up staged removals and discarded uploads ONLY after DB save succeeds
      const toDelete = [...options.removedUrls, ...options.unusedNewUrls];
      if (toDelete.length > 0) {
        void cleanupStorageUrls(formState.propertyId, toDelete);
      }

      setFormState(null);
      await loadOwnerListings();
      onListingsMutated();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Could not save property.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item: OwnerPropertyRecord) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await toggleOwnerPropertyAvailability(
        profile.id,
        item.id,
        !item.available,
      );
      await loadOwnerListings();
      onListingsMutated();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Could not update availability.',
      );
    }
  };

  const handleDelete = async (item: OwnerPropertyRecord) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await deleteOwnerProperty(profile.id, item.id);
      setConfirmDeleteId(null);
      setFeedbackSuccess('Property deleted.');
      await loadOwnerListings();
      onListingsMutated();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Could not delete property.',
      );
    }
  };

  if (
    !profile.profileVerified ||
    (profile.accountType !== 'owner' && profile.accountType !== 'admin')
  ) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h1 className="font-display text-xl font-bold text-[#0F2942]">
            Owner access required
          </h1>
          <p className="text-sm text-slate-600">
            {!profile.profileVerified ? (
              <>
                Your account profile could not be verified from the database, so
                owner permissions remain locked. Please refresh or sign in
                again.
              </>
            ) : (
              <>
                Your account is registered as{' '}
                <strong>{profile.accountType}</strong>. Only property owner
                accounts can submit and manage rental listings.
              </>
            )}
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

  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 overflow-y-auto px-4 py-6 sm:px-6">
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
          <h1 className="mt-1.5 font-display text-2xl font-bold text-[#0F2942]">
            Owner Property Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Manage your Palam rentals. New submissions and content edits start
            as <strong>Pending</strong> until approved by an admin.
          </p>
        </div>

        {!formState && (
          <button
            type="button"
            onClick={handleOpenNewForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173B5E] cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Property
          </button>
        )}
      </div>

      {feedbackSuccess && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {feedbackError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{feedbackError}</span>
        </div>
      )}

      {formState ? (
        <OwnerListingForm
          key={formState.propertyId}
          ownerId={profile.id}
          initialState={formState}
          saving={saving}
          onCancel={handleCancelForm}
          onSave={handleSaveForm}
          onError={setFeedbackError}
        />
      ) : (
        <OwnerPropertyList
          properties={properties}
          loading={loading}
          loadError={loadError}
          confirmDeleteId={confirmDeleteId}
          onRetry={() => void loadOwnerListings()}
          onAddNew={handleOpenNewForm}
          onToggleAvailability={(item) => void handleToggleAvailability(item)}
          onEdit={handleEditProperty}
          onConfirmDeleteChange={setConfirmDeleteId}
          onDelete={(item) => void handleDelete(item)}
        />
      )}
    </main>
  );
}

export default OwnerDashboard;
