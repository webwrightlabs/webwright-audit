import { AREAS } from '../src/analyse.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tone = (n) => (n >= 90 ? 'good' : n >= 50 ? 'mid' : 'low');

function column(kind, r) {
  const issues = r.findings.filter((f) => f.status === 'fail' || f.status === 'warn').length;
  return `<article class="col ${kind}">
<h3>${kind === 'broken' ? 'Before: the shop as many sites ship' : 'After: the same shop, fixed'}</h3>
<p class="big ${tone(r.overall)}">${r.overall}<small>/100</small></p>
<ul class="bars">${AREAS.map((a) => `<li><span>${esc(a)}</span><b class="${tone(r.scores[a])}" style="--w:${r.scores[a]}%">${r.scores[a]}</b></li>`).join('')}</ul>
<p class="muted">${issues} thing${issues === 1 ? '' : 's'} to fix · first response ${r.responseMs} ms</p>
<p class="links"><a href="reports/${kind}.html">Open the full report</a><a href="site/${kind}/">Open the page</a><a href="reports/${kind}.txt">Terminal output</a></p>
</article>`;
}

export function landing(results) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Webwright Audit live demo: a 10 second website health check</title>
<meta name="description" content="See Webwright Audit check a deliberately broken shop page and the same page fixed: AI readiness, accessibility, speed, security and search, with real reports.">
<meta property="og:title" content="Webwright Audit live demo">
<meta property="og:image" content="https://webwrightlabs.github.io/webwright-audit/social.png">
<link rel="canonical" href="https://webwrightlabs.github.io/webwright-audit/">
<style>
:root{--bg:#0b0e11;--panel:#12171c;--line:#232b33;--ink:#e9eef2;--mute:#a3afba;--good:#c6f24e;--mid:#f2b45a;--low:#ff7a6e}
*{box-sizing:border-box}html{background:var(--bg);color:var(--ink);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}body{margin:0}
a{color:var(--good)}a:focus-visible{outline:3px solid var(--good);outline-offset:2px}
.skip{position:absolute;left:-9999px}.skip:focus{left:1rem;top:1rem;background:var(--good);color:#0b0e11;padding:.5rem 1rem}
.wrap{max-width:1080px;margin:0 auto;padding:0 1.25rem}
header{padding:3rem 0 1rem}.brand{display:flex;gap:.6rem;align-items:center;color:var(--mute);font-size:.92rem}.brand b{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;background:var(--good);color:#0b0e11}
h1{font-size:clamp(2rem,5vw,3.3rem);line-height:1.08;margin:1.2rem 0 .8rem;max-width:18ch}
.lead{font-size:1.15rem;color:#cfd8df;max-width:60ch}
pre{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:1rem 1.2rem;overflow:auto;font-size:.95rem}code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1.2rem;margin:2rem 0}
.col{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:1.5rem}.col.fixed{border-color:#3d4a1c}
.col h3{margin:0;font-size:1.1rem}.big{font-size:3.4rem;font-weight:800;margin:.4rem 0}.big small{font-size:1rem;color:var(--mute);font-weight:400}
.good{color:var(--good)}.mid{color:var(--mid)}.low{color:var(--low)}
.bars{list-style:none;padding:0;margin:0 0 1rem;display:grid;gap:.45rem}.bars li{display:grid;grid-template-columns:8.5rem 1fr;align-items:center;gap:.6rem;font-size:.92rem}
.bars b{position:relative;display:block;height:1.4rem;border-radius:6px;background:#1c242c;font-size:.8rem;padding-left:.5rem;line-height:1.4rem;overflow:hidden;z-index:0}
.bars b:before{content:"";position:absolute;inset:0;width:var(--w);background:currentColor;opacity:.25;z-index:-1}
.muted{color:var(--mute)}.links{display:flex;flex-wrap:wrap;gap:.6rem 1.2rem}
h2{font-size:1.6rem;margin:3rem 0 .6rem}
.how{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1rem;list-style:none;padding:0}.how li{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:1.1rem}
.how strong{display:block;color:var(--good)}
.cta{margin:3rem 0;padding:1.6rem;border-radius:18px;border:1px solid #39461c;background:linear-gradient(135deg,#151c12,#12171c)}
.btn{display:inline-block;background:var(--good);color:#0b0e11;font-weight:700;text-decoration:none;padding:.7rem 1.2rem;border-radius:10px;margin:.6rem .6rem 0 0}.btn.ghost{background:transparent;color:var(--good);border:1px solid var(--good)}
footer{color:var(--mute);padding:1rem 0 3rem;font-size:.9rem}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<header>
<div class="brand"><b aria-hidden="true">W</b> Webwright Labs · open source</div>
<h1>A 10 second website health check.</h1>
<p class="lead">Webwright Audit checks any page for AI readiness, accessibility, speed, security and search basics, then lists what no machine can decide. One command, no install, no dependencies.</p>
<pre><code>npx github:webwrightlabs/webwright-audit https://your-site.com</code></pre>
</header>
<main id="main">
<h2>Live demo: one shop, before and after</h2>
<p class="muted">Demo Roastery is a made up shop. The broken version has the mistakes we see most often on real sites. The fixed version corrects every automated finding. Both reports below were written by the tool itself in this repository's build, not by hand.</p>
<div class="cols">${column('broken', results.broken)}${column('fixed', results.fixed)}</div>
<p class="muted">A perfect automated score is not a finished site. Keyboard use, reflow, screen reader flow and real visitor speed still need a person, so every report lists them.</p>

<h2>Use it in three ways</h2>
<ul class="how">
<li><strong>Command line</strong>Run it on any address. Add <code>--html report.html</code> for a report you can send to a client.</li>
<li><strong>GitHub Action</strong>Six lines of YAML add the report to every pull request and fail the build when a score drops below your budget.</li>
<li><strong>In your own code</strong><code>import { audit } from 'webwright-audit'</code> returns the scores and findings as plain data.</li>
</ul>
<pre><code>- uses: webwrightlabs/webwright-audit@v1
  with:
    url: https://your-site.com
    budget: accessibility=90,security=80</code></pre>

<aside class="cta" aria-label="Webwright Labs">
<p><strong>Want a person to check what a machine cannot?</strong></p>
<p>Webwright Labs is an AI and web engineering studio. We review keyboard use, screen reader flow, real speed and security by hand, and send a free findings report in plain language.</p>
<a class="btn" href="https://webwrightlabs.com/?utm_source=webwright-audit-demo#report">Get a free findings report</a><a class="btn ghost" href="https://github.com/webwrightlabs/webwright-audit">View the code on GitHub</a>
</aside>
</main>
<footer>Webwright Audit is MIT licensed and maintained by <a href="https://webwrightlabs.com">Webwright Labs</a>. Demo reports were generated on ${esc(results.fixed.checkedAt.slice(0, 10))}.</footer>
</div>
</body>
</html>
`;
}
