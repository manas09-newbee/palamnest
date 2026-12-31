import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OVERPASS_MIRRORS,
  TtlCache,
  VALID_FACILITY_CATEGORIES,
  buildOverpassQuery,
  buildSecurityHeaders,
  isWithinDelhiPalamBounds,
  normalizeOverpassElements,
  resolveSupabaseConfig,
  snapCoordinate,
  type FacilityCategory,
  type NormalizedNearbyFacility,
  type OverpassElement,
} from './serverUtils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nearbyCache = new TtlCache<NormalizedNearbyFacility[]>(30 * 60 * 1000, 500);

function resolveDistDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'dist'),
    path.resolve(__dirname, 'dist'),
    path.resolve(__dirname, '..', 'dist'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'index.html'))) {
      return candidate;
    }
  }
  return candidates[0];
}

async function fetchFromOverpassMirrors(
  lat: number,
  lng: number,
  category: FacilityCategory,
): Promise<NormalizedNearbyFacility[]> {
  const query = buildOverpassQuery(lat, lng, category);
  let lastError: unknown = null;

  for (const endpoint of OVERPASS_MIRRORS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'PalamNest/1.0 (hyperlocal rental discovery)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      if (!response.ok) {
        lastError = new Error(`Overpass mirror returned HTTP ${response.status}`);
        continue;
      }

      const data = (await response.json()) as { elements?: OverpassElement[] };
      return normalizeOverpassElements(data.elements ?? [], lat, lng, category);
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All OpenStreetMap Overpass mirrors failed.');
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    const config = resolveSupabaseConfig(process.env);
    const headers = buildSecurityHeaders(isProd, config.supabaseUrl);
    for (const [key, value] of Object.entries(headers)) {
      res.setHeader(key, value);
    }
    next();
  });

  app.get('/api/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(resolveSupabaseConfig(process.env));
  });

  app.get('/api/nearby', async (req, res) => {
    const rawLat = Number(req.query.lat);
    const rawLng = Number(req.query.lng);
    const rawCategory = String(req.query.category ?? '') as FacilityCategory;

    if (!VALID_FACILITY_CATEGORIES.has(rawCategory)) {
      return res.status(400).json({
        error: 'Invalid category. Allowed: transit, healthcare, markets, education.',
      });
    }

    if (!isWithinDelhiPalamBounds(rawLat, rawLng)) {
      return res.status(400).json({
        error: 'Coordinates must fall within the Palam / Delhi service area.',
      });
    }

    const snappedLat = snapCoordinate(rawLat);
    const snappedLng = snapCoordinate(rawLng);
    const cacheKey = `${rawCategory}:${snappedLat.toFixed(3)}:${snappedLng.toFixed(3)}`;

    res.setHeader('Cache-Control', 'public, max-age=300');

    const cached = nearbyCache.get(cacheKey);
    if (cached) {
      return res.json({ facilities: cached, cached: true });
    }

    try {
      const facilities = await fetchFromOverpassMirrors(
        snappedLat,
        snappedLng,
        rawCategory,
      );
      nearbyCache.set(cacheKey, facilities);
      return res.json({ facilities, cached: false });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'OpenStreetMap Overpass lookup failed.';
      return res.status(502).json({
        error: message,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = resolveDistDir();
    app.use(express.static(distDir));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`PalamNest server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
