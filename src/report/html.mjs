import { AREAS } from '../analyse.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const tone = (n) => (n == null ? 'na' : n >= 90 ? 'good' : n >= 50 ? 'mid' : 'low');
const word = { pass: 'Pass', warn: 'Improve', fail: 'Fix', info: 'Info' };

function ring(label, n) {
  const r = 36, L = 2 * Math.PI * r, off = n == null ? L : L * (1 - n / 100);
  return `<li class="score ${tone(n)}"><svg viewBox="0 0 86 86" aria-hidden="true"><circle cx="43" cy="43" r="${r}" class="track"/><circle cx="43" cy="43" r="${r}" class="bar" stroke-dasharray="${L.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 43 43)"/></svg><span class="num" aria-hidden="true">${n ?? 'n/a'}</span><span class="lbl">${esc(label)}<span class="sr"> score ${n ?? 'not available'} out of 100</span></span></li>`;
}

// A standalone, printable report. No external requests, so it opens offline and in CI artifacts.
export function html(r, { budget = null } = {}) {
  const host = r.name || new URL(r.url).host;
  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  const sections = AREAS.map((area) => {
    const fs = r.findings.filter((f) => f.area === area).sort((a, b) => order[a.status] - order[b.status]);
    if (!fs.length) return '';
    return `<section aria-labelledby="h-${area.replace(/\W+/g, '-').toLowerCase()}"><h2 id="h-${area.replace(/\W+/g, '-').toLowerCase()}">${esc(area)} <span class="pill ${tone(r.scores[area])}"><span class="sr">score </span>${r.scores[area] ?? 'n/a'}<span class="sr"> out of 100</span></span></h2><ul class="findings">${fs
      .map((f) => `<li class="f ${f.status}"><span class="st" aria-hidden="true">${word[f.status]}</span><div><h3><span class="sr">${word[f.status]}: </span>${esc(f.label)}${f.ref ? ` <small>${esc(f.ref)}</small>` : ''}</h3><p>${esc(f.detail)}</p>${f.fix ? `<p class="fix"><strong>Fix:</strong> ${esc(f.fix)}</p>` : ''}</div></li>`)
      .join('')}</ul></section>`;
  }).join('');
  const budgetHtml = budget ? `<section aria-labelledby="h-budget"><h2 id="h-budget">Budget ${budget.ok ? '<span class="pill good">passed</span>' : '<span class="pill low">failed</span>'}</h2><ul class="findings">${budget.rows.map((b) => `<li class="f ${b.ok ? 'pass' : 'fail'}"><span class="st" aria-hidden="true">${b.ok ? 'Pass' : 'Fix'}</span><div><h3><span class="sr">${b.ok ? 'Pass' : 'Fix'}: </span>${esc(b.area)}</h3><p>Score ${b.got}, minimum ${b.min}.</p></div></li>`).join('')}</ul></section>` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Website health check: ${esc(host)} | Webwright Audit</title>
<style>
:root{--bg:#0b0e11;--panel:#12171c;--line:#232b33;--ink:#e9eef2;--mute:#a3afba;--good:#c6f24e;--mid:#f2b45a;--low:#ff7a6e}
*{box-sizing:border-box}html{background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
body{margin:0}a{color:var(--good)}a:focus-visible,summary:focus-visible{outline:3px solid var(--good);outline-offset:2px}main:focus{outline:none}
.skip{position:absolute;left:-9999px}.skip:focus{left:1rem;top:1rem;background:var(--good);color:#0b0e11;padding:.5rem 1rem;z-index:2}
.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
header,main,footer{max-width:960px;margin:0 auto;padding:0 1.25rem}
header{padding-top:2.5rem}.brand{display:flex;align-items:center;gap:.6rem;color:var(--mute);font-size:.9rem;letter-spacing:.02em}
.brand b{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:7px;background:var(--good);color:#0b0e11;font-weight:800}
h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.15;margin:1.2rem 0 .4rem;word-break:break-word}
.meta{color:var(--mute);margin:0 0 2rem}.meta span+span:before{content:" · "}
.scores{list-style:none;padding:1.5rem;margin:0 0 2rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:1rem;background:var(--panel);border:1px solid var(--line);border-radius:16px}
.score{display:grid;justify-items:center;position:relative;text-align:center}.score svg{width:92px;height:92px}
.track{fill:none;stroke:var(--line);stroke-width:7}.bar{fill:none;stroke-width:7;stroke-linecap:round}
.good .bar{stroke:var(--good)}.mid .bar{stroke:var(--mid)}.low .bar{stroke:var(--low)}.na .bar{stroke:none}
.num{position:absolute;top:30px;font-size:1.6rem;font-weight:700}.lbl{margin-top:.35rem;color:var(--mute);font-size:.92rem}
.overall{border-left:1px solid var(--line)}
h2{font-size:1.3rem;margin:2.2rem 0 .8rem;display:flex;align-items:center;gap:.6rem}
.pill{font-size:.85rem;padding:.1rem .6rem;border-radius:99px;border:1px solid currentColor}.pill.good{color:var(--good)}.pill.mid{color:var(--mid)}.pill.low{color:var(--low)}
.findings{list-style:none;margin:0;padding:0;display:grid;gap:.6rem}
.f{display:grid;grid-template-columns:5.5rem 1fr;gap:1rem;padding:1rem 1.1rem;background:var(--panel);border:1px solid var(--line);border-radius:12px}
.f h3{font-size:1rem;margin:0 0 .2rem}.f h3 small{color:var(--mute);font-weight:400;font-size:.82rem;margin-left:.4rem}.f p{margin:.15rem 0;color:#cfd8df}
.st{align-self:start;font-size:.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;padding:.25rem .5rem;border-radius:6px;text-align:center}
.pass .st{background:rgba(198,242,78,.14);color:var(--good)}.warn .st{background:rgba(242,180,90,.16);color:var(--mid)}.fail .st{background:rgba(255,122,110,.16);color:var(--low)}.info .st{background:#1c242c;color:var(--mute)}
.fix{color:var(--ink)!important}.fix strong{color:var(--good)}
.manual{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:1rem 1.25rem 1rem 2.5rem}.manual li{margin:.3rem 0}.manual small{color:var(--mute)}
.cta{margin:2.5rem 0;padding:1.5rem;border-radius:16px;background:linear-gradient(135deg,#151c12,#12171c);border:1px solid #39461c}
.cta p{margin:.2rem 0}.cta a{display:inline-block;margin-top:.8rem;background:var(--good);color:#0b0e11;font-weight:700;text-decoration:none;padding:.65rem 1.1rem;border-radius:10px}
footer{color:var(--mute);font-size:.88rem;padding-bottom:3rem}
@media (max-width:560px){.f{grid-template-columns:1fr}.st{justify-self:start}.overall{border-left:0}}
@media print{html{background:#fff;color:#111}.scores,.f,.manual,.cta{background:#fff;border-color:#ccc}.f p,.fix,.lbl,.meta,footer,.brand,.f h3 small,.manual small{color:#333!important}.fix strong,a,.pill,.st,.pass .st,.warn .st,.fail .st,.info .st{color:#111!important;background:#fff!important}.pill,.st{border:1px solid #111}.cta a{border:1px solid #111}}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
<div class="brand"><b aria-hidden="true">W</b> Webwright Audit · website health check</div>
<h1>${esc(host)}</h1>
<p class="meta"><span>${esc(r.platform)}</span><span>first response ${r.responseMs} ms</span><span>${r.htmlKb} KB HTML</span><span>checked <time datetime="${esc(r.checkedAt)}">${esc(r.checkedAt.slice(0, 10))}</time></span></p>
</header>
<main id="main" tabindex="-1">
<h2 class="sr">Scores</h2>
<ul class="scores">${AREAS.map((a) => ring(a, r.scores[a])).join('')}${ring('Overall', r.overall).replace('class="score', 'class="score overall')}</ul>
${budgetHtml}
${sections}
<section aria-labelledby="h-manual"><h2 id="h-manual">What no automated check can decide</h2>
<p>A clean automated report is not the same as an accessible, fast and secure site. These need a person:</p>
<ul class="manual">${r.manual.map((m) => `<li>${esc(m.label)} <small>${esc(m.ref)}</small></li>`).join('')}</ul></section>
<aside class="cta" aria-label="Free findings report">
<p><strong>Want a person to check the rest?</strong></p>
<p>Webwright Labs reviews the things above by hand and sends a free findings report, in plain language, with what to fix first.</p>
<a href="https://webwrightlabs.com/?utm_source=webwright-audit#report">Get a free findings report</a>
</aside>
</main>
<footer><p>Generated by <a href="https://github.com/webwrightlabs/webwright-audit">Webwright Audit</a> ${esc(r.version)}, open source from <a href="https://webwrightlabs.com">Webwright Labs</a>, an AI and web engineering studio. Results describe the page as our checker received it at the time shown.</p></footer>
</body>
</html>
`;
}
