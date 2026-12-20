import { AREAS } from '../analyse.mjs';

const useColor = (opt) => opt ?? (process.stdout.isTTY && !process.env.NO_COLOR);

export function terminal(r, { color, verbose = false, budget = null } = {}) {
  const c = useColor(color);
  const paint = (code) => (s) => (c ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  const green = paint('38;2;198;242;78'), amber = paint('38;2;242;180;90'), red = paint('38;2;255;107;94'), dim = paint('2'), bold = paint('1');
  const byScore = (n) => (n == null ? dim('n/a') : n >= 90 ? green(n) : n >= 50 ? amber(n) : red(n));
  const mark = { pass: green('pass'), warn: amber('warn'), fail: red('FAIL'), info: dim('info') };
  const L = [];
  L.push('');
  L.push(bold('Webwright Audit') + dim('  ' + r.url));
  L.push(dim(`${r.platform} | first response ${r.responseMs} ms | ${r.htmlKb} KB HTML`));
  L.push('');
  L.push('  ' + AREAS.map((a) => `${a} ${byScore(r.scores[a])}`).join(dim('  |  ')));
  L.push('  ' + bold('Overall ') + byScore(r.overall));
  for (const area of AREAS) {
    const fs = r.findings.filter((f) => f.area === area && (verbose || f.status !== 'pass'));
    if (!fs.length) continue;
    L.push('');
    L.push(bold(area));
    for (const f of fs) {
      L.push(`  ${mark[f.status]}  ${f.label}${f.ref ? dim('  ' + f.ref) : ''}`);
      L.push(dim('        ' + f.detail));
      if (f.fix) L.push('        ' + green('Fix: ') + f.fix);
    }
  }
  const passes = r.findings.filter((f) => f.status === 'pass').length;
  if (!verbose) { L.push(''); L.push(dim(`${passes} checks passed (show them with --verbose).`)); }
  L.push('');
  L.push(bold(`${r.manual.length} things no automated check can decide`));
  for (const m of r.manual) L.push(`  - ${m.label}${dim('  ' + m.ref)}`);
  if (budget) {
    L.push('');
    L.push(bold('Budget'));
    for (const b of budget.rows) L.push(`  ${b.ok ? green('pass') : red('FAIL')}  ${b.area.padEnd(14)} ${b.got} / ${b.min}`);
  }
  L.push('');
  L.push(dim('Want a person to check what a machine cannot? Free findings report: https://webwrightlabs.com/?utm_source=webwright-audit#report'));
  L.push('');
  return L.join('\n');
}
