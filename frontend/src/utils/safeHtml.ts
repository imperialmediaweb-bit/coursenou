import DOMPurify from 'dompurify';

/**
 * Cleans HTML written in the admin editor before it is put into a page.
 *
 * Blog posts and the legal pages are authored as HTML and shown to every
 * visitor. Only administrators can write them, but an administrator account
 * is exactly the one worth stealing: the site's Content-Security-Policy blocks
 * inline event handlers, yet still lets a `javascript:` link run when clicked,
 * and anything that runs here can read the visitor's session. DOMPurify drops
 * scripts, event handlers and dangerous URLs and keeps ordinary formatting.
 */
export function safeHtml(html: string): { __html: string } {
  return { __html: DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }) };
}
