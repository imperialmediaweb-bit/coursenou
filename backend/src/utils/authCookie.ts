import type { CookieOptions } from 'express';

/**
 * Options for the refresh-token cookie, in one place.
 *
 * These were copied into five handlers, and every copy carried the same
 * mistake: SameSite=None in production. Express serves the app and the API
 * from one origin, so the cookie never needs to travel cross-site — and
 * allowing it to, combined with a CORS policy that echoed back any origin,
 * meant any page a signed-in user visited could call /api/auth/refresh with
 * their cookie and read the access token in the response.
 *
 * Lax keeps the cookie on same-site requests and top-level navigation, which
 * is everything this app does. In development the API runs on its own port,
 * but localhost:5173 and localhost:3001 are still the same site, so Strict
 * works there too.
 */
export function refreshCookieOptions(overrides: Partial<CookieOptions> = {}): CookieOptions {
  const production = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? 'lax' : 'strict',
    path: '/',
    ...overrides,
  };
}
