/* global performance, requestAnimationFrame */
// The Free game and the Empire (a new one, a kept town, at the helm) started once each through the dev server: any page error is told. node tools/starts.mjs [port] (none: a free one)
import { spawn } from 'node:child_process'; import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs'; import { freePort, ROOT } from './lib/vite.mjs';
const port = Number(process.argv[2] ?? (await freePort()));
const s = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, VITE_FORUM_URL: '', VITE_POSTHOG_KEY: '' } });
process.on('exit', () => s.kill());
// (A server that cannot start, its port taken, says so and ends this: it was waited for without end.)
let said = ''; s.stderr.on('data', (b) => (said += b));
const ended = (code) => { console.error(`starts: the dev server on port ${port} ended (${code}): ${said.trim().split('\n').slice(0, 2).join(' ') || 'no word from it'}`); process.exit(1); };
s.on('close', ended); await new Promise((r) => s.stdout.on('data', (b) => String(b).includes(String(port)) && r()));
const browser = await launchBrowser([]); let bad = 0;
for (const [name, q] of [['free', ''], ['empire new', '?empire=new&seed=7'], ['empire harbour-full', '?empire=new&seed=7&opening=0&ready=harbour-full'], ['empire voyage', '?empire=new&seed=7&opening=0&ready=voyage']]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e.stack ?? e).slice(0, 400))); page.on('console', (m) => m.type() === 'error' && !/404|ERR_|Failed to load resource/.test(m.text()) && errs.push(m.text().slice(0, 300)));
  const t0 = Date.now(); await page.goto(`http://127.0.0.1:${port}/${q}`, { timeout: 120000 });
  const up = await page.waitForFunction(() => window.__lc?.view && (!document.querySelector('.lc-loading') || document.querySelector('.lc-loading').dataset.state === 'done'), null, { timeout: 120000 }).then(() => true, () => false);
  await page.waitForTimeout(3000); const frames = await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => (++n, performance.now() - t > 1000 ? r(n) : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  console.log(`${name}: ${up ? 'up' : 'NOT UP'} in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${frames} frames in a second, ${errs.length ? 'ERRORS ' + errs.join('\n   ') : 'no page errors'}`); if (!up || errs.length) bad = 1; await ctx.close();
}
s.off('close', ended); await browser.close(); s.kill(); process.exit(bad);
