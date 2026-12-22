<p align="center">
  <img src=".github/assets/banner.png" alt="Webwright Audit: a 10 second website health check for AI readiness, accessibility, speed, security and search" width="100%">
</p>

<p align="center">
  <a href="https://github.com/webwrightlabs/webwright-audit/actions/workflows/ci.yml"><img src="https://github.com/webwrightlabs/webwright-audit/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/webwrightlabs/webwright-audit/releases"><img src="https://img.shields.io/github/v/release/webwrightlabs/webwright-audit?color=c6f24e&labelColor=0b0e11" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-c6f24e?labelColor=0b0e11" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/dependencies-0-c6f24e?labelColor=0b0e11" alt="No dependencies">
  <a href="https://webwrightlabs.com"><img src="https://img.shields.io/badge/by-Webwright%20Labs-c6f24e?labelColor=0b0e11" alt="Built by Webwright Labs"></a>
</p>

# Webwright Audit

**What it is.** A 10 second health check for any web page: AI readiness, accessibility, speed, security and search, with a plain fix for every finding.<br>
**Who it is for.** Developers, agencies and site owners who want a quick, honest check before launch and on every pull request.<br>
**Try it.** `npx github:webwrightlabs/webwright-audit https://your-site.com`

**[Open the live demo](https://webwrightlabs.github.io/webwright-audit/)**: one shop page with common mistakes, the same page fixed, and the real reports for both.

<p align="center">
  <img src=".github/assets/demo.png" alt="Terminal output of Webwright Audit on the broken demo shop: scores for five areas, then each finding with its WCAG or standard reference and a one line fix." width="100%">
</p>

## Why it exists

Most site problems we fix at Webwright Labs are not exotic. A form field without a label. A staging `noindex` that went live. Four tracking scripts blocking the first paint. A product list that only exists after JavaScript runs, so AI answer engines see an empty page. A server announcing its PHP version.

Each one takes seconds to spot if you know where to look, and each one costs real visitors, rankings or trust while nobody looks. Webwright Audit looks, in about ten seconds, without installing anything.

It is deliberately honest about its limits. Every report ends with the things no automated check can decide, such as keyboard use, reflow and screen reader flow. A perfect score here means the basics are right, not that the site is finished.

## Quick start

```bash
# Check a page (Node 20 or newer, nothing to install)
npx github:webwrightlabs/webwright-audit https://your-site.com

# Write a standalone HTML report you can send to a client
npx github:webwrightlabs/webwright-audit https://your-site.com --html report.html

# Fail when a score drops below your budget (exit code 1)
npx github:webwrightlabs/webwright-audit https://your-site.com --budget accessibility=90,security=80
```

<p align="center">
  <img src=".github/assets/report.png" alt="The HTML report: score rings for AI readiness, accessibility, speed, security, search and overall, followed by each finding with a status, the standard it maps to and the fix." width="80%">
</p>

## GitHub Action

Add the report to every pull request and keep scores from slipping:

```yaml
name: Website health
on: [pull_request, workflow_dispatch]
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: webwrightlabs/webwright-audit@v1
        with:
          url: https://staging.your-site.com
          budget: accessibility=90,security=80
```

The report appears in the job summary, the HTML report is uploaded as an artifact, and the step fails when a score is below its budget.

| Input | Default | What it does |
|---|---|---|
| `url` | required | Page to check |
| `budget` | none | Minimum scores, for example `accessibility=90,security=80` or `80` for every area |
| `html-report` | `webwright-audit.html` | HTML report file, uploaded as an artifact |
| `summary` | `true` | Write the report to the job summary |

Outputs: `overall` (score out of 100) and `report-json` (path to the full JSON report).

## As a library

```bash
npm install github:webwrightlabs/webwright-audit
```

```js
import { audit } from 'webwright-audit';

const report = await audit('https://your-site.com');
console.log(report.overall, report.scores);
for (const f of report.findings.filter((f) => f.status !== 'pass')) console.log(f.label, f.fix);
```

## What it checks

Five areas, each scored out of 100. A check that passes counts fully, an improvement counts half, a failure counts nothing. Information only findings never change a score.

<!-- checks:start -->

| Area | Check | Standard | Id |
|---|---|---|---|
| AI readiness | Structured data AI can read | schema.org JSON-LD | `ai.structured-data` |
| AI readiness | Readable without JavaScript | Server rendered content | `ai.readable-without-js` |
| AI readiness | AI answer engines allowed | RFC 9309 robots.txt | `ai.crawler-access` |
| AI readiness | llms.txt (information only) | llmstxt.org | `ai.llms-txt` |
| Accessibility | Page language set | WCAG 3.1.1 | `a11y.lang` |
| Accessibility | Zoom allowed on phones | WCAG 1.4.4 | `a11y.zoom` |
| Accessibility | Image descriptions (alt text) | WCAG 1.1.1 | `a11y.alt` |
| Accessibility | Form fields have labels | WCAG 1.3.1, 4.1.2 | `a11y.labels` |
| Accessibility | Links have readable names | WCAG 2.4.4, 4.1.2 | `a11y.link-names` |
| Accessibility | Main content landmark | WCAG 1.3.1, 2.4.1 | `a11y.main` |
| Accessibility | Skip to content link | WCAG 2.4.1 | `a11y.skip-link` |
| Speed | Server response time | Time to First Byte | `speed.ttfb` |
| Speed | Page HTML size | Transfer size | `speed.html-size` |
| Speed | Number of script files | Total Blocking Time | `speed.script-count` |
| Speed | Render blocking scripts | First Contentful Paint | `speed.render-blocking` |
| Speed | Images load lazily | Largest Contentful Paint | `speed.lazy-images` |
| Speed | Image sizes set (no layout jumps) | Cumulative Layout Shift | `speed.image-dimensions` |
| Speed | HTML compressed | Transfer size | `speed.compression` |
| Security | Secure connection (HTTPS) | TLS | `sec.https` |
| Security | http redirects to https | TLS | `sec.http-redirect` |
| Security | Always opens the secure address (HSTS) | RFC 6797 | `sec.hsts` |
| Security | Protection against injected code (CSP) | Content-Security-Policy | `sec.csp` |
| Security | File type protection | X-Content-Type-Options | `sec.nosniff` |
| Security | Protection against fake overlays | X-Frame-Options, frame-ancestors | `sec.framing` |
| Security | Referrer policy set | Referrer-Policy | `sec.referrer` |
| Security | Software versions hidden | Server, X-Powered-By | `sec.version-leak` |
| Security | No insecure files on a secure page | Mixed content | `sec.mixed-content` |
| Search | Page title | title element | `seo.title` |
| Search | Meta description | meta description | `seo.description` |
| Search | One main heading (H1) | Heading structure | `seo.h1` |
| Search | Main address set (canonical) | rel=canonical | `seo.canonical` |
| Search | Allowed in search results | robots meta, X-Robots-Tag | `seo.indexable` |
| Search | Social sharing preview | Open Graph | `seo.social-preview` |
| Search | robots.txt present | RFC 9309 | `seo.robots-txt` |
| Search | Sitemap found | sitemaps.org | `seo.sitemap` |

<!-- checks:end -->

Every check has a failing and a passing example in [`test/rules.test.mjs`](test/rules.test.mjs), plus the false alarms we found on real sites and fixed, so they cannot come back.

## Options

```
--json                 Print the report as JSON
--markdown             Print the report as Markdown
--html <file>          Also write a standalone HTML report
--md <file>            Also write a Markdown report
--json-out <file>      Also write the JSON report
--budget <spec>        Minimum scores, e.g. "accessibility=90,security=80" or "80"
--name <text>          Name shown at the top of the reports
--verbose              List passed checks too
--timeout <ms>         Network timeout (default 15000)
--no-color             Plain output
```

Exit codes: `0` checked and budget met, `1` budget not met, `2` could not check.

## Accessibility of the HTML report

A tool that checks accessibility should pass its own test. The HTML report that `--html` writes was tested on 22 December 2026 in Chromium, on three real reports: one with findings, one clean, and one with a failed budget.

| What we tested | Result |
|---|---|
| axe-core 4.14.1, WCAG 2.0, 2.1 and 2.2 Level A and AA rules | No violations on all three reports, on screen and with print styles applied |
| Text contrast on screen | 4.5:1 or higher everywhere; score numbers are 15.4:1 on their panel |
| Keyboard | Every link can be reached and used in reading order, with no keyboard trap |
| Focus | Always visible, a 3 pixel outline with at least 13:1 contrast against its background |
| Skip link | Leads straight to the main content |
| Reflow and text spacing | Single column at 320 CSS pixels and at the width of 200% zoom, no sideways scrolling, and still intact with the WCAG 1.4.12 text spacing settings applied |
| Print | Dark text on white, so the printed report keeps readable contrast |
| Colour | Never the only signal: every finding says Fix, Improve, Info or Pass in words, and every score is a number in text |
| Structure | One h1, a logical heading order, a main landmark, a named region per area, the page language set and a descriptive page title |
| Score rings | Decorative and hidden from assistive technology; each score is also given as text, for example "score 50 out of 100" |
| Moving parts | None: one static HTML file with no scripts, no animations, no time limits and no external requests |

What this does not cover: the report was tested in Chromium only, and only the HTML report was tested, not the terminal output, the Markdown report or the Action summary. A test like this is evidence for the criteria above, not a claim that every WCAG criterion is met. If you find a barrier, please [open an issue](https://github.com/webwrightlabs/webwright-audit/issues/new) and we will fix it.

## Honest limits

- It reads the HTML and headers the server sends. It does not run JavaScript or measure real visitor speed, so it is a quick check, not a full audit.
- Scores describe one page at one moment, as our checker received it.
- Automated accessibility checks find only part of what WCAG asks for. The manual list in every report names the rest.
- `llms.txt` is reported for information only, because it is an emerging convention rather than a standard.

## Need a person, not a tool?

Webwright Labs is an AI and web engineering studio. We fix what this tool finds, and we check the things no tool can: keyboard and screen reader flow, real speed on phones, and security beyond headers. Every engagement starts with a free findings report in plain language.

**[Get a free findings report](https://webwrightlabs.com/?utm_source=github-webwright-audit#report)** · [webwrightlabs.com](https://webwrightlabs.com)

## Contributing

False alarm reports are the most useful issue you can open. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

Built and maintained by [Webwright Labs](https://webwrightlabs.com), led by [Abdullah Shabbir](https://github.com/BuildWithAbdullah). MIT licensed.
