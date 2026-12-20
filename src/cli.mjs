import { writeFile, appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { audit, VERSION } from './audit.mjs';
import { terminal } from './report/terminal.mjs';
import { markdown } from './report/markdown.mjs';
import { html } from './report/html.mjs';
import { parseBudget, checkBudget } from './budget.mjs';

export const HELP = `Webwright Audit ${VERSION}
A 10 second website health check: AI readiness, accessibility, speed, security and search.

Usage
  webwright-audit <url> [options]

Options
  --json                 Print the report as JSON
  --markdown             Print the report as Markdown
  --html <file>          Also write a standalone HTML report to <file>
  --md <file>            Also write a Markdown report to <file>
  --json-out <file>      Also write the JSON report to <file>
  --budget <spec>        Minimum scores, for example "accessibility=90,security=80" or "80"
  --name <text>          Name shown at the top of the reports (default: the host)
  --verbose              List passed checks too
  --timeout <ms>         Network timeout (default 15000)
  --no-color             Plain output
  -v, --version          Print the version
  -h, --help             Show this help

Exit codes
  0  checked, budget met (or no budget)
  1  checked, budget not met
  2  could not check (bad address, network error, HTTP error)

https://github.com/webwrightlabs/webwright-audit`;

export async function main(argv, { out = (s) => process.stdout.write(s), err = (s) => process.stderr.write(s) } = {}) {
  let a;
  try {
    a = parseArgs({ args: argv, allowPositionals: true, options: {
      json: { type: 'boolean' }, markdown: { type: 'boolean' }, html: { type: 'string' }, md: { type: 'string' }, 'json-out': { type: 'string' },
      budget: { type: 'string' }, name: { type: 'string' }, verbose: { type: 'boolean' }, timeout: { type: 'string' }, 'no-color': { type: 'boolean' },
      version: { type: 'boolean', short: 'v' }, help: { type: 'boolean', short: 'h' },
    } });
  } catch (e) { err(e.message + '\n\n' + HELP + '\n'); return 2; }
  const o = a.values;
  if (o.help) { out(HELP + '\n'); return 0; }
  if (o.version) { out(VERSION + '\n'); return 0; }
  if (a.positionals.length !== 1) { err('Give exactly one website address.\n\n' + HELP + '\n'); return 2; }
  let budgetSpec;
  try { budgetSpec = parseBudget(o.budget); } catch (e) { err(e.message + '\n'); return 2; }
  let r;
  try { r = await audit(a.positionals[0], { timeout: o.timeout ? +o.timeout : 15000 }); }
  catch (e) { err('Could not check ' + a.positionals[0] + ': ' + (e.name === 'AbortError' ? 'the site did not answer in time.' : e.cause?.code ? e.cause.code : e.message) + '\n'); return 2; }
  if (o.name) r.name = o.name;
  const budget = Object.keys(budgetSpec).length ? checkBudget(r, budgetSpec) : null;
  if (o.html) await writeFile(o.html, html(r, { budget }));
  if (o.md) await writeFile(o.md, markdown(r, { budget }));
  if (o['json-out']) await writeFile(o['json-out'], JSON.stringify({ ...r, budget }, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY && process.env.WEBWRIGHT_AUDIT_SUMMARY !== 'false') await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown(r, { budget }));
  if (o.json) out(JSON.stringify({ ...r, budget }, null, 2) + '\n');
  else if (o.markdown) out(markdown(r, { budget }));
  else out(terminal(r, { color: o['no-color'] ? false : undefined, verbose: o.verbose, budget }));
  return budget && !budget.ok ? 1 : 0;
}
