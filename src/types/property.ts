export type BhkOption = '1 RK' | '1 BHK' | '2 BHK' | '3 BHK';

export type PropertyType =
  | 'Builder Floor'
  | 'Independent Floor'
  | 'Apartment'
  | 'PG / Room';

export type FurnishingOption = 'Furnished' | 'Semi-Furnished' | 'Unfurnished';

export type RentRangeOption =
  | 'all'
  | 'under-10k'
  | '10k-15k'
  | '15k-20k'
  | 'above-20k';

export type PropertySortOption =
  | 'newest'
  | 'rent-asc'
  | 'rent-desc'
  | 'area-desc';

export type AccountType = 'renter' | 'owner' | 'admin';
export type PublicSignupAccountType = 'renter' | 'owner';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export type DatabasePropertyStatus =
  | 'pending'
  | 'published'
  | 'rejected'
  | 'archived';

export type ContactRequestStatus = 'pending' | 'responded' | 'closed';

export type ListingReportReason =
  | 'broker_or_spam'
  | 'already_rented'
  | 'incorrect_info'
  | 'privacy_concern'
  | 'other';

export type ListingReportStatus = 'open' | 'reviewed' | 'dismissed';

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
  availabilityConfirmedAt: string | null;
  /** Approximate public coordinates only (ADR-005). Never exact residential address coordinates. */
  approxLat: number;
  approxLng: number;
  areaSqFt: number | null;
  floorLabel: string;
  preferredTenants: string;
  amenities: string[];
  description: string;
  images: PropertyImage[];
  isDemo: boolean;
}

export interface OwnerPropertyRecord extends PropertyListing {
  ownerId: string;
  approvalStatus: ApprovalStatus;
  moderationNote?: string;
  createdAt?: string;
}

export interface OwnerPropertyInput {
  id?: string;
  title: string;
  locality: string;
  landmarkHint: string;
  monthlyRent: number;
  securityDeposit: number;
  bhk: BhkOption;
  propertyType: PropertyType;
  furnishing: FurnishingOption;
  floorLabel: string;
  areaSqFt: number | null;
  preferredTenants: string;
  amenities: string[];
  description: string;
  approxLat: number;
  approxLng: number;
  available: boolean;
  imageUrls: string[];
}

export interface PropertyFilters {
  search: string;
  rentRange: RentRangeOption;
  bhk: BhkOption | 'all';
  propertyType: PropertyType | 'all';
  furnishing: FurnishingOption | 'all';
  onlyAvailable: boolean;
  sort: PropertySortOption;
  onlySaved: boolean;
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

export interface ContactRequestRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  renterId: string;
  ownerId: string;
  renterName: string;
  moveInWindow: string;
  householdType: string;
  message: string;
  status: ContactRequestStatus;
  ownerReply: string;
  ownerSharedPhone: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export interface ListingReportRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reason: ListingReportReason;
  details: string;
  status: ListingReportStatus;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  accountType: AccountType;
  profileVerified: boolean;
}
