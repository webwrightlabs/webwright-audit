import { collect } from './collect.mjs';
import { analyse, score, AREAS } from './analyse.mjs';
import { detectPlatform } from './platform.mjs';
import { MANUAL } from './catalogue.mjs';

export const VERSION = '1.0.1';

// Builds the report object from collected data. Pure, so tests can drive it with fixtures.
export function buildReport(c, { checkedAt = new Date().toISOString() } = {}) {
  const findings = analyse(c);
  const scores = score(findings);
  const vals = AREAS.map((a) => scores[a]).filter((v) => v != null);
  return {
    tool: 'webwright-audit', version: VERSION,
    url: c.final.href, checkedAt,
    platform: detectPlatform(c.html, c.H),
    responseMs: c.ttfb, htmlKb: Math.round(c.bytes / 1024),
    overall: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
    scores, findings, manual: MANUAL,
  };
}

export async function audit(url, opts = {}) {
  return buildReport(await collect(url, opts));
}

export { AREAS };
