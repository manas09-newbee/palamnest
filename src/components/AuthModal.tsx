import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  UserRound,
  X,
} from 'lucide-react';
import type { PublicSignupAccountType, UserProfile } from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';
import {
  loadUserProfile,
  resendConfirmationEmail,
  sendPasswordResetEmail,
  signInUser,
  signOutUser,
  signUpUser,
} from '../services/authService';
import { ModalShell } from './ModalShell';

interface AuthModalProps {
  isOpen: boolean;
  mode: DataSourceMode;
  initialPortal?: PublicSignupAccountType;
  initialMode?: 'login' | 'register';
  contextMessage?: string | null;
  onClose: () => void;
  onAuthSuccess: (
    verifiedProfile: UserProfile,
    portal: PublicSignupAccountType,
  ) => void;
}

type AuthFormMode = 'login' | 'register' | 'forgot';

function AuthModalInner({
  mode: dataMode,
  initialPortal = 'renter',
  initialMode = 'login',
  contextMessage = null,
  onClose,
  onAuthSuccess,
}: Omit<AuthModalProps, 'isOpen'>) {
  const [portal, setPortal] = useState<PublicSignupAccountType>(initialPortal);
  const [formMode, setFormMode] = useState<AuthFormMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mismatchTargetPortal, setMismatchTargetPortal] =
    useState<PublicSignupAccountType | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null,
  );

  const isOwnerPortal = portal === 'owner';
  const isDemoMode = dataMode === 'demo';

  const switchPortal = (nextPortal: PublicSignupAccountType) => {
    setPortal(nextPortal);
    setError(null);
    setNotice(null);
    setMismatchTargetPortal(null);
  };

  const titleText =
    formMode === 'forgot'
      ? isOwnerPortal
        ? 'Reset Owner Password'
        : 'Reset Renter Password'
      : formMode === 'register'
        ? isOwnerPortal
          ? 'Register as Property Owner'
          : 'Create Renter Account'
        : isOwnerPortal
          ? 'Property Owner Sign In'
          : 'Renter Sign In';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || isDemoMode) return;

    setError(null);
    setNotice(null);
    setMismatchTargetPortal(null);
    setLoading(true);

    try {
      if (formMode === 'forgot') {
        await sendPasswordResetEmail(email);
        setNotice(
          `If an account exists for ${email.trim()}, we sent a password reset link.`,
        );
      } else if (formMode === 'login') {
        const session = await signInUser(email, password);
        const verifiedProfile = await loadUserProfile(session.user);

        // Enforce strict portal segregation for verified non-admin accounts
        if (verifiedProfile.profileVerified) {
          if (
            portal === 'owner' &&
            verifiedProfile.accountType === 'renter'
          ) {
            await signOutUser();
            setMismatchTargetPortal('renter');
            throw new Error(
              'This email is registered as a Renter account. Please sign in through the Renter portal.',
            );
          }
          if (
            portal === 'renter' &&
            verifiedProfile.accountType === 'owner'
          ) {
            await signOutUser();
            setMismatchTargetPortal('owner');
            throw new Error(
              'This email is registered as a Property Owner account. Please sign in through the Property Owner portal.',
            );
          }
        }

        onAuthSuccess(verifiedProfile, portal);
        onClose();
      } else {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }

        const result = await signUpUser({
          fullName,
          email,
          password,
          accountType: portal,
        });

        if (result.needsEmailConfirmation) {
          setConfirmationEmail(email.trim());
        } else if (result.user) {
          const verifiedProfile = await loadUserProfile(result.user);
          onAuthSuccess(verifiedProfile, portal);
          onClose();
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    const targetEmail = confirmationEmail ?? email.trim();
    if (!targetEmail || loading || isDemoMode) return;
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await resendConfirmationEmail(targetEmail);
      setNotice(`Confirmation email resent to ${targetEmail}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not resend confirmation email.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      ariaLabelledBy="auth-modal-title"
      maxWidthClass="max-w-md"
    >
      <div
        className={`flex items-center justify-between border-b px-5 py-4 rounded-t-2xl ${
          isOwnerPortal
            ? 'border-emerald-200 bg-emerald-50/70'
            : 'border-slate-200 bg-slate-50/80'
        }`}
      >
        <div className="flex items-center gap-2">
          {isOwnerPortal ? (
            <Building2
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
          ) : (
            <UserRound className="h-4 w-4 text-[#0F2942]" aria-hidden="true" />
          )}
          <h2
            id="auth-modal-title"
            className="font-display text-lg font-bold text-[#0F2942]"
          >
            {titleText}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#0F2942] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {confirmationEmail ? (
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F2942]">
                Confirm your email address
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                We sent a confirmation link to{' '}
                <strong className="text-[#0F2942]">{confirmationEmail}</strong>.
                Verify your email before signing in through the{' '}
                <strong>{isOwnerPortal ? 'Property Owner' : 'Renter'}</strong>{' '}
                portal.
              </p>
            </div>
          </div>

          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {notice}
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleResendConfirmation()}
              className="text-xs font-semibold text-[#0F2942] underline underline-offset-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Sending...' : 'Resend confirmation email'}
            </button>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmationEmail(null);
                  setNotice(null);
                  setError(null);
                  setFormMode('login');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
              >
                Go to Sign In
              </button>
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
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Segregated Portal Role Switcher (shown for both Sign In & Create Account) */}
          <div
            role="group"
            aria-label="Select account portal"
            className="grid grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              aria-pressed={portal === 'renter'}
              onClick={() => switchPortal('renter')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                portal === 'renter'
                  ? 'border-[#0F2942] bg-[#0F2942]/5 text-[#0F2942] ring-1 ring-[#0F2942]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Renter
              </span>
              <span className="text-[11px] leading-snug text-slate-500">
                Save homes &amp; contact owners
              </span>
            </button>

            <button
              type="button"
              aria-pressed={portal === 'owner'}
              onClick={() => switchPortal('owner')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                portal === 'owner'
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <Building2
                  className="h-3.5 w-3.5 text-emerald-700"
                  aria-hidden="true"
                />
                Property Owner
              </span>
              <span className="text-[11px] leading-snug text-slate-500">
                Pin flats &amp; manage listings
              </span>
            </button>
          </div>

          {isDemoMode && (
            <div
              role="note"
              className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>
                <strong>Demo Mode:</strong> Live{' '}
                {isOwnerPortal ? 'Property Owner' : 'Renter'} authentication is
                unavailable until Supabase environment variables are configured.
                No fake login is performed.
              </span>
            </div>
          )}

          {contextMessage && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              {contextMessage}
            </div>
          )}

          {formMode !== 'forgot' && (
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setFormMode('login');
                  setError(null);
                  setNotice(null);
                  setMismatchTargetPortal(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  formMode === 'login'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormMode('register');
                  setError(null);
                  setNotice(null);
                  setMismatchTargetPortal(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  formMode === 'register'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                {isOwnerPortal ? 'Register as Owner' : 'Create Account'}
              </button>
            </div>
          )}

          {formMode === 'register' && (
            <div>
              <label
                htmlFor="auth-full-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Full name
              </label>
              <input
                id="auth-full-name"
                type="text"
                required
                disabled={isDemoMode}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={
                  isOwnerPortal ? 'e.g. Rajesh Kumar' : 'e.g. Priya Sharma'
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] disabled:bg-slate-50 focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              disabled={isDemoMode}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] disabled:bg-slate-50 focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          {formMode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                {formMode === 'login' && (
                  <button
                    type="button"
                    disabled={isDemoMode}
                    onClick={() => {
                      setFormMode('forgot');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-[11px] font-semibold text-[#0F2942] hover:underline underline-offset-2 disabled:opacity-50 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={isDemoMode}
                  minLength={6}
                  autoComplete={
                    formMode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm text-[#0F2942] disabled:bg-slate-50 focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-[#0F2942] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              <p>{error}</p>
              {mismatchTargetPortal && (
                <button
                  type="button"
                  onClick={() => switchPortal(mismatchTargetPortal)}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F2942] hover:bg-amber-100 cursor-pointer"
                >
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Switch to{' '}
                  {mismatchTargetPortal === 'owner'
                    ? 'Property Owner Login'
                    : 'Renter Login'}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-1">
            {formMode === 'forgot' ? (
              <button
                type="button"
                onClick={() => {
                  setFormMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="text-xs font-semibold text-[#0F2942] underline underline-offset-2 cursor-pointer"
              >
                Back to Sign In
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                {isOwnerPortal
                  ? 'Owners submit & pin flats on the map'
                  : 'Admins may use either portal'}
              </span>
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || isDemoMode}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                  isOwnerPortal
                    ? 'bg-emerald-700 hover:bg-emerald-600'
                    : 'bg-[#0F2942] hover:bg-[#173B5E]'
                }`}
              >
                {loading
                  ? 'Please wait...'
                  : formMode === 'login'
                    ? isOwnerPortal
                      ? 'Owner Sign In'
                      : 'Renter Sign In'
                    : formMode === 'register'
                      ? isOwnerPortal
                        ? 'Create Owner'
                        : 'Create Renter'
                      : 'Send Reset Link'}
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

export function AuthModal(props: AuthModalProps) {
  if (!props.isOpen) return null;
  return (
    <AuthModalInner
      key={`${props.initialPortal ?? 'renter'}-${props.initialMode ?? 'login'}`}
      mode={props.mode}
      initialPortal={props.initialPortal}
      initialMode={props.initialMode}
      contextMessage={props.contextMessage}
      onClose={props.onClose}
      onAuthSuccess={props.onAuthSuccess}
    />
  );
}
