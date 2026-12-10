import type { CookieOptions } from 'express';

/**
 * Options for the refresh-token cookie, in one place.
 *
 * The app and the API share one origin, so the cookie never needs to travel
 * cross-site. SameSite=None would let another site trigger a refresh with the
 * user's cookie. Lax covers same-site requests and top-level navigation; in
 * development localhost:5173 and localhost:3001 are the same site, so Strict
 * works there.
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
