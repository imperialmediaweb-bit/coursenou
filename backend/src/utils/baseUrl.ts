import type { Request } from 'express';

/**
 * The public origin of the site, for links that leave the app: payment
 * return URLs, email links, the legal pages.
 *
 * Each caller used to work this out for itself, and two of the answers were
 * wrong in ways that only showed in production. The payment controllers
 * interpolated FRONTEND_URL directly, so with it unset Stripe was handed
 * "undefined/billing" as a return URL and refused to open checkout at all.
 * The email and legal-page fallbacks were the literal domain this was built
 * on, so a copy deployed elsewhere would have sent its customers to someone
 * else's site.
 *
 * In order: what the operator configured; the domain Railway assigns to the
 * service, which it sets on its own; the host this request arrived on; and
 * finally the local server, which only a development machine should reach.
 */
export function getBaseUrl(req?: Request): string {
  const configured = process.env.FRONTEND_URL || process.env.PUBLIC_URL;
  if (configured) return trim(configured);

  const railway = process.env.RAILWAY_PUBLIC_DOMAIN;
  if (railway) return trim(railway.startsWith('http') ? railway : `https://${railway}`);

  const host = req?.get('host');
  if (req && host) return `${req.protocol}://${host}`;

  return `http://localhost:${process.env.PORT || 3001}`;
}

const trim = (url: string): string => url.replace(/\/+$/, '');
