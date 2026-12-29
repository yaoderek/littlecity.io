// (Platform 39) Playwright's debugger told to keep no copy of what a page fetches: with sound on those copies were over 100 MB of the page's
// process in half an hour, which no player has. For any long memory run: node --import ./tools/lib/no-copies.mjs tools/<it>.mjs …
import { registerHooks } from 'node:module';
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx);
  if (!url.endsWith('playwright-core/lib/coreBundle.js')) return r;
  const { readFileSync } = process.getBuiltinModule('node:fs'), src = readFileSync(new URL(url), 'utf8');
  const out = src.replace(/(\.send\(\s*)"Network\.enable"(\s*\)|\s*,\s*[^)]*\))/g, '$1"Network.enable", { maxTotalBufferSize: 0, maxResourceBufferSize: 0 })');
  if (out === src) throw new Error('no-copies: Playwright has changed, its debugger keeps copies again');
  return { ...r, format: 'commonjs', source: out, shortCircuit: true };
} });
