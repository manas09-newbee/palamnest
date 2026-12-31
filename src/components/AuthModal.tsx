import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, Lock, X } from 'lucide-react';
import type { PublicSignupAccountType } from '../types/property';
import {
  resendConfirmationEmail,
  sendPasswordResetEmail,
  signInUser,
  signUpUser,
} from '../services/authService';
import { ModalShell } from './ModalShell';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  contextMessage?: string | null;
  onClose: () => void;
  onAuthSuccess: () => void;
}

type AuthFormMode = 'login' | 'register' | 'forgot';

function AuthModalInner({
  initialMode = 'login',
  contextMessage = null,
  onClose,
  onAuthSuccess,
}: Omit<AuthModalProps, 'isOpen'>) {
  const [mode, setMode] = useState<AuthFormMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] =
    useState<PublicSignupAccountType>('renter');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (mode === 'forgot') {
        await sendPasswordResetEmail(email);
        setNotice(
          `If an account exists for ${email.trim()}, we sent a password reset link.`,
        );
      } else if (mode === 'login') {
        await signInUser(email, password);
        onAuthSuccess();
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
          accountType,
        });

        if (result.needsEmailConfirmation) {
          setConfirmationEmail(email.trim());
        } else {
          onAuthSuccess();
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
    if (!targetEmail || loading) return;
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
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <h2
            id="auth-modal-title"
            className="font-display text-lg font-bold text-[#0F2942]"
          >
            {mode === 'login'
              ? 'Sign in to PalamNest'
              : mode === 'register'
                ? 'Create an account'
                : 'Reset your password'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] cursor-pointer"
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
                Please verify your email before signing in.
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
                  setMode('login');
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
          {contextMessage && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
              {contextMessage}
            </div>
          )}

          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setNotice(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {mode === 'register' && (
            <>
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
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Account type
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer ${
                      accountType === 'renter'
                        ? 'border-[#0F2942] bg-slate-50 text-[#0F2942]'
                        : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value="renter"
                      checked={accountType === 'renter'}
                      onChange={() => setAccountType('renter')}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    Renter
                  </label>
                  <label
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer ${
                      accountType === 'owner'
                        ? 'border-[#0F2942] bg-slate-50 text-[#0F2942]'
                        : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value="owner"
                      checked={accountType === 'owner'}
                      onChange={() => setAccountType('owner')}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    Property Owner
                  </label>
                </div>
              </div>
            </>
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
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-[11px] font-semibold text-[#0F2942] hover:underline underline-offset-2 cursor-pointer"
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
                  minLength={6}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-1 focus:ring-[#0F2942]"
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
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-1">
            {mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="text-xs font-semibold text-[#0F2942] underline underline-offset-2 cursor-pointer"
              >
                Back to Sign In
              </button>
            ) : (
              <span />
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
                disabled={loading}
                className="rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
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
  return <AuthModalInner {...props} />;
}
