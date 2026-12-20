// Writes the check table in README.md from src/catalogue.mjs. With --check, fails if the README is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { CHECKS } from '../src/catalogue.mjs';

const file = new URL('../README.md', import.meta.url);
const start = '<!-- checks:start -->', end = '<!-- checks:end -->';
const rows = Object.entries(CHECKS).map(([id, c]) => `| ${c.area} | ${c.label} | ${c.ref} | \`${id}\` |`);
const table = [start, '', '| Area | Check | Standard | Id |', '|---|---|---|---|', ...rows, '', end].join('\n');
const readme = readFileSync(file, 'utf8');
const next = readme.replace(new RegExp(start + '[\\s\\S]*?' + end), table);
if (process.argv.includes('--check')) {
  if (next !== readme) { console.error('README check table is out of date. Run: npm run docs'); process.exit(1); }
  console.log('README check table is up to date (' + rows.length + ' checks).');
} else {
  writeFileSync(file, next);
  console.log('Wrote ' + rows.length + ' checks to README.md');
}
