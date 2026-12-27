#!/usr/bin/env node
/* global setTimeout, performance, setInterval */
// A new game played far (Platform 37), on the page, headless: from her helm by the town, sailed with the keys along the way a merchant
// would take, through area after area to a wonder; its guards sunk by the rules, its light lit with E, home again and a raid.
//   tools/turn.sh gpu node tools/hunt-far.mjs 7 [11 …] [--to world-tree] [--scene raid-waits] [--shots .context/far]
// Told at every stop: what the page says to her (missions, lines, tags), gold, and whatever stopped the boat or threw.
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const wait = (ms) => new Promise((go) => setTimeout(go, ms)), shots = String(flags.shots ?? '.context/far'), to = String(flags.to ?? 'world-tree');
mkdirSync(shots, { recursive: true });
const server = await startServer(), browser = await launchBrowser();
for (const seed of positional.length ? positional : ['7']) {
  const said = [], page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), from = performance.now();
  page.on('pageerror', (e) => said.push(`threw: ${String(e?.stack ?? e).split('\n').slice(0, 5).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && said.push(`console: ${m.text().slice(0, 500)}`));
  await page.route('**/src/empire/lights/shared/content.ts*', async (r) => { const got = await r.fetch(), was = await got.text(); await r.fulfill({ response: got, body: was.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') }); });
  let n = 0;
  const tell = async (what) => {
    const s = await page.evaluate(() => window.__says());
    console.log(`${String(Math.round((performance.now() - from) / 1000)).padStart(4)} s  ${what}\n        ${JSON.stringify(s)}`);
    for (const l of await page.evaluate(() => (window.__log ?? []).splice(0))) console.log(`          · ${l}`);
    await page.screenshot({ path: `${shots}/${seed}-${String(n++).padStart(2, '0')}-${what.replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}.jpg`, type: 'jpeg', quality: 70 });
    return s;
  };
  /** Sails to a column by the keys; what became of it. */
  const sail = async (x, z, near, most) => {
    const n0 = await page.evaluate(([a, b]) => window.__way(a, b), [x, z]);
    if (!n0) return 'no way there';
    const keys = new Set(), hold = async (k, on) => { if (on !== keys.has(k)) { await page.keyboard[on ? 'down' : 'up'](k); if (on) keys.add(k); else keys.delete(k); } };
    const t0 = performance.now();
    let still = 0, was = null, freed = 0, end = '';
    while (!end) {
      const q = await page.evaluate(([r]) => window.__steer(r), [near]);
      if (!q.helm) end = `not at the helm any more${q.film ? ' (a film)' : ''}`;
      else if (q.there) end = 'there';
      else if (performance.now() - t0 > most * 1000) end = `not there in ${most} s, ${q.left} columns left`;
      if (q.film && !q.helm) { await wait(500); end = performance.now() - t0 > most * 1000 ? end : ''; continue; }
      if (end) break;
      still = was && Math.hypot(q.x - was.x, q.z - was.z) < 0.05 && !q.film ? still + 1 : 0;
      was = q;
      if (still > 25) { // (Two and a half seconds with no way made: astern and round, as she would.)
        if (++freed > 6) { end = `stuck at ${q.x.toFixed(1)},${q.z.toFixed(1)}`; break; }
        said.push(`stood still at ${q.x.toFixed(1)},${q.z.toFixed(1)} heading ${Math.round(q.heading)}`);
        await hold('w', false); await hold('s', true); await wait(1500); await hold('s', false); still = 0;
      }
      await hold('w', Math.abs(q.off) < 100); await hold('a', q.off < -4); await hold('d', q.off > 4);
      await wait(100);
    }
    for (const k of ['w', 'a', 'd', 's']) await hold(k, false);
    return `${end}, ${Math.round((performance.now() - t0) / 1000)} s`;
  };
  try {
    await page.goto(`${server.url}/?empire=new&seed=${seed}&ready=${String(flags.scene ?? 'raid-waits')}`, { waitUntil: 'load', timeout: 200000 });
    await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 200000 });
    await page.evaluate(async () => {
      const get = (p) => import(/* @vite-ignore */ p);
      const [foes, towns, hold, areas, solid] = await Promise.all(['/src/empire/lights/fighting/foes.ts', '/src/world/big/towns.ts', '/src/life/lights/films/hold.ts', '/src/life/lights/sea/areas/areas.rules.ts', '/src/empire/voyage/solid.ts'].map((p) => get(p).catch(() => null)));
      const ctx = window.__ctx, lc = window.__lc, h = lc.game.terrain.height, size = Math.sqrt(h.length), col = (x, z) => Math.floor(x) + Math.floor(z) * size;
      window.__foes = foes;
      let way = [], i = 0;
      window.__way = (x, z) => { const me = foes.atHelmOf(ctx); if (!me) return 0; const w = towns.traderWay(h, size, new Set(solid.builtOnWater(ctx.world.blocks.keys(), h, size, ctx.world.blocks)), col(me.x, me.z), col(x, z)); way = (w ?? []).map((c) => [(c % size) + 0.5, Math.floor(c / size) + 0.5]); i = 0; return way.length; };
      window.__steer = (r) => {
        const me = foes.atHelmOf(ctx), film = hold.filmHolds();
        if (!me) return { helm: false, film };
        const end = way[way.length - 1];
        while (i < way.length - 1 && Math.hypot(way[i][0] - me.x, way[i][1] - me.z) < 5) i++;
        const want = (Math.atan2(-(way[i][0] - me.x), -(way[i][1] - me.z)) * 180) / Math.PI, dir = me.heading;
        // (Her heading turns the way the rules' does: found from the direction itself.)
        const [fx, fz] = window.__dir(dir), dx = way[i][0] - me.x, dz = way[i][1] - me.z;
        return { helm: true, film, want, x: me.x, z: me.z, heading: dir, off: (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI, left: Math.round(Math.hypot(end[0] - me.x, end[1] - me.z)), there: Math.hypot(end[0] - me.x, end[1] - me.z) < r };
      };
      window.__dir = (await get('/src/empire/voyage/sailing.ts')).directionOf;
      const txt = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean);
      window.__says = () => ({ gold: Math.round(ctx.s.gold), raid: lc.lights.raiding, due: lc.lights.raidDue, chapter: ctx.s.chapter, missions: txt('.lc-todo, .lc-missions, .lc-lights-goal, [class*=mission]').slice(0, 2).map((s) => s.slice(0, 260)), lines: txt('.lc-toast, .lc-lights-line, .lc-tutor-note, .lc-unlock').slice(0, 5), tags: txt('[class*=tag], [class*=prompt]').slice(0, 6).map((s) => s.slice(0, 80)), areas: Object.values(ctx.s.content).flatMap((b) => (b && Array.isArray(b.found) ? [b.found.length] : [])).slice(0, 1), helm: !!foes.atHelmOf(ctx), film: hold.filmHolds() });
      void areas;
      // (All that is said to her, her hull and who is near, as they change.)
      const log = (window.__log = []), from = performance.now();
      let was = {};
      setInterval(() => {
        const me = foes.atHelmOf(ctx), now = { said: txt('[class*=toast], [class*=passing], [class*=pass-], .lc-lights-line, .lc-sea-line, [class*=area-name], [class*=lost], [class*=banner], [class*=letter], [class*=sunk]').join(' / ').slice(0, 220), helm: me ? `${me.craft?.kind ?? '?'} ${me.craft?.ship ?? ''}` : 'none', ships: ctx.s.ships.map((q) => `${q.kind} ${q.state}`).join(), hurt: JSON.stringify(ctx.s.content.duel ?? null).slice(0, 160), near: me ? foes.foesOf(ctx).filter((q) => Math.hypot(q.x - me.x, q.z - me.z) < 40).map((q) => q.id).sort().join() : '' };
        for (const k of Object.keys(now)) if (now[k] !== was[k]) log.push(`${((performance.now() - from) / 1000).toFixed(1)} ${k}: ${now[k]}`);
        was = now;
      }, 250);
    });
    await wait(1500);
    await tell('at the start');
    const goal = await page.evaluate((id) => { const l = window.__lc.lights.lighthouses().find((q) => q.id.includes(id)); const p = window.__lc.lightsPlan?.lighthouses?.find((q) => q.id.includes(id)); return l ? { id: l.id, state: l.state, x: (p?.off ?? l.off ?? l).x, z: (p?.off ?? l.off ?? l).z } : window.__lc.lights.lighthouses().map((q) => q.id); }, to);
    console.log('        the goal', JSON.stringify(goal));
    if (Array.isArray(goal)) throw new Error('no such light');
    // Out in stages, so what she is told on the way is seen.
    for (const [k, r] of [['a third of the way', 0.66], ['two thirds', 0.33], ['the wonder', 0]]) {
      const at = await page.evaluate(([g, f]) => { const me = window.__foes.atHelmOf(window.__ctx); window.__o ??= { x: me.x, z: me.z }; const n = window.__way(g.x, g.z); void n; return Math.max(f ? 9 : 2.5, Math.hypot(g.x - window.__o.x, g.z - window.__o.z) * f); }, [goal, r]);
      const how = await sail(goal.x, goal.z, at, 150);
      await tell(`${k} — ${how}`);
      if (!how.startsWith('there')) break;
    }
    const sunk = await page.evaluate(() => { const c = window.__ctx, f = window.__foes, me = f.atHelmOf(c); if (!me) return 'no helm'; const l = f.foesOf(c).filter((q) => !q.passes && Math.hypot(q.x - me.x, q.z - me.z) < 70); for (const q of l) f.blowFoe(c, q.id, 9999); return l.map((q) => q.id); });
    await wait(4000);
    await tell(`its guards down (${String(sunk).slice(0, 200)})`);
    for (let k = 0; k < 4; k++) { await page.keyboard.press('e'); await wait(2500); }
    await wait(8000);
    console.log('        the light', JSON.stringify(await page.evaluate((id) => { const l = window.__lc.lights.lighthouses().find((q) => q.id === id); return l && { state: l.state }; }, goal.id)));
    await tell('after E');
    await page.keyboard.press('h');
    await wait(3000);
    await tell('H: home');
    for (let k = 0; k < 6; k++) { await wait(15000); if (!(await page.evaluate(() => window.__says().helm))) break; }
    await tell('home?');
    await page.evaluate(() => { window.__ctx.s.raid.nextAt = window.__ctx.s.played + 5; });
    for (let k = 0; k < 8; k++) { await wait(10000); if (await page.evaluate(() => window.__lc.lights.raiding !== null)) break; }
    await tell('a raid');
    await wait(45000);
    await tell('45 s into it');
  } catch (e) { console.log(`did not run: ${String(e?.stack ?? e).split('\n').slice(0, 3).join(' | ')}`); }
  for (const s of new Set(said)) console.log('  !!', s);
  await page.context().close();
}
await browser.close();
await server.close();
process.exit(0);
