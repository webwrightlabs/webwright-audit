import { analyse } from '../src/analyse.mjs';

// Builds the collected-data shape that analyse() takes, from a page and its headers.
export function page(html, { headers = {}, url = 'https://shop.test/', ttfb = 200, bytes, robots = { status: 200, text: 'User-agent: *\nAllow: /\nSitemap: https://shop.test/sitemap.xml' }, sitemap = { status: 200 }, llms = { status: 404 }, httpProbe = { chain: [{}, {}], finalUrl: 'https://shop.test/' } } = {}) {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return { html, bytes: bytes ?? Buffer.byteLength(html), H: (k) => h[k] || '', final: new URL(url), ttfb, robots, sitemap, llms, httpProbe };
}

export function run(html, opts) { return analyse(page(html, opts)); }
export function status(findings, id) { const f = findings.find((x) => x.id === id); return f ? f.status : 'absent'; }

export const GOOD_HEAD = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>A good page title for testing</title><meta name="description" content="A description long enough to pass the length check and short enough not to be cut off in search results."><link rel="canonical" href="https://shop.test/"><meta property="og:title" content="x"><script type="application/ld+json">{"@type":"Organization","name":"x"}</script>';
export const WORDS = '<p>' + 'Fresh coffee roasted every week and shipped to your door with care. '.repeat(14) + '</p>';
export const GOOD_BODY = '<a href="#main">Skip to content</a><main id="main"><h1>Title</h1>' + WORDS + '</main>';
export const GOOD_HEADERS = { 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'self'", 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin' };
export const good = (head = '', body = '') => `<!DOCTYPE html><html lang="en"><head>${GOOD_HEAD}${head}</head><body>${GOOD_BODY}${body}</body></html>`;
