/* global setTimeout, setInterval, requestAnimationFrame, performance, PointerEvent */
// A far fight played on the page (Platform 37), headless, by the real keys and mouse: circles at a gun's length, weaves, finishes one gun
// before the next, picks up the gold, lights the light. Told as it goes: her hulls, the guns left, gold, what the page says; pictures.
//   tools/turn.sh gpu node tools/hunt-fight.mjs <name> "ready=iron-city" --place iron-city [--secs 150] [--every 4] [--dist 15] [--far 30] [--after 70]
//   --quiet: she never fires, and the wonder's cracked blocks are counted (--bare: with its guns' balls breaking its own stone, as before).
//   --mend 1: (Fighting 46) at half her fleet's hull, or a third of her own, she turns back once, out of the place's waters (--out 130 columns from its
//   middle), and what is left of her fleet is made whole there, as an hour in a harbour would; then she comes again. Each visit's end is told (`VISIT`).
// With ships and a place of one's choice: put tools/hunt-fight.scene.ts beside the scenes (src/life/lights/fighting/sizing) for the run, then
//   "ready=zz-hunt&place=sea-wall&ships=frigate.galleon&up=331&off=48"
import { mkdirSync } from 'node:fs';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';
const { flags, positional: [name, query] } = parseArgs(process.argv.slice(2)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = `.context/fights/${name}`; mkdirSync(dir, { recursive: true });
const server = await startServer(), browser = await launchBrowser(), page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), bad = new Set();
page.on('pageerror', (e) => bad.add(`threw: ${String(e?.stack ?? e).split('\n').slice(0, 4).join(' | ')}`));
page.on('console', (m) => m.type() === 'error' && bad.add(`console: ${m.text().slice(0, 300)}`));
await page.route('**/src/empire/lights/shared/content.ts*', async (r) => { const got = await r.fetch(), was = await got.text(); await r.fulfill({ response: got, body: was.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') }); });
try {
  await page.goto(`${server.url}/?empire=new&seed=7&${query}`, { waitUntil: 'load', timeout: 200000 });
  await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 90000 });
  await page.evaluate(async ({ place, dist, lightId }) => {
    const get = (p) => import(/* @vite-ignore */ p), [foes, hold, voy, sail, duel, wg, solidM, gunM] = await Promise.all(['/src/empire/lights/fighting/foes.ts', '/src/life/lights/films/hold.ts', '/src/empire/voyage/voyage.ts', '/src/empire/voyage/sailing.ts', '/src/life/lights/fighting/duel/duel.rules.ts', '/src/life/lights/fighting/wonder-guns/wonder-guns.rules.ts', '/src/empire/voyage/solid.ts', '/src/life/lights/sea/acts/gun.rules.ts'].map(get)), eyeM = await get('/src/life/lights/sea/eye.ts'), towns = await get('/src/world/big/towns.ts'), chartM = await get('/src/world/big/chart.ts');
    const ctx = window.__ctx, lc = window.__lc, h = lc.game.terrain.height, size = Math.sqrt(h.length), content = (await get('/src/empire/lights/shared/content.ts')).contentOf;
    const ironM = await get('/src/life/lights/fighting/foes/iron-fleet/iron-fleet.rules.ts'), roughM = await get('/src/life/lights/sea/hostile/rough-sea/rough-sea.rules.ts'); let rough = null; try { rough = content(lc.lights, roughM.default); } catch { /* none */ } window.__who = {};
    const gate = place === 'iron-city' ? await get('/src/life/lights/fighting/foes/iron-fleet/by-gate.ts').catch(() => null) : null; // (The Iron City's lagoon: along its middle, in and out by its mouth.)
    const solid = voy.solidOf(size, h, solidM.builtOnWater(ctx.world.blocks.keys(), h, size, ctx.world.blocks), [], 7).solid;
    let du = null; for (const f of [() => content(ctx, duel.default), () => content(lc.empire, duel.default), () => content(lc.lights, duel.default)]) { try { du ??= f(); } catch { /* next */ } }
    window.__du = du;
    const txt = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean);
    let side = 1, flip = 0; const eye = new Map();
    const free = (x, z, a, n) => { for (let q = 1; q <= n; q += 1) for (const o of [-1.6, 0, 1.6]) if (solid(x + Math.cos(a) * q - Math.sin(a) * o, z + Math.sin(a) * q + Math.cos(a) * o)) return q; return n + 1; };
    // One look: where the foes are, what the ship should do, where the mouse goes.
    window.__look = () => {
      const me = foes.atHelmOf(ctx), t = performance.now() / 1000, film = hold.filmHolds(), stand = wg.standingGuns(ctx).filter((g) => g.wonder.startsWith(place)).length;
      const out = { film, stand, ring: wg.standingGuns(ctx).filter((g) => g.wonder === place).length, gold: Math.round(ctx.s.gold), play: ctx.s.played, helm: me ? foes.craftKey(me.craft) : null };
      out.hulls = foes.shipsSeen(ctx).map((s) => { const q = du?.hull(s.craft); return `${s.key}${s.helm ? '*' : ''} ${q ? `${q.of - q.hits}/${q.of}` : ''}`; });
      if (!me) return out;
      const list = foes.foesOf(ctx).filter((f) => foes.enemy(f) && f.armed && !f.passes).map((f) => ({ f, d: Math.hypot(f.x - me.x, f.z - me.z) })).filter((q) => q.d < 75).sort((a, b) => a.d - b.d);
      // (Fighting 46) Who has had a ship of hers under its guns, and since when; and the storm.
      for (const f of foes.foesOf(ctx)) if (foes.enemy(f) && f.armed && !f.passes && f.taken < f.hits && foes.shipsSeen(ctx).some((s) => Math.hypot(f.x - s.x, f.z - s.z) <= f.armed.reach)) window.__who[f.id.replace(/^wgun-/, '').replace(/-\d+$/, '')] ??= Math.round(ctx.s.played);
      if (rough?.storm) window.__who.STORM ??= Math.round(ctx.s.played);
      out.iron = ironM.ironFleetOf(ctx)?.ships().filter((s) => s.squadron === 'walls').map((s) => `${s.kind[0]}${s.of - s.taken}/${s.of}${s.sunk ? 'x' : s.mode === 'line' ? '' : `(${s.mode})`}`).join(' ');
      // Ships close by first; then the gun begun on, till it falls or is left behind.
      const city = place === 'iron-city' && chartM.SLOTS.find((v) => v.id === place), within = (q) => Math.hypot(q.x - city.x, q.z - city.z) < 46, shut = (q) => city && !wg.isWonderGun(q.f.id) && within(q.f) !== within(me); // (Nobody fires at a ship over the city's wall.)
      const kept = list.find((q) => q.f.id === window.__T && q.d < 21 && !shut(q)), ship = list.find((q) => q.d < 15 && !wg.isWonderGun(q.f.id) && !shut(q)), own = (place === 'iron-city' ? list.find((q) => q.f.id.startsWith('wgun-iron-city-gate')) ?? list.find((q) => q.d < 30 && q.f.id.startsWith('iron-fleet') && !shut(q)) ?? list.find((q) => /^wgun-iron-city-\d/.test(q.f.id)) : null) ?? list.find((q) => q.f.id.startsWith(`wgun-${place}`)), T = kept ?? ship ?? own ?? list.find((q) => q.d < (window.__far ?? 30) && !shut(q)); window.__T = T?.f.id; out.foes = list.length; out.x = me.x; out.z = me.z;
      const sl = chartM.SLOTS.find((v) => v.id === place), w = (sl && !(T && !T.f.id.startsWith('wgun'))) ? { x: sl.x, z: sl.z } : { x: T?.f.x ?? me.x, z: T?.f.z ?? me.z };
      if (!T && !stand) { // All down: to the light, as its mission says, and E.
        const l = lc.lights.lighthouses().find((q) => q.id.includes(place) || q.id === lightId), p = lc.lightsPlan?.lighthouses?.find((q) => q.id === l?.id); out.light = l && { id: l.id, state: l.state };
        const gold = window.__gold(me), e = gold ?? (l?.state === 'lit' ? null : p?.off ?? l?.off ?? l); if (window.__goal !== (gold?.id ?? 'light')) { window.__goal = gold?.id ?? 'light'; window.__path = null; } out.wrecks = window.__left?.(); if (e) { if (!window.__path) { const c = (x, z) => Math.floor(x) + Math.floor(z) * size; window.__path = (towns.traderWay(h, size, new Set(solidM.builtOnWater(ctx.world.blocks.keys(), h, size, ctx.world.blocks)), c(me.x, me.z), c(e.x, e.z)) ?? []).map((k) => [(k % size) + 0.5, Math.floor(k / size) + 0.5]); }
          while (window.__path.length > 1 && Math.hypot(window.__path[0][0] - me.x, window.__path[0][1] - me.z) < 5) window.__path.shift();
          const [tx, tz] = window.__path[0] ?? [e.x, e.z], [fx, fz] = sail.directionOf(me.heading), dx = tx - me.x, dz = tz - me.z; out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI; out.d = Math.hypot(e.x - me.x, e.z - me.z); out.lit = !gold; return out; } }
      // (Fighting 46) Turned back to mend: by water to a place well off, whatever is near.
      const bound = (out, e) => { const n = gate.byGate(me, e) ?? e, [fx, fz] = sail.directionOf(me.heading), dx = n.x - me.x, dz = n.z - me.z; out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI; out.d = Math.hypot(e.x - me.x, e.z - me.z); return out; };
      if (window.__away && gate) { out.away = true; return bound(out, { x: sl.x - window.__outR, z: sl.z }); }
      if (window.__away) {
        const mid = sl ?? w; if (!window.__out) { const a0 = Math.atan2(me.z - mid.z, me.x - mid.x), r = window.__outR; for (const o of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5]) { const e = { x: mid.x + Math.cos(a0 + o) * r, z: mid.z + Math.sin(a0 + o) * r }, c = (x, z) => Math.floor(x) + Math.floor(z) * size; if (solid(e.x, e.z)) continue; const way = towns.traderWay(h, size, new Set(solidM.builtOnWater(ctx.world.blocks.keys(), h, size, ctx.world.blocks)), c(me.x, me.z), c(e.x, e.z)); if (way?.length) { window.__out = e; window.__path = way.map((k) => [(k % size) + 0.5, Math.floor(k / size) + 0.5]); break; } } }
        const e = window.__out; if (e) { while (window.__path.length > 1 && Math.hypot(window.__path[0][0] - me.x, window.__path[0][1] - me.z) < 5) window.__path.shift();
          const [tx, tz] = window.__path[0] ?? [e.x, e.z], [fx, fz] = sail.directionOf(me.heading), dx = tx - me.x, dz = tz - me.z; out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI; out.d = Math.hypot(e.x - me.x, e.z - me.z); out.away = true; return out; } }
      // (The Iron City's inner ring, as its mission has it: by water, in through the mouth.)
      if (gate && T && T.d > 18 && (gate.withinWall(me.x, me.z) || gate.withinWall(T.f.x, T.f.z))) { const a = Math.atan2(T.f.z - sl.z, T.f.x - sl.x), e = gate.withinWall(T.f.x, T.f.z) ? { x: sl.x + Math.cos(a) * 38, z: sl.z + Math.sin(a) * 38 } : T.f; if (Math.hypot(e.x - me.x, e.z - me.z) > 6) { out.at = T.f.id; return bound(out, e); } }
      if (!gate && T && T.d > 20 && /^wgun-iron-city-\d/.test(T.f.id)) {
        if (!window.__in || window.__inFor !== T.f.id || t - window.__inAt > 12) { const c = (x, z) => Math.floor(x) + Math.floor(z) * size, a1 = Math.atan2(T.f.z - sl.z, T.f.x - sl.x), e = { x: sl.x + Math.cos(a1) * 38, z: sl.z + Math.sin(a1) * 38 }; window.__inAt = t; window.__inFor = T.f.id; window.__in = (towns.traderWay(h, size, new Set(solidM.builtOnWater(ctx.world.blocks.keys(), h, size, ctx.world.blocks)), c(me.x, me.z), c(e.x, e.z)) ?? []).map((k) => [(k % size) + 0.5, Math.floor(k / size) + 0.5]); }
        while (window.__in.length > 1 && Math.hypot(window.__in[0][0] - me.x, window.__in[0][1] - me.z) < 4) window.__in.shift();
        if (window.__in.length > 1) { const [tx, tz] = window.__in[0], [fx, fz] = sail.directionOf(me.heading), dx = tx - me.x, dz = tz - me.z; out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI; out.d = T.d; out.at = T.f.id; return out; }
      }
      const g = T?.f ?? w, d = Math.hypot(g.x - me.x, g.z - me.z), to = Math.atan2(g.z - me.z, g.x - me.x), want = dist;
      // Circle at a gun's length; away from land; round the other way when the way ahead is shut.
      const lean = Math.max(-1, Math.min(1, (d - want) / 6)), go = (s) => to + s * (Math.PI / 2) * (1 - lean);
      if (t > flip && free(me.x, me.z, go(side), 9) < 9 && free(me.x, me.z, go(-side), 9) > free(me.x, me.z, go(side), 9)) { side = -side; flip = t + 6; }
      const weave = Math.sin(t * 1.1) * 0.55; let a = go(side) + weave; for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3]) if (free(me.x, me.z, go(side) + weave + o, 9) > 8) { a = go(side) + weave + o; break; }
      const [fx, fz] = sail.directionOf(me.heading), dx = Math.cos(a), dz = Math.sin(a);
      out.off = (Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz) * 180) / Math.PI; out.d = d; out.ahead = free(me.x, me.z, Math.atan2(fz, fx), 6);
      if (T) { const was = eye.get(T.f.id); let vx = 0, vz = 0; if (was && t > was.t) { vx = was.vx * 0.7 + 0.3 * (T.f.x - was.x) / (t - was.t); vz = was.vz * 0.7 + 0.3 * (T.f.z - was.z) / (t - was.t); } eye.set(T.f.id, { x: T.f.x, z: T.f.z, t, vx, vz });
        const fl = gunM.flightOf(d), on = (lc.wonderGunsOnScreen?.() ?? []).find((q) => q.id === T.f.id); out.aim = on?.p ?? eyeM.seenOnScreen(lc.view, [T.f.x + vx * fl, 0.6, T.f.z + vz * fl]); out.at = T.f.id; out.took = on ? `${on.taken ?? on.struck ?? ''}/${on.of ?? on.armour ?? ''}` : ''; }
      return out;
    };
    // Her hand on the mouse: every frame it brings the crosshair a little nearer the mark, as a hand does.
    const helmM = await get('/src/empire/jobs/helm.ts'); window.__err = 999;
    const handOn = () => { requestAnimationFrame(handOn); let q; try { q = window.__look(true); } catch (e) { window.__e = String(e); return; } if (!q.aim || q.film) { window.__err = 999; return; }
      const [x, y] = Array.isArray(q.aim) ? q.aim : [q.aim.x, q.aim.y], tilt = lc.sea.debug().look.tilt ?? 0, T = helmM.TILT, H = helmM.HIGH_AIM, down = tilt < 0 ? Math.min(1, -tilt / T.down) : 0, high = tilt > T.up ? (tilt - T.up) / H.more : 0;
      const cy = 400 * (1 + helmM.FRAME.low * helmM.NEAR_AIM * down - H.share * high), dx = x - 640, dy = y - cy; window.__err = Math.hypot(dx, dy); window.__cy = cy;
      const c = (v) => Math.max(-60, Math.min(60, v)); document.elementFromPoint(640, 400)?.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: c(dx * 0.3), movementY: c(dy * 0.3), clientX: 640, clientY: 400 })); };
    requestAnimationFrame(handOn);
    window.__heal = () => { let n = 0; for (const s of foes.shipsSeen(ctx)) if (duel.mendShip(ctx, s.craft, 999)) n++; return n; };
    const wreckM = await get('/src/life/lights/fighting/wreckage/wreckage.rules.ts');
    window.__left = () => wreckM.wrecksAfloat(ctx).filter((w) => w.stays).length;
    window.__gold = (me) => wreckM.wrecksAfloat(ctx).filter((w) => w.stays).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    const log = (window.__log = []); let was = {}; window.__all = [];
    setInterval(() => { for (const e of document.querySelectorAll('[data-ui]')) { const r = e.getBoundingClientRect(); if (r.width > 30 && r.height > 10 && r.height < 90 && e.children.length < 4 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) { const x = e.textContent.trim().replace(/\s+/g, ' '); if (x.length > 8 && x.length < 160) window.__all.push(x); } } window.__all = [...new Set(window.__all)]; }, 400);
    setInterval(() => { const now = { said: txt('[class*=toast], [class*=passing], [class*=pass-], .lc-lights-line, .lc-sea-line, [class*=area-name], [class*=banner], [class*=letter], [class*=sunk], [class*=said]').join(' / ').slice(0, 240), todo: txt('.lc-todo, .lc-missions, .lc-lights-goal, [class*=mission]')[0]?.slice(0, 200) ?? '', tags: txt('[class*=tag], [class*=prompt]').slice(0, 5).join(' / ').slice(0, 160) }; for (const k in now) if (now[k] !== was[k]) log.push(`${ctx.s.played.toFixed(0)} ${k}: ${now[k]}`); was = now; }, 250);
  }, { place: String(flags.place), dist: Number(flags.dist ?? 15), lightId: String(flags.light ?? '') });
  await wait(1500); await page.evaluate((f) => { window.__far = f; window.__lc.sea?.takeHelm(); }, Number(flags.far ?? 30)); await wait(2500);
  const keys = new Set(), hold = async (k, on) => { if (on !== keys.has(k)) { await page.keyboard[on ? 'down' : 'up'](k); if (on) keys.add(k); else keys.delete(k); } };
  const cracked = () => page.evaluate(() => { const b = window.__ctx.world.blocks, w = { box: window.__box }; let n = 0, all = 0; for (const [k, v] of b) { const p = window.__key(k); if (p[0] >= w.box[0] && p[0] < w.box[2] && p[1] >= w.box[1] && p[1] < w.box[3]) { all++; if (v.ruin) n++; } } return `${n} of ${all}`; });
  if (flags.quiet) { await page.evaluate((p) => { window.__place = p; }, String(flags.place)); await page.evaluate(async (bare) => { const g = await import('/src/core/grid.ts'); const c = await import('/src/world/big/chart.ts'); window.__box = c.slotBox(c.SLOTS.find((q) => q.id === window.__place)); window.__key = (k) => [g.keyX(k), g.keyZ(k)]; if (bare) window.__lc.wonderGuns.ownNear = () => false; }, !!flags.bare); console.log('cracked before', await cracked()); }
  await page.evaluate((r) => { window.__outR = r; }, Number(flags.out ?? 130));
  let turns = flags.mend ? Number(flags.mend === true ? 1 : flags.mend) : 0, visit = 1, shotsT = 0, outAt = 0; const sum = (hs) => hs.reduce((a, l) => { const m = l.match(/ (-?\d+)\/(\d+)/); return m ? [a[0] + Number(m[1]), a[1] + Number(m[2])] : a; }, [0, 0]);
  const first = await page.evaluate(() => window.__look()); console.log('start', JSON.stringify(first));
  let shot = 0, told = '', target = '', n = 0, still = 0, p = null, back = 0, done = 0, lost = 0, clicked = 0, lit = '', swing = 0, way = 1, ring = 0, began = null; const errs = [], t0 = Date.now();
  while (Date.now() - t0 < Number(flags.secs ?? 150) * 1000) {
    const q = await page.evaluate(() => window.__look()), at = (q.play - first.play).toFixed(0).padStart(4);
    const line = `${q.wrecks ?? ''} ${q.helm} guns ${q.stand} foes ${q.foes ?? '-'} | ${q.hulls.join(', ')} `;
    if (line !== told) { told = line; console.log(`${at} ${line} gold ${q.gold} ${q.wrecks ?? ''}  ${q.at ?? ''} ${q.took ?? ''} d ${q.d?.toFixed(0) ?? ''}`); }
    for (const l of await page.evaluate(() => window.__log.splice(0))) console.log(`        · ${l}`);
    if (Date.now() - t0 > shot * Number(flags.every ?? 4) * 1000) { shot++; await page.screenshot({ path: `${dir}/${String(shot).padStart(2, '0')}-${at.trim()}s.jpg`, type: 'jpeg', quality: 65 }); }
    if (!q.helm) { lost ||= Date.now(); if (Date.now() - lost > 12000) break; }
    if (!q.helm || q.film) { for (const k of ['w', 'a', 'd', 's']) await hold(k, false); await wait(200); continue; }
    still = p && Math.hypot(q.x - p.x, q.z - p.z) < 0.04 ? still + 1 : 0; p = q;
    if (still > 10) { back = Date.now() + 2200; swing = Date.now() + 4200; way = -way; still = 0; await page.evaluate(() => { window.__in = null; if (window.__away) window.__out = null; }); }
    const astern = Date.now() < back; if (!astern && Date.now() < swing) q.off = 90 * way;
    await hold('s', astern); await hold('w', !astern && !(q.lit && q.d < 3)); if (q.lit && q.d < 5) { await page.keyboard.press('e'); } await hold('a', !astern && q.off < -5); await hold('d', !astern && q.off > 5);
    if (q.aim) { const [err, cy] = await page.evaluate(() => [window.__err, window.__cy]); if (!flags.quiet && err < 40 && q.at !== target) { target = q.at; await page.keyboard.press('t'); } if (err < 14 && q.d < 21 && !flags.quiet && Date.now() - clicked > 250) { clicked = Date.now(); await page.mouse.click(640, cy); n++; } errs.push(Math.round(err)); }
    if (first.ring && !q.ring && !ring) { ring = 1; console.log(`${at} RING DOWN in visit ${visit}: ${q.hulls.join(', ')} | walls' ships ${q.iron}`); }
    if (turns > 0 && !shotsT) { const [l, of] = sum(q.hulls), mine = sum(q.hulls.filter((x) => x.includes('*')).slice(0, 1)), whole = (began ??= of); if (q.stand && of && (l < whole * 0.5 || mine[0] < mine[1] * 0.33)) { turns--; shotsT = 1; outAt = Date.now(); await page.evaluate(() => { window.__away = true; window.__out = null; window.__T = undefined; }); console.log(`${at} VISIT ${visit} ends: guns ${q.stand}, ring ${q.ring}, ${q.hulls.join(', ')} | walls' ships ${q.iron}`); } }
    if (shotsT === 1 && (q.away && q.d < 10 || Date.now() - outAt > 240000)) { shotsT = 0; visit++; began = null; const n = await page.evaluate(() => { window.__away = false; window.__path = null; return window.__heal(); }); console.log(`${at} VISIT ${visit}: ${n} ships made whole, d ${q.d?.toFixed(0)}`); }
    if (!q.stand && !q.foes) { if (!done) { done = Date.now(); console.log(`${at} ALL DOWN`); } if (q.light) { const l = JSON.stringify(q.light); if (l !== lit) console.log(`${at} light ${l} d ${q.d?.toFixed(1)}`); lit = l; } if (Date.now() - done > Number(flags.after ?? 70) * 1000) break; }
    await wait(70);
  }
  for (const k of ['w', 'a', 'd', 's']) await hold(k, false);
  if (p) console.log(`END visit ${visit}, ${(p.play - first.play).toFixed(0)} s: guns ${p.stand} of ${first.stand}, ring ${p.ring}, ${p.hulls.join(', ')} | walls' ships ${p.iron} | under the guns of (seconds in) ${JSON.stringify(await page.evaluate((t) => Object.fromEntries(Object.entries(window.__who).map(([k, v]) => [k, Math.round(v - t)])), first.play))}`);
  if (flags.quiet) console.log('cracked after', await cracked(), flags.bare ? '(as it was)' : '(mended)'); errs.sort((a, b) => a - b); console.log('aim off, median and 90th', errs[errs.length >> 1], errs[(errs.length * 0.9) | 0], await page.evaluate(() => window.__e ?? '')); console.log('lines', JSON.stringify(await page.evaluate(() => [...new Set(window.__all)]))); console.log('clicks', n, 'wall', Math.round((Date.now() - t0) / 1000));
  await page.screenshot({ path: `${dir}/99-end.jpg`, type: 'jpeg', quality: 70 });
} catch (e) { console.log('FAILED', String(e?.stack ?? e).slice(0, 700)); }
for (const b of bad) console.log('!!', b);
await browser.close(); await server.close(); process.exit(0);
