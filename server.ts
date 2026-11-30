import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const URL_ENV_CANDIDATES = [
  'SUPABASE_URL',
  'VITE_SUPABASE_URL',
] as const;

const PUBLISHABLE_KEY_ENV_CANDIDATES = [
  'SUPABASE_PUBLISHABLE_KEY',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
] as const;

function firstNonEmptyEnv(names: readonly string[]): { name: string; value: string } | null {
  for (const name of names) {
    const raw = process.env[name];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return { name, value: raw.trim() };
    }
  }
  return null;
}

function isServiceRoleOrSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) {
    return true;
  }

  const serviceRoleEnv = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const secretEnv = process.env.SUPABASE_SECRET_KEY?.trim();
  if ((serviceRoleEnv && key === serviceRoleEnv) || (secretEnv && key === secretEnv)) {
    return true;
  }

  // Inspect JWT payload role if it looks like a JWT (header.payload.signature)
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const decoded = Buffer.from(padded, 'base64').toString('utf8');
      const payload = JSON.parse(decoded) as { role?: unknown };
      if (payload?.role === 'service_role') {
        return true;
      }
    } catch {
      // Not a standard JSON JWT; ignore
    }
  }

  return false;
}

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');

  app.get('/api/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    const urlMatch = firstNonEmptyEnv(URL_ENV_CANDIDATES);
    const keyMatch = firstNonEmptyEnv(PUBLISHABLE_KEY_ENV_CANDIDATES);

    if (!urlMatch && !keyMatch) {
      const hasOnlySecret = Boolean(
        process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
          process.env.SUPABASE_SECRET_KEY?.trim(),
      );

      if (hasOnlySecret) {
        return res.json({
          configured: false,
          mode: 'demo',
          supabaseUrl: null,
          supabasePublishableKey: null,
          error:
            'Only a server secret/service_role key was found. Configure the Supabase Project URL and Publishable (anon) key to enable Supabase mode.',
        });
      }

      return res.json({
        configured: false,
        mode: 'demo',
        supabaseUrl: null,
        supabasePublishableKey: null,
      });
    }

    if (!urlMatch || !keyMatch) {
      return res.json({
        configured: false,
        mode: 'demo',
        supabaseUrl: null,
        supabasePublishableKey: null,
        error: !urlMatch
          ? 'Supabase Publishable key is set, but the Supabase Project URL is missing.'
          : 'Supabase Project URL is set, but the Supabase Publishable (anon) key is missing.',
      });
    }

    if (!isValidHttpUrl(urlMatch.value)) {
      return res.json({
        configured: false,
        mode: 'demo',
        supabaseUrl: null,
        supabasePublishableKey: null,
        error: 'Configured Supabase Project URL is not a valid HTTPS URL.',
      });
    }

    if (isServiceRoleOrSecretKey(keyMatch.value)) {
      return res.json({
        configured: false,
        mode: 'demo',
        supabaseUrl: null,
        supabasePublishableKey: null,
        error:
          'A secret or service_role key was configured instead of a Supabase Publishable (anon) key. For security, PalamNest refuses to expose it to the browser.',
      });
    }

    return res.json({
      configured: true,
      mode: 'supabase',
      supabaseUrl: urlMatch.value,
      supabasePublishableKey: keyMatch.value,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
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
