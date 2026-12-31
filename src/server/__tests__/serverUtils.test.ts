import { describe, expect, it } from 'vitest';
import {
  TtlCache,
  buildOverpassQuery,
  buildSecurityHeaders,
  isServiceRoleOrSecretKey,
  isWithinDelhiPalamBounds,
  normalizeOverpassElements,
  resolveSupabaseConfig,
  snapCoordinate,
} from '../../../serverUtils';

function fakeJwt(payload: object): string {
  const encode = (obj: object) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`;
}

describe('serverUtils security & proxy helpers', () => {
  it('blocks sb_secret_ and service_role JWT keys from reaching clients', () => {
    expect(isServiceRoleOrSecretKey('sb_secret_abc123')).toBe(true);
    expect(isServiceRoleOrSecretKey(fakeJwt({ role: 'service_role' }))).toBe(
      true,
    );
    expect(isServiceRoleOrSecretKey(fakeJwt({ role: 'anon' }))).toBe(false);
    expect(isServiceRoleOrSecretKey('sb_publishable_xyz')).toBe(false);
  });

  it('resolves Demo Mode when unconfigured and refuses secret keys', () => {
    expect(resolveSupabaseConfig({})).toEqual({
      configured: false,
      mode: 'demo',
      supabaseUrl: null,
      supabasePublishableKey: null,
    });

    const bad = resolveSupabaseConfig({
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: fakeJwt({ role: 'service_role' }),
    });
    expect(bad.configured).toBe(false);
    expect(bad.mode).toBe('demo');
    expect(bad.error).toContain('refuses to expose');

    const ok = resolveSupabaseConfig({
      SUPABASE_URL: 'https://demo.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: fakeJwt({ role: 'anon' }),
    });
    expect(ok.configured).toBe(true);
    expect(ok.mode).toBe('supabase');
  });

  it('builds strict CSP in production and omits X-Frame-Options DENY', () => {
    const headers = buildSecurityHeaders(true, 'https://abc.supabase.co');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBeUndefined();
    expect(headers['Content-Security-Policy']).toContain(
      'https://abc.supabase.co',
    );
    expect(headers['Content-Security-Policy']).toContain("object-src 'none'");
  });

  it('validates Delhi/Palam bounds, snaps coords, and includes metro entrances', () => {
    expect(isWithinDelhiPalamBounds(28.5892, 77.0846)).toBe(true);
    expect(isWithinDelhiPalamBounds(0, 0)).toBe(false);
    expect(snapCoordinate(28.5891)).toBeCloseTo(28.59, 4);

    const transitQuery = buildOverpassQuery(28.5892, 77.0846, 'transit');
    expect(transitQuery).toContain('subway_entrance');
    expect(transitQuery).toContain('relation["station"="subway"]');
  });

  it('deduplicates, labels, and sorts Overpass elements by distance', () => {
    const list = normalizeOverpassElements(
      [
        {
          type: 'node',
          id: 1,
          lat: 28.595,
          lon: 77.085,
          tags: { name: 'Palam Bus Stop', highway: 'bus_stop' },
        },
        {
          type: 'way',
          id: 2,
          center: { lat: 28.589, lon: 77.084 },
          tags: { name: 'Palam Metro', station: 'subway' },
        },
        {
          type: 'node',
          id: 3,
          lat: 28.5891,
          lon: 77.0841,
          tags: { name: 'palam metro', station: 'subway' },
        },
      ],
      28.5892,
      77.0846,
      'transit',
    );

    expect(list).toHaveLength(2);
    expect(list[0].name).toBe('Palam Metro');
    expect(list[0].kindLabel).toBe('Metro Station');
    expect(list[1].kindLabel).toBe('Bus Stop');
  });

  it('expires TTL cache entries and enforces max size', () => {
    let clock = 1000;
    const cache = new TtlCache<string>(500, 2, () => clock);
    cache.set('a', '1');
    cache.set('b', '2');
    expect(cache.get('a')).toBe('1');
    cache.set('c', '3');
    expect(cache.get('a')).toBeUndefined();
    clock = 2000;
    expect(cache.get('b')).toBeUndefined();
  });
});
