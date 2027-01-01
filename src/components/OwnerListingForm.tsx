import { useState, type FormEvent } from 'react';
import { LocateFixed } from 'lucide-react';
import type {
  BhkOption,
  FurnishingOption,
  OwnerPropertyInput,
  PropertyType,
} from '../types/property';
import {
  LOCALITY_PRESETS,
  PALAM_BOUNDS,
  PALAM_CENTER,
} from '../data/palamConstants';
import { CoordinatePickerMap } from './CoordinatePickerMap';
import { PropertyImageUploader } from './PropertyImageUploader';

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

export interface OwnerFormState {
  propertyId: string;
  editingId: string | null;
  wasPublished: boolean;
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
  approxLat: string;
  approxLng: string;
  available: boolean;
  imageUrls: string[];
}

interface OwnerListingFormProps {
  ownerId: string;
  initialState: OwnerFormState;
  saving: boolean;
  onCancel: (newlyUploadedUrls: string[]) => void;
  onSave: (
    payload: OwnerPropertyInput,
    options: { removedUrls: string[]; unusedNewUrls: string[] },
  ) => Promise<void>;
  onError: (msg: string | null) => void;
}

export function OwnerListingForm({
  ownerId,
  initialState,
  saving,
  onCancel,
  onSave,
  onError,
}: OwnerListingFormProps) {
  const [form, setForm] = useState<OwnerFormState>(initialState);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [newlyUploadedUrls, setNewlyUploadedUrls] = useState<string[]>([]);
  const [stagedRemovalUrls, setStagedRemovalUrls] = useState<string[]>([]);
  const [locating, setLocating] = useState(false);
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  const handlePinNearMyLocation = () => {
    setPinNotice(null);
    if (!navigator.geolocation) {
      setPinNotice(
        'Location services are not available in this browser. Click or drag the pin on the map instead.',
      );
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        // Round to 3 decimals (~100m grid) to preserve residential privacy (ADR-005)
        const roundedLat = Number(position.coords.latitude.toFixed(3));
        const roundedLng = Number(position.coords.longitude.toFixed(3));

        if (
          roundedLat < PALAM_BOUNDS.minLat ||
          roundedLat > PALAM_BOUNDS.maxLat ||
          roundedLng < PALAM_BOUNDS.minLng ||
          roundedLng > PALAM_BOUNDS.maxLng
        ) {
          setPinNotice(
            'Your detected location is outside Palam. Please select a Palam zone preset or drag the pin on the map.',
          );
          return;
        }

        setForm((prev) => ({
          ...prev,
          approxLat: String(roundedLat),
          approxLng: String(roundedLng),
        }));
        setPinNotice(
          'Pin placed near your approximate area (rounded to ~100 m for privacy). Drag the pin to adjust.',
        );
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setPinNotice(
            'Location permission denied. Pick a Palam zone preset or click/drag the pin directly on the map.',
          );
        } else {
          setPinNotice(
            'Could not detect your location. Please click or drag the pin on the map.',
          );
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const parsedLat = Number(form.approxLat);
  const parsedLng = Number(form.approxLng);
  const mapLat =
    Number.isFinite(parsedLat) &&
    parsedLat >= PALAM_BOUNDS.minLat &&
    parsedLat <= PALAM_BOUNDS.maxLat
      ? parsedLat
      : PALAM_CENTER[0];
  const mapLng =
    Number.isFinite(parsedLng) &&
    parsedLng >= PALAM_BOUNDS.minLng &&
    parsedLng <= PALAM_BOUNDS.maxLng
      ? parsedLng
      : PALAM_CENTER[1];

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
    if (form.amenities.length >= 25) {
      onError('You can add at most 25 amenities per listing.');
      return;
    }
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
    onError(null);

    const title = form.title.trim();
    const locality = form.locality.trim();
    const landmarkHint = form.landmarkHint.trim();
    const rent = Number(form.monthlyRent);
    const deposit = Number(form.securityDeposit);
    const areaRaw = form.areaSqFt.trim();
    const area = areaRaw ? Number(areaRaw) : null;
    const lat = Number(form.approxLat);
    const lng = Number(form.approxLng);

    if (title.length < 5 || title.length > 140) {
      onError('Property title must be between 5 and 140 characters.');
      return;
    }
    if (!locality || !landmarkHint) {
      onError('Please fill in locality and approximate landmark hint.');
      return;
    }
    if (!Number.isInteger(rent) || rent <= 0) {
      onError('Monthly rent must be a positive whole number (INR).');
      return;
    }
    if (!Number.isInteger(deposit) || deposit < 0) {
      onError('Security deposit must be zero or a positive whole number (INR).');
      return;
    }
    if (area !== null && (!Number.isInteger(area) || area <= 0)) {
      onError('Area (sq ft) must be a positive whole number or left blank.');
      return;
    }
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < PALAM_BOUNDS.minLat ||
      lat > PALAM_BOUNDS.maxLat ||
      lng < PALAM_BOUNDS.minLng ||
      lng > PALAM_BOUNDS.maxLng
    ) {
      onError(
        `Coordinates must fall within the Palam area (Lat ${PALAM_BOUNDS.minLat}–${PALAM_BOUNDS.maxLat}, Lng ${PALAM_BOUNDS.minLng}–${PALAM_BOUNDS.maxLng}).`,
      );
      return;
    }

    const payload: OwnerPropertyInput = {
      id: form.propertyId,
      title,
      locality,
      landmarkHint,
      monthlyRent: rent,
      securityDeposit: deposit,
      bhk: form.bhk,
      propertyType: form.propertyType,
      furnishing: form.furnishing,
      floorLabel: form.floorLabel,
      areaSqFt: area,
      preferredTenants: form.preferredTenants,
      amenities: form.amenities,
      description: form.description,
      approxLat: Number(lat.toFixed(5)),
      approxLng: Number(lng.toFixed(5)),
      available: form.available,
      imageUrls: form.imageUrls,
    };

    const currentUrlSet = new Set(form.imageUrls);
    const removedUrls = stagedRemovalUrls.filter(
      (url) => !currentUrlSet.has(url) && !newlyUploadedUrls.includes(url),
    );
    const unusedNewUrls = newlyUploadedUrls.filter(
      (url) => !currentUrlSet.has(url),
    );

    await onSave(payload, { removedUrls, unusedNewUrls });
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F2942]">
            {form.editingId ? 'Edit Property Listing' : 'Submit New Property'}
          </h2>
          {form.wasPublished && (
            <p className="mt-0.5 text-xs text-amber-800">
              Note: Saving content edits returns a published listing to{' '}
              <strong>Pending</strong> for admin re-review. To mark it
              available/occupied without review, use the quick toggle on the
              list.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onCancel(newlyUploadedUrls)}
          className="text-xs font-semibold text-slate-600 hover:text-[#0F2942] cursor-pointer"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="owner-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Property title *
            </label>
            <span className="font-mono-tabular text-[11px] text-slate-400">
              {form.title.length}/140
            </span>
          </div>
          <input
            id="owner-title"
            type="text"
            required
            minLength={5}
            maxLength={140}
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
                approxLat: preset ? String(preset.lat) : prev.approxLat,
                approxLng: preset ? String(preset.lng) : prev.approxLng,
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
            step={1}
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
            step={1}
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
            Area (sq ft, optional)
          </label>
          <input
            id="owner-area"
            type="number"
            min={100}
            step={1}
            value={form.areaSqFt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, areaSqFt: e.target.value }))
            }
            placeholder="e.g. 750"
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
          Amenities ({form.amenities.length}/25)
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Pin approximate property zone on map (click or drag pin)
            </span>
            <p className="mt-0.5 text-xs text-slate-500">
              Place the pin near your street/sector rather than directly on your
              exact house. Public map pins are rounded &amp; slightly offset for
              privacy.
            </p>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handlePinNearMyLocation}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-60 cursor-pointer"
          >
            <LocateFixed className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            {locating ? 'Locating...' : 'Pin near my location'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {LOCALITY_PRESETS.map((preset) => {
            const isSelected = form.locality === preset.name;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setPinNotice(null);
                  setForm((prev) => ({
                    ...prev,
                    locality: preset.name,
                    approxLat: String(preset.lat),
                    approxLng: String(preset.lng),
                  }));
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#0F2942] bg-[#0F2942] text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        {pinNotice && (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950"
          >
            {pinNotice}
          </p>
        )}

        <CoordinatePickerMap
          lat={mapLat}
          lng={mapLng}
          onChange={(lat, lng) =>
            setForm((prev) => ({
              ...prev,
              approxLat: String(lat),
              approxLng: String(lng),
            }))
          }
          onOutOfBounds={(msg) => setPinNotice(msg || null)}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="owner-lat"
              className="block text-xs font-semibold text-slate-700"
            >
              Approximate Latitude ({PALAM_BOUNDS.minLat}–{PALAM_BOUNDS.maxLat})
            </label>
            <input
              id="owner-lat"
              type="text"
              inputMode="decimal"
              required
              value={form.approxLat}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, approxLat: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono-tabular text-[#0F2942]"
            />
          </div>
          <div>
            <label
              htmlFor="owner-lng"
              className="block text-xs font-semibold text-slate-700"
            >
              Approximate Longitude ({PALAM_BOUNDS.minLng}–{PALAM_BOUNDS.maxLng})
            </label>
            <input
              id="owner-lng"
              type="text"
              inputMode="decimal"
              required
              value={form.approxLng}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, approxLng: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono-tabular text-[#0F2942]"
            />
          </div>
        </div>
      </div>

      <PropertyImageUploader
        ownerId={ownerId}
        propertyId={form.propertyId}
        imageUrls={form.imageUrls}
        uploading={uploadingImages}
        onUploadingChange={setUploadingImages}
        onChange={(nextUrls) =>
          setForm((prev) => ({ ...prev, imageUrls: nextUrls }))
        }
        onTrackNewUpload={(url) =>
          setNewlyUploadedUrls((prev) => [...prev, url])
        }
        onStageRemoval={(url) =>
          setStagedRemovalUrls((prev) => [...prev, url])
        }
        onError={onError}
      />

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
            onClick={() => onCancel(newlyUploadedUrls)}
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
  );
}
