import { getEnv } from './env';

/**
 * Validates whether an incoming HTTP request origin is authorized.
 * Protects state-changing endpoints (POST/PUT/PATCH/DELETE) against Cross-Site Request Forgery (CSRF).
 */
export function isAllowedOrigin(originHeader: string | null, request: Request, requestUrl: URL): boolean {
  if (!originHeader) return true;

  try {
    const originUrl = new URL(originHeader);
    const originHost = originUrl.host.toLowerCase();
    const originHostname = originUrl.hostname.toLowerCase();

    // 1. Allow local development environments unconditionally
    const isLocal =
      originHostname === 'localhost' ||
      originHostname === '127.0.0.1' ||
      originHostname === '0.0.0.0' ||
      originHostname === '::1' ||
      originHostname.endsWith('.local');

    if (isLocal) {
      return true;
    }

    // 2. Allow modern browser verified same-origin
    const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
    if (secFetchSite === 'same-origin') {
      return true;
    }

    // 3. Match against incoming Host / X-Forwarded-Host headers
    const hostHeader = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').toLowerCase();
    if (hostHeader && (originHost === hostHeader || originHost === hostHeader.split(':')[0])) {
      return true;
    }

    // 4. Match against URL host
    const expectedHost = requestUrl.host.toLowerCase();
    if (originHost === expectedHost || originHostname === requestUrl.hostname.toLowerCase()) {
      return true;
    }

    // 5. Match against production domains & Vercel preview environments
    const siteEnv = getEnv('SITE');
    const allowedSiteHost = siteEnv ? new URL(siteEnv).host.toLowerCase() : 'kinbosoft.com';
    if (
      originHost === allowedSiteHost ||
      originHost === 'kinbosoft.com' ||
      originHost === 'www.kinbosoft.com' ||
      originHost.endsWith('.vercel.app')
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}
