import DOMPurify from 'dompurify';

/**
 * Cleans HTML written in the admin editor before it is put into a page.
 *
 * Blog posts and legal pages are admin-authored HTML shown to every visitor.
 * The CSP blocks inline handlers but not `javascript:` links, so the HTML is
 * sanitised before rendering: scripts, handlers and dangerous URLs are
 * dropped, ordinary formatting is kept.
 */
export function safeHtml(html: string): { __html: string } {
  return { __html: DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }) };
}
