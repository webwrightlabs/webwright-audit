// Serves the demo shop twice, on two origins: once the way many real sites are served
// (slow host, version banners, no protective headers, no robots.txt or sitemap), once fixed.
// GitHub Pages cannot set response headers, so the demo reports are produced against this
// server in CI and published as files. The pages themselves are also on Pages for anyone to open.
import { createServer } from 'node:https';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../demo/site/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };

const FIXED_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'; frame-ancestors 'self'; upgrade-insecure-requests",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

export function demoServer(kind, { key, cert }) {
  const fixed = kind === 'fixed';
  return createServer({ key, cert }, async (req, res) => {
    const url = new URL(req.url, 'https://localhost');
    const base = fixed ? { server: 'demo' } : { server: 'Apache/2.4.41 (Ubuntu)', 'x-powered-by': 'PHP/7.4.3' };
    if (fixed) Object.assign(base, FIXED_HEADERS);
    if (fixed && url.pathname === '/robots.txt') return send(res, 200, base, 'User-agent: *\nAllow: /\n\nSitemap: https://' + req.headers.host + '/sitemap.xml\n', '.txt');
    if (fixed && url.pathname === '/sitemap.xml') return send(res, 200, base, '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://' + req.headers.host + '/site/fixed/</loc></url></urlset>', '.xml');
    if (fixed && url.pathname === '/llms.txt') return send(res, 200, base, '# Demo Roastery\n\n> A demo coffee shop used to show what Webwright Audit checks.\n', '.txt');
    if (!url.pathname.startsWith('/site/')) return send(res, 404, base, 'Not found', '.txt');
    let path = normalize(decodeURIComponent(url.pathname.slice('/site/'.length)));
    if (path.startsWith('..')) return send(res, 404, base, 'Not found', '.txt');
    if (path.endsWith('/') || path === '.') path = join(path, 'index.html');
    try {
      const body = await readFile(join(ROOT, path));
      // The slow host is part of the demo: it waits on purpose, like an overloaded shared server.
      if (!fixed && extname(path) === '.html') await new Promise((r) => setTimeout(r, 1900));
      send(res, 200, base, body, extname(path), req.headers['accept-encoding']);
    } catch { send(res, 404, base, 'Not found', '.txt'); }
  });
}

function send(res, status, headers, body, ext, accept = '') {
  let b = Buffer.from(body);
  const h = { ...headers, 'content-type': TYPES[ext] || 'application/octet-stream' };
  if (/gzip/.test(accept) && b.length > 1024 && headers.server === 'demo') { b = gzipSync(b); h['content-encoding'] = 'gzip'; }
  res.writeHead(status, h);
  res.end(b);
}
