import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, status, good, GOOD_HEADERS, WORDS } from './helpers.mjs';
import { CHECKS } from '../src/catalogue.mjs';
import { score } from '../src/analyse.mjs';

const ok = (html, opts = {}) => run(html, { headers: GOOD_HEADERS, ...opts });

test('a well built page passes every scored check', () => {
  const f = ok(good());
  const notPass = f.filter((x) => x.status !== 'pass' && x.status !== 'info');
  assert.deepEqual(notPass.map((x) => x.id), []);
  assert.equal(Object.values(score(f)).every((v) => v === 100), true);
});

test('every finding id exists in the catalogue and fixes are only on problems', () => {
  for (const f of ok(good())) assert.ok(CHECKS[f.id], f.id);
  const bad = run('<html><body></body></html>', { url: 'http://shop.test/' });
  for (const f of bad) {
    if (f.status === 'warn' || f.status === 'fail') assert.ok(f.fix, 'fix missing for ' + f.id);
    else assert.equal(f.fix, null);
  }
});

// Each pair: [check id, html that fails or warns, expected status, html that passes]
const pairs = [
  ['a11y.lang', good().replace(' lang="en"', ''), 'fail'],
  ['a11y.zoom', good().replace('initial-scale=1"', 'initial-scale=1, maximum-scale=1"'), 'fail'],
  ['a11y.zoom', good().replace('initial-scale=1"', 'initial-scale=1, user-scalable=no"'), 'fail'],
  ['a11y.alt', good('', '<img src=a><img src=b><img src=c><img src=d>'), 'fail'],
  ['a11y.alt', good('', '<img src=a>'), 'warn'],
  ['a11y.labels', good('', '<input type="email" name="e">'), 'warn'],
  ['a11y.link-names', good('', '<a href="/s"><svg viewBox="0 0 2 2"><path d="M0 0"/></svg></a>'), 'warn'],
  ['a11y.main', good().replace('<main id="main">', '<div>').replace('</main>', '</div>'), 'warn'],
  ['a11y.skip-link', good().replace('<a href="#main">Skip to content</a>', ''), 'warn'],
  ['speed.render-blocking', good('<script src="/a.js"></script>'), 'warn'],
  ['speed.render-blocking', good('<script src="/a.js"></script>'.repeat(4)), 'fail'],
  ['speed.script-count', good('', '<script src="/x.js" defer></script>'.repeat(16)), 'warn'],
  ['speed.lazy-images', good('', '<img src=a alt="" width=1 height=1>'.repeat(4)), 'warn'],
  ['speed.image-dimensions', good('', '<img src=a alt="" loading=lazy>'.repeat(4)), 'warn'],
  ['sec.mixed-content', good('', '<img src="http://cdn.test/a.png" alt="">'), 'fail'],
  ['seo.title', good().replace('<title>A good page title for testing</title>', ''), 'fail'],
  ['seo.title', good().replace('A good page title for testing', 'x'.repeat(70)), 'warn'],
  ['seo.description', good().replace(/<meta name="description"[^>]*>/, ''), 'fail'],
  ['seo.h1', good('', '<h1>Second</h1>'), 'warn'],
  ['seo.h1', good().replace('<h1>Title</h1>', ''), 'fail'],
  ['seo.canonical', good().replace(/<link rel="canonical"[^>]*>/, ''), 'warn'],
  ['seo.indexable', good('<meta name="robots" content="noindex">'), 'fail'],
  ['seo.social-preview', good().replace('<meta property="og:title" content="x">', ''), 'warn'],
  ['ai.structured-data', good().replace(/<script type="application\/ld\+json">.*?<\/script>/, ''), 'warn'],
  ['ai.structured-data', good().replace('"name":"x"}', '"name":"x",}'), 'fail'],
  ['ai.readable-without-js', good().replace(WORDS, '<p>Loading</p>'), 'fail'],
  ['ai.readable-without-js', good().replace(WORDS, '<p>' + 'word '.repeat(60) + '</p>'), 'warn'],
];
for (const [id, html, expected] of pairs) {
  test(`${id} reports ${expected} for its failing example`, () => assert.equal(status(ok(html), id), expected));
}

// False alarms found on real sites while tuning webwrightlabs.com/check. Each must stay a pass.
const falseAlarms = [
  ['a11y.alt', '<img src=a aria-hidden="true">', 'decorative image hidden from assistive tech'],
  ['a11y.alt', '<img src=a role="presentation">', 'presentation role'],
  ['a11y.alt', '<img src=a alt>', 'bare alt attribute is an empty alt'],
  ['a11y.alt', '<img :src="x">', 'Vue template image filled in later'],
  ['a11y.alt', '<script>var t = "<img src=x>";</script>', 'markup inside a script string'],
  ['a11y.alt', '<template><img src=x></template>', 'markup inside a template'],
  ['a11y.alt', '<!-- <img src=x> -->', 'markup inside a comment'],
  ['a11y.labels', '<label>Email <input type=email></label>', 'input wrapped in its label'],
  ['a11y.labels', '<label for="e">Email</label><input id="e">', 'label for'],
  ['a11y.labels', '<input aria-label="Search">', 'aria-label'],
  ['a11y.labels', '<input type="hidden" name="t"><input type="submit">', 'hidden and submit inputs'],
  ['a11y.labels', '<input name="hp_field" class="honeypot" tabindex="-1">', 'spam honeypot field'],
  ['a11y.labels', '<input placeholder="Search the shop">', 'placeholder counted as a fallback name'],
  ['a11y.link-names', '<a href="/" aria-label="Home"><svg></svg></a>', 'labelled icon link'],
  ['a11y.link-names', '<a href="/"><img src=logo alt="Home"></a>', 'image link with alt'],
  ['a11y.link-names', '<a href="/"><svg><title>Home</title></svg></a>', 'svg with a title'],
  ['a11y.link-names', '<a href="/" aria-hidden="true" tabindex="-1"></a>', 'hidden duplicate link'],
  ['a11y.link-names', '<a name="top"></a>', 'named anchor, not a link'],
  ['a11y.link-names', '<a href="/">Home</a>', 'plain text link'],
  ['sec.mixed-content', '<a href="http://old.test/">old site</a>', 'plain link to an http page is not mixed content'],
  ['sec.mixed-content', '<link rel="alternate" href="http://shop.test/feed">', 'alternate link is not loaded'],
];
for (const [id, extra, why] of falseAlarms) {
  test(`${id} stays a pass: ${why}`, () => assert.equal(status(ok(good('', extra)), id), 'pass'));
}

test('mixed content is not counted when the policy upgrades insecure requests', () => {
  const html = good('', '<img src="http://cdn.test/a.png" alt="">');
  const f = ok(html, { headers: { ...GOOD_HEADERS, 'content-security-policy': "default-src 'self'; upgrade-insecure-requests" } });
  assert.equal(status(f, 'sec.mixed-content'), 'pass');
});

test('security header checks', () => {
  const none = run(good());
  for (const id of ['sec.hsts', 'sec.csp', 'sec.nosniff', 'sec.framing', 'sec.referrer']) assert.equal(status(none, id), 'warn', id);
  assert.equal(status(ok(good(), { headers: { ...GOOD_HEADERS, 'content-security-policy': 'upgrade-insecure-requests' } }), 'sec.csp'), 'warn', 'a policy without script sources does not count');
  assert.equal(status(ok(good(), { headers: { ...GOOD_HEADERS, 'x-frame-options': '', 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" } }), 'sec.framing'), 'pass', 'frame-ancestors counts as framing protection');
  assert.equal(status(ok(good(), { headers: { ...GOOD_HEADERS, server: 'nginx/1.18.0' } }), 'sec.version-leak'), 'warn');
  assert.equal(status(ok(good(), { headers: { ...GOOD_HEADERS, server: 'cloudflare' } }), 'sec.version-leak'), 'pass');
});

test('http pages fail HTTPS and skip the checks that only apply to HTTPS', () => {
  const f = run(good(), { url: 'http://shop.test/', httpProbe: null });
  assert.equal(status(f, 'sec.https'), 'fail');
  assert.equal(status(f, 'sec.hsts'), 'absent');
  assert.equal(status(f, 'sec.mixed-content'), 'absent');
  assert.equal(status(f, 'sec.http-redirect'), 'absent');
});

test('http address that does not redirect is a warning', () => {
  assert.equal(status(ok(good(), { httpProbe: { chain: [{}], finalUrl: 'http://shop.test/' } }), 'sec.http-redirect'), 'warn');
});

test('server response time bands', () => {
  assert.equal(status(ok(good(), { ttfb: 799 }), 'speed.ttfb'), 'pass');
  assert.equal(status(ok(good(), { ttfb: 800 }), 'speed.ttfb'), 'warn');
  assert.equal(status(ok(good(), { ttfb: 1800 }), 'speed.ttfb'), 'fail');
});

test('HTML size bands and compression only for pages worth compressing', () => {
  assert.equal(status(ok(good(), { bytes: 600 * 1024 }), 'speed.html-size'), 'fail');
  assert.equal(status(ok(good(), { bytes: 200 * 1024 }), 'speed.html-size'), 'warn');
  assert.equal(status(ok(good(), { bytes: 5 * 1024 }), 'speed.compression'), 'absent');
  assert.equal(status(ok(good(), { bytes: 50 * 1024 }), 'speed.compression'), 'warn');
  assert.equal(status(ok(good(), { bytes: 50 * 1024, headers: { ...GOOD_HEADERS, 'content-encoding': 'br' } }), 'speed.compression'), 'pass');
});

test('X-Robots-Tag noindex header is caught', () => {
  assert.equal(status(ok(good(), { headers: { ...GOOD_HEADERS, 'x-robots-tag': 'noindex' } }), 'seo.indexable'), 'fail');
});

test('sitemap is found through robots.txt even when /sitemap.xml is missing', () => {
  assert.equal(status(ok(good(), { sitemap: { status: 404 } }), 'seo.sitemap'), 'pass');
  assert.equal(status(ok(good(), { sitemap: { status: 404 }, robots: { status: 200, text: 'User-agent: *\nAllow: /' } }), 'seo.sitemap'), 'warn');
});

test('llms.txt is information only and never changes a score', () => {
  const a = ok(good(), { llms: { status: 404 } }), b = ok(good(), { llms: { status: 200 } });
  assert.equal(status(a, 'ai.llms-txt'), 'info');
  assert.equal(status(b, 'ai.llms-txt'), 'info');
  assert.deepEqual(score(a), score(b));
});

test('structured data lists the types it found, including inside @graph', () => {
  const f = ok(good().replace('{"@type":"Organization","name":"x"}', '{"@graph":[{"@type":"WebSite"},{"@type":["Organization","LocalBusiness"]}]}'));
  assert.match(f.find((x) => x.id === 'ai.structured-data').detail, /WebSite, Organization, LocalBusiness/);
});
