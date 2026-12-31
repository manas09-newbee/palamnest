import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Home,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  BhkOption,
  FurnishingOption,
  OwnerPropertyInput,
  OwnerPropertyRecord,
  PropertyType,
  UserProfile,
} from '../types/property';
import { PALAM_CENTER } from '../data/palamData';
import { formatInr } from '../utils/distance';
import {
  createOwnerProperty,
  deleteOwnerProperty,
  deletePropertyImageByUrl,
  fetchOwnerProperties,
  toggleOwnerPropertyAvailability,
  updateOwnerProperty,
  uploadPropertyImages,
  validatePropertyImageFile,
} from '../services/propertyRepository';
import { CoordinatePickerMap } from './CoordinatePickerMap';

interface OwnerDashboardProps {
  profile: UserProfile;
  onBackToMap: () => void;
  onListingsMutated: () => void;
}

const LOCALITY_PRESETS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Raj Nagar Part II', lat: 28.5878, lng: 77.0819 },
  { name: 'Raj Nagar Part I', lat: 28.5924, lng: 77.0861 },
  { name: 'Sadh Nagar', lat: 28.5887, lng: 77.0892 },
  { name: 'Mahavir Enclave Part I', lat: 28.5978, lng: 77.0828 },
  { name: 'Manglapuri', lat: 28.5951, lng: 77.0772 },
  { name: 'Palam Colony', lat: 28.5852, lng: 77.0858 },
];

const SUGGESTED_AMENITIES = [
  'Balcony',
  'Wardrobes',
  'Two-wheeler parking',
  'Car parking',
  'Modular kitchen',
  'Separate electricity meter',
  'RO water connection',
  'Lift access',
  'Split AC',
  'Geyser',
];

interface FormState {
  propertyId: string;
  editingId: string | null;
  title: string;
  locality: string;
  landmarkHint: string;
  monthlyRent: string;
  securityDeposit: string;
  bhk: BhkOption;
  propertyType: PropertyType;
  furnishing: FurnishingOption;
  floorLabel: string;
  areaSqFt: string;
  preferredTenants: string;
  amenities: string[];
  customAmenity: string;
  description: string;
  approxLat: number;
  approxLng: number;
  available: boolean;
  imageUrls: string[];
}

function createInitialFormState(): FormState {
  return {
    propertyId: crypto.randomUUID(),
    editingId: null,
    title: '',
    locality: 'Raj Nagar Part II',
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
    approxLat: PALAM_CENTER[0],
    approxLng: PALAM_CENTER[1],
    available: true,
    imageUrls: [],
  };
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

export function OwnerDashboard({
  profile,
  onBackToMap,
  onListingsMutated,
}: OwnerDashboardProps) {
  const [properties, setProperties] = useState<OwnerPropertyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(() => createInitialFormState());
  const [uploadingImages, setUploadingImages] = useState(false);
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

  const handleOpenNewForm = () => {
    setForm(createInitialFormState());
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setShowForm(true);
  };

  const handleEditProperty = (item: OwnerPropertyRecord) => {
    setForm({
      propertyId: item.id,
      editingId: item.id,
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
      approxLat: item.approxLat,
      approxLng: item.approxLng,
      available: item.available,
      imageUrls: item.images.map((img) => img.url).filter((u) => u.startsWith('http')),
    });
    setFeedbackError(null);
    setFeedbackSuccess(null);
    setShowForm(true);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setFeedbackError(null);

    for (const file of files) {
      const validationErr = validatePropertyImageFile(file);
      if (validationErr) {
        setFeedbackError(validationErr);
        e.target.value = '';
        return;
      }
    }

    setUploadingImages(true);
    try {
      const urls = await uploadPropertyImages(
        profile.id,
        form.propertyId,
        files,
      );
      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...urls],
      }));
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Image upload failed.',
      );
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = async (url: string) => {
    setFeedbackError(null);
    try {
      await deletePropertyImageByUrl(profile.id, form.propertyId, url);
      setForm((prev) => ({
        ...prev,
        imageUrls: prev.imageUrls.filter((item) => item !== url),
      }));
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Could not delete image.',
      );
    }
  };

  const handleToggleAmenity = (amenity: string) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleAddCustomAmenity = () => {
    const clean = form.customAmenity.trim();
    if (!clean) return;
    if (!form.amenities.includes(clean)) {
      setForm((prev) => ({
        ...prev,
        amenities: [...prev.amenities, clean],
        customAmenity: '',
      }));
    } else {
      setForm((prev) => ({ ...prev, customAmenity: '' }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || uploadingImages) return;

    setFeedbackError(null);
    setFeedbackSuccess(null);

    const rent = Number(form.monthlyRent);
    const deposit = Number(form.securityDeposit);
    const area = Number(form.areaSqFt);

    if (!form.title.trim() || !form.locality.trim() || !form.landmarkHint.trim()) {
      setFeedbackError('Please fill in title, locality, and landmark hint.');
      return;
    }
    if (!Number.isFinite(rent) || rent <= 0) {
      setFeedbackError('Monthly rent must be a positive number.');
      return;
    }
    if (!Number.isFinite(deposit) || deposit < 0) {
      setFeedbackError('Security deposit must be zero or greater.');
      return;
    }

    const payload: OwnerPropertyInput = {
      id: form.propertyId,
      title: form.title,
      locality: form.locality,
      landmarkHint: form.landmarkHint,
      monthlyRent: rent,
      securityDeposit: deposit,
      bhk: form.bhk,
      propertyType: form.propertyType,
      furnishing: form.furnishing,
      floorLabel: form.floorLabel,
      areaSqFt: Number.isFinite(area) && area > 0 ? area : 500,
      preferredTenants: form.preferredTenants,
      amenities: form.amenities,
      description: form.description,
      approxLat: form.approxLat,
      approxLng: form.approxLng,
      available: form.available,
      imageUrls: form.imageUrls,
    };

    setSaving(true);
    try {
      if (form.editingId) {
        await updateOwnerProperty(profile.id, form.editingId, payload);
        setFeedbackSuccess('Property details updated.');
      } else {
        await createOwnerProperty(profile.id, payload);
        setFeedbackSuccess(
          'Property submitted with Pending status. It will appear on the public Palam map once approved by an admin.',
        );
      }
      setShowForm(false);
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
            Manage your Palam rentals. New submissions start as{' '}
            <strong>Pending</strong> until approved by an admin.
          </p>
        </div>

        {!showForm && (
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

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-display text-lg font-bold text-[#0F2942]">
              {form.editingId ? 'Edit Property Listing' : 'Submit New Property'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-600 hover:text-[#0F2942] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="owner-title"
                className="block text-xs font-semibold text-slate-700"
              >
                Property title *
              </label>
              <input
                id="owner-title"
                type="text"
                required
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="e.g. Sunlit 2 BHK Builder Floor near Palam Metro"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
            </div>

            <div>
              <label
                htmlFor="owner-locality"
                className="block text-xs font-semibold text-slate-700"
              >
                Locality *
              </label>
              <input
                id="owner-locality"
                type="text"
                required
                list="palam-localities"
                value={form.locality}
                onChange={(e) => {
                  const value = e.target.value;
                  const preset = LOCALITY_PRESETS.find((p) => p.name === value);
                  setForm((prev) => ({
                    ...prev,
                    locality: value,
                    approxLat: preset ? preset.lat : prev.approxLat,
                    approxLng: preset ? preset.lng : prev.approxLng,
                  }));
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
              <datalist id="palam-localities">
                {LOCALITY_PRESETS.map((loc) => (
                  <option key={loc.name} value={loc.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="owner-landmark"
                className="block text-xs font-semibold text-slate-700"
              >
                Approximate landmark (no exact house number) *
              </label>
              <input
                id="owner-landmark"
                type="text"
                required
                value={form.landmarkHint}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, landmarkHint: e.target.value }))
                }
                placeholder="e.g. Near Palam Metro Gate 2"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
            </div>

            <div>
              <label
                htmlFor="owner-rent"
                className="block text-xs font-semibold text-slate-700"
              >
                Monthly rent (INR) *
              </label>
              <input
                id="owner-rent"
                type="number"
                required
                min={1000}
                step={100}
                value={form.monthlyRent}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, monthlyRent: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="owner-deposit"
                className="block text-xs font-semibold text-slate-700"
              >
                Security deposit (INR) *
              </label>
              <input
                id="owner-deposit"
                type="number"
                required
                min={0}
                step={100}
                value={form.securityDeposit}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    securityDeposit: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="owner-bhk"
                className="block text-xs font-semibold text-slate-700"
              >
                BHK
              </label>
              <select
                id="owner-bhk"
                value={form.bhk}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    bhk: e.target.value as BhkOption,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942]"
              >
                <option value="1 RK">1 RK</option>
                <option value="1 BHK">1 BHK</option>
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="owner-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Property type
              </label>
              <select
                id="owner-type"
                value={form.propertyType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    propertyType: e.target.value as PropertyType,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942]"
              >
                <option value="Builder Floor">Builder Floor</option>
                <option value="Independent Floor">Independent Floor</option>
                <option value="Apartment">Apartment</option>
                <option value="PG / Room">PG / Room</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="owner-furnishing"
                className="block text-xs font-semibold text-slate-700"
              >
                Furnishing
              </label>
              <select
                id="owner-furnishing"
                value={form.furnishing}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    furnishing: e.target.value as FurnishingOption,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2942]"
              >
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="owner-floor"
                className="block text-xs font-semibold text-slate-700"
              >
                Floor
              </label>
              <input
                id="owner-floor"
                type="text"
                required
                value={form.floorLabel}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, floorLabel: e.target.value }))
                }
                placeholder="e.g. 2nd Floor (of 4)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
            </div>

            <div>
              <label
                htmlFor="owner-area"
                className="block text-xs font-semibold text-slate-700"
              >
                Area (sq ft)
              </label>
              <input
                id="owner-area"
                type="number"
                required
                min={100}
                value={form.areaSqFt}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, areaSqFt: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="owner-tenants"
                className="block text-xs font-semibold text-slate-700"
              >
                Preferred tenants
              </label>
              <input
                id="owner-tenants"
                type="text"
                value={form.preferredTenants}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    preferredTenants: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="owner-description"
                className="block text-xs font-semibold text-slate-700"
              >
                Description
              </label>
              <textarea
                id="owner-description"
                rows={3}
                required
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Describe sunlight, ventilation, water supply, and nearby transit access without sharing your private phone number."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942]"
              />
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <span className="block text-xs font-semibold text-slate-700">
              Amenities
            </span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_AMENITIES.map((amenity) => {
                const active = form.amenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => handleToggleAmenity(amenity)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F2942] bg-[#0F2942] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {amenity}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={form.customAmenity}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, customAmenity: e.target.value }))
                }
                placeholder="Add another amenity..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F2942]"
              />
              <button
                type="button"
                onClick={handleAddCustomAmenity}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Approximate Map Coordinates */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Approximate map coordinates (click map to set general Palam zone)
              </span>
              <p className="mt-0.5 text-xs text-slate-500">
                Place the pin near your street/sector rather than directly on
                your exact house for privacy.
              </p>
            </div>

            <CoordinatePickerMap
              lat={form.approxLat}
              lng={form.approxLng}
              onChange={(lat, lng) =>
                setForm((prev) => ({
                  ...prev,
                  approxLat: lat,
                  approxLng: lng,
                }))
              }
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="owner-lat"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Approximate Latitude
                </label>
                <input
                  id="owner-lat"
                  type="number"
                  step="0.00001"
                  required
                  value={form.approxLat}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      approxLat: Number(e.target.value) || PALAM_CENTER[0],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono-tabular text-[#0F2942]"
                />
              </div>
              <div>
                <label
                  htmlFor="owner-lng"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Approximate Longitude
                </label>
                <input
                  id="owner-lng"
                  type="number"
                  step="0.00001"
                  required
                  value={form.approxLng}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      approxLng: Number(e.target.value) || PALAM_CENTER[1],
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono-tabular text-[#0F2942]"
                />
              </div>
            </div>
          </div>

          {/* Property Photographs Upload */}
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Property photographs (JPG, PNG, WebP · max 5 MB each)
              </span>
              <p className="mt-0.5 text-xs text-slate-500">
                Uploaded securely to your folder in the{' '}
                <code>property-images</code> bucket.
              </p>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-100 cursor-pointer">
              <ImagePlus className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>
                {uploadingImages ? 'Uploading photographs...' : 'Choose photographs'}
              </span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChange(e)}
                disabled={uploadingImages}
                className="sr-only"
              />
            </label>

            {form.imageUrls.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.imageUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={url}
                      alt={`Property upload ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(url)}
                      aria-label={`Remove photograph ${idx + 1}`}
                      className="absolute right-1.5 top-1.5 rounded-lg bg-white/95 p-1 text-slate-700 shadow-sm hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F2942] cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, available: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-700"
              />
              Mark property as currently available
            </label>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImages}
                className="rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? 'Saving...'
                  : form.editingId
                    ? 'Save Changes'
                    : 'Submit for Approval'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-6 space-y-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 space-y-2">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void loadOwnerListings()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : properties.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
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
                onClick={handleOpenNewForm}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Submit your first property
              </button>
            </div>
          ) : (
            properties.map((item) => {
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
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleAvailability(item)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
                    >
                      {item.available ? 'Mark Unavailable' : 'Mark Available'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditProperty(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </main>
  );
}
