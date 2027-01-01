import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, Compass, RefreshCw } from 'lucide-react';
import type { NearbyFacility, PropertyListing } from '../types/property';
import { PALAM_CENTER, PALAM_DEFAULT_ZOOM } from '../data/palamConstants';
import { formatInr, formatStraightLineDistance } from '../utils/distance';
import { computeDisplayPositions } from '../utils/mapPositions';
import type { DataSourceMode } from '../services/supabaseConfig';

interface PalamMapProps {
  mode: DataSourceMode;
  listings: PropertyListing[];
  nearbyFacilities: NearbyFacility[];
  focusedFacilityId?: string | null;
  selectedId: string | null;
  hoveredId: string | null;
  onSelectListing: (id: string) => void;
  recenterSignal: number;
}

interface ListingMarkerEntry {
  marker: L.Marker;
  pinEl: HTMLDivElement;
  listing: PropertyListing;
  position: [number, number];
}

interface FacilityMarkerEntry {
  marker: L.Marker;
  pinEl: HTMLDivElement;
  facility: NearbyFacility;
}

function createPricePinElement(listing: PropertyListing): HTMLDivElement {
  const el = document.createElement('div');
  el.className = listing.available
    ? 'palam-price-pin'
    : 'palam-price-pin is-unavailable';
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  const prefix = listing.isDemo ? 'Demo listing: ' : '';
  el.setAttribute(
    'aria-label',
    `${prefix}${listing.title}, ${formatInr(listing.monthlyRent)} per month`,
  );
  el.textContent = formatInr(listing.monthlyRent);
  return el;
}

function createFacilityPinElement(facility: NearbyFacility): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'palam-facility-pin';
  el.setAttribute('title', facility.name);
  el.textContent = facility.name;
  return el;
}

function createFacilityTooltipElement(facility: NearbyFacility): HTMLDivElement {
  const el = document.createElement('div');
  el.textContent = `${facility.name} (${facility.kindLabel}) · ${formatStraightLineDistance(facility.distanceKm)}`;
  return el;
}

export function PalamMap({
  mode,
  listings,
  nearbyFacilities,
  focusedFacilityId = null,
  selectedId,
  hoveredId,
  onSelectListing,
  recenterSignal,
}: PalamMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const listingLayerRef = useRef<L.LayerGroup | null>(null);
  const facilityLayerRef = useRef<L.LayerGroup | null>(null);
  const privacyCircleRef = useRef<L.Circle | null>(null);
  const markersByIdRef = useRef<Map<string, ListingMarkerEntry>>(new Map());
  const facilityMarkersRef = useRef<Map<string, FacilityMarkerEntry>>(new Map());
  const lastPannedIdRef = useRef<string | null>(null);
  const initialLoadDoneRef = useRef(false);
  const onSelectListingRef = useRef(onSelectListing);
  onSelectListingRef.current = onSelectListing;

  const [isMapLoading, setIsMapLoading] = useState(true);
  const [tileError, setTileError] = useState(false);

  // Initialize Leaflet map once centered on Palam, Delhi
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: PALAM_CENTER,
      zoom: PALAM_DEFAULT_ZOOM,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileLayer = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
        maxZoom: 19,
      },
    );

    tileLayer.on('loading', () => {
      if (!initialLoadDoneRef.current) {
        setIsMapLoading(true);
      }
    });
    tileLayer.on('tileerror', () => {
      setTileError(true);
      setIsMapLoading(false);
      initialLoadDoneRef.current = true;
    });
    tileLayer.on('load', () => {
      setTileError(false);
      setIsMapLoading(false);
      initialLoadDoneRef.current = true;
    });

    tileLayer.addTo(map);

    const listingLayer = L.layerGroup().addTo(map);
    const facilityLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    listingLayerRef.current = listingLayer;
    facilityLayerRef.current = facilityLayer;

    const settleTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
      setIsMapLoading(false);
      initialLoadDoneRef.current = true;
    }, 300);

    const resizeObserver = new ResizeObserver(() => {
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        map.invalidateSize({ animate: false });
      }
    });
    resizeObserver.observe(container);

    const markersMap = markersByIdRef.current;
    const facilityMarkersMap = facilityMarkersRef.current;

    return () => {
      window.clearTimeout(settleTimer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      listingLayerRef.current = null;
      facilityLayerRef.current = null;
      privacyCircleRef.current = null;
      markersMap.clear();
      facilityMarkersMap.clear();
      lastPannedIdRef.current = null;
    };
  }, []);

  // Recenter map to Palam on reset
  useEffect(() => {
    if (!mapRef.current || recenterSignal === 0) return;
    mapRef.current.setView(PALAM_CENTER, PALAM_DEFAULT_ZOOM, { animate: true });
  }, [recenterSignal]);

  // Build persistent rental price markers whenever the visible listings change
  useEffect(() => {
    const layer = listingLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    markersByIdRef.current.clear();

    const positions = computeDisplayPositions(listings);

    listings.forEach((listing) => {
      const position = positions.get(listing.id) ?? [
        listing.approxLat,
        listing.approxLng,
      ];
      const pinEl = createPricePinElement(listing);
      pinEl.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectListingRef.current(listing.id);
        }
      });

      const icon = L.divIcon({
        className: 'palam-marker-wrapper',
        html: pinEl,
        iconSize: undefined,
        iconAnchor: [0, 0],
      });

      const marker = L.marker(position, {
        icon,
        zIndexOffset: 100,
      });

      marker.on('click', () => {
        onSelectListingRef.current(listing.id);
      });

      marker.addTo(layer);
      markersByIdRef.current.set(listing.id, { marker, pinEl, listing, position });
    });
  }, [listings]);

  // Lightweight class & z-index updates on hover/selection (zero marker teardown)
  useEffect(() => {
    markersByIdRef.current.forEach(({ marker, pinEl, listing }, id) => {
      const isSelected = id === selectedId;
      const isHovered = id === hoveredId && !isSelected;

      pinEl.classList.toggle('is-selected', isSelected);
      pinEl.classList.toggle('is-hovered', isHovered);
      pinEl.classList.toggle('is-unavailable', !listing.available);
      pinEl.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

      marker.setZIndexOffset(isSelected ? 700 : isHovered ? 500 : 100);
    });
  }, [listings, selectedId, hoveredId]);

  // Update approximate privacy circle & pan ONLY when selectedId changes (never on hover)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (privacyCircleRef.current) {
      privacyCircleRef.current.remove();
      privacyCircleRef.current = null;
    }

    if (!selectedId) {
      lastPannedIdRef.current = null;
      return;
    }

    const entry = markersByIdRef.current.get(selectedId);
    if (!entry) return;

    privacyCircleRef.current = L.circle(entry.position, {
      radius: 180,
      color: '#0F2942',
      weight: 1.5,
      opacity: 0.6,
      fillColor: '#15803D',
      fillOpacity: 0.1,
    }).addTo(map);

    if (lastPannedIdRef.current !== selectedId) {
      map.panTo(entry.position, { animate: true });
      lastPannedIdRef.current = selectedId;
    }
  }, [selectedId, listings]);

  // Render real OpenStreetMap facilities fetched for the selected property (safe DOM nodes)
  useEffect(() => {
    const layer = facilityLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    facilityMarkersRef.current.clear();

    if (!selectedId || nearbyFacilities.length === 0) return;

    nearbyFacilities.forEach((facility) => {
      const pinEl = createFacilityPinElement(facility);
      const icon = L.divIcon({
        className: 'palam-marker-wrapper',
        html: pinEl,
        iconSize: undefined,
        iconAnchor: [0, 0],
      });

      const marker = L.marker([facility.lat, facility.lng], {
        icon,
        interactive: true,
        zIndexOffset: 250,
      });

      marker.bindTooltip(createFacilityTooltipElement(facility), {
        direction: 'top',
      });
      marker.addTo(layer);
      facilityMarkersRef.current.set(facility.id, { marker, pinEl, facility });
    });
  }, [nearbyFacilities, selectedId]);

  // Highlight and pan to a facility when clicked from PropertyDetailPanel
  useEffect(() => {
    const map = mapRef.current;
    facilityMarkersRef.current.forEach(({ marker, pinEl }, id) => {
      const isFocused = id === focusedFacilityId;
      pinEl.classList.toggle('is-focused', isFocused);
      marker.setZIndexOffset(isFocused ? 650 : 250);
      if (isFocused) {
        marker.openTooltip();
        if (map) {
          map.panTo(marker.getLatLng(), { animate: true });
        }
      } else {
        marker.closeTooltip();
      }
    });
  }, [focusedFacilityId, nearbyFacilities]);

  const handleRecenter = () => {
    if (!mapRef.current) return;
    mapRef.current.setView(PALAM_CENTER, PALAM_DEFAULT_ZOOM, { animate: true });
  };

  const handleRetryTiles = () => {
    setTileError(false);
    setIsMapLoading(true);
    initialLoadDoneRef.current = false;
    tileLayerRef.current?.redraw();
  };

  return (
    <div className="isolate z-0 relative flex-1 w-full min-h-[460px] lg:min-h-0 bg-slate-100">
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Interactive Palam Delhi rental map"
      />

      {/* Top-left map controls */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          className="pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F2942] shadow-sm hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          Recenter Palam
        </button>

        {isMapLoading && (
          <div className="rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-[#0F2942] shadow-sm">
            Loading Palam map tiles...
          </div>
        )}
      </div>

      {/* Bottom-left privacy & demo notice */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-xs rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-[11px] leading-snug text-slate-700 shadow-sm">
        {mode === 'demo' && (
          <span className="font-semibold text-amber-800">DEMO DATA: </span>
        )}
        Pins mark approximate Palam neighbourhoods only. Exact house addresses
        are never shown publicly.
      </div>

      {tileError && (
        <div className="absolute right-3 top-3 z-[400] flex max-w-xs flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 shadow-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              OpenStreetMap tiles failed to load. Rental price pins remain
              active.
            </span>
          </div>
          <button
            type="button"
            onClick={handleRetryTiles}
            className="inline-flex items-center gap-1 self-start rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry map tiles
          </button>
        </div>
      )}
    </div>
  );
}
