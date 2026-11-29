export type BhkOption = '1 RK' | '1 BHK' | '2 BHK' | '3 BHK';

export type PropertyType =
  | 'Builder Floor'
  | 'Independent Floor'
  | 'Apartment'
  | 'PG / Room';

export type FurnishingOption = 'Furnished' | 'Semi-Furnished' | 'Unfurnished';

export type RentRangeOption = 'all' | 'under-12k' | '12k-18k' | 'above-18k';

export type FacilityCategory =
  | 'transit'
  | 'healthcare'
  | 'markets'
  | 'education';

export interface NearbyFacility {
  id: string;
  name: string;
  category: FacilityCategory;
  kindLabel: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

export interface PropertyImage {
  url: string;
  alt: string;
  caption: string;
}

export interface PropertyListing {
  id: string;
  title: string;
  locality: string;
  landmarkHint: string;
  monthlyRent: number;
  securityDeposit: number;
  bhk: BhkOption;
  propertyType: PropertyType;
  furnishing: FurnishingOption;
  available: boolean;
  availabilityConfirmedAt: string;
  /** Approximate public coordinates only (ADR-005). Never exact residential address coordinates. */
  approxLat: number;
  approxLng: number;
  areaSqFt: number;
  floorLabel: string;
  preferredTenants: string;
  amenities: string[];
  description: string;
  images: PropertyImage[];
  isDemo: boolean;
}

export interface PropertyFilters {
  search: string;
  rentRange: RentRangeOption;
  bhk: BhkOption | 'all';
  propertyType: PropertyType | 'all';
  furnishing: FurnishingOption | 'all';
  onlyAvailable: boolean;
}

export interface ContactRequestPayload {
  listingId: string;
  listingTitle: string;
  renterName: string;
  moveInWindow: string;
  householdType: string;
  message: string;
  submittedAt: string;
}
