#!/usr/bin/env node
/* global ErrorEvent, WebGL2RenderingContext, performance, setTimeout, setInterval, requestAnimationFrame, KeyboardEvent, PointerEvent, indexedDB */
// (Platform 38) Single slow frames: plays a moment by script on the BUILT page and names what held up each frame over 33 ms.
//   npx vite build --sourcemap --outDir <dir>
//   tools/turn.sh alone node tools/slow-frames.mjs open,tree,shop --dist <dir> [--runs 1] [--cpu 1] [--top 6] [--min 3] [--whole 0.2: what every frame does, from so many ms up]
//        [--brief: sky only as far as the drags] [--browser "js-flags=--trace-gc": the browser's own switches, without their dashes]
//        [--auto [high|ultra]: as a player has it, with what the line at ?fps says each second] [--calm s: left alone so long before]
//        [--deep 16] [--bare] [--shots dir] [--quality high] [--cold] [--phone] [--out file.json] [--cpu-raw file: the profile itself]
// (`alone`: a timing means something only while no other browser runs, and any other one seen is told of. `gpu` does to find a cause.)
// --bare: no profiler (it costs a little itself): only the frames' times. A frame of 33 ms is one missed refresh, 50 two.
// A cause of `(program)` or `(idle)`: the page itself had nothing to do, the card or the browser had.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { originalPositionFor, TraceMap } from '@jridgewell/trace-mapping';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? 'dist')), port = Number(flags.port ?? 5471), MIN = Number(flags.min ?? 3), DEEP = Number(flags.deep ?? 16);
const wait = (ms) => new Promise((go) => setTimeout(go, ms));

/** On the page: the helm's launch, then the missile, rocket or bomb flown at the greatest thing ahead (`up` columns over the sea). */
const fly = (page, { key, up = 12, out = 160, side = 0, pop = 0 }) =>
  page.evaluate(({ key, up, out, side, pop }) => {
    const lc = window.__lc;
    if (key) window.dispatchEvent(new KeyboardEvent('keydown', { code: key, key: key.slice(3).toLowerCase(), bubbles: true, cancelable: true }));
    else {
      const layer = document.querySelector('[data-ui="job-layer"]'), at = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 700, clientY: 400 };
      layer?.dispatchEvent(new PointerEvent('pointerdown', at));
      layer?.dispatchEvent(new PointerEvent('pointerup', at));
    }
    let way = null, was = '';
    const from = performance.now();
    const step = () => {
      const o = lc.sea.debug().flown;
      if (o?.phase !== was) window.__say(`flight: ${(was = o?.phase) ?? 'over'}`);
      if (o?.phase === 'flight') {
        way ??= { x: o.from.x, z: o.from.z, h: (o.f.heading * Math.PI) / 180 };
        const fx = -Math.sin(way.h), fz = -Math.cos(way.h), dx = way.x + fx * out - fz * side - o.f.x, dz = way.z + fz * out + fx * side - o.f.z;
        const off = ((((Math.atan2(-dx, -dz) * 180) / Math.PI - o.f.heading) % 360) + 540) % 360 - 180, rise = (Math.atan2(up - o.f.y, Math.max(4, Math.hypot(dx, dz))) * 180) / Math.PI - o.f.pitch;
        lc.jobs.frame.testInput({ moveX: Math.max(-1, Math.min(1, -off / 14)), moveY: Math.max(-1, Math.min(1, rise / 10)), ...(pop && o.t > pop ? { click: true } : {}) });
      }
      if (performance.now() - from < 40000) requestAnimationFrame(step);
    };
    step();
  }, { key, up, out, side, pop });
const say = (page, s) => page.evaluate((s) => window.__say(s), s);
const press = async (page, sel, what) => {
  const ok = await page.evaluate((sel) => { const b = document.querySelector(sel); b?.click(); return !!b; }, sel);
  await say(page, ok ? what : `NOT THERE: ${what}`);
};
/** Sails her by the game's own course to each in turn (a town's name or a find's id): to its waters, then on to the next. */
const sail = (page, names) => page.evaluate((names) => {
  const lc = window.__lc, left = names.map((n) => lc.towns.list.find((t) => t.name === n) ?? lc.sea.debug().finds.find((f) => f.id === n));
  let to = null, n = 0;
  const step = () => {
    const b = lc.sea.voyage.boat;
    if (!to || Math.hypot(b.x - to.x, b.z - to.z) < 26 || !lc.sea.voyage.course) {
      to = left.shift();
      if (!to) return void window.__say('there');
      window.__say(`for ${to.name ?? to.id}: ${(to.name ? lc.towns.sail(to.id) !== false : lc.sea.sail(to)) ? `${Math.round(Math.hypot(b.x - to.x, b.z - to.z))} columns` : 'SHE CANNOT'}`);
    }
    if (++n % 40 === 0) window.__say(`${Math.round(Math.hypot(b.x - to.x, b.z - to.z))} left, ${b.speed.toFixed(1)} a second`);
    setTimeout(step, 250);
  };
  step();
}, names);
/** Steers her by the mission's pin alone, as a player does who follows it: on whatever way its tip lies from her bow on the screen. */
const follow = (page) => page.evaluate(() => {
  const lc = window.__lc;
  let was = '';
  const step = () => {
    const el = document.querySelector('[data-ui="goal-arrow"]'), m = el && !el.hidden && /translate\((-?[\d.]+)px, (-?[\d.]+)/.exec(el.style.transform), eye = lc.view.getEyeCamera(), b = lc.sea.voyage.boat;
    let off = 0;
    if (m && eye) {
      const y = (eye.yaw * Math.PI) / 180, q = (eye.pitch * Math.PI) / 180, h = (b.heading * Math.PI) / 180, tan = Math.tan((eye.fov * Math.PI) / 360);
      const f = [-Math.sin(y) * Math.cos(q), Math.sin(q), -Math.cos(y) * Math.cos(q)], r = [Math.cos(y), 0, -Math.sin(y)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const on = (x, z) => { const d = [x - eye.eye[0], 0.3 - eye.eye[1], z - eye.eye[2]], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], far = dot(f) * tan; return [((dot(r) / ((far * window.innerWidth) / window.innerHeight) + 1) / 2) * window.innerWidth, ((1 - dot(u) / far) / 2) * window.innerHeight]; };
      const at = on(b.x, b.z), bow = on(b.x - Math.sin(h), b.z - Math.cos(h)), turn = Math.atan2(m[2] - at[1], m[1] - at[0]) - Math.atan2(bow[1] - at[1], bow[0] - at[0]);
      off = (Math.atan2(Math.sin(turn), Math.cos(turn)) * 180) / Math.PI;
    }
    if (el && !el.hidden && el.innerText !== was) window.__say(`pin ${(was = el.innerText)}`);
    lc.jobs.frame.testInput({ moveX: Math.max(-1, Math.min(1, off / 12)), moveY: 1 });
    requestAnimationFrame(step);
  };
  step();
});
/** At the helm: she sails on, turning now and then, and fires at the middle of the view. */
const fight = async (page) => {
  const { width, height } = page.viewportSize();
  await page.mouse.move(width / 2, height / 2);
  await page.keyboard.down('w');
  for (let t = 0, n = 0; t < Number(flags.secs ?? 30); t += 0.5, n++) {
    if (n % 8 === 0) await page.keyboard.down(n % 16 ? 'a' : 'd');
    if (n % 8 === 2) await page.keyboard.up(n % 16 > 8 ? 'a' : 'd');
    await page.mouse.click(width / 2 + ((n * 97) % 300) - 150, height * 0.42);
    await wait(500);
  }
  await page.keyboard.up('w');
};
/** (Platform 43) The wheel, `n` notches one way in the middle of the view. */
const wheel = async (p, n, by, every = 90) => { for (let i = 0; i < n; i++) { await p.mouse.wheel(0, by); await wait(every); } };
const held = async (p, keys, ms) => { for (const k of keys) { await p.keyboard.down(k); await wait(ms); await p.keyboard.up(k); } };
const zoomNow = (p) => p.evaluate(() => { const c = window.__lc.view.getCamera(); return `zoom ${c.zoom.toFixed(2)} at ${c.target[0].toFixed(0)},${c.target[2].toFixed(0)}`; });
async function skyView(p) {
  const { width: W, height: H } = p.viewportSize();
  await p.mouse.move(W / 2, H / 2);
  await say(p, '@at the helm'); await p.keyboard.down('w'); await wait(3000); await p.keyboard.up('w');
  await say(p, '@Esc'); await p.keyboard.press('Escape'); await wait(2500);
  await say(p, '@out'); await wheel(p, Number(flags.out1 ?? 8), 120); await wait(700); await say(p, await zoomNow(p));
  if (flags.shots) await p.screenshot({ path: path.join(String(flags.shots), `sky-${flags.label ?? 'end'}-out.png`) });
  await say(p, '@about'); await held(p, ['w', 'd', 's', 'a', 'w'], 2600); await say(p, await zoomNow(p));
  await say(p, '@dragged');
  for (let i = 0; i < 5; i++) { await p.mouse.move(W * 0.75, H * 0.7); await p.mouse.down(); await p.mouse.move(W * 0.25, H * 0.35, { steps: 18 }); await p.mouse.up(); await wait(350); }
  await say(p, await zoomNow(p));
  if (flags.brief) return void (await say(p, '@-'));
  await say(p, '@in'); await p.mouse.move(W / 2, H / 2); await wheel(p, 14, -120); await wait(3000); await say(p, await zoomNow(p));
  await say(p, '@low, about'); await held(p, ['s', 'a'], 2600); await say(p, await zoomNow(p));
  await say(p, '@to the map'); await wheel(p, 26, 120); await wait(2500); await say(p, await zoomNow(p));
  await say(p, '@from the map'); await wheel(p, 26, -120); await wait(3500); await say(p, await zoomNow(p));
  await say(p, '@-');
}
async function bigTown(p) {
  const { width: W, height: H } = p.viewportSize();
  await p.evaluate(() => window.__lc.lights.debug?.topUp?.(200000, 2000));
  await p.mouse.move(W / 2, H / 2);
  await say(p, '@still'); await wait(6000);
  await say(p, '@panned'); await held(p, ['w', 'd', 's', 'a'], 1500);
  await say(p, '@zoomed'); await wheel(p, 7, 120); await wait(1500); await say(p, await zoomNow(p)); await wheel(p, 7, -120); await wait(2000);
  for (const item of ['house', 'field']) {
    await say(p, `@${item}`);
    const n0 = await p.evaluate(() => window.__lc.world().blocks.size + window.__lc.world().floors.size);
    await p.evaluate((i) => { window.__lc.ui.tray.select(i); window.__lc.ui.tray.setIdle(false); }, item);
    let got = 0;
    for (let i = 0; i < 60 && got < 4; i++) {
      await p.mouse.move(W * (0.3 + 0.4 * ((i * 0.618) % 1)), H * (0.25 + 0.5 * ((i * 0.381) % 1)), { steps: 3 }); await wait(50);
      if (!(await p.evaluate(() => { const g = window.__lc.ui.debug().ghost; return g && g.show.length && g.refuse === null; }))) continue;
      await p.mouse.down(); await wait(20); await p.mouse.up(); await wait(900); got++;
    }
    await say(p, `${got} ${item} clicks, ${(await p.evaluate(() => window.__lc.world().blocks.size + window.__lc.world().floors.size)) - n0} squares`);
  }
  await p.evaluate(() => window.__lc.ui.tray.setIdle(true));
  await say(p, '@blast');
  for (const [dx, dz] of [[3, 3], [-6, 4]]) {
    await say(p, `struck: ${await p.evaluate(([dx, dz]) => { const lc = window.__lc, t = lc.view.getCamera().target; try { return String((lc.mischief.director ?? lc.mischief).dropBomb([t[0] + dx, t[1] + 1, t[2] + dz])); } catch (e) { return String(e); } }, [dx, dz])}`);
    await wait(6000);
  }
  await say(p, '@-');
}
/** Each moment: `q` the address, `settle` seconds up before it is watched, `run` what is done. */
const MOMENTS = {
  open: { q: 'empire=new&seed=7', settle: 0, async run(p) { await wait(3000); await p.keyboard.press('Escape'); await say(p, 'film skipped'); await wait(27000); } },
  // (The opening's film to its end and the first moments ashore, not skipped.)
  film: { q: 'empire=new&seed=7', settle: 0, run: () => wait(Number(flags.secs ?? 38) * 1000) },
  town: { q: 'ready=harbour-full', settle: 0, run: () => wait(Number(flags.secs ?? 25) * 1000) },
  sea: { q: 'ready=open-sea', settle: 0, async run(p) { await p.evaluate(() => window.__lc.sea?.takeHelm()); await p.keyboard.down('w'); await wait(25000); await p.keyboard.up('w'); } },
  auto: { q: 'ready=grey-patrol&quality=auto', helm: 1, settle: 6, async run(p, cdp) { for (const [r, s] of [[4, 12], [1, 24]]) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: r }); await say(p, `processor /${r}`); await wait(s * 1000); } } },
  levels: { q: 'ready=grey-patrol', helm: 1, settle: 6, async run(p) { for (const l of ['medium', 'low', 'medium', 'high']) { await say(p, `level ${l}`); await p.evaluate((l) => window.__lc.graphics.choose(l), l); await wait(4000); } } },
  area: { q: 'ready=new-area', settle: 4, async run(p) { await p.keyboard.down('w'); await wait(38000); await p.keyboard.up('w'); } },
  missile: { q: 'ready=missile-fleet', settle: 5, async run(p) { await fly(p, { up: 1 }); await wait(20000); } },
  rocket: { q: 'ready=rocket-first', settle: 5, async run(p) { await fly(p, { key: 'KeyV', up: 6, pop: 1.6 }); await wait(12000); } },
  bomb: { q: 'ready=plane-glider', settle: 5, async run(p) { await p.click('[data-ui="plane-glider"]'); await wait(5000); for (let i = 0; i < 3; i++) { await say(p, `bomb, glider ${await p.evaluate(() => window.__lc.sea.debug().plane ? 'up' : 'NOT UP')}`); await p.mouse.click(1280, 760); await wait(1500); } await wait(14000); } },
  // (Fighting 48) A plane (`--plane blimp`): up, a bomb, shot down, and home.
  plane: { q: `ready=plane-${flags.plane ?? 'blimp'}`, settle: 4, async run(p) { await p.click(`[data-ui="plane-${flags.plane ?? 'blimp'}"]`); await say(p, 'off'); await wait(9000); await p.keyboard.press('Space'); await say(p, 'bomb'); await wait(3000); await p.evaluate(() => { const o = window.__lc.sea.debug().plane; if (o) { o.whole = 1; o.shots.push({ x: o.p.x, y: o.p.y, z: o.p.z, vx: 0, vy: 0, vz: 0, age: 0 }); } }); await say(p, 'shot down'); await wait(12000); } },
  // (Platform 43) Moving fast over the world, a mouse and keys all along. sky: Esc at the helm, out, about, in over another place, out to the map and back.
  sky: { q: `ready=${flags.scene ?? 'late-empire'}`, helm: 1, settle: 4, run: (p) => skyView(p) },
  // Her planes at full speed, turning: at the Star Fortress, `--plane blimp` the slow one.
  flight: { q: `ready=${flags.scene ?? 'plane-fortress'}`, settle: 4, async run(p) { await p.keyboard.press({ glider: 'j', biplane: 'k', blimp: 'l' }[flags.plane ?? 'biplane']); await say(p, '@off'); await wait(4000); await say(p, '@flying'); await p.keyboard.down('Shift'); await p.evaluate(() => { const from = performance.now(), step = () => { const t = (performance.now() - from) / 1000; if (window.__lc.sea.debug().plane) window.__lc.jobs.frame.testInput({ moveX: t % 9 < 2.4 ? (t % 18 < 9 ? 0.8 : -0.8) : 0, moveY: t < 1.5 ? 0.6 : 0 }); if (t < 60) requestAnimationFrame(step); }; step(); }); for (let i = 0; i < Number(flags.secs ?? 30); i++) { await wait(1000); if (i % 6 === 5) await say(p, `plane ${await p.evaluate(() => { const o = window.__lc.sea.debug().plane; return o ? `at ${o.p.x.toFixed(0)},${o.p.y.toFixed(0)},${o.p.z.toFixed(0)}` : 'NOT UP'; })}`); } await p.keyboard.up('Shift'); } },
  great: { q: 'ready=missile-great', settle: 4, async run(p) { await say(p, '@missile'); await fly(p, { up: 22 }); await wait(24000); } },
  // The biggest town: standing, panned, zoomed, a house, a field, a blast.
  big: { q: `ready=${flags.scene ?? 'late-empire'}`, settle: 5, run: (p) => bigTown(p) },
  tree: { q: 'ready=missile-tree', settle: 5, async run(p) { await fly(p, { up: 26 }); await wait(24000); } },
  colossus: { q: 'ready=missile-colossus', settle: 5, async run(p) { await fly(p, { up: 30 }); await wait(24000); } },
  ship: { q: 'ready=shipyard-shop', settle: 4, async run(p) { await press(p, '[data-ui="unlock-frigate"]', 'frigate unlocked'); await wait(5000); await p.keyboard.press('Escape'); await wait(1200); await press(p, '[data-ui="build-skiff"]', 'skiff bought'); await wait(28000); } },
  // (The new world, by "Sail there": from home past Haverstock and Penmarsh to the first small lighthouse, about a minute and a half.)
  voyage: { q: 'ready=set-sail', helm: 1, settle: 5, async run(p) { await sail(p, ['Haverstock', 'Penmarsh', 'beacon']); await wait(Number(flags.secs ?? 100) * 1000); } },
  // (A new game's first voyage, by the mission's pin: out of the harbour and round to the first lighthouse.)
  pin: { q: 'ready=set-sail', helm: 1, settle: Number(flags.settle ?? 5), async run(p) { await follow(p); await wait(Number(flags.secs ?? 40) * 1000); } },
  // (An island with a stop comes into view; E there opens it.)
  ashore: { q: 'ready=ashore-chest', settle: 0, async run(p) { await p.keyboard.down('w'); await wait(14000); await p.keyboard.up('w'); await p.keyboard.press('e'); await say(p, 'E'); await wait(6000); } },
  storm: { q: 'ready=film-storm', settle: 0, run: () => wait(16000) },
  menus: { q: 'ready=helm-chart', helm: 1, settle: 5, async run(p) { for (const k of ['m', 'm', 'b', 'b', 'm', 'm', 'b', 'b']) { await say(p, `key ${k}`); await p.keyboard.press(k); await wait(2500); } } },
  // (Platform 39) The sea's great fights, a flight at the Star Fortress, the whirlpool: she sails and fires at what is before her.
  angler: { q: 'ready=angler', settle: 4, run: (p) => fight(p) },
  anglerlate: { q: 'ready=angler-late', settle: 4, run: (p) => fight(p) },
  sirens: { q: 'ready=sirens', settle: 4, run: (p) => fight(p) },
  sirenslast: { q: 'ready=sirens-last', settle: 4, run: (p) => fight(p) },
  sirensnight: { q: 'ready=sirens-last&at=night', settle: 4, async run(p) { await p.evaluate(() => { const q = window.__lc.sirens.now.sirens[1]; q.taken = q.of - 1; }); await say(p, 'the last near down'); await fight(p); await say(p, `the sirens: ${await p.evaluate(() => window.__lc.sirens?.now?.phase ?? 'over')}`); } },
  drowned: { q: 'ready=last-inside', settle: 0, run: (p) => fight(p) },
  wall: { q: 'ready=last-outside', settle: 0, run: (p) => fight(p) },
  // (--dist a build that has `__down(kind)` put into last-battle.rules.ts: the nearest outpost of a kind struck down.)
  falls: { q: `ready=last-inside&at=${flags.bearing ?? 262}&off=${flags.off ?? 72}`, settle: 8, async run(p) { await wait(2000); await say(p, `struck ${await p.evaluate((k) => window.__down(k), String(flags.kind ?? 'mirror'))}`); await wait(14000); } },
  // (Her ship close under the ring's wall, the wall between her and the eye cut down: last-look.mjs has the place.)
  cut: { q: 'ready=last-inside&at=262&off=83', settle: 6, run: () => wait(Number(flags.secs ?? 12) * 1000) },
  // (Fighting 52: the inner ring, and the last stand with its gates down.)
  ring: { q: 'ready=last-inside&at=165&off=84', settle: 0, run: (p) => fight(p) },
  stand: { q: 'ready=last-stand', settle: 0, run: (p) => fight(p) },
  iron: { q: 'ready=iron-city', settle: 0, run: (p) => fight(p) },
  pack: { q: 'ready=harpooner-pack', settle: 4, run: (p) => fight(p) },
  whirl: { q: 'ready=whirlpool', settle: 4, run: (p) => fight(p) },
  hard: { q: 'ready=hard-fight', settle: 4, run: (p) => fight(p) },
  starflight: { q: 'ready=missile-flight', settle: 2, async run(p) { await fly(p, { up: 8 }); await wait(24000); } },
  // (A late save of hers, --save: her town, the map open and shut, then out to sea with her ships.)
  late: { save: 1, q: 'empire=1', settle: 5, async run(p) { await wait(8000); for (let i = 0; i < 4; i++) { await say(p, 'key m'); await p.keyboard.press('m'); await wait(2500); } await say(p, 'the helm'); await p.evaluate(() => window.__lc.sea?.takeHelm()); await p.keyboard.down('w'); await wait(16000); await p.keyboard.up('w'); } },
  raid: { q: 'ready=raid-steals', settle: 1, run: () => wait(45000) },
};

/**
 * (Home 43) build:<scene>:<piece>: the piece in hand as a player holds it, a real mouse all along. Swept over the town, set down
 * wherever it goes, a row drawn with Shift, taken back one by one, then --many of them set down and all taken back (the page's
 * memory before, after and at the end). What each part cost is told apart (the marks that begin with @).
 */
const buildMoment = (scene, item) => ({
  q: `ready=${scene}${flags.keep ? "&keep=1" : ""}${flags.q ? `&${flags.q}` : ""}`, settle: 6,
  async run(p, cdp) {
    const W = Number(flags.width ?? 2560), H = Number(flags.height ?? 1440), part = (s) => say(p, `@${s}`);
    const heap = async () => {
      await say(p, '@-');
      await cdp.send('HeapProfiler.collectGarbage');
      const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      return `${(m.JSHeapUsedSize / 1e6).toFixed(0)} MB, ${execSync(`ps -Ao rss,command | grep -- --type=renderer | grep headless | grep -v grep | sort -nr | head -1`).toString().trim().split(' ')[0] / 1024 | 0} MB the page's process`;
    };
    await cdp.send('Performance.enable');
    await p.evaluate(() => { const e = window.__lc.lights; e.debug?.topUp?.(200000, 2000); e.debug?.openAll?.(); });
    if (flags.zoom) { await p.evaluate((z) => window.__lc.view.setCamera({ ...window.__lc.view.getCamera(), zoom: z }), Number(flags.zoom)); await wait(1500); }
    const laid = () => p.evaluate(() => { const w = window.__lc.world(); return w.blocks.size + w.floors.size; });
    await part('hand empty, pointer moving');
    const sweep = async (ms, r = 0.3) => {
      const t0 = Date.now();
      for (let t = 0; t < ms; t = Date.now() - t0) {
        await p.mouse.move(W / 2 + W * r * Math.cos(t / 610), H / 2 + H * r * Math.sin(t / 370));
        await wait(12);
      }
    };
    await p.evaluate(() => window.__lc.ui.tray.setIdle(true));
    await sweep(3000);
    const was = await heap(), n0 = await laid();
    await p.evaluate((i) => { window.__lc.ui.tray.select(i); window.__lc.ui.tray.setIdle(false); }, item);
    await part('held and moved');
    await sweep(5000);
    await part('laid');
    // (Where it goes: tried over the view, from the middle out.)
    const spots = [];
    for (let r = 1; r < 14; r++) for (let k = 0; k < 6 + r * 2; k++) { const a = (k / (6 + r * 2)) * Math.PI * 2 + r; spots.push([W / 2 + r * 0.03 * W * Math.cos(a), H / 2 + r * 0.029 * H * Math.sin(a)]); }
    let done = 0;
    const lay = async (many) => {
      for (let got = 0; got < many && spots.length; ) {
        const [x, y] = spots.shift(), b = await laid();
        await p.mouse.move(x, y, { steps: 4 });
        await wait(60);
        if (!(await p.evaluate(() => { const g = window.__lc.ui.debug().ghost; return g && g.show.length && g.refuse === null; }))) continue;
        await p.mouse.down(); await wait(20); await p.mouse.up();
        await wait(250);
        if ((await laid()) !== b) { got++; done++; }
      }
    };
    await lay(6);
    if (flags.shots) await p.screenshot({ path: path.join(String(flags.shots), `build-${scene}-${item}.png`) });
    await part('a row drawn');
    for (const f of [-0.12, 0.1]) {
      await p.keyboard.down('Shift');
      await p.mouse.move(W * 0.32, H * (0.5 + f)); await p.mouse.down();
      await p.mouse.move(W * 0.66, H * (0.5 + f * 1.6), { steps: 70 });
      await p.mouse.up(); await p.keyboard.up('Shift');
      await wait(400);
    }
    await part('taken back');
    for (let i = 0; i < 8; i++) { await p.keyboard.press('Meta+z'); await wait(250); }
    if (Number(flags.many ?? 0)) {
      await part('many laid');
      await lay(Number(flags.many));
      const mid = await heap();
      await part('many taken back');
      for (let i = 0; i < 90; i++) { await p.keyboard.press('Meta+z'); await wait(50); }
      await wait(1500);
      console.log(`  memory: ${was}; ${done} laid ${mid}; taken back ${await heap()}`);
    }
    console.log(`  squares more than at first: ${(await laid()) - n0}; set down ${done}`);
    await part('-');
  },
});
/** The frames by the marks that begin with @. */
const tellParts = (seen, said) => {
  const marks = said.filter(([, s]) => s.startsWith('@'));
  marks.forEach(([from, s], i) => {
    const f = seen.filter((x) => x.at >= from + 100 && x.at < (marks[i + 1]?.[0] ?? Infinity)), n = f.length;
    if (s === '@-' || !n) return;
    const q = (k, p) => f.map((x) => x[k]).sort((a, b) => a - b)[Math.min(n - 1, Math.floor(n * p))].toFixed(1);
    console.log(`  ${s.slice(1).padEnd(28)} ${String(n).padStart(4)} frames; gap mean ${(f.reduce((a, x) => a + x.gap, 0) / n).toFixed(1)} p95 ${q('gap', 0.95)} longest ${q('gap', 1)}; the page's work mean ${(f.reduce((a, x) => a + x.page, 0) / n).toFixed(1)} p95 ${q('page', 0.95)} longest ${q('page', 1)}; over 33 ms: ${f.filter((x) => x.gap > 34).length}`);
  });
};

const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => server.kill());
await wait(1000);
/** Other headless browsers at work now (their gpu processes, ours not counted). */
const others = (mine) => execSync('ps -Ao pcpu,command').toString().split('\n').filter((l) => l.includes('--type=gpu-process') && /headless/.test(l)).length - mine;
const browser = await launchBrowser(flags.browser ? String(flags.browser).split(' ').map((a) => `--${a}`) : []), maps = new Map(), kept = [];
const mapOf = (url) => {
  const f = url.split('/').pop();
  if (!maps.has(f)) {
    let m = null;
    try { m = new TraceMap(fs.readFileSync(path.join(dist, 'assets', `${f}.map`), 'utf8')); } catch { /* none */ }
    maps.set(f, m);
  }
  return maps.get(f);
};
const named = new Map();
const nameOf = ({ url, functionName, lineNumber, columnNumber }) => {
  const id = `${url}:${lineNumber}:${columnNumber}:${functionName}`;
  if (named.has(id)) return named.get(id);
  const m = url && mapOf(url), o = m ? originalPositionFor(m, { line: lineNumber + 1, column: columnNumber }) : null;
  const s = `${o?.name ?? (functionName || '(anon)')}${o?.source ? ` ${o.source.replace(/^.*?src\//, '').replace(/^.*node_modules\//, '~')}:${o.line}` : ''}`;
  named.set(id, s);
  return s;
};
/** What had the page between two moments (µs of the profile's clock): the tree of it, what is under MIN ms left out. */
function treeOf(profile, a, b, per = 1, min = MIN) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const root = { t: 0, own: 0, kids: new Map() };
  let clock = profile.startTime;
  profile.samples.forEach((id, i) => {
    // (A sample holds from its own time to the next one's.)
    clock += profile.timeDeltas[i];
    const end = clock + (profile.timeDeltas[i + 1] ?? 0), dt = (Math.min(end, b) - Math.max(clock, a)) / 1000 / per;
    if (dt <= 0) return;
    const way = [];
    for (let k = id; k !== undefined; k = up.get(k)) way.push(node.get(k).callFrame);
    let at = root;
    for (const f of way.reverse()) {
      if (f.functionName === '(root)') continue;
      const n = nameOf(f);
      if (!at.kids.has(n)) at.kids.set(n, { t: 0, own: 0, kids: new Map() });
      at = at.kids.get(n);
      at.t += dt;
    }
    at.own += dt;
  });
  const out = [];
  const tell = (x, d) => {
    for (let [n, k] of [...x.kids].sort((p, q) => q[1].t - p[1].t)) {
      if (k.t < min || d > DEEP) continue;
      // (One that only hands on to another is not told, but for the last two of such a row.)
      for (const row = [n]; ; ) {
        const [m, j] = [...k.kids].sort((p, q) => q[1].t - p[1].t)[0] ?? [];
        if (!j || j.t < k.t * 0.9 || j.t < min) break;
        row.push(m);
        k = j;
        n = row.slice(-3).join(' > ');
      }
      out.push(`${'  '.repeat(d)}${k.t.toFixed(per > 1 ? 2 : 0)} ${n}${k.own > min && k.kids.size ? ` (own ${k.own.toFixed(per > 1 ? 2 : 0)})` : ''}`);
      tell(k, d + 1);
    }
  };
  tell(root, 0);
  return out;
}

/** The same time by the last function in each stack that is one of a frame's parts: a system's update, a show, a pass. */
function partsOf(profile, a, b) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(), out = new Map(), part = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const partOf = (id) => {
    if (part.has(id)) return part.get(id);
    const n = nameOf(node.get(id).callFrame), own = /^\((idle|program|garbage)/.test(n) || /\.(system|show|rules|behaviour|gen)\.ts|render\/index\.ts|director\.ts|resolve\/districts/.test(n) ? n.replace(/^.* /, '').replace(/:\d+$/, '') : null;
    const r = own ?? (up.has(id) ? partOf(up.get(id)) : 'else');
    part.set(id, r);
    return r;
  };
  let clock = profile.startTime;
  profile.samples.forEach((id, i) => {
    clock += profile.timeDeltas[i];
    const dt = (Math.min(clock + (profile.timeDeltas[i + 1] ?? 0), b) - Math.max(clock, a)) / 1000;
    if (dt > 0) out.set(partOf(id), (out.get(partOf(id)) ?? 0) + dt);
  });
  return out;
}

/** What each function made (MB a second), and what each made with all it called. */
function tellAlloc(profile, seconds) {
  const own = new Map(), whole = new Map(), mb = (b) => (b / 1048576 / seconds).toFixed(2);
  const add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
  const walk = (n, over) => {
    const name = nameOf(n.callFrame), fresh = !over.has(name), all = n.children.reduce((a, c) => a + walk(c, fresh ? new Set(over).add(name) : over), n.selfSize);
    add(own, name, n.selfSize);
    if (fresh) add(whole, name, all);
    return all;
  };
  const total = walk(profile.head, new Set());
  console.log(`  made: ${mb(total)} MB a second`);
  for (const [what, m, n] of [['by itself', own, 45], ['with all it calls', whole, 70]]) console.log(`  ${what}:\n${[...m].sort((p, q) => q[1] - p[1]).slice(0, n).map(([k, v]) => `     ${mb(v)} ${k}`).join('\n')}`);
}

/** The profile's clock less the page's (ms), by the marked call at the end. */
const shiftOf = (profile, mark) => {
  const ids = new Set(profile.nodes.filter((n) => n.callFrame.functionName === 'slowFramesMark').map((n) => n.id));
  let clock = profile.startTime;
  for (const [i, id] of profile.samples.entries()) {
    clock += profile.timeDeltas[i];
    if (ids.has(id)) return clock / 1000 - mark;
  }
  throw new Error('the profile has no mark');
};

try {
  for (const name of (positional[0] ?? Object.keys(MOMENTS).join(',')).split(','))
    for (let run = 0; run < Number(flags.runs ?? 1); run++) {
      const m = MOMENTS[name] ?? (name.startsWith('build:') ? buildMoment(...name.split(':').slice(1)) : null);
      if (!m) throw new Error(`no moment ${name} (${Object.keys(MOMENTS).join(', ')})`);
      const ctx = await browser.newContext(flags.phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: Number(flags.width ?? 2560), height: Number(flags.height ?? 1440) } }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errors = [];
      page.on('pageerror', (e) => errors.push(String(e?.stack ?? e).slice(0, 400)));
      // (--cold: the page's shaders are new to the driver, as they are to a player's first visit. macOS keeps what it has built, for every
      // browser started later, so a build timed twice shows none of it. A number of this run's own goes into each, that changes nothing drawn.)
      if (flags.cold) await page.addInitScript((n) => {
        const P = WebGL2RenderingContext.prototype, set = P.shaderSource, kind = new WeakMap(), make = P.createShader;
        P.createShader = function (t) { const s = make.call(this, t); kind.set(s, t); return s; };
        P.shaderSource = function (s, src) {
          const own = src.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void lcMain()');
          set.call(this, s, own === src ? src : `${own}\nvoid main() { lcMain(); ${kind.get(s) === this.VERTEX_SHADER ? `gl_Position.x += ${n}e-30;` : `if (gl_FragCoord.x < -${n}) discard;`} }\n`);
        };
      }, (1 + Math.random()).toFixed(6));
      // (What the page asks of the card and has to wait for: each is told, with the shader's name.)
      await page.addInitScript(() => {
        const P = WebGL2RenderingContext.prototype, name = new WeakMap(), of = new WeakMap(), src = P.shaderSource, att = P.attachShader;
        P.shaderSource = function (s, t) { name.set(s, /#define SHADER_NAME (\S+)/.exec(t)?.[1] ?? [...t.matchAll(/^(?:void|float|vec\d) (\w+)\(/gm)].slice(0, 3).map((m) => m[1]).join('+')); return src.call(this, s, t); };
        // (And each program's first use, by when: what the driver makes then holds up the pictures after it, not the page.)
        const use = P.useProgram, used = new WeakSet();
        P.useProgram = function (p) { if (p && !used.has(p)) { used.add(p); window.__say?.(`first use:${of.get(p)}`); } return use.call(this, p); };
        P.attachShader = function (p, s) { of.set(p, `${of.get(p) ?? ''} ${name.get(s)}`); return att.call(this, p, s); };
        for (const f of ['getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getShaderInfoLog', 'getActiveUniform', 'getUniformLocation', 'checkFramebufferStatus', 'readPixels', 'getBufferSubData', 'getError', 'finish', 'clientWaitSync']) {
          const was = P[f];
          P[f] = function (...a) { const t = performance.now(), r = was.apply(this, a), ms = performance.now() - t; if (ms > 5) window.__say?.(`WAITED ${ms.toFixed(0)} ms: ${f}${of.get(a[0]) ?? ''}`); return r; };
        }
      });
      // (Home 43) --nowork: the town worker fails soon after it is opened, as it was given up in v220 once a wonder was damaged.
      page.on('console', (c) => { if (/towns are worked out/.test(c.text())) console.log(`  (${c.text()})`); });
      if (flags.nowork) await page.addInitScript(() => {
        const W = window.Worker;
        window.Worker = class extends W { constructor(u, o) { super(u, o); if (/town\.worker/.test(String(u))) setTimeout(() => this.dispatchEvent(new ErrorEvent('error', { message: 'as asked' })), 3000); } };
      });
      await page.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window), fr = (window.__fr = []);
        let last = 0;
        window.__said = [];
        window.__say = (what) => window.__said.push([performance.now(), what]);
        window.__lines = [];
        setInterval(() => {
          const l = [...document.body?.children ?? []].find((e) => / fps · late /.test(e.textContent) && !e.children.length)?.textContent;
          if (l) window.__lines.push([performance.now(), l]);
        }, 1000);
        window.requestAnimationFrame = (f) => raf((t) => {
          const a = performance.now();
          if (t !== last) { fr.push({ at: a, gap: fr.length ? t - last : 0, page: 0, film: window.__lcOpening?.over === false ? window.__lcOpening.t : null }); last = t; }
          f(t);
          // (When a struck wonder's fall goes on: smoother frames are no gain if it comes down later.)
          const c = window.__lc?.falling?.coming?.at(-1), now = c ? `fall ${c.phase}${c.fall.cutting ? '' : ' (cut'}${c.fall.cutting ? '' : c.fall.drawn.length >= c.fall.stones.length ? ', drawn)' : ')'}` : '';
          if (now !== window.__fall) { window.__fall = now; if (now) window.__say(now); }
          // (And when the town on show was another: what a blast did to it.)
          const town = window.__lc?.falling?.shape;
          if (town && town !== window.__town) { window.__town = town; (window.__towns ??= []).push(performance.now()); }
          fr[fr.length - 1].page += performance.now() - a;
        });
      });
      if (m.save) {
        await page.route('**/__save', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
        await page.goto(`http://127.0.0.1:${port}/__save`);
        await page.evaluate((json) => {
          const rec = JSON.parse(json, (_k, v) => (v?.__t ? new globalThis[v.__t](Uint8Array.from(v.b, (c) => c.charCodeAt(0)).buffer) : v?.__m ? new Map(v.__m) : v?.__s ? new Set(v.__s) : v));
          rec.saved = Date.now();
          return new Promise((ok, no) => { const o = indexedDB.open('little-city-lights', 1); o.onupgradeneeded = () => o.result.createObjectStore('empires', { keyPath: 'id' }); o.onsuccess = () => { const t = o.result.transaction('empires', 'readwrite'); t.objectStore('empires').put(rec); t.oncomplete = () => (o.result.close(), ok()); t.onerror = () => no(t.error); }; });
        }, fs.readFileSync(String(flags.save), 'utf8'));
      }
      const q = m.q.includes('empire=') ? m.q : `empire=new&seed=7&${m.q}`;
      if (flags.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) });
      if (!flags.bare && !m.settle) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
        await cdp.send('Profiler.start');
      }
      const opened = performance.now();
      await page.goto(`http://127.0.0.1:${port}/?${q}${q.includes('quality') ? '' : flags.auto ? `&quality=auto&fps=1${flags.auto === true ? '' : `&graphics=${flags.auto}`}` : `&graphics=${flags.quality ?? 'high'}`}`, { waitUntil: 'commit' });
      await page.waitForFunction(() => performance.getEntriesByName('lc:loader').length > 0 && window.__lc?.lights, null, { timeout: 90000, polling: 50 });
      if (m.helm) await page.evaluate(() => window.__lc.sea?.takeHelm());
      if (m.settle || flags.calm) await wait((m.settle + Number(flags.calm ?? 0)) * 1000);
      if (!flags.bare && m.settle) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
        await cdp.send('Profiler.start');
        // (Its own start holds the page up: not the game's. The opening has it running from the address on.)
        if (m.settle) await wait(1500);
      }
      if (!m.settle) console.log(`\n(${name}: the loader gone ${((performance.now() - opened) / 1000).toFixed(1)} s after the address)`);
      // (--alloc: who makes what the browser has to clear away, by function, what is gone again counted in; `old`: only what lasted
      // long enough to be cleared in the long pauses. An unminified build for names. --alloc-raw: the profile, to a file.)
      if (flags.alloc) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: flags.alloc !== 'old' });
      const from = await page.evaluate(() => performance.now()), crowd = others(1);
      // (--at 3.5,5: pictures by the way, so many seconds in. Not beside a timing: each holds the page up.)
      const views = String(flags.at ?? '').split(',').filter(Boolean).map((t) => wait(Number(t) * 1000).then(() => page.screenshot({ path: path.join(String(flags.shots ?? '.context'), `${name}-${flags.label ?? 'end'}-${t}.png`) })));
      await m.run(page, cdp);
      await Promise.all(views);
      // (The profile's clock is the machine's, the page's is laid on it by a call seen on both.)
      const mark = await page.evaluate(function slowFramesMark() { const a = performance.now(); while (performance.now() - a < 12); return a; });
      const { fr, said, towns } = await page.evaluate(() => ({ fr: window.__fr, said: [...window.__said, ...performance.getEntriesByType('mark').filter((m) => m.name.startsWith('lc:first:')).map((m) => [m.startTime, `drew ${m.name.slice(9)}`])].sort((a, b) => a[0] - b[0]), towns: window.__towns ?? [] }));
      const lines = (await page.evaluate(() => window.__lines)).map(([t, l]) => [(t - from) / 1000, ...(/(\d+) fps · late (\d+) · page ([\d.]+) ms · card ([\d.?]+)(?: ms)? · (.*?) · ([\d.]+)x/.exec(l) ?? []).slice(1)]);
      if (flags.alloc) { const { profile: made } = await cdp.send('HeapProfiler.stopSampling'); tellAlloc(made, (mark - from) / 1000); if (flags['alloc-raw']) fs.writeFileSync(String(flags['alloc-raw']), JSON.stringify({ seconds: (mark - from) / 1000, ...made })); }
      const profile = flags.bare ? null : (await cdp.send('Profiler.stop')).profile;
      if (profile && flags['cpu-raw']) fs.writeFileSync(String(flags['cpu-raw']), JSON.stringify(profile));
      if (flags.shots) { fs.mkdirSync(String(flags.shots), { recursive: true }); await page.screenshot({ path: path.join(String(flags.shots), `${name}-${flags.label ?? 'end'}.png`) }); }
      const also = Math.max(crowd, others(1)), seen = fr.filter((f) => f.at >= from), slow = seen.filter((f) => f.gap > 30);
      const count = (ms) => slow.filter((f) => f.gap > ms).length;
      console.log(`\n### ${name} run ${run + 1}: ${seen.length} frames, over 33 ms: ${slow.length}, over 50: ${count(45)}, over 66: ${count(62)}; worst ${slow.map((f) => f.gap).sort((a, b) => b - a).slice(0, 8).map((x) => x.toFixed(0)).join(' ') || 'none'}${also > 0 ? `  !! ${also} other browser(s) ran` : ''}`);
      // (--mid 8: the middle frame and the slow end of all, from so many seconds on.)
      const all = seen.filter((f) => f.at >= from + Number(flags.mid ?? 0) * 1000), at = (key, q) => all.map((f) => f[key]).sort((a, b) => a - b)[Math.floor(all.length * q)]?.toFixed(1), long = all.reduce((n, f) => n + f.gap, 0) / 1000;
      console.log(`  from ${flags.mid ?? 0} s: ${(all.length / long).toFixed(1)} a second; gap median ${at('gap', 0.5)}, p95 ${at('gap', 0.95)}, p99 ${at('gap', 0.99)}; page's work median ${at('page', 0.5)}, p95 ${at('page', 0.95)}, p99 ${at('page', 0.99)}, longest ${at('page', 0.99999)}`);
      for (const e of new Set(errors)) console.log(`  THREW ${e}`);
      tellParts(seen, said);
      console.log(`  ${said.filter(([t]) => t >= from - 1500).map(([t, s]) => `${((t - from) / 1000).toFixed(1)} ${s}`).join(' | ')}`);
      console.log(`  the town another at: ${towns.filter((t) => t >= from).map((t) => ((t - from) / 1000).toFixed(1)).join(' ')}`);
      if (lines.length) console.log(`  each second (fps/late/page/card/sharp): ${lines.map(([t, ...x]) => `${t.toFixed(0)}: ${x[0]}/${x[1]}/${x[2]}/${x[3]}/${x[5]}x ${x[4]}`).join(' | ')}`);
      kept.push({ name, run, also, lines, slow: slow.map((f) => [((f.at - from) / 1000).toFixed(2), Math.round(f.gap)]) });
      console.log(`  all: ${slow.map((f) => `${((f.at - from) / 1000).toFixed(1)}s ${f.gap.toFixed(0)}${f.film ? ` (film ${f.film.toFixed(2)})` : ''}`).join(', ')}`);
      if (profile) {
        const shift = shiftOf(profile, mark), busy = flags.mid ? all.filter((f) => f.page > Number(flags.over ?? 18)) : slow;
        // (With --mid: the frames from then on whose own work was over 18 ms, or --over.)
        if (flags.mid) console.log(`  from ${flags.mid} s, ${busy.length} frames worked over ${flags.over ?? 18} ms`);
        // Over all the slow ones together: which parts of the frame had the page, a slow frame.
        const parts = new Map();
        for (const f of busy) for (const [n, t] of partsOf(profile, (f.at - (flags.mid ? 0 : f.gap + 2) + shift) * 1000, (f.at + (flags.mid ? f.page : 0) + shift) * 1000)) parts.set(n, (parts.get(n) ?? 0) + t / busy.length);
        console.log(`  ms a slow frame, by part: ${[...parts].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, t]) => `${t.toFixed(1)} ${n}`).join(', ')}`);
        if (flags.whole) console.log(`  -- ms a frame, all ${seen.length} of them\n${treeOf(profile, (from + shift) * 1000, (mark + shift) * 1000, seen.length, Number(flags.whole === true ? 0.2 : flags.whole)).map((l) => `     ${l}`).join('\n')}`);
        if (flags.mid) for (const f of [...busy].sort((a, b) => b.page - a.page).slice(0, Number(flags.top ?? 6))) {
          console.log(`  -- worked ${f.page.toFixed(0)} ms at ${((f.at - from) / 1000).toFixed(2)} s\n${treeOf(profile, (f.at + shift) * 1000, (f.at + f.page + shift) * 1000).map((l) => `     ${l}`).join('\n')}`);
        } else for (const f of [...slow].sort((a, b) => b.gap - a.gap).slice(0, Number(flags.top ?? 6))) {
          const i = seen.indexOf(f), before = seen[i - 1];
          console.log(`  -- ${f.gap.toFixed(0)} ms at ${((f.at - from) / 1000).toFixed(2)} s (the frame before it worked ${before?.page.toFixed(0) ?? '?'} ms)`);
          console.log(treeOf(profile, (f.at - f.gap - 2 + shift) * 1000, (f.at + shift) * 1000).map((l) => `     ${l}`).join('\n'));
        }
      }
      await ctx.close();
    }
  if (flags.out) fs.writeFileSync(String(flags.out), JSON.stringify(kept));
} finally {
  await browser.close();
  server.kill();
}
process.exit(0);
