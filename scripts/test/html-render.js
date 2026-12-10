/**
 * Admin-authored HTML is cleaned before it reaches a visitor's page.
 *
 * Blog posts and the legal pages are written as HTML and shown to everyone.
 * The site's Content-Security-Policy already blocks inline event handlers, but
 * still lets a `javascript:` link run when it is clicked — so a compromised
 * administrator account could plant one on a public page and read the session
 * of whoever clicks it. This has to be checked in a real browser: the cleaning
 * happens there, and a curl of the page would only see the app shell.
 *
 * Usage: DATABASE_URL=... BASE_URL=... node scripts/test/html-render.js
 */
const path = require('path');
const { chromium } = require('playwright');

const REPO = path.resolve(__dirname, '..', '..');
const BASE = process.env.BASE_URL || 'http://localhost:4020';
const { PrismaClient } = require(path.join(REPO, 'backend', 'node_modules', '@prisma', 'client'));

let pass = 0;
let fail = 0;
const ck = (label, ok, detail = '') => {
  if (ok) {
    pass += 1;
    console.log(`PASS  ${label}`);
  } else {
    fail += 1;
    console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

const PAYLOAD = [
  '<p id="kept">Ordinary paragraph that must survive.</p>',
  '<a id="js-link" href="javascript:window.__pwned=1">Click me</a>',
  '<img id="bad-img" src="x" onerror="window.__pwned=2">',
  '<script>window.__pwned=3</script>',
  '<iframe id="frame" src="javascript:window.__pwned=4"></iframe>',
  '<a id="good-link" href="https://example.com/article">A normal link</a>',
].join('\n');

(async () => {
  const prisma = new PrismaClient();
  const slug = `render-check-${Date.now()}`;
  await prisma.blog.create({
    data: { title: 'Render check', slug, content: PAYLOAD, published: true },
  });

  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}
  );
  const page = await browser.newPage();

  try {
    await page.goto(`${BASE}/blog/${slug}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#kept', { timeout: 15000 }).catch(() => {});

    ck('ordinary formatting survives', (await page.locator('#kept').count()) === 1);
    ck('ordinary links survive', (await page.locator('#good-link').count()) === 1);

    const jsHref = await page
      .locator('#js-link')
      .evaluateAll((els) => els.map((e) => e.getAttribute('href') || ''));
    ck(
      'a javascript: link loses its script',
      jsHref.every((href) => !/^\s*javascript:/i.test(href)),
      JSON.stringify(jsHref)
    );

    const handlers = await page
      .locator('#bad-img')
      .evaluateAll((els) => els.map((e) => e.getAttribute('onerror')));
    ck('event-handler attributes are removed', handlers.every((h) => h === null), JSON.stringify(handlers));

    ck('script tags are removed', (await page.locator('article script, .prose script').count()) === 0);
    ck('iframes are removed', (await page.locator('#frame').count()) === 0);

    if ((await page.locator('#js-link').count()) > 0) {
      await page.locator('#js-link').click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    const pwned = await page.evaluate(() => window.__pwned || null);
    ck('nothing in the post ran, even after a click', pwned === null, `__pwned = ${pwned}`);
  } finally {
    await browser.close();
    await prisma.blog.deleteMany({ where: { slug } });
    await prisma.$disconnect();
  }

  console.log(`\n==== HTML RENDERING: ${pass} PASS / ${fail} FAIL ====`);
  process.exit(fail === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
