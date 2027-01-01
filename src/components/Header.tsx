import { useState } from 'react';
import { Building2, Menu, UserRound, X } from 'lucide-react';
import type { PublicSignupAccountType, UserProfile } from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';
import type { AppActiveView } from '../utils/urlState';

interface HeaderProps {
  mode: DataSourceMode;
  profile: UserProfile | null;
  activeView: AppActiveView;
  onChangeView: (view: AppActiveView) => void;
  onSelectNav: (modal: 'privacy' | 'demo') => void;
  onResetDiscovery: () => void;
  onOpenAuth: (portal: PublicSignupAccountType) => void;
  onOpenInquiries: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
}

export function Header({
  mode,
  profile,
  activeView,
  onChangeView,
  onSelectNav,
  onResetDiscovery,
  onOpenAuth,
  onOpenInquiries,
  onOpenProfile,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isOwner = Boolean(
    profile?.profileVerified &&
      (profile.accountType === 'owner' || profile.accountType === 'admin'),
  );
  const isAdmin = Boolean(
    profile?.profileVerified && profile.accountType === 'admin',
  );

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#0F2942] text-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          data-brand-logo="true"
          onClick={() => {
            closeMenu();
            onChangeView('discover');
            onResetDiscovery();
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M12 2.5C7.86 2.5 4.5 5.86 4.5 10c0 5.42 6.56 10.91 7.06 11.32a.7.7 0 0 0 .88 0C12.94 20.91 19.5 15.42 19.5 10c0-4.14-3.36-7.5-7.5-7.5Z"
              fill="#FFFFFF"
            />
            <path
              d="M12 6.6 8.2 9.8v4.2h2.6v-2.5h2.4V14h2.6V9.8L12 6.6Z"
              fill="#15803D"
            />
          </svg>
          <span>PalamNest</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="palam-intro-reveal hidden md:flex items-center gap-5 text-sm font-medium text-slate-200"
        >
          <button
            type="button"
            onClick={() => onChangeView('discover')}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'discover' ? 'text-white underline' : ''
            }`}
          >
            Discover Palam
          </button>

          {mode === 'supabase' && isOwner && (
            <button
              type="button"
              onClick={() => onChangeView('owner-dashboard')}
              className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'owner-dashboard' ? 'text-white underline' : ''
              }`}
            >
              Owner Dashboard
            </button>
          )}

          {mode === 'supabase' && isAdmin && (
            <button
              type="button"
              onClick={() => onChangeView('admin-dashboard')}
              className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin-dashboard' ? 'text-white underline' : ''
              }`}
            >
              Admin Queue
            </button>
          )}

          {mode === 'supabase' && profile && (
            <button
              type="button"
              onClick={onOpenInquiries}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inquiries
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectNav('privacy')}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Location Privacy
          </button>

          {mode === 'demo' && (
            <button
              type="button"
              onClick={() => onSelectNav('demo')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo Data Policy
            </button>
          )}
        </nav>

        <div className="palam-intro-reveal flex items-center gap-2 shrink-0">
          {profile ? (
            <div className="hidden md:flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenProfile}
                className="rounded-lg px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                {profile.fullName} ·{' '}
                <span className="capitalize text-emerald-300 font-semibold">
                  {profile.profileVerified
                    ? profile.accountType
                    : 'profile unverified'}
                </span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-lg border border-slate-400/50 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuth('renter')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/60 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Renter Login
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('owner')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Owner Login
              </button>
              {mode === 'demo' && (
                <button
                  type="button"
                  onClick={onResetDiscovery}
                  className="hidden xl:inline-flex rounded-lg border border-slate-400/40 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset Map
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-400/40 p-2 text-white hover:bg-white/10 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/15 bg-[#0F2942] px-4 py-3 space-y-1.5 md:hidden"
        >
          {!profile && (
            <div className="grid grid-cols-2 gap-2 pb-2 border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('renter');
                  closeMenu();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300/60 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                Renter Login
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('owner');
                  closeMenu();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600 cursor-pointer"
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Owner Login
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onChangeView('discover');
              closeMenu();
            }}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10 cursor-pointer"
          >
            Discover Palam
          </button>

          {mode === 'supabase' && isOwner && (
            <button
              type="button"
              onClick={() => {
                onChangeView('owner-dashboard');
                closeMenu();
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10 cursor-pointer"
            >
              Owner Dashboard
            </button>
          )}

          {mode === 'supabase' && isAdmin && (
            <button
              type="button"
              onClick={() => {
                onChangeView('admin-dashboard');
                closeMenu();
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10 cursor-pointer"
            >
              Admin Queue
            </button>
          )}

          {mode === 'supabase' && profile && (
            <>
              <button
                type="button"
                onClick={() => {
                  onOpenInquiries();
                  closeMenu();
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                Inquiries
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  closeMenu();
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                Account Profile ({profile.fullName})
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              onSelectNav('privacy');
              closeMenu();
            }}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Location Privacy
          </button>

          {mode === 'demo' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelectNav('demo');
                  closeMenu();
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-amber-300 hover:bg-white/10 cursor-pointer"
              >
                Demo Data Policy
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDiscovery();
                  closeMenu();
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-emerald-300 hover:bg-white/10 cursor-pointer"
              >
                Reset Map View
              </button>
            </>
          )}

          {mode === 'supabase' && profile && (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                closeMenu();
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-200 hover:bg-white/10 cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
