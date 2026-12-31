import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface CoordinatePickerMapProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

export function CoordinatePickerMap({
  lat,
  lng,
  onChange,
}: CoordinatePickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [lat, lng],
      zoom: 15,
    });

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

    const marker = L.circleMarker([lat, lng], {
      radius: 7,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#0F2942',
      fillOpacity: 1,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      const nextLat = Number(event.latlng.lat.toFixed(5));
      const nextLng = Number(event.latlng.lng.toFixed(5));
      onChangeRef.current(nextLat, nextLng);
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

  return (
    <div className="relative h-56 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Pick approximate neighbourhood coordinates on Palam map"
      />
    </div>
  );
}
