import type { UserProfile } from '../types/property';
import type { DataSourceMode } from '../services/supabaseConfig';

interface HeaderProps {
  mode: DataSourceMode;
  profile: UserProfile | null;
  activeView: 'discover' | 'owner-dashboard';
  onChangeView: (view: 'discover' | 'owner-dashboard') => void;
  onSelectNav: (modal: 'privacy' | 'demo') => void;
  onResetDiscovery: () => void;
  onOpenAuth: () => void;
  onOpenInquiries: () => void;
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
  onSignOut,
}: HeaderProps) {
  const isOwner = Boolean(
    profile?.profileVerified &&
      (profile.accountType === 'owner' || profile.accountType === 'admin'),
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#0F2942] text-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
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
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200"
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

        <div className="flex items-center gap-3 shrink-0">
          {mode === 'supabase' ? (
            profile ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-xs text-slate-200 whitespace-nowrap">
                  {profile.fullName} ·{' '}
                  <span className="capitalize text-emerald-300 font-semibold">
                    {profile.profileVerified
                      ? profile.accountType
                      : 'profile unverified'}
                  </span>
                </span>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeView(
                        activeView === 'owner-dashboard'
                          ? 'discover'
                          : 'owner-dashboard',
                      )
                    }
                    className="md:hidden rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {activeView === 'owner-dashboard' ? 'Map' : 'Dashboard'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSignOut}
                  className="rounded-lg border border-slate-400/50 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              >
                Sign In / Register
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={onResetDiscovery}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            >
              Reset Map View
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
