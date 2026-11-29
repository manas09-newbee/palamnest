import type { PropertyListing } from '../types/property';
import palam2bhkImg from '../assets/images/palam_2bhk_living_1795935961562.jpg';
import palam1bhkImg from '../assets/images/palam_1bhk_bedroom_1795935962012.jpg';
import palamStudioImg from '../assets/images/palam_studio_room_1795935962719.jpg';
import palamExteriorImg from '../assets/images/palam_builder_exterior_1795935963209.jpg';

/** Default map center on Palam, South West Delhi */
export const PALAM_CENTER: [number, number] = [28.5892, 77.0846];
export const PALAM_DEFAULT_ZOOM = 14;

/**
 * Clearly labelled DEMO DATA records (ADR-006).
 * Coordinates are approximate locality centroids only (ADR-005).
 * No real homeowner identities, phone numbers, or exact house numbers exist here.
 */
export const SAMPLE_LISTINGS: PropertyListing[] = [
  {
    id: 'demo-palam-01',
    title: 'Sunlit 2 BHK Builder Floor — Raj Nagar Part II',
    locality: 'Raj Nagar Part II',
    landmarkHint: 'Approximate area · Palam Metro Zone',
    monthlyRent: 16500,
    securityDeposit: 16500,
    bhk: '2 BHK',
    propertyType: 'Builder Floor',
    furnishing: 'Semi-Furnished',
    available: true,
    availabilityConfirmedAt: '2026-11-24',
    approxLat: 28.5878,
    approxLng: 77.0819,
    areaSqFt: 780,
    floorLabel: '2nd Floor (of 4)',
    preferredTenants: 'Families or working professionals',
    amenities: [
      'Front balcony',
      'Built-in wardrobes',
      'Two-wheeler parking',
      'Separate electricity meter',
      'Modular kitchen storage',
      '24h DJB + borewell supply',
    ],
    description:
      'Sample demonstration listing representing a typical semi-furnished 2 BHK builder floor in Raj Nagar Part II with cross-ventilation and balcony access.',
    images: [
      {
        url: palam2bhkImg,
        alt: 'Sample 2 BHK living room with balcony doors in Palam',
        caption: 'Living room & balcony',
      },
      {
        url: palam1bhkImg,
        alt: 'Sample bedroom with wooden wardrobe',
        caption: 'Primary bedroom',
      },
      {
        url: palamExteriorImg,
        alt: 'Sample residential builder floor building exterior',
        caption: 'Residential street view',
      },
    ],
    isDemo: true,
  },
  {
    id: 'demo-palam-02',
    title: 'Compact 1 BHK Independent Floor — Sadh Nagar',
    locality: 'Sadh Nagar',
    landmarkHint: 'Approximate area · Sadh Nagar Market Zone',
    monthlyRent: 11000,
    securityDeposit: 11000,
    bhk: '1 BHK',
    propertyType: 'Independent Floor',
    furnishing: 'Semi-Furnished',
    available: true,
    availabilityConfirmedAt: '2026-11-22',
    approxLat: 28.5887,
    approxLng: 77.0892,
    areaSqFt: 480,
    floorLabel: '1st Floor (of 3)',
    preferredTenants: 'Single professionals or couples',
    amenities: [
      'Double bed & wardrobe',
      'RO water point',
      'Ceiling fans & lights',
      'Geyser fitted',
      'Gated lane entry',
    ],
    description:
      'Sample demonstration listing illustrating an affordable 1 BHK home tucked into Sadh Nagar with convenient neighbourhood access.',
    images: [
      {
        url: palam1bhkImg,
        alt: 'Sample semi-furnished 1 BHK bedroom with wooden wardrobe',
        caption: 'Bedroom & window',
      },
      {
        url: palamExteriorImg,
        alt: 'Sample residential lane in South West Delhi',
        caption: 'Building exterior',
      },
    ],
    isDemo: true,
  },
  {
    id: 'demo-palam-03',
    title: 'Furnished 1 RK Studio — Mahavir Enclave Part I',
    locality: 'Mahavir Enclave Part I',
    landmarkHint: 'Approximate area · Dabri–Palam Corridor',
    monthlyRent: 8800,
    securityDeposit: 8800,
    bhk: '1 RK',
    propertyType: 'PG / Room',
    furnishing: 'Furnished',
    available: true,
    availabilityConfirmedAt: '2026-11-25',
    approxLat: 28.5978,
    approxLng: 77.0828,
    areaSqFt: 310,
    floorLabel: '3rd Floor',
    preferredTenants: 'Students & solo commuters',
    amenities: [
      'Study desk & chair',
      'Kitchenette counter',
      'Split AC installed',
      'Single storage bed',
      'No entry curfew',
    ],
    description:
      'Sample demonstration listing for a furnished 1 RK unit suited to solo commuters looking for compact, ready-to-move accommodation.',
    images: [
      {
        url: palamStudioImg,
        alt: 'Sample furnished 1 RK studio room with study desk and kitchenette',
        caption: 'Studio room & kitchenette',
      },
      {
        url: palamExteriorImg,
        alt: 'Sample Delhi residential exterior',
        caption: 'Street approach',
      },
    ],
    isDemo: true,
  },
  {
    id: 'demo-palam-04',
    title: 'Spacious 3 BHK Corner Floor — Raj Nagar Part I',
    locality: 'Raj Nagar Part I',
    landmarkHint: 'Approximate area · North Palam Sector',
    monthlyRent: 22500,
    securityDeposit: 25000,
    bhk: '3 BHK',
    propertyType: 'Builder Floor',
    furnishing: 'Unfurnished',
    available: true,
    availabilityConfirmedAt: '2026-11-20',
    approxLat: 28.5924,
    approxLng: 77.0861,
    areaSqFt: 1120,
    floorLabel: '1st Floor (of 4)',
    preferredTenants: 'Families',
    amenities: [
      'Two balconies',
      'Stilt scooter parking',
      'Wide residential street',
      'Exhaust & chimney provision',
      'Inverter wiring',
    ],
    description:
      'Sample demonstration listing for an unfurnished 3 BHK family floor in Raj Nagar Part I with spacious rooms and dual balconies.',
    images: [
      {
        url: palamExteriorImg,
        alt: 'Sample Delhi builder floor building exterior on a tree-lined residential street',
        caption: 'Corner elevation',
      },
      {
        url: palam2bhkImg,
        alt: 'Sample sunlit living area',
        caption: 'Living room layout',
      },
    ],
    isDemo: true,
  },
  {
    id: 'demo-palam-05',
    title: '2 BHK Upper Floor with Lift — Manglapuri',
    locality: 'Manglapuri',
    landmarkHint: 'Approximate area · Manglapuri Zone',
    monthlyRent: 14000,
    securityDeposit: 14000,
    bhk: '2 BHK',
    propertyType: 'Apartment',
    furnishing: 'Semi-Furnished',
    available: true,
    availabilityConfirmedAt: '2026-11-21',
    approxLat: 28.5951,
    approxLng: 77.0772,
    areaSqFt: 710,
    floorLabel: '3rd Floor (with lift)',
    preferredTenants: 'Families or 2 working flatmates',
    amenities: [
      'Elevator access',
      'Piped gas connection',
      'Street-facing balcony',
      'Two-wheeler bay',
      'CCTV at main gate',
    ],
    description:
      'Sample demonstration listing illustrating mid-budget 2 BHK housing with lift access in the Manglapuri neighbourhood.',
    images: [
      {
        url: palam2bhkImg,
        alt: 'Sample 2 BHK living space in Manglapuri Palam',
        caption: 'Living room',
      },
      {
        url: palam1bhkImg,
        alt: 'Sample bedroom interior',
        caption: 'Bedroom',
      },
    ],
    isDemo: true,
  },
  {
    id: 'demo-palam-06',
    title: '1 BHK Ground Floor Unit — Palam Colony',
    locality: 'Palam Colony',
    landmarkHint: 'Approximate area · Palam Colony Central',
    monthlyRent: 10200,
    securityDeposit: 10200,
    bhk: '1 BHK',
    propertyType: 'Independent Floor',
    furnishing: 'Unfurnished',
    available: false,
    availabilityConfirmedAt: '2026-11-10',
    approxLat: 28.5852,
    approxLng: 77.0858,
    areaSqFt: 450,
    floorLabel: 'Ground Floor',
    preferredTenants: 'Families or senior residents',
    amenities: [
      'Step-free ground entry',
      'Covered veranda',
      'Gated lane entry',
      'Separate water meter',
    ],
    description:
      'Sample demonstration listing shown as currently occupied so users can verify availability filtering and occupied-state rendering.',
    images: [
      {
        url: palamExteriorImg,
        alt: 'Sample residential street in Palam Colony',
        caption: 'Building frontage',
      },
      {
        url: palam1bhkImg,
        alt: 'Sample room interior',
        caption: 'Interior view',
      },
    ],
    isDemo: true,
  },
];
