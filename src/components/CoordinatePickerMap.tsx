import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Compass } from 'lucide-react';
import { PALAM_BOUNDS, PALAM_CENTER } from '../data/palamConstants';

interface CoordinatePickerMapProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  onOutOfBounds?: (message: string) => void;
}

function clampToPalamBounds(rawLat: number, rawLng: number): {
  lat: number;
  lng: number;
  clamped: boolean;
} {
  const lat = Math.min(PALAM_BOUNDS.maxLat, Math.max(PALAM_BOUNDS.minLat, rawLat));
  const lng = Math.min(PALAM_BOUNDS.maxLng, Math.max(PALAM_BOUNDS.minLng, rawLng));
  const clamped = lat !== rawLat || lng !== rawLng;
  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    clamped,
  };
}

function createDraggablePinElement(): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'palam-picker-pin';
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', 'Draggable approximate property pin');

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '34');
  svg.setAttribute('height', '42');
  svg.setAttribute('viewBox', '0 0 24 30');
  svg.setAttribute('fill', 'none');

  const pinPath = document.createElementNS(svgNS, 'path');
  pinPath.setAttribute(
    'd',
    'M12 1.5C6.75 1.5 2.5 5.75 2.5 11c0 6.77 8.2 16.22 8.83 16.93a.9.9 0 0 0 1.34 0C13.3 27.22 21.5 17.77 21.5 11c0-5.25-4.25-9.5-9.5-9.5Z',
  );
  pinPath.setAttribute('fill', '#0F2942');
  pinPath.setAttribute('stroke', '#FFFFFF');
  pinPath.setAttribute('stroke-width', '1.8');

  const housePath = document.createElementNS(svgNS, 'path');
  housePath.setAttribute(
    'd',
    'M12 6.8 7.8 10.3v4.7h2.8v-2.7h2.8V15h2.8v-4.7L12 6.8Z',
  );
  housePath.setAttribute('fill', '#15803D');

  svg.appendChild(pinPath);
  svg.appendChild(housePath);
  wrapper.appendChild(svg);
  return wrapper;
}

export function CoordinatePickerMap({
  lat,
  lng,
  onChange,
  onOutOfBounds,
}: CoordinatePickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const onOutOfBoundsRef = useRef(onOutOfBounds);
  onChangeRef.current = onChange;
  onOutOfBoundsRef.current = onOutOfBounds;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const circle = L.circle([lat, lng], {
      radius: 180,
      color: '#0F2942',
      weight: 1.5,
      opacity: 0.65,
      fillColor: '#15803D',
      fillOpacity: 0.12,
    }).addTo(map);

    const icon = L.divIcon({
      className: 'palam-picker-pin-wrapper',
      html: createDraggablePinElement(),
      iconSize: [34, 42],
      iconAnchor: [17, 40],
    });

    const marker = L.marker([lat, lng], {
      icon,
      draggable: true,
      autoPan: true,
      zIndexOffset: 500,
    }).addTo(map);

    const emitClampedPosition = (rawLat: number, rawLng: number) => {
      const next = clampToPalamBounds(rawLat, rawLng);
      circle.setLatLng([next.lat, next.lng]);
      marker.setLatLng([next.lat, next.lng]);
      onChangeRef.current(next.lat, next.lng);
      if (next.clamped) {
        onOutOfBoundsRef.current?.(
          `Pin kept inside the Palam area (Lat ${PALAM_BOUNDS.minLat}–${PALAM_BOUNDS.maxLat}, Lng ${PALAM_BOUNDS.minLng}–${PALAM_BOUNDS.maxLng}).`,
        );
      } else {
        onOutOfBoundsRef.current?.('');
      }
    };

    marker.on('drag', () => {
      const pos = marker.getLatLng();
      circle.setLatLng(pos);
    });

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      emitClampedPosition(pos.lat, pos.lng);
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      emitClampedPosition(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;
    circleRef.current = circle;
    markerRef.current = marker;

    const observer = new ResizeObserver(() => {
      if (container.clientWidth > 0 && container.clientHeight > 0) {
        map.invalidateSize({ animate: false });
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      circleRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once; subsequent lat/lng updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !circleRef.current || !markerRef.current) return;
    circleRef.current.setLatLng([lat, lng]);
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng], { animate: true });
  }, [lat, lng]);

  const handleRecenter = () => {
    if (!mapRef.current) return;
    mapRef.current.setView(PALAM_CENTER, 14, { animate: true });
  };

  return (
    <div className="isolate z-0 relative h-64 sm:h-72 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Click map or drag pin to set approximate neighbourhood coordinates in Palam"
      />

      <div className="pointer-events-none absolute left-2.5 top-2.5 z-[400] rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2942] shadow-sm">
        Click map or drag pin to place zone
      </div>

      <button
        type="button"
        onClick={handleRecenter}
        className="absolute right-2.5 top-2.5 z-[400] inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2942] shadow-sm hover:bg-slate-50 cursor-pointer"
      >
        <Compass className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        Recenter Palam
      </button>
    </div>
  );
}
