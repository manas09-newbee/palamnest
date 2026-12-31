/** Default map center on Palam, South West Delhi */
export const PALAM_CENTER: [number, number] = [28.5892, 77.0846];
export const PALAM_DEFAULT_ZOOM = 14;

/** Conservative Palam / South-West Delhi bounds matching SQL constraints */
export const PALAM_BOUNDS = {
  minLat: 28.53,
  maxLat: 28.65,
  minLng: 77.02,
  maxLng: 77.15,
} as const;

export const LOCALITY_PRESETS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Raj Nagar Part II', lat: 28.5878, lng: 77.0819 },
  { name: 'Raj Nagar Part I', lat: 28.5924, lng: 77.0861 },
  { name: 'Sadh Nagar', lat: 28.5887, lng: 77.0892 },
  { name: 'Mahavir Enclave Part I', lat: 28.5978, lng: 77.0828 },
  { name: 'Manglapuri', lat: 28.5951, lng: 77.0772 },
  { name: 'Palam Colony', lat: 28.5852, lng: 77.0858 },
];
