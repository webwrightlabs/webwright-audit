import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReport } from '../src/audit.mjs';
import { html } from '../src/report/html.mjs';
import { markdown } from '../src/report/markdown.mjs';
import { terminal } from '../src/report/terminal.mjs';
import { page, good } from './helpers.mjs';

const broken = buildReport(page('<html><head><title>x</title></head><body><img src="a"><a href="/"><svg></svg></a><input></body></html>', { url: 'https://shop.test/' }), { checkedAt: '2026-12-20T10:00:00.000Z' });

test('report text never contains em or en dashes', () => {
  for (const s of [html(broken), markdown(broken), terminal(broken, { color: false, verbose: true })]) assert.doesNotMatch(s, /[\u2013\u2014]/);
});

test('HTML report escapes page content', () => {
  const r = buildReport(page(good().replace('A good page title for testing', '<script>alert(1)</script> title text'), {}), { checkedAt: '2026-12-20T10:00:00.000Z' });
  const out = html(r);
  assert.doesNotMatch(out, /<script>alert/);
  assert.match(out, /&lt;script&gt;alert/);
});

test('HTML report is itself accessible at the basics', () => {
  const out = html(broken);
  assert.match(out, /<html lang="en">/);
  assert.match(out, /<main id="main">/);
  assert.match(out, /Skip to content/);
  assert.equal((out.match(/<h1\b/g) || []).length, 1);
  assert.doesNotMatch(out, /<(script|link)\b[^>]*(src|href)="http/i, 'no external requests');
});

test('Markdown table cells cannot be broken by a pipe in page content', () => {
  const r = buildReport(page(good().replace('A good page title for testing', 'Shop | Home | A very long title that goes on and on past the limit'), {}), { checkedAt: '2026-12-20T10:00:00.000Z' });
  const row = markdown(r).split('\n').find((l) => l.includes('Page title'));
  assert.match(row, /Shop \\\| Home/);
});

test('terminal output shows failures first and hides passes unless verbose', () => {
  const t = terminal(broken, { color: false });
  assert.match(t, /FAIL/);
  assert.match(t, /checks passed \(show them with --verbose\)/);
  assert.ok(terminal(broken, { color: false, verbose: true }).length > t.length);
});

test('overall is the mean of the area scores', () => {
  const vals = Object.values(broken.scores).filter((v) => v != null);
  assert.equal(broken.overall, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
});
