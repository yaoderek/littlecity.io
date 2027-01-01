#!/usr/bin/env node
// node tools/build-empire-beta.mjs <out>: builds the Empire beta, the page served at littlecity.io/empire/, into the folder <out>.
// Publishes nothing (tools/publish-empire-beta.sh does). What differs from the game's own build:
//   VITE_EMPIRE_BETA=1 (src/app/beta.ts), no Global Village, tools/empire-beta/head.js first in the page and start.js last,
//   which fetches the game only where it may be played; no gallery, moving page, promo film or search engine files.
// Owner: Interface.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('usage: node tools/build-empire-beta.mjs <out>');
const sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root }).toString().trim();
execFileSync('npx', ['vite', 'build', '--base=/empire/', '--outDir', out, '--emptyOutDir', '--logLevel', 'warn', '--manifest'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VITE_EMPIRE_BETA: '1', VITE_FORUM_URL: '', VITE_BUILD: `empire-${sha}` },
});
for (const f of ['CNAME', 'gallery', 'move.html', 'preview.mp4', 'sitemap.xml', 'robots.txt', 'llms.txt']) fs.rmSync(path.join(out, f), { recursive: true, force: true });

// (Platform 44) The world every new Empire opens in, made now and fetched with the page: no visit has to make it.
const written = path.join(out, 'assets', 'world.bin');
execFileSync('node', [path.join(root, 'tools/bake-world.mjs'), written], { cwd: root, stdio: 'inherit' });
const world = `world-${createHash('sha256').update(fs.readFileSync(written)).digest('base64url').slice(0, 8)}.bin`;
fs.renameSync(written, path.join(out, 'assets', world));

// All of the code a new Empire's start asks for, by what its parts name: the page sends for it in one go (start.js). Asked for as each
// part was read, it came in four waves, each a journey to the server and back.
const made = JSON.parse(fs.readFileSync(path.join(out, '.vite/manifest.json'), 'utf8'));
fs.rmSync(path.join(out, '.vite'), { recursive: true });
const needs = (...from) => {
  const files = new Set(), seen = new Set(), look = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    const m = made[id];
    if (!m) throw new Error(`${id}: not in the build`);
    m.imports?.forEach(look);
    for (const f of [m.file, ...(m.css ?? [])]) files.add(`/empire/${f}`);
  };
  from.forEach(look);
  return [...files];
};
const first = ['src/app/lights-main.ts', 'src/empire/lights/shared/content-all.ts', 'src/life/content-all.ts', 'src/i18n/content-all.ts', 'src/life/lights/opening/film.ts'];
const langs = Object.fromEntries(['en', ...fs.readdirSync(path.join(root, 'src/i18n/locales')).map((f) => f.slice(0, 2))].map((l) => [l, needs(...Object.keys(made).filter((id) => id === `src/i18n/locales/${l}.json` || id.endsWith(`virtual:lines/${l}`)))]));

const page = path.join(out, 'index.html');
let html = fs.readFileSync(page, 'utf8');
/** Takes every match out of the page; there must be as many as said. */
const take = (what, re, least = 1, most = Infinity) => {
  const found = [...html.matchAll(re)];
  if (found.length < least || found.length > most) throw new Error(`${what}: ${found.length} in the built page`);
  html = html.replace(re, '');
  return found.map((m) => m[1]);
};
const [main] = take('the game’s script', /[ \t]*<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>\n?/g, 1, 1);
const preload = take('preloads', /[ \t]*<link rel="modulepreload"[^>]*href="([^"]+)"[^>]*>\n?/g, 0);
take('robots', /[ \t]*<meta name="robots"[^>]*>\n?/g, 1, 1);
take('the canonical address', /[ \t]*<link rel="canonical"[^>]*>\n?/g, 1, 1);
take('the promo film', /[ \t]*<meta property="og:video[^>]*>\n?/g, 0);
const js = (name) => fs.readFileSync(path.join(root, 'tools/empire-beta', name), 'utf8');
const put = (at, text) => {
  if (html.split(at).length !== 2) throw new Error(`${at}: not once in the built page`);
  html = html.replace(at, () => text);
};
put('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta name="robots" content="noindex, nofollow" />\n    <script>\n${js('head.js')}</script>`);
// (Who leaves before the game is up is told of by start.js itself: the game's own analytics is not there yet.)
const env = fs.readFileSync(path.join(root, '.env.production'), 'utf8'), setting = (k) => process.env[k] ?? new RegExp(`^${k}=(.*)$`, 'm').exec(env)?.[1]?.trim() ?? '';
const tell = { key: setting('VITE_POSTHOG_KEY'), host: setting('VITE_POSTHOG_HOST') || 'https://us.i.posthog.com', build: `empire-${sha}` };
const more = needs(...first).filter((f) => f !== main && !preload.includes(f) && !html.includes(f));
// What src/app/lights.ts showsBehind sends for once a new Empire is up.
const later = needs('src/life/content-later.ts').filter((f) => /\.js$/.test(f) && f !== main && !preload.includes(f) && !more.includes(f) && !html.includes(f));
// What each of them weighs on the way: the loading page says how much has come (start.js).
const worldAt = `/empire/assets/${world}`, onDisk = (f) => path.join(out, f.replace(/^\/empire\//, ''));
const sizes = Object.fromEntries([...new Set([main, ...preload, ...more, ...Object.values(langs).flat(), worldAt])].map((f) => [f, gzipSync(fs.readFileSync(onDisk(f))).length]));
// The same list for the live game, which fetches them while the player reads its card (src/ui/empire-card.ts there).
fs.writeFileSync(path.join(out, 'first.json'), JSON.stringify({ files: [...preload, main, ...more, worldAt], langs }));
// And every file of this build: the next one published leaves them there, for who has this page open (tools/publish-empire-beta.sh).
fs.writeFileSync(path.join(out, 'files.txt'), fs.readdirSync(path.join(out, 'assets')).sort().join('\n') + '\n');
// Kept in the browser from visit to visit (tools/empire-beta/keep.js). EMPIRE_KEEP=0 switches it off for everyone by publishing: the
// worker written then empties what was kept and goes, and the page takes it down too.
const keep = process.env.EMPIRE_KEEP !== '0';
fs.writeFileSync(path.join(out, 'sw.js'), `var BUILD = ${JSON.stringify(sha)}, KEEP = ${keep}, FILES = ${JSON.stringify(fs.readdirSync(path.join(out, 'assets')).sort())};\n${js('keep.js')}`);
put('</body>', `<script>\nvar lcParts = ${JSON.stringify({ main, preload, more, later, langs, world: worldAt, worldSize: fs.statSync(onDisk(worldAt)).size, sizes, keep, tell })};\n${js('start.js')}</script>\n  </body>`);
html = html.replaceAll('Little City: A hand-drawn city builder in your browser', 'Little City: Empire (beta)').replace('"https://littlecity.io/" />', '"https://littlecity.io/empire/" />');
// What a link to it shows (Derek, 2026-12-30): the card's ten seconds, silent, and its picture where no film plays; the card's words.
const line = 'A whole new campaign is in the works, and you can play it early: storms, sea battles, far islands.';
const at = 'https://littlecity.io/empire/preview';
html = html
  .replaceAll('https://littlecity.io/og.jpg', `${at}.jpg`)
  .replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*/g, (_, tag) => tag + line)
  .replace(/(<meta property="og:image:alt" content=")[^"]*/, (_, tag) => `${tag}A little ship in a storm before the eye of a giant kraken.`);
put('<meta name="twitter:card"', ['', ':secure_url'].map((k) => `<meta property="og:video${k}" content="${at}.mp4" />\n    `).join('') +
  '<meta property="og:video:type" content="video/mp4" />\n    <meta property="og:video:width" content="1280" />\n    <meta property="og:video:height" content="800" />\n    <meta name="twitter:card"');
for (const f of ['preview.jpg', 'preview.mp4']) fs.copyFileSync(path.join(root, 'tools/empire-beta', f), path.join(out, f));
fs.writeFileSync(page, html);
console.log(`built the Empire beta from ${sha} into ${out}`);
