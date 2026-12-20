// Pure analysis: takes what was collected from a page and returns findings.
// No network, no clock, no randomness, so every rule is driven by fixtures in test/.
//
// These rules are the same rules that run behind webwrightlabs.com/check. They were
// tuned against 58 real websites, and every false alarm found there is a fixture here.

import { CHECKS } from './catalogue.mjs';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

export const AREAS = ['AI readiness', 'Accessibility', 'Speed', 'Security', 'Search'];

const AI_CRAWLERS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'CCBot'];

function attr(tag, name) {
  const m = tag.match(new RegExp('\\s' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'));
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null;
}

// Template syntax from Vue, Alpine and Angular: such tags are filled in later by a script,
// so judging their raw attributes produces false alarms.
const TEMPLATE_ATTR = /\s(v-[\w-]+|x-[\w-]+|@[\w.:-]+|:[\w-]+|\[[\w.-]+\]|\(\w+\))\s*=/;

export function parseRobots(text) {
  // Returns groups of { agents: [...], rules: [{ allow: bool, path }] } per RFC 9309.
  const groups = [];
  let cur = null, lastWasAgent = false;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!cur) continue;
      if (key === 'disallow') cur.rules.push({ allow: false, path: val });
      else if (key === 'allow') cur.rules.push({ allow: true, path: val });
    }
  }
  return groups;
}

// True when robots.txt keeps this agent away from the home page.
// Groups naming the agent win over the * group (RFC 9309); Allow wins a tie.
export function blocksRoot(groups, agent) {
  const a = agent.toLowerCase();
  let g = groups.filter((x) => x.agents.includes(a));
  if (!g.length) g = groups.filter((x) => x.agents.includes('*'));
  const rules = g.flatMap((x) => x.rules).filter((r) => r.path === '/' || r.path === '/*' || r.path === '/$');
  if (!rules.length) return false;
  return !rules.some((r) => r.allow);
}

export function visibleText(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<template\b[\s\S]*?<\/template>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {object} c
 * @param {string} c.html           page HTML
 * @param {number} c.bytes          HTML size in bytes
 * @param {(name:string)=>string} c.H  response header lookup ('' when absent)
 * @param {URL} c.final             final URL after redirects
 * @param {number} c.ttfb           ms until the response started
 * @param {{chain:Array, finalUrl:string}|null} [c.httpProbe]  result of requesting the http:// address
 * @param {{status:number, text:string}|null} [c.robots]
 * @param {{status:number}|null} [c.sitemap]
 * @param {{status:number}|null} [c.llms]
 */
export function analyse(c) {
  const out = [];
  const add = (id, status, detail) => {
    const meta = CHECKS[id];
    if (!meta) throw new Error('Unknown check ' + id);
    out.push({ id, area: meta.area, status, label: meta.label, detail, ref: meta.ref || null, fix: status === 'pass' || status === 'info' ? null : meta.fix });
  };
  const html = c.html, H = c.H;
  const head = (html.match(/<head[\s\S]*?<\/head>/i) || [html.slice(0, 60000)])[0];
  const metaBy = (key, val) => {
    const re = /<meta\b[^>]*>/gi; let m;
    while ((m = re.exec(head))) { const v = attr(m[0], key); if (v && v.toLowerCase() === val) return attr(m[0], 'content'); }
    return null;
  };
  const isHttps = c.final.protocol === 'https:';
  const vis = html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<template\b[\s\S]*?<\/template>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const imgs = vis.match(/<img\b[^>]*>/gi) || [];

  // ---------- AI readiness ----------
  const ldBlocks = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const types = new Set(); let badLd = 0;
  for (const b of ldBlocks) {
    try {
      const walk = (n) => {
        if (Array.isArray(n)) return n.forEach(walk);
        if (n && typeof n === 'object') {
          const t = n['@type']; if (t) [].concat(t).forEach((x) => types.add(String(x)));
          if (n['@graph']) walk(n['@graph']);
        }
      };
      walk(JSON.parse(b.trim()));
    } catch { badLd++; }
  }
  if (!ldBlocks.length) add('ai.structured-data', 'warn', 'The page does not describe itself in a format that Google and AI answer engines can read (JSON-LD structured data).');
  else if (badLd) add('ai.structured-data', 'fail', (ldBlocks.length === 1 ? 'The structured data block is' : badLd + ' of ' + ldBlocks.length + ' structured data blocks are') + ' not valid JSON, so search engines and AI tools ignore ' + (ldBlocks.length === 1 ? 'it.' : 'them.'));
  else add('ai.structured-data', 'pass', 'Structured data found' + (types.size ? ' (' + [...types].slice(0, 6).join(', ') + ')' : '') + '. Google and AI answer engines can read what this page is about.');

  const words = visibleText(html).split(' ').filter((w) => /[a-z]{2,}/i.test(w)).length;
  add('ai.readable-without-js', words >= 120 ? 'pass' : words >= 40 ? 'warn' : 'fail',
    words >= 120 ? words + ' words of real content arrive in the HTML itself, so crawlers that do not run JavaScript can read the page.'
      : 'Only ' + words + ' words arrive before JavaScript runs. Most AI crawlers do not run JavaScript, so they may see a nearly empty page.');

  if (c.robots && c.robots.status === 200) {
    const groups = parseRobots(c.robots.text);
    const blocked = AI_CRAWLERS.filter((a) => blocksRoot(groups, a));
    if (blocksRoot(groups, 'Googlebot')) add('ai.crawler-access', 'fail', 'robots.txt blocks every crawler from the whole site, including search engines and AI answer engines.');
    else if (blocked.length) add('ai.crawler-access', 'info', 'robots.txt blocks ' + blocked.join(', ') + '. That is a valid choice, but pages blocked from these crawlers cannot be cited in their AI answers.');
    else add('ai.crawler-access', 'pass', 'AI answer engines such as ChatGPT search, Claude and Perplexity are allowed to read the site.');
  } else {
    add('ai.crawler-access', 'pass', 'No robots.txt rules block AI answer engines.');
  }
  if (c.llms) add('ai.llms-txt', 'info', c.llms.status === 200 ? 'An llms.txt file is published. It is an emerging convention, so it is reported for information only.' : 'No llms.txt file. It is an emerging, optional convention, so this is information only and never lowers the score.');


  // ---------- Accessibility ----------
  const htmlTag = (html.match(/<html\b[^>]*>/i) || [''])[0];
  const lang = attr(htmlTag, 'lang');
  add('a11y.lang', lang ? 'pass' : 'fail', lang ? 'Language is set (' + lang + '), so screen readers pronounce text correctly.' : 'No language is set on the page, so screen readers may read it in the wrong language.');
  const vp = metaBy('name', 'viewport') || '';
  const noZoom = /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?(?!\d)/i.test(vp);
  add('a11y.zoom', !vp || noZoom ? 'fail' : 'pass', !vp ? 'No mobile viewport tag, so the page may not fit phone screens.' : noZoom ? 'Pinch zoom is blocked, which makes text hard to read for many people.' : 'People can pinch to zoom on phones.');
  const noAlt = imgs.filter((t) => !TEMPLATE_ATTR.test(t) && !/\salt(\s*=|[\s>/]|$)/i.test(t) && !/aria-hidden\s*=\s*["']?true|role\s*=\s*["']?(presentation|none)/i.test(t)).length;
  add('a11y.alt', noAlt === 0 ? 'pass' : noAlt > 3 ? 'fail' : 'warn', imgs.length === 0 ? 'No images on this page.' : noAlt === 0 ? 'All ' + imgs.length + ' images have an alt attribute.' : (imgs.length === 1 ? 'The only image has' : noAlt + ' of ' + imgs.length + ' images have') + ' no alt attribute, so screen reader users miss them.');
  const forIds = new Set();
  for (const l of vis.match(/<label\b[^>]*\bfor\s*=\s*["']?([^"'\s>]+)/gi) || []) { const m = l.match(/for\s*=\s*["']?([^"'\s>]+)/i); if (m) forIds.add(m[1]); }
  const wrapped = new Set();
  for (const b of vis.match(/<label\b[^>]*>[\s\S]*?<\/label>/gi) || []) for (const t of b.match(/<(input|select|textarea)\b[^>]*>/gi) || []) wrapped.add(t);
  const inputs = (vis.match(/<(input|select|textarea)\b[^>]*>/gi) || []).filter((t) => !TEMPLATE_ATTR.test(t) && !/type\s*=\s*["']?(hidden|submit|button|reset|image)/i.test(t) && !/aria-hidden\s*=\s*["']?true/i.test(t) && !(/tabindex\s*=\s*["']?-1/i.test(t) && /_honey|honeypot|\bhp\b/i.test(t)));
  const unlabelled = inputs.filter((t) => { const id = attr(t, 'id'); return !wrapped.has(t) && !(id && forIds.has(id)) && !attr(t, 'aria-label') && !attr(t, 'aria-labelledby') && !attr(t, 'title') && !(attr(t, 'placeholder') || '').trim(); }).length;
  add('a11y.labels', unlabelled === 0 ? 'pass' : 'warn', inputs.length === 0 ? 'No form fields on this page.' : unlabelled === 0 ? 'All ' + inputs.length + ' form fields appear to have labels.' : (inputs.length === 1 ? 'The only form field' : unlabelled + ' of ' + inputs.length + ' form fields') + ' may have no label, so screen reader users cannot tell what to type.');
  // A link has a name when it has text, a label, a titled SVG or an image with alt text.
  const emptyLinks = [...vis.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].filter(([, at, inner]) => {
    if (!/\shref\s*=/i.test(' ' + at) || TEMPLATE_ATTR.test(' ' + at)) return false;
    if (/aria-label(ledby)?\s*=\s*["']?[^"'\s>]|\stitle\s*=\s*["']?[^"'\s>]|aria-hidden\s*=\s*["']?true/i.test(' ' + at)) return false;
    if (/<img\b[^>]*\salt\s*=\s*("[^"]*\S[^"]*"|'[^']*\S[^']*'|[^\s>"']+)/i.test(inner)) return false;
    if (/<title\b[^>]*>\s*\S/i.test(inner) || /aria-label\s*=\s*["']?[^"'\s>]/i.test(inner)) return false;
    return inner.replace(/<[^>]+>/g, '').replace(/&nbsp;|\s/g, '') === '';
  }).length;
  add('a11y.link-names', emptyLinks === 0 ? 'pass' : 'warn', emptyLinks === 0 ? 'No empty links found.' : (emptyLinks === 1 ? '1 link looks' : emptyLinks + ' links look') + ' empty (icon only, no text or label), so screen readers announce only "link".');
  const hasMain = /<main\b|role\s*=\s*["']?main/i.test(html);
  add('a11y.main', hasMain ? 'pass' : 'warn', hasMain ? 'Screen reader users can jump straight to the main content.' : 'No main landmark, so screen reader users cannot jump to the main content.');
  const skip = /href\s*=\s*["']#(main|content|maincontent|main-content|skip)/i.test(html) || /skip to (main )?content/i.test(html);
  add('a11y.skip-link', skip ? 'pass' : 'warn', skip ? 'Keyboard users can skip past the menu.' : 'No skip link found, so keyboard users must tab through the whole menu on every page.');

  // ---------- Speed ----------
  const ms = c.ttfb;
  add('speed.ttfb', ms < 800 ? 'pass' : ms < 1800 ? 'warn' : 'fail', 'The first response took ' + ms + ' ms' + (ms < 800 ? ', which is quick.' : ms < 1800 ? '. Under 800 ms is a good target.' : '. That is slow and delays everything else on the page.'));
  const kb = Math.round(c.bytes / 1024);
  add('speed.html-size', kb < 150 ? 'pass' : kb < 500 ? 'warn' : 'fail', kb + ' KB of HTML' + (kb < 150 ? ', which is lean.' : kb < 500 ? '. Heavy HTML slows the first view on phones.' : '. Very heavy HTML, often from page builders or inline data.'));
  const scripts = (html.match(/<script\b[^>]*\bsrc\s*=/gi) || []).length;
  add('speed.script-count', scripts <= 15 ? 'pass' : scripts <= 30 ? 'warn' : 'fail', scripts + ' external script files' + (scripts <= 15 ? '.' : '. Each one adds download and processing time, especially on phones.'));
  const blocking = (head.match(/<script\b(?![^>]*\b(async|defer|type\s*=\s*["']?module))[^>]*\bsrc\s*=/gi) || []).length;
  add('speed.render-blocking', blocking === 0 ? 'pass' : blocking <= 3 ? 'warn' : 'fail', blocking === 0 ? 'No scripts in the head block the first paint.' : (blocking === 1 ? '1 script in the head loads' : blocking + ' scripts in the head load') + ' before the page can show anything.');
  const lazy = imgs.filter((t) => /loading\s*=\s*["']?lazy/i.test(t)).length;
  add('speed.lazy-images', imgs.length <= 3 || lazy > 0 ? 'pass' : 'warn', imgs.length <= 3 ? 'Few images on this page.' : lazy > 0 ? lazy + ' of ' + imgs.length + ' images wait until they are needed.' : 'None of the ' + imgs.length + ' images use lazy loading, so they all download at once.');
  const sized = imgs.filter((t) => attr(t, 'width') && attr(t, 'height')).length;
  add('speed.image-dimensions', imgs.length === 0 || sized / imgs.length >= 0.8 ? 'pass' : 'warn', imgs.length === 0 ? 'No images on this page.' : sized / imgs.length >= 0.8 ? sized + ' of ' + imgs.length + ' images declare width and height, so the page does not jump while it loads.' : (sized ? 'Only ' + sized + ' of ' + imgs.length : 'None of the ' + imgs.length) + ' images declare width and height, so the page can jump while it loads.');
  const enc = H('content-encoding');
  if (kb >= 10) add('speed.compression', /br|gzip|zstd|deflate/i.test(enc) ? 'pass' : 'warn', /br|gzip|zstd|deflate/i.test(enc) ? 'The HTML is sent compressed (' + enc + ').' : 'The HTML is sent uncompressed, so it takes longer to download.');

  // ---------- Security ----------
  add('sec.https', isHttps ? 'pass' : 'fail', isHttps ? 'The page loads over HTTPS, so data between visitors and the site is encrypted.' : 'The page loads without HTTPS. Browsers mark it Not secure.');
  if (c.httpProbe) {
    const ok = c.httpProbe.chain.length > 1 && /^https:/.test(c.httpProbe.finalUrl);
    add('sec.http-redirect', ok ? 'pass' : 'warn', ok ? 'Visitors who type the old http address are moved to the secure version.' : 'The http address does not move visitors to the secure version.');
  }
  const hsts = H('strict-transport-security');
  if (isHttps) add('sec.hsts', hsts ? 'pass' : 'warn', hsts ? 'Browsers are told to always open the secure version of this site.' : 'Browsers are not told to always use the secure version, so a first visit could start unprotected.');
  const csp = H('content-security-policy');
  add('sec.csp', csp && /(default|script)-src/i.test(csp) ? 'pass' : 'warn', csp ? (/(default|script)-src/i.test(csp) ? 'The site limits where code can load from, which blocks many injected scripts.' : 'A policy is set, but it does not yet limit where scripts can load from.') : 'No policy limits where code can load from.');
  const nosniff = /nosniff/i.test(H('x-content-type-options'));
  add('sec.nosniff', nosniff ? 'pass' : 'warn', nosniff ? 'Browsers are told not to guess file types.' : 'Browsers may guess file types, which attackers can abuse.');
  const framing = H('x-frame-options') || (/frame-ancestors/i.test(csp) ? 'csp' : '');
  add('sec.framing', framing ? 'pass' : 'warn', framing ? 'Other sites cannot show this page inside a hidden frame.' : 'Other sites could show this page inside a hidden frame to trick visitors into clicking.');
  add('sec.referrer', H('referrer-policy') ? 'pass' : 'warn', H('referrer-policy') ? 'Limits how much of the page address is shared with other sites.' : 'Full page addresses may be shared with other sites when visitors click away.');
  const leak = [H('server'), H('x-powered-by')].filter((v) => /\d+\.\d+/.test(v));
  add('sec.version-leak', leak.length ? 'warn' : 'pass', leak.length ? 'The server announces exact software versions (' + leak.join(', ').slice(0, 80) + '), which helps attackers find known holes.' : 'The server does not announce exact software versions.');
  if (isHttps) {
    const upgrade = /upgrade-insecure-requests/i.test(csp);
    const code = html.replace(/<!--[\s\S]*?-->/g, '');
    const mixed = upgrade ? 0 : (code.match(/<(?:script|img|iframe|source|video|audio|embed)\b[^>]*\ssrc\s*=\s*["']http:\/\/[^"']+/gi) || []).length
      + (code.match(/<link\b[^>]*>/gi) || []).filter((t) => /\shref\s*=\s*["']?http:\/\//i.test(t) && /\srel\s*=\s*["']?[^"'>]*\b(stylesheet|preload|modulepreload|icon|manifest)\b/i.test(t)).length;
    add('sec.mixed-content', mixed ? 'fail' : 'pass', mixed ? (mixed === 1 ? '1 file loads' : mixed + ' files load') + ' over plain http on a secure page. Browsers may block them.' : 'Every file on the page loads securely.');
  }

  // ---------- Search ----------
  const title = ((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  add('seo.title', !title ? 'fail' : title.length < 10 || title.length > 65 ? 'warn' : 'pass', !title ? 'The page has no title, so Google has to invent one.' : '"' + title.slice(0, 90) + '" (' + title.length + ' characters' + (title.length > 65 ? ', likely cut off in Google' : title.length < 10 ? ', very short' : '') + ').');
  const desc = (metaBy('name', 'description') || '').trim();
  add('seo.description', !desc ? 'fail' : desc.length < 50 || desc.length > 165 ? 'warn' : 'pass', !desc ? 'No meta description, so Google picks its own text for the search snippet.' : desc.length + ' characters' + (desc.length > 165 ? ', likely cut off in Google.' : desc.length < 50 ? ', too short to earn the click.' : ', a good length.'));
  const h1s = (vis.match(/<h1\b/gi) || []).length;
  add('seo.h1', h1s === 1 ? 'pass' : h1s === 0 ? 'fail' : 'warn', h1s === 1 ? 'The page has one clear main heading.' : h1s === 0 ? 'No H1 heading. Search engines and screen readers use it to understand the page.' : plural(h1s, 'H1 heading', 'H1 headings') + '. One clear main heading works best.');
  const canon = (head.match(/<link\b[^>]*rel\s*=\s*["']?canonical[^>]*>/i) || [])[0];
  add('seo.canonical', canon ? 'pass' : 'warn', canon ? 'The main address of this page is set.' : 'No main address set, so duplicate versions of the page can compete in Google.');
  const robotsMeta = (metaBy('name', 'robots') || '') + ' ' + H('x-robots-tag');
  add('seo.indexable', /noindex/i.test(robotsMeta) ? 'fail' : 'pass', /noindex/i.test(robotsMeta) ? 'This page tells search engines not to index it, so it cannot appear in search.' : 'Nothing on the page blocks search engines from listing it.');
  const og = metaBy('property', 'og:title') || metaBy('property', 'og:image');
  add('seo.social-preview', og ? 'pass' : 'warn', og ? 'Links shared on LinkedIn, Facebook and WhatsApp get a proper preview.' : 'No sharing details are set, so shared links may show a poor preview.');
  if (c.robots) add('seo.robots-txt', c.robots.status === 200 ? 'pass' : 'warn', c.robots.status === 200 ? 'robots.txt found.' : 'No robots.txt found.');
  const smInRobots = c.robots && /^\s*sitemap:/im.test(c.robots.text || '');
  if (c.robots || c.sitemap) {
    const smOk = smInRobots || (c.sitemap && c.sitemap.status === 200);
    add('seo.sitemap', smOk ? 'pass' : 'warn', smOk ? 'A sitemap helps search engines find every page.' : 'No sitemap found, so search engines have to discover pages on their own.');
  }

  return out;
}

export function score(findings) {
  const areas = {};
  for (const f of findings) {
    if (f.status === 'info') continue;
    const a = areas[f.area] || (areas[f.area] = { pass: 0, warn: 0, fail: 0 });
    a[f.status]++;
  }
  const scores = {};
  for (const k of AREAS) {
    const a = areas[k];
    if (!a) { scores[k] = null; continue; }
    const n = a.pass + a.warn + a.fail;
    scores[k] = n ? Math.round((100 * (a.pass + 0.5 * a.warn)) / n) : null;
  }
  return scores;
}
