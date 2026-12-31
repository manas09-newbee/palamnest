import { describe, expect, it } from 'vitest';
import {
  mapRowToOwnerProperty,
  mapRowToPropertyListing,
  normalizeApprovalStatus,
  validatePropertyImageFile,
} from '../propertyRepository';

describe('propertyRepository mappers & validation', () => {
  it('maps live rows honestly without fabricating photos, area, or confirmation date', () => {
    const mapped = mapRowToPropertyListing({
      id: 'prop-1',
      title: 'Clean 1 BHK near Palam Metro',
      locality: 'Sadh Nagar',
      monthly_rent: 12000,
      security_deposit: 12000,
      bhk: '1 BHK',
      property_type: 'Independent Floor',
      furnishing: 'Semi-Furnished',
      available: true,
      approx_lat: 28.589,
      approx_lng: 77.089,
      area_sq_ft: null,
      availability_confirmed_at: null,
      image_urls: [
        'https://proj.supabase.co/storage/v1/object/public/property-images/u1/p1/a.webp',
        'javascript:alert(1)',
      ],
    });

    expect(mapped.areaSqFt).toBeNull();
    expect(mapped.availabilityConfirmedAt).toBeNull();
    expect(mapped.images).toHaveLength(1);
    expect(mapped.images[0].url).toContain('property-images');
    expect(mapped.isDemo).toBe(false);
  });

  it('maps owner moderation note and published status correctly', () => {
    const owner = mapRowToOwnerProperty({
      id: 'prop-2',
      owner_id: 'owner-1',
      title: '2 BHK Raj Nagar',
      locality: 'Raj Nagar Part II',
      monthly_rent: 15000,
      security_deposit: 15000,
      bhk: '2 BHK',
      property_type: 'Builder Floor',
      furnishing: 'Unfurnished',
      available: true,
      approx_lat: 28.588,
      approx_lng: 77.082,
      status: 'rejected',
      moderation_note: 'Please remove phone number from description.',
    });

    expect(owner.approvalStatus).toBe('rejected');
    expect(owner.moderationNote).toBe(
      'Please remove phone number from description.',
    );
    expect(normalizeApprovalStatus('published')).toBe('approved');
    expect(normalizeApprovalStatus('archived')).toBe('archived');
    expect(normalizeApprovalStatus(undefined)).toBe('pending');
  });

  it('rejects unsupported file types and images over 5 MB', () => {
    const badType = new File(['abc'], 'notes.txt', { type: 'text/plain' });
    expect(validatePropertyImageFile(badType)).toContain('not a supported');

    const huge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    expect(validatePropertyImageFile(huge)).toContain('5 MB');

    const valid = new File([new Uint8Array(1024)], 'room.webp', {
      type: 'image/webp',
    });
    expect(validatePropertyImageFile(valid)).toBeNull();
  });
});
