import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli.mjs';
import { parseBudget, checkBudget } from '../src/budget.mjs';
import { good, GOOD_HEADERS } from './helpers.mjs';

let server, base;
before(async () => {
  server = createServer((req, res) => {
    if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html', ...GOOD_HEADERS }).end(good());
    if (req.url === '/moved') return res.writeHead(301, { location: '/' }).end();
    if (req.url === '/robots.txt') return res.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nAllow: /\nSitemap: /sitemap.xml');
    if (req.url === '/gone') return res.writeHead(410).end('gone');
    res.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function cli(args) {
  let o = '', e = '';
  const code = await main(args, { out: (s) => (o += s), err: (s) => (e += s) });
  return { code, o, e };
}

test('--help and --version exit 0', async () => {
  assert.match((await cli(['--help'])).o, /Usage/);
  assert.match((await cli(['-v'])).o, /^\d+\.\d+\.\d+\n$/);
});

test('missing address and unknown option exit 2', async () => {
  assert.equal((await cli([])).code, 2);
  assert.equal((await cli(['--nope', 'x'])).code, 2);
});

test('a bad budget is explained and exits 2', async () => {
  const r = await cli([base, '--budget', 'speedy=90']);
  assert.equal(r.code, 2);
  assert.match(r.e, /not understood/);
});

test('end to end: follows redirects, writes every format, JSON is complete', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wwa-'));
  const r = await cli([base + '/moved', '--json', '--html', join(dir, 'r.html'), '--md', join(dir, 'r.md'), '--json-out', join(dir, 'r.json')]);
  assert.equal(r.code, 0, r.e);
  const j = JSON.parse(r.o);
  assert.equal(j.url, base + '/');
  assert.equal(j.tool, 'webwright-audit');
  assert.equal(j.scores.Accessibility, 100);
  assert.ok(j.scores.Security > 0 && j.scores.Security < 100, 'plain http lowers security but the headers still count');
  assert.ok(j.manual.length >= 5);
  assert.match(readFileSync(join(dir, 'r.html'), 'utf8'), /<html lang="en">/);
  assert.match(readFileSync(join(dir, 'r.md'), 'utf8'), /## Webwright Audit/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'r.json'), 'utf8')).scores, j.scores);
});

test('budget not met exits 1, met exits 0', async () => {
  assert.equal((await cli([base, '--budget', 'security=100', '--no-color'])).code, 1);
  assert.equal((await cli([base, '--budget', 'accessibility=90', '--no-color'])).code, 0);
});

test('HTTP errors exit 2 with a plain explanation', async () => {
  const r = await cli([base + '/gone']);
  assert.equal(r.code, 2);
  assert.match(r.e, /HTTP 410/);
});

test('unreachable host exits 2', async () => {
  const r = await cli(['http://127.0.0.1:9/', '--timeout', '2000']);
  assert.equal(r.code, 2);
});

test('budget parsing', () => {
  assert.deepEqual(parseBudget('a11y=90, seo:70'), { Accessibility: 90, Search: 70 });
  assert.equal(parseBudget('80').Security, 80);
  assert.deepEqual(parseBudget(''), {});
  const b = checkBudget({ overall: 70, scores: { Accessibility: 95, Speed: 60 } }, { Accessibility: 90, Speed: 70, overall: 60 });
  assert.equal(b.ok, false);
  assert.deepEqual(b.rows.filter((r) => !r.ok).map((r) => r.area), ['Speed']);
});

test('GitHub job summary is written when the runner provides one', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wwa-'));
  process.env.GITHUB_STEP_SUMMARY = join(dir, 'summary.md');
  try { await cli([base, '--no-color']); } finally { delete process.env.GITHUB_STEP_SUMMARY; }
  assert.ok(existsSync(join(dir, 'summary.md')));
  assert.match(readFileSync(join(dir, 'summary.md'), 'utf8'), /Webwright Audit/);
});

test('a robot check page is refused instead of being scored', async () => {
  const s = createServer((req, res) => res.writeHead(200, { 'content-type': 'text/html' }).end('<html><head><title>Just a moment...</title></head><body><div id="cf-chl-widget"></div></body></html>'));
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  try {
    const r = await cli([`http://127.0.0.1:${s.address().port}/`]);
    assert.equal(r.code, 2);
    assert.match(r.e, /robot check/);
  } finally { s.close(); }
});
