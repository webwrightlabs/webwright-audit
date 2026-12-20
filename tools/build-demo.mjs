// Builds the GitHub Pages demo: runs the real CLI against the broken and fixed demo shop
// and publishes the reports it writes, untouched, next to the pages themselves.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demoServer } from './demo-server.mjs';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, '_site');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'reports'), { recursive: true });
cpSync(join(root, 'demo/site'), join(out, 'site'), { recursive: true });

const tmp = mkdtempSync(join(tmpdir(), 'wwa-demo-'));
const key = join(tmp, 'key.pem'), cert = join(tmp, 'cert.pem');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost', '-keyout', key, '-out', cert], { stdio: 'ignore' });
const tls = { key: readFileSync(key), cert: readFileSync(cert) };

const results = {};
for (const kind of ['broken', 'fixed']) {
  const server = demoServer(kind, tls);
  await new Promise((r) => server.listen(kind === 'broken' ? 8443 : 8444, 'localhost', r));
  const url = `https://localhost:${server.address().port}/site/${kind}/`;
  const run = await new Promise((resolve) => {
    const env = { ...process.env, NODE_EXTRA_CA_CERTS: cert, NO_COLOR: '1', WEBWRIGHT_AUDIT_SUMMARY: 'false' };
    delete env.HTTPS_PROXY; delete env.https_proxy; delete env.NODE_USE_ENV_PROXY;
    import('node:child_process').then(({ spawn }) => {
      const p = spawn(process.execPath, [join(root, 'bin/webwright-audit.mjs'), url, '--no-color', '--verbose', '--name', kind === 'broken' ? 'Demo Roastery, before' : 'Demo Roastery, after', '--html', join(out, 'reports', kind + '.html'), '--json-out', join(out, 'reports', kind + '.json'), '--md', join(out, 'reports', kind + '.md')], { env });
      let text = ''; p.stdout.on('data', (d) => (text += d)); p.stderr.on('data', (d) => (text += d));
      p.on('close', (code) => resolve({ code, text }));
    });
  });
  server.close();
  if (run.code === 2) { console.error(run.text); process.exit(1); }
  writeFileSync(join(out, 'reports', kind + '.txt'), run.text);
  results[kind] = JSON.parse(readFileSync(join(out, 'reports', kind + '.json'), 'utf8'));
  console.log(kind, results[kind].overall, results[kind].scores);
}
rmSync(tmp, { recursive: true, force: true });

const { landing } = await import('./demo-landing.mjs');
writeFileSync(join(out, 'index.html'), landing(results));
writeFileSync(join(out, '.nojekyll'), '');
console.log('Demo built in', out);
