#!/usr/bin/env node
/* global setTimeout, getComputedStyle */
// Saving in the middle (Platform 37): a prepared scene that keeps its Empire as a real one does, left in the middle of something,
// opened again as she would (`?empire=1`), and once more. What she had before and after, side by side.
//   tools/turn.sh gpu node tools/hunt-saves.mjs missile-fleet:click plane-glider:f rocket-first:v film-kraken: [--mid 2500] [--shots .context/saves]
// `scene:key`: what is pressed there (`click`: the mouse; nothing: the scene does it by itself). `--mid`: ms after it she leaves.
// `--relay`: as if the sea had been changed by an update since (a prepared scene does not say which sea it was laid on): it is laid anew round her.
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
if (flags.shots) mkdirSync(String(flags.shots), { recursive: true });
const server = await startServer(), browser = await launchBrowser();
for (const one of positional) {
  const [scene, key] = one.split(':'), said = [], page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  let when = 'before';
  page.on('pageerror', (e) => said.push(`${when}: threw: ${String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && said.push(`${when}: console: ${m.text().slice(0, 500)}`));
  const alter = (path, fn) => page.route(path, async (r) => { const got = await r.fetch(), was = await got.text(), body = fn(was); if (body === was) said.push(`not altered: ${path}`); await r.fulfill({ response: got, body }); });
  await alter('**/src/empire/lights/shared/content.ts*', (b) => b.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;'));
  await alter('**/src/app/lights.ts*', (b) => b.replace(/return \(await (import\([^)]*lights-ready[^)]*\))\)\.readyBoot\(params, now, say\)/, `const got = await (await $1).readyBoot(params, now, say); ${flags.relay ? '' : 'got.state.outer = outerHash(got.state.landing);'} return { ...got, keeps: true, fresh: false, shelf: await openShelf(), save: "main" }`));
  const up = async (q) => {
    await page.goto(`${server.url}/?${q}`, { waitUntil: 'load', timeout: 200000 });
    await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 200000 });
  };
  const is = () => page.evaluate(async () => {
    const ctx = window.__ctx, lc = window.__lc, d = lc.sea?.debug?.() ?? {}, films = await import('/src/life/lights/films/films.show.ts'), foes = await import('/src/empire/lights/fighting/foes.ts');
    const h = foes.atHelmOf(ctx), s = JSON.parse(JSON.stringify(ctx.s));
    return { flown: d.flown ? `${d.flown.kind} ${d.flown.phase}` : null, plane: !!d.plane, playing: films.filmPlaying(lc.view.stage) ?? null, helm: h ? [h.craft, Math.round(h.x), Math.round(h.z)] : null, hud: getComputedStyle(document.querySelector('.lc-ui, #ui') ?? document.body).opacity, blocks: ctx.world?.blocks?.size, all: [...(ctx.world?.blocks?.entries() ?? [])].map(([k, b]) => `${k}|${b.kind}`), down: [...(ctx.world?.blocks?.entries() ?? [])].filter(([, b]) => b.ruin).map(([k, b]) => `${k}|${b.kind}`), ruins: [...(ctx.world?.blocks?.values() ?? [])].filter((b) => b.ruin).length, s };
  });
  // What differs between two of the rules' states, the clocks left out.
  const differ = (a, b, at = '') => {
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 0.01) ? [] : [`${at}: ${JSON.stringify(a)?.slice(0, 90)} -> ${JSON.stringify(b)?.slice(0, 90)}`];
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => differ(a[k], b[k], at ? `${at}.${k}` : k));
  };
  const brief = ({ s, ...o }) => JSON.stringify({ ...o, all: undefined, down: undefined, gold: Math.round(s.gold), ships: s.ships?.length, played: Math.round(s.played ?? 0) });
  try {
    await up(`empire=new&seed=7&ready=${scene}`);
    const first = new Set((await is()).down);
    await wait(1500);
    if (key === 'click') await page.mouse.click(640, 330);
    else if (key) await page.keyboard.press(key);
    await wait(Number(flags.mid ?? 2500));
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-${key}-a.jpg`, type: 'jpeg', quality: 60 });
    const a = await is();
    when = 'opened again';
    await up('empire=1');
    const b = await is();
    await wait(6000);
    const c = await is();
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${scene}-${key}-b.jpg`, type: 'jpeg', quality: 60 });
    when = 'the second time';
    await up('empire=1');
    const e = await is();
    const worse = b.down.filter((x) => !first.has(x));
    if (worse.length) console.log(`   broken now and not at the start: ${worse.slice(0, 12).join(' ')}`);
    const then = new Set(b.all), gone = a.all.filter((x) => !then.has(x)), had = new Set(a.all), more = b.all.filter((x) => !had.has(x));
    if (gone.length || more.length) said.push(`blocks gone: ${gone.slice(0, 12).join(' ')}; come: ${more.slice(0, 12).join(' ')}`);
    console.log(`${said.length ? 'BAD ' : '    '} ${one}\n   left   ${brief(a)}\n   opened ${brief(b)}\n   6 s on ${brief(c)}\n   again  ${brief(e)}\n   ${differ(a.s, b.s).filter((l) => !/^(played|now|laid|made|cut|swell|gold)\b|grey-navy|\.(x|z|heading|at|t|play|speed)(\.\d+)?: /.test(l)).slice(0, Number(flags.lines ?? 30)).join('\n   ')}`);
  } catch (e) { console.log(`did not run: ${one}: ${String(e).split('\n')[0]}`); }
  for (const s of new Set(said)) console.log(`   !! ${s}`);
  await page.context().close();
}
await browser.close();
await server.close();
process.exit(0);
