// The only file that touches the network. It decides nothing: it fetches the page and
// the few site files the rules need, and hands them to analyse().

export const UA = 'WebwrightAudit/1.0 (+https://github.com/webwrightlabs/webwright-audit)';

export function normaliseUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) throw new Error('Give a website address, for example: webwright-audit https://example.com');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  const u = new URL(s);
  if (!/^https?:$/.test(u.protocol)) throw new Error('Only http and https addresses can be checked.');
  u.hash = '';
  return u;
}

async function fetchChain(url, { timeout, method = 'GET' }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const chain = [];
  let current = url.href, res = null, t0 = 0;
  try {
    for (let hop = 0; hop < 8; hop++) {
      t0 = performance.now();
      res = await fetch(current, { method, redirect: 'manual', signal: ctrl.signal, headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'accept-language': 'en', 'accept-encoding': 'br, gzip' } });
      chain.push({ url: current, status: res.status });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) { current = new URL(loc, current).href; try { await res.body?.cancel(); } catch {} continue; }
      break;
    }
    return { res, chain, finalUrl: current, ttfb: Math.round(performance.now() - t0) };
  } finally {
    clearTimeout(timer);
  }
}

async function readCapped(res, max) {
  if (!res.body) return { text: '', bytes: 0 };
  const reader = res.body.getReader();
  const chunks = []; let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes <= max) chunks.push(value); else { try { await reader.cancel(); } catch {} break; }
  }
  return { text: new TextDecoder('utf-8').decode(Buffer.concat(chunks)), bytes };
}

async function siteFile(url, timeout, withText) {
  try {
    const r = await fetchChain(url, { timeout });
    const text = withText && r.res.status === 200 ? (await readCapped(r.res, 200000)).text : (await r.res.body?.cancel(), '');
    return { status: r.res.status, text };
  } catch { return null; }
}

export async function collect(target, { timeout = 15000 } = {}) {
  const url = normaliseUrl(target);
  const main = await fetchChain(url, { timeout });
  if (main.res.status >= 400) throw new Error('The site answered with HTTP ' + main.res.status + ', so the page could not be checked.' + (main.res.status === 403 || main.res.status === 429 ? ' Many large sites turn away automated checks; try a site you manage.' : ''));
  const body = await readCapped(main.res, 5_000_000);
  // A robot check or challenge page is not the real page, so scoring it would be unfair to the site.
  const titleText = ((body.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  const challenge = /^(just a moment|attention required|access denied|robot check|pardon our interruption|are you a robot|security check|one more step|verifying you are human)/i.test(titleText)
    || (body.bytes < 80000 && /cf-chl-|challenge-platform|px-captcha|_Incapsula_Resource|captcha-delivery|perimeterx|datadome/i.test(body.text) && !/<h1\b/i.test(body.text));
  if (challenge) throw new Error('The site showed a robot check instead of the real page, so it could not be scored fairly. Many large sites do this to automated tools.');
  const final = new URL(main.finalUrl);
  const headers = main.res.headers;
  const H = (k) => headers.get(k) || '';
  // Node's fetch decodes the body, so the wire encoding is read from the header.
  const [httpProbe, robots, sitemap, llms] = await Promise.all([
    final.protocol === 'https:' ? fetchChain(new URL('http://' + final.host + final.pathname), { timeout: Math.min(timeout, 8000) }).then((r) => (r.res.body?.cancel(), { chain: r.chain, finalUrl: r.finalUrl })).catch(() => null) : null,
    siteFile(new URL('/robots.txt', final.origin), 8000, true),
    siteFile(new URL('/sitemap.xml', final.origin), 8000, false),
    siteFile(new URL('/llms.txt', final.origin), 8000, false),
  ]);
  return {
    html: body.text, bytes: body.bytes, H, headers: Object.fromEntries(headers), final, ttfb: main.ttfb,
    chain: main.chain, httpProbe, robots, sitemap, llms,
  };
}
