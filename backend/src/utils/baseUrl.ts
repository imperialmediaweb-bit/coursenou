import type { Request } from 'express';

/**
 * The public origin of the site, for links that leave the app: payment
 * return URLs, email links, the legal pages.
 *
 * Resolved in order: the configured FRONTEND_URL / PUBLIC_URL; the domain
 * Railway assigns the service; the host the request arrived on; and the local
 * server, which only a development machine should reach. Never a hardcoded
 * domain, so a copy deployed elsewhere links to itself.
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
