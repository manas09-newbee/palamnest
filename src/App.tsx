import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Home,
  List,
  Map as MapIcon,
  RefreshCw,
  SearchX,
} from 'lucide-react';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { PropertyCard } from './components/PropertyCard';
import { PropertyDetailPanel } from './components/PropertyDetailPanel';
import { PalamMap } from './components/PalamMap';
import { ContactRequestModal } from './components/ContactRequestModal';
import { InfoModal, type ActiveInfoModal } from './components/InfoModal';
import { AuthModal } from './components/AuthModal';
import { OwnerDashboard } from './components/OwnerDashboard';
import { InquiriesModal } from './components/InquiriesModal';
import { createPropertyRepository } from './services/propertyRepository';
import {
  loadRuntimeSupabaseConfig,
  type DataSourceMode,
} from './services/supabaseConfig';
import { initializeSupabaseClient } from './services/supabaseClient';
import { loadUserProfile, signOutUser } from './services/authService';
import type {
  ContactRequestPayload,
  NearbyFacility,
  PropertyFilters,
  PropertyListing,
  UserProfile,
} from './types/property';

const DEFAULT_FILTERS: PropertyFilters = {
  search: '',
  rentRange: 'all',
  bhk: 'all',
  propertyType: 'all',
  furnishing: 'all',
  onlyAvailable: true,
};

export function App() {
  const [configLoading, setConfigLoading] = useState(true);
  const [dataMode, setDataMode] = useState<DataSourceMode>('demo');
  const [configWarning, setConfigWarning] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<'discover' | 'owner-dashboard'>(
    'discover',
  );

  const [isLoadingListings, setIsLoadingListings] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [listings, setListings] = useState<PropertyListing[]>([]);

  const [filters, setFilters] = useState<PropertyFilters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [nearbyFacilities, setNearbyFacilities] = useState<NearbyFacility[]>(
    [],
  );
  const [focusedFacilityId, setFocusedFacilityId] = useState<string | null>(
    null,
  );

  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [recenterSignal, setRecenterSignal] = useState(0);

  const [contactListing, setContactListing] = useState<PropertyListing | null>(
    null,
  );
  const [infoModal, setInfoModal] = useState<ActiveInfoModal>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authContextMessage, setAuthContextMessage] = useState<string | null>(
    null,
  );
  const [inquiriesOpen, setInquiriesOpen] = useState(false);
  const [demoRequests, setDemoRequests] = useState<ContactRequestPayload[]>([]);

  // 1. Load runtime configuration from /api/config and initialize single Supabase client + auth listener
  useEffect(() => {
    let active = true;
    let unsubscribeAuth: (() => void) | null = null;

    const bootstrap = async () => {
      const runtimeConfig = await loadRuntimeSupabaseConfig();
      if (!active) return;

      setConfigWarning(runtimeConfig.error);
      const client = initializeSupabaseClient(runtimeConfig);

      if (client && runtimeConfig.mode === 'supabase') {
        setDataMode('supabase');

        const {
          data: { session },
        } = await client.auth.getSession();

        if (!active) return;
        if (session?.user) {
          const userProfile = await loadUserProfile(session.user);
          if (active) setProfile(userProfile);
        }

        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((_event, nextSession) => {
          if (!active) return;
          if (nextSession?.user) {
            void loadUserProfile(nextSession.user).then((loaded) => {
              if (active) setProfile(loaded);
            });
          } else {
            setProfile(null);
            setActiveView('discover');
          }
        });
        unsubscribeAuth = () => subscription.unsubscribe();
      } else {
        setDataMode('demo');
        setProfile(null);
      }

      if (active) {
        setConfigLoading(false);
      }
    };

    void bootstrap();

    return () => {
      active = false;
      unsubscribeAuth?.();
    };
  }, []);

  const repository = useMemo(
    () => createPropertyRepository(dataMode),
    [dataMode],
  );

  // 2. Fetch properties whenever mode/config completes
  const loadListings = useCallback(() => {
    if (configLoading) return () => {};

    const controller = new AbortController();
    setIsLoadingListings(true);
    setLoadError(null);

    repository
      .fetchProperties(controller.signal)
      .then((items) => {
        setListings(items);
        setIsLoadingListings(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setListings([]);
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load rental listings.',
        );
        setIsLoadingListings(false);
      });

    return () => controller.abort();
  }, [configLoading, repository]);

  useEffect(() => {
    return loadListings();
  }, [loadListings]);

  const filteredListings = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return listings.filter((item) => {
      if (filters.onlyAvailable && !item.available) return false;
      if (filters.bhk !== 'all' && item.bhk !== filters.bhk) return false;
      if (
        filters.propertyType !== 'all' &&
        item.propertyType !== filters.propertyType
      ) {
        return false;
      }
      if (
        filters.furnishing !== 'all' &&
        item.furnishing !== filters.furnishing
      ) {
        return false;
      }

      if (filters.rentRange === 'under-12k' && item.monthlyRent >= 12000) {
        return false;
      }
      if (
        filters.rentRange === '12k-18k' &&
        (item.monthlyRent < 12000 || item.monthlyRent > 18000)
      ) {
        return false;
      }
      if (filters.rentRange === 'above-18k' && item.monthlyRent <= 18000) {
        return false;
      }

      if (query) {
        const haystack =
          `${item.title} ${item.locality} ${item.landmarkHint} ${item.bhk} ${item.propertyType}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [listings, filters]);

  const selectedListing = useMemo(
    () => filteredListings.find((item) => item.id === selectedId) ?? null,
    [filteredListings, selectedId],
  );

  const handleSelectListing = useCallback((id: string) => {
    setSelectedId(id);
    setMobileView('list');
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedId(null);
    setNearbyFacilities([]);
    setFocusedFacilityId(null);
  }, []);

  const handleResetAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setSelectedId(null);
    setHoveredId(null);
    setNearbyFacilities([]);
    setFocusedFacilityId(null);
    setRecenterSignal((n) => n + 1);
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    setProfile(null);
    setActiveView('discover');
  };

  const openAuthModal = (message: string | null = null) => {
    setAuthContextMessage(message);
    setAuthModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-[#0F2942] lg:h-screen lg:overflow-hidden">
      <Header
        mode={dataMode}
        profile={profile}
        activeView={activeView}
        onChangeView={setActiveView}
        onSelectNav={(type) => setInfoModal(type)}
        onResetDiscovery={handleResetAll}
        onOpenAuth={() => openAuthModal(null)}
        onOpenInquiries={() => setInquiriesOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      {(configWarning || (profile && !profile.profileVerified)) && (
        <div
          role="alert"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950 sm:px-6"
        >
          <div className="mx-auto flex max-w-[1440px] items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-800" />
            <span>
              {configWarning ??
                'Signed in, but your database profile could not be verified. Owner dashboard access stays locked until your profile loads.'}
            </span>
          </div>
        </div>
      )}

      {activeView === 'owner-dashboard' &&
      profile?.profileVerified &&
      (profile.accountType === 'owner' || profile.accountType === 'admin') ? (
        <OwnerDashboard
          profile={profile}
          onBackToMap={() => setActiveView('discover')}
          onListingsMutated={() => {
            void loadListings();
          }}
        />
      ) : (
        <>
          <FilterBar
            mode={dataMode}
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            totalCount={listings.length}
            filteredCount={filteredListings.length}
          />

          {/* Mobile View Switcher (keeps sticky/header compact and map usable) */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMobileView('map')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mobileView === 'map'
                    ? 'bg-[#0F2942] text-white shadow-sm'
                    : 'text-slate-700'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Map
              </button>
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mobileView === 'list'
                    ? 'bg-[#0F2942] text-white shadow-sm'
                    : 'text-slate-700'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedListing
                  ? 'Property Details'
                  : `Listings (${filteredListings.length})`}
              </button>
            </div>

            {dataMode === 'demo' ? (
              <button
                type="button"
                onClick={() => setInfoModal('demo')}
                className="text-xs font-semibold text-amber-800 underline underline-offset-2 cursor-pointer"
              >
                DEMO DATA
              </button>
            ) : profile ? (
              <button
                type="button"
                onClick={() => setInquiriesOpen(true)}
                className="text-xs font-semibold text-[#0F2942] underline underline-offset-2 cursor-pointer"
              >
                Inquiries
              </button>
            ) : null}
          </div>

          {/* Main Synchronized List/Detail + Palam Map Workspace */}
          <main className="mx-auto flex w-full max-w-[1440px] flex-1 min-h-0 flex-col lg:flex-row lg:overflow-hidden">
            {/* Left column: Synchronized list or selected property detail */}
            <section
              aria-label="Rental listings and property details"
              className={`w-full border-r border-slate-200 bg-slate-50 lg:block lg:h-full lg:w-[460px] lg:shrink-0 lg:overflow-y-auto xl:w-[500px] ${
                mobileView === 'list' ? 'block flex-1' : 'hidden'
              }`}
            >
              {selectedListing ? (
                <PropertyDetailPanel
                  listing={selectedListing}
                  onClose={handleCloseDetail}
                  onRequestContact={(item) => setContactListing(item)}
                  onFacilitiesLoaded={setNearbyFacilities}
                  alreadyRequested={demoRequests.some(
                    (r) => r.listingId === selectedListing.id,
                  )}
                />
              ) : (
                <div className="p-4 space-y-3">
                  {dataMode === 'demo' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                      <strong>DEMO DATA (Demo Mode):</strong> Running with
                      local sample properties for Palam, Delhi — no Supabase
                      credentials configured. Click any card or map price pin to
                      inspect photos and OpenStreetMap nearby facilities.
                    </div>
                  )}

                  {loadError ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-amber-200 bg-white px-6 py-10 text-center">
                      <AlertTriangle
                        className="h-8 w-8 text-amber-700"
                        aria-hidden="true"
                      />
                      <h2 className="mt-3 font-display text-base font-semibold text-[#0F2942]">
                        Could not load properties from Supabase
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">{loadError}</p>
                      <button
                        type="button"
                        onClick={loadListings}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : isLoadingListings || configLoading ? (
                    <div
                      className="space-y-3"
                      aria-label="Loading rental listings"
                    >
                      {[1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className="flex gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5"
                        >
                          <div className="h-28 w-36 shrink-0 animate-pulse rounded-lg bg-slate-200" />
                          <div className="flex-1 space-y-2.5 py-1">
                            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
                            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
                            <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200" />
                            <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : listings.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
                      <Home
                        className="h-8 w-8 text-slate-400"
                        aria-hidden="true"
                      />
                      <h2 className="mt-3 font-display text-base font-semibold text-[#0F2942]">
                        No approved listings published yet
                      </h2>
                      <p className="mt-1 max-w-xs text-xs text-slate-600">
                        Submitted properties stay pending until approved by an
                        administrator. Check back soon or submit a listing as a
                        property owner.
                      </p>
                      <button
                        type="button"
                        onClick={loadListings}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Refresh listings
                      </button>
                    </div>
                  ) : filteredListings.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
                      <SearchX
                        className="h-8 w-8 text-slate-400"
                        aria-hidden="true"
                      />
                      <h2 className="mt-3 font-display text-base font-semibold text-[#0F2942]">
                        No matching rentals found
                      </h2>
                      <p className="mt-1 max-w-xs text-xs text-slate-600">
                        Try adjusting or clearing your rent, BHK, or property
                        type filters to view all available homes in Palam.
                      </p>
                      <button
                        type="button"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                        className="mt-4 rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] cursor-pointer"
                      >
                        Reset all filters
                      </button>
                    </div>
                  ) : (
                    filteredListings.map((listing) => (
                      <PropertyCard
                        key={listing.id}
                        listing={listing}
                        isSelected={listing.id === selectedId}
                        isHovered={listing.id === hoveredId}
                        onSelect={handleSelectListing}
                        onHover={setHoveredId}
                      />
                    ))
                  )}
                </div>
              )}
            </section>

            {/* Right column: Interactive Palam Map */}
            <section
              aria-label="Palam Delhi interactive rental map"
              className={`relative flex-1 min-h-[460px] lg:h-full lg:min-h-0 ${
                mobileView === 'map'
                  ? 'flex flex-col'
                  : 'hidden lg:flex lg:flex-col'
              }`}
            >
              <PalamMap
                mode={dataMode}
                listings={filteredListings}
                nearbyFacilities={nearbyFacilities}
                focusedFacilityId={focusedFacilityId}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onSelectListing={handleSelectListing}
                recenterSignal={recenterSignal}
              />
            </section>
          </main>
        </>
      )}

      {contactListing && (
        <ContactRequestModal
          key={contactListing.id}
          mode={dataMode}
          profile={profile}
          listing={contactListing}
          onClose={() => setContactListing(null)}
          onRequireAuth={() =>
            openAuthModal(
              'Sign in or create a renter account to send a private contact request to this property owner.',
            )
          }
          onSubmit={async (payload) => {
            await repository.submitContactRequest(payload);
            setDemoRequests((prev) => [payload, ...prev]);
          }}
        />
      )}

      <AuthModal
        isOpen={authModalOpen}
        contextMessage={authContextMessage}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={() => {
          void loadListings();
        }}
      />

      <InquiriesModal
        isOpen={inquiriesOpen}
        mode={dataMode}
        profile={profile}
        demoRequests={demoRequests}
        onClose={() => setInquiriesOpen(false)}
      />

      <InfoModal modal={infoModal} onClose={() => setInfoModal(null)} />
    </div>
  );
}

export default App;
