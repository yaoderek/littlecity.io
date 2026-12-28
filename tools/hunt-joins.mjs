#!/usr/bin/env node
/* global performance, setTimeout, setInterval, getComputedStyle */
// The joins (Platform 37): two things made to happen at once on the page, headless, and what is left standing after them.
//   tools/turn.sh gpu node tools/hunt-joins.mjs rocket+sink plane+film …  [--scene plane-glider] [--after 16] [--shots .context/joins]
// First: rocket (scene rocket-first), plane (scene plane-glider, its card open), missile (scene missile-fleet), mortar (its scene), film, sink, raid. Then, half a second on (`+`) and all that follow: sink, raid,
// film, own (one that begins by itself when it may), film2, map, leave, next, home, undo, bomb (the plane's). Uses the dev server: the rules are reached through the modules themselves.
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const wait = (ms) => new Promise((go) => setTimeout(go, ms));
if (flags.shots) mkdirSync(String(flags.shots), { recursive: true });
const server = await startServer(), browser = await launchBrowser();
for (const join of positional) {
  const said = [], from = performance.now(), page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  page.on('pageerror', (e) => said.push(`threw: ${String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && said.push(`console: ${m.text().slice(0, 500)}`));
  // The rules' own context, held where the page can reach it.
  await page.route('**/src/empire/lights/shared/content.ts*', async (r) => {
    const got = await r.fetch(), body = await got.text();
    await r.fulfill({ response: got, body: body.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') });
  });
  // (`--old`: the films as they were, one that breaks switched off with its picture still up, one due beginning over a blast.)
  if (flags.old) await page.route('**/films/films.show.ts*', async (r) => {
    const got = await r.fetch(), body = await got.text();
    await r.fulfill({ response: got, body: body.replace(/console\.error\(`films: '\$\{r\.film\.id\}' broke/, 'throw error; $&').replace(/if \(flownOn\(st\.stage\) \|\| aloft\(k\.empire\) \|\| looks\)/, 'if (((o) => o && o.phase !== "blast")(flownOn(st.stage)) || aloft(k.empire))') });
  });
  const scene = String(flags.scene ?? (join.startsWith('missile') ? 'missile-fleet' : join.startsWith('mortar') ? 'mortar' : join.startsWith('plane') ? 'plane-glider' : 'rocket-first'));
  try {
    await page.goto(`${server.url}/?empire=new&seed=7&ready=${scene}`, { waitUntil: 'load', timeout: 200000 });
    await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 200000 });
    await page.evaluate(async () => {
      const get = (p) => import(/* @vite-ignore */ p);
      const [foes, duel, content, films, filmRules, hold, home, attack] = await Promise.all(['/src/empire/lights/fighting/foes.ts', '/src/life/lights/fighting/duel/duel.rules.ts', '/src/empire/lights/shared/content.ts', '/src/life/lights/films/films.show.ts', '/src/life/lights/films/films.rules.ts', '/src/life/lights/films/hold.ts', '/src/life/lights/fighting/fleet/homeward.rules.ts', '/src/life/lights/fighting/town-attack/town-attack.rules.ts'].map((p) => get(p).catch(() => null)));
      const ctx = window.__ctx, lc = window.__lc;
      const film = (id) => { const h = foes.atHelmOf(ctx) ?? { x: 500, z: 500, heading: 0 }; content.contentOf(lc.lights, filmRules.default).begin(id, { x: h.x, z: h.z, heading: h.heading ?? 0 }); return films.playAgain(lc.view.stage, id); };
      window.__do = {
        sink: () => { const h = foes.atHelmOf(ctx); return h?.craft ? duel.hurtShip(ctx, h.craft, 999) : 'no helm'; },
        raid: () => content.contentOf(lc.lights, attack.default).come('shelling', 1, { near: 0.9 }),
        film: () => film('kraken'),
        // (A film that breaks three seconds in.)
        breakfilm: async () => { const { FILM_LIST } = await get('/src/life/lights/films/index.ts'), i = FILM_LIST.findIndex((x) => x.id === 'kraken'), open = FILM_LIST[i].open; FILM_LIST[i] = { ...FILM_LIST[i], open: (...a) => { const p = open(...a), step = p.step; p.step = (t, ...b) => { if (t > 3) throw new Error('hunt: a film breaks'); step.call(p, t, ...b); }; return p; } }; return film('kraken'); },
        // (One that begins by itself when it may, as in play.)
        own: async () => { const { FILM_LIST } = await get('/src/life/lights/films/index.ts'), i = FILM_LIST.findIndex((x) => x.id === 'kraken'), h = foes.atHelmOf(ctx) ?? { x: 500, z: 500, heading: 0 }; delete ctx.s.content.films.seen.kraken; FILM_LIST[i] = { ...FILM_LIST[i], due: () => ({ x: h.x, z: h.z, heading: h.heading ?? 0 }) }; },
        film2: () => film('serpent'),
        home: () => (home ? content.contentOf(lc.lights, home.default)?.sendAll?.() : 'none'),
      };
      window.__is = () => { const d = lc.sea.debug?.() ?? {}, h = foes.atHelmOf(ctx); return { job: lc.jobs?.frame?.active ?? null, helm: h?.craft ?? null, flown: d.flown ? `${d.flown.kind} ${d.flown.phase}` : null, plane: !!d.plane, film: hold.filmHolds(), reel: window.__lcFilm?.now?.() ?? null, playing: films.filmPlaying(lc.view.stage), raiding: lc.lights.raiding, gold: Math.round(ctx.s.gold), ships: ctx.s.ships.length, blocks: lc.lights.blocks, ruins: [...ctx.world.blocks.values()].filter((b) => b.ruin).length, hud: getComputedStyle(document.querySelector('.lc-ui, #ui') ?? document.body).opacity, under: ctx.s.raid.under }; };
    });
    // Its clock: when the last thing went off, when the last piece was down, when a film began (seconds from here).
    await page.evaluate(async () => {
      const get = (p) => import(/* @vite-ignore */ p), stage = window.__lc.view.stage;
      const [pilot, falls, director] = await Promise.all(['/src/life/lights/sea/missile/pilot.ts', '/src/life/lights/lighthouses/fall/falls.ts', '/src/life/mischief/director.ts'].map(get));
      const from = performance.now(), c = (window.__clock = { off: [], down: null, blowing: null, film: null });
      let was = false;
      setInterval(() => {
        const t = +((performance.now() - from) / 1000).toFixed(1), o = pilot.flownOn(stage), blast = o?.phase === 'blast';
        if (blast && !was) c.off.push(`${o.kind} ${t}`);
        was = blast;
        if (falls.comingDown?.(stage)) c.down = t;
        if (director.mischiefOf(stage).blowing) c.blowing = t;
        if (window.__is().playing) c.film ??= t;
      }, 50);
    });
    const keys = { rocket: 'v', plane: 'f', map: 'm', leave: 'Escape', next: 'r', undo: 'Control+z' };
    const act = async (a) => {
      if (a === 'missile') return void (await page.mouse.click(640, 330));
      if (a === 'bomb') return void (await page.mouse.click(640, 400));
      if (a === 'mortar') { await page.keyboard.press('c'); await wait(500); return void (await page.mouse.click(640, 400)); }
      if (keys[a]) return void (await page.keyboard.press(keys[a]));
      const got = await page.evaluate(async (k) => { try { return String(await window.__do[k]()); } catch (e) { return `threw ${e.stack}`; } }, a);
      if (/threw/.test(got)) said.push(`${a}: ${got.slice(0, 300)}`);
    };
    await wait(1500);
    const parts = join.split('+'), states = [];
    const is = async (k) => states.push(`${k} ${JSON.stringify(await page.evaluate(() => window.__is()))}`);
    await is('before');
    for (const a of parts) { await act(a); await wait(a === parts[0] ? 1300 : 700); await is(`after ${a}`); if (flags.shots) await page.screenshot({ path: `${flags.shots}/${join}-${a}.jpg`, type: 'jpeg', quality: 60 }); }
    await wait(Number(flags.after ?? 16) * 1000);
    await is('at the end');
    if (flags.shots) await page.screenshot({ path: `${flags.shots}/${join}-end.jpg`, type: 'jpeg', quality: 60 });
    const live = await page.evaluate(async () => { const c = window.__lc.costs, a = JSON.stringify(c().slice(-3)); await new Promise((g) => setTimeout(g, 2000)); return JSON.stringify(c().slice(-3)) !== a; });
    if (!live) said.push('STOPPED: the game draws no more');
    states.push(`clock ${await page.evaluate(() => JSON.stringify(window.__clock))}`);
    console.log(`${said.length ? 'BAD ' : '    '} ${join} (${((performance.now() - from) / 1000).toFixed(0)} s)\n       ${states.join('\n       ')}`);
  } catch (e) { console.log(`did not run: ${join}: ${String(e).split('\n')[0]}`); }
  for (const s of new Set(said)) console.log(`       ${s}`);
  await page.context().close();
}
await browser.close();
await server.close();
process.exit(0);
