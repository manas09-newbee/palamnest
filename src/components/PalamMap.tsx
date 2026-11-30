import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, Compass, RefreshCw } from 'lucide-react';
import type { NearbyFacility, PropertyListing } from '../types/property';
import { PALAM_CENTER, PALAM_DEFAULT_ZOOM } from '../data/palamData';
import { formatInr, formatStraightLineDistance } from '../utils/distance';

import type { DataSourceMode } from '../services/supabaseConfig';

interface PalamMapProps {
  mode: DataSourceMode;
  listings: PropertyListing[];
  nearbyFacilities: NearbyFacility[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelectListing: (id: string) => void;
  recenterSignal: number;
}

export function PalamMap({
  mode,
  listings,
  nearbyFacilities,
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
      setIsMapLoading(true);
    });
    tileLayer.on('tileerror', () => {
      setTileError(true);
      setIsMapLoading(false);
    });
    tileLayer.on('load', () => {
      setTileError(false);
      setIsMapLoading(false);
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
    }, 300);

    const resizeObserver = new ResizeObserver(() => {
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        map.invalidateSize({ animate: false });
      }
    });
    resizeObserver.observe(container);

    return () => {
      window.clearTimeout(settleTimer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      listingLayerRef.current = null;
      facilityLayerRef.current = null;
      privacyCircleRef.current = null;
    };
  }, []);

  // Recenter map to Palam on reset
  useEffect(() => {
    if (!mapRef.current || recenterSignal === 0) return;
    mapRef.current.setView(PALAM_CENTER, PALAM_DEFAULT_ZOOM, { animate: true });
  }, [recenterSignal]);

  // Render rental price markers and approximate privacy zone
  useEffect(() => {
    const map = mapRef.current;
    const layer = listingLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (privacyCircleRef.current) {
      privacyCircleRef.current.remove();
      privacyCircleRef.current = null;
    }

    listings.forEach((listing) => {
      const isSelected = listing.id === selectedId;
      const isHovered = listing.id === hoveredId;
      const statusClass = !listing.available ? 'is-unavailable' : '';
      const selectedClass = isSelected ? 'is-selected' : '';
      const hoveredClass = isHovered && !isSelected ? 'is-hovered' : '';

      const icon = L.divIcon({
        className: 'palam-marker-wrapper',
        html: `<div class="palam-price-pin ${selectedClass} ${hoveredClass} ${statusClass}" role="button" aria-label="Demo listing ${listing.title} ${formatInr(listing.monthlyRent)}">${formatInr(listing.monthlyRent)}</div>`,
        iconSize: [82, 32],
        iconAnchor: [41, 16],
      });

      const marker = L.marker([listing.approxLat, listing.approxLng], {
        icon,
        zIndexOffset: isSelected ? 700 : isHovered ? 500 : 100,
      });

      marker.on('click', () => {
        onSelectListing(listing.id);
      });

      marker.addTo(layer);

      if (isSelected) {
        privacyCircleRef.current = L.circle(
          [listing.approxLat, listing.approxLng],
          {
            radius: 180,
            color: '#0F2942',
            weight: 1.5,
            opacity: 0.6,
            fillColor: '#15803D',
            fillOpacity: 0.1,
          },
        ).addTo(map);

        map.panTo([listing.approxLat, listing.approxLng], { animate: true });
      }
    });
  }, [listings, selectedId, hoveredId, onSelectListing]);

  // Render real OpenStreetMap facilities fetched for the selected property
  useEffect(() => {
    const layer = facilityLayerRef.current;
    if (!layer) return;

    layer.clearLayers();
    if (!selectedId || nearbyFacilities.length === 0) return;

    nearbyFacilities.forEach((facility) => {
      const icon = L.divIcon({
        className: 'palam-marker-wrapper',
        html: `<div class="palam-facility-pin" title="${facility.name}">${facility.name}</div>`,
        iconSize: [150, 24],
        iconAnchor: [75, 12],
      });

      const marker = L.marker([facility.lat, facility.lng], {
        icon,
        interactive: true,
      });

      marker.bindTooltip(
        `${facility.name} (${facility.kindLabel}) · ${formatStraightLineDistance(facility.distanceKm)}`,
        { direction: 'top' },
      );
      marker.addTo(layer);
    });
  }, [nearbyFacilities, selectedId]);

  const handleRecenter = () => {
    if (!mapRef.current) return;
    mapRef.current.setView(PALAM_CENTER, PALAM_DEFAULT_ZOOM, { animate: true });
  };

  const handleRetryTiles = () => {
    setTileError(false);
    setIsMapLoading(true);
    tileLayerRef.current?.redraw();
  };

  return (
    <div className="relative flex-1 w-full min-h-[460px] lg:min-h-0 bg-slate-100">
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
