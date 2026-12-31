import { useState, type FormEvent } from 'react';
import { CheckCircle2, ShieldCheck, User, X } from 'lucide-react';
import type { UserProfile } from '../types/property';
import { updateUserProfile } from '../services/authService';
import { ModalShell } from './ModalShell';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onProfileUpdated: (updates: { fullName: string; phone: string | null }) => void;
}

function ProfileModalInner({
  profile,
  onClose,
  onProfileUpdated,
}: {
  profile: UserProfile;
  onClose: () => void;
  onProfileUpdated: (updates: { fullName: string; phone: string | null }) => void;
}) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      const updated = await updateUserProfile(profile.id, {
        fullName,
        phone: phone.trim() || null,
      });
      onProfileUpdated(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="profile-modal-title"
      maxWidthClass="max-w-md"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <h2
            id="profile-modal-title"
            className="font-display text-lg font-bold text-[#0F2942]"
          >
            Account Profile
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile dialog"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-[#0F2942]">
            <ShieldCheck
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            Private contact settings
          </div>
          <p className="mt-1">
            Your phone number is stored privately and never shown on public
            listings. Owners can optionally choose to share it when replying to
            an inquiry.
          </p>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-700">
            Email &amp; role
          </span>
          <p className="mt-1 text-xs text-slate-600">
            {profile.email ?? 'Unknown email'} ·{' '}
            <span className="font-semibold capitalize text-emerald-700">
              {profile.profileVerified ? profile.accountType : 'unverified'}
            </span>
          </p>
        </div>

        <div>
          <label
            htmlFor="profile-full-name"
            className="block text-xs font-semibold text-slate-700"
          >
            Full name
          </label>
          <input
            id="profile-full-name"
            type="text"
            required
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
          />
        </div>

        <div>
          <label
            htmlFor="profile-phone"
            className="block text-xs font-semibold text-slate-700"
          >
            Private phone number (optional)
          </label>
          <input
            id="profile-phone"
            type="tel"
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +91 98XXXXXXXX"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono-tabular text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
          />
        </div>

        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>Profile updated successfully.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ProfileModal(props: ProfileModalProps) {
  if (!props.isOpen || !props.profile) return null;
  return (
    <ProfileModalInner
      key={props.profile.id}
      profile={props.profile}
      onClose={props.onClose}
      onProfileUpdated={props.onProfileUpdated}
    />
  );
}
