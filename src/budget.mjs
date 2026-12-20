import { AREAS } from './analyse.mjs';

const KEYS = { ai: 'AI readiness', accessibility: 'Accessibility', a11y: 'Accessibility', speed: 'Speed', security: 'Security', search: 'Search', seo: 'Search', overall: 'overall' };

// "accessibility=90,security=80" or "80" (every area and overall).
export function parseBudget(spec) {
  const out = {};
  if (spec == null || spec === '') return out;
  const s = String(spec).trim();
  if (/^\d+$/.test(s)) { for (const a of AREAS) out[a] = +s; return out; }
  for (const part of s.split(',')) {
    const m = part.trim().match(/^([a-z0-9]+)\s*[=:]\s*(\d{1,3})$/i);
    if (!m || !KEYS[m[1].toLowerCase()]) throw new Error('Budget "' + part.trim() + '" is not understood. Use names like accessibility=90,security=80 (ai, accessibility, speed, security, search, overall).');
    out[KEYS[m[1].toLowerCase()]] = Math.min(100, +m[2]);
  }
  return out;
}

export function checkBudget(report, budget) {
  const rows = [];
  for (const [k, min] of Object.entries(budget)) {
    const got = k === 'overall' ? report.overall : report.scores[k];
    if (got == null) continue;
    rows.push({ area: k, min, got, ok: got >= min });
  }
  return { rows, ok: rows.every((r) => r.ok) };
}
