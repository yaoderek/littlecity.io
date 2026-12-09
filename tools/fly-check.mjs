/* global performance, requestAnimationFrame, Image */
// Fly mode in Empire, flown hard (design 8.5): every way in, across the sea and out, with real keys and
// mouse in a headless browser, checked every half second. Prints each failure and a count; exits 1 on any.
//
//   tools/turn.sh gpu node tools/fly-check.mjs [only…]       e.g. `… fly-check.mjs channel zooms`
//
// Pictures go to .context/fly-check/. After every sample: the eye is a number, inside its box, above the
// water and the land, not inside a building, no farther into the mist than the soft wall; no flat map
// under the eye; the focus never runs off while gliding in. After every landing: the builder's view is
// over a real island, the tray is back and the coin count is the empire's.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { openPage } from './lib/browser.mjs';
import { ROOT, startServer } from './lib/vite.mjs';

const only = process.argv.slice(2);
const OUT = path.join(ROOT, '.context/fly-check');
fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(path.join(OUT, 'samples.jsonl'), { force: true });
const W = 1440, H = 900;
const HOME_Q = 'empire=new&seed=7&rank=1&ship=skiff';
const TOWN_Q = 'empire=new&seed=7&rank=3&coins=6000&stock=60&ship=skiff';

const failures = [];
/** The longest frame in each half second in which the focus changed (ms). */
const hitches = [];
const fail = (where, what) => {
  failures.push(`${where}: ${what}`);
  console.log(`  FAIL ${where}: ${what}`);
};

/** Installed in the page: samples and checks (window.__fc). */
function install() {
  const SOLID = new Set(['house', 'tower', 'lighthouse', 'marble', 'pillar', 'windmill', 'dock', 'wall']);
  const fc = {
    gap: 0,
    last: performance.now(),
    flatStart() {
      const c = window.__lc.view.canvas;
      return (24 * Math.max(1, c.clientWidth / c.clientHeight)) / (48 * 1.5);
    },
    flyable() {
      const lc = window.__lc, st = lc.empire.state, s = lc.session;
      const ids = lc.empire.mayLeave() ? [...new Set([...st.inked, st.at])] : [st.at];
      return ids.map((id) => s.toRender({ sx: (id % 25) * 48, sz: Math.floor(id / 25) * 48 }));
    },
    landNear(x, z, reach) {
      const s = window.__lc.session;
      const p = s.toSea(x, z);
      const id = Math.floor(p.sx / 48) + Math.floor(p.sz / 48) * 25;
      const t = s.region(id).terrain;
      const lx = Math.floor(p.sx) - (id % 25) * 48, lz = Math.floor(p.sz) - Math.floor(id / 25) * 48;
      for (let dz = -reach; dz <= reach; dz++)
        for (let dx = -reach; dx <= reach; dx++) {
          const x2 = lx + dx, z2 = lz + dz;
          if (x2 < 0 || z2 < 0 || x2 >= 48 || z2 >= 48) continue;
          if ((t.height[x2 + z2 * 48] ?? 0) > 0) return true;
        }
      return false;
    },
    sample() {
      const lc = window.__lc, s = lc.session, d = lc.ui.fly.debug(), st = lc.empire.state;
      const fails = [];
      const r = { phase: d.phase, at: st.at, eye: d.eye && d.eye.map((v) => +v.toFixed(2)), speed: +d.speed.toFixed(1), gap: Math.round(fc.gap) };
      fc.gap = 0;
      r.focusMs = Math.round(s.debug.focusMs);
      const e = d.eye;
      if (e) {
        if (!e.every(Number.isFinite) || !Number.isFinite(d.yaw) || !Number.isFinite(d.pitch)) fails.push(`eye not a number ${JSON.stringify(e)}`);
        if (d.phase === 'flying' && d.box) for (let a = 0; a < 3; a++) if (e[a] < d.box.lo[a] - 0.01 || e[a] > d.box.hi[a] + 0.01) fails.push(`eye outside its box on axis ${a}: ${e[a].toFixed(2)} not in ${d.box.lo[a].toFixed(2)}..${d.box.hi[a].toFixed(2)}`);
        if (e[1] < 0.4 + 0.1) fails.push(`eye under the water's surface (y ${e[1].toFixed(2)})`);
        const p = s.toSea(e[0], e[2]);
        const gx = Math.floor(p.sx / 48), gz = Math.floor(p.sz / 48);
        if (gx >= 0 && gz >= 0 && gx < 25 && gz < 25) {
          const id = gx + gz * 25;
          const reg = s.region(id);
          const lx = Math.floor(p.sx) - gx * 48, lz = Math.floor(p.sz) - gz * 48;
          const h = reg.terrain.height[lx + lz * 48] ?? 0;
          r.over = id;
          r.ground = +(h * 0.8).toFixed(2);
          if (e[1] < h * 0.8 - 0.01) fails.push(`eye inside the land of region ${id} (y ${e[1].toFixed(2)} under ${(h * 0.8).toFixed(2)})`);
          const lvl = Math.floor(e[1] / 0.8);
          const k = lx | (lz << 6) | (lvl << 12);
          const b = (id === st.at ? lc.world() : reg.world).blocks.get(k);
          if (b && SOLID.has(b.kind)) fails.push(`eye inside a ${b.kind} in region ${id}`);
        }
        if (d.phase !== 'flying') fc.lastMist = undefined;
        if (s.debug.seaOpen && d.phase === 'flying') {
          let best = Infinity;
          for (const [sx, sz] of fc.flyable()) best = Math.min(best, Math.hypot(Math.max(sx - e[0], 0, e[0] - sx - 48), Math.max(sz - e[2], 0, e[2] - sz - 48)));
          r.mist = +best.toFixed(1);
          // (An eye set down beyond the wall, as the dolly zoom may, may come in but never go deeper.)
          if (best > 10.6 && best > (fc.lastMist ?? Infinity) + 0.05) fails.push(`eye ${best.toFixed(1)} cells into the mist (the wall is at 10), deeper than before`);
          fc.lastMist = best;
        }
        if (lc.view.sea?.charting) fails.push('the flat map shows under the eye');
      }
      return { r, fails };
    },
  };
  const tick = () => {
    const now = performance.now();
    fc.gap = Math.max(fc.gap, now - fc.last);
    fc.last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__fc = fc;
}

const server = await startServer();
const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=metal'] });

async function open(query, opts = {}) {
  const { page, errors } = await openPage(browser, `${server.url}/?${query}`, { width: W, height: H, ...opts });
  await page.waitForFunction(() => window.__lc?.ui?.fly && window.__lc?.empire, null, { timeout: 120000 });
  if (!opts.noSea) await page.waitForFunction(() => window.__lc.session.debug.seaOpen, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(install);
  return { page, errors };
}

/** Samples every `every` ms for `ms`, checking each; screenshots every other sample. */
async function watch(page, where, ms, every = 500) {
  const t0 = Date.now();
  let i = 0;
  const seen = [];
  let at = null;
  while (Date.now() - t0 < ms) {
    await page.waitForTimeout(every);
    const { r, fails } = await page.evaluate(() => window.__fc.sample());
    seen.push(r);
    if (at !== null && r.at !== at) {
      hitches.push(r.gap);
      if (r.gap > 250) fail(where, `a frame of ${r.gap} ms around the change of focus to ${r.at}`);
    }
    at = r.at;
    fs.appendFileSync(path.join(OUT, 'samples.jsonl'), `${JSON.stringify({ where, t: Date.now() - t0, ...r })}\n`);
    for (const f of fails) fail(`${where} @${((Date.now() - t0) / 1000).toFixed(1)}s`, f);
    if (i % 2 === 0) await page.screenshot({ path: path.join(OUT, `${where}-${String(i).padStart(2, '0')}.png`) });
    i++;
  }
  return seen;
}

const fly = (page) => page.evaluate(() => window.__lc.ui.fly.debug());
const resetGap = (page) => page.evaluate(() => void (window.__fc.gap = 0, window.__fc.last = performance.now()));
async function takeOff(page, where) {
  const at = await page.evaluate(() => window.__lc.empire.state.at);
  await page.mouse.move(W / 2, H / 2);
  await page.keyboard.press('f');
  const seen = await watch(page, `${where}-in`, 1200, 200);
  for (const r of seen) if (r.phase === 'in' && r.at !== at) fail(where, `the focus ran off to region ${r.at} while gliding in (from ${at})`);
  const d = await fly(page);
  if (d.phase !== 'flying') fail(where, `not flying after taking off (${d.phase})`);
  return d;
}
async function maxSpeed(page) {
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -300);
}
/** Puts the eye at a sea position (sea columns) at height y, facing yaw, pitch (as a flight test may). */
const place = (page, sx, y, sz, yaw, pitch = 0) =>
  page.evaluate(([sx, y, sz, yaw, pitch]) => {
    const [x, z] = window.__lc.session.toRender({ sx, sz });
    window.__lc.ui.fly.testPlace([x, y, z], yaw, pitch);
  }, [sx, y, sz, yaw, pitch]);
const corner = (id) => [(id % 25) * 48, Math.floor(id / 25) * 48];
async function hold(page, keys, where, ms) {
  for (const k of keys) await page.keyboard.down(k);
  const seen = await watch(page, where, ms);
  for (const k of keys) await page.keyboard.up(k);
  return seen;
}
/** Lands (by `how`) and checks the builder's view it lands in. */
async function land(page, where, how = 'Escape') {
  if (how === 'Escape') await page.keyboard.press('Escape');
  else if (how === 'lock') await page.evaluate(() => document.exitPointerLock());
  else if (how === 'blur') await page.evaluate(() => window.__lc.ui.fly.testLoseLock());
  else if (how === 'land') await page.tap('[data-ui="fly-land"]');
  await watch(page, `${where}-out`, 1100, 250);
  // Once down, the builder's view stays put (in sea columns: a change of focus does not move it).
  let was = null;
  for (let i = 0; i < 8; i++) {
    const now = await page.evaluate(() => {
      const lc = window.__lc;
      if (lc.ui.fly.phase !== 'off') return null;
      const c = lc.view.getCamera(), p = lc.session.toSea(c.target[0], c.target[2]);
      return [p.sx, p.sz, c.zoom];
    });
    if (now && was && (Math.hypot(now[0] - was[0], now[1] - was[1]) > 1 || Math.abs(now[2] - was[2]) > 0.02)) fail(where, `the builder's view jumped after landing, from ${was.map((n) => n.toFixed(1))} to ${now.map((n) => n.toFixed(1))}`);
    if (now) was = now;
    await page.waitForTimeout(150);
  }
  const v = await page.evaluate(() => {
    const lc = window.__lc, cam = lc.view.getCamera();
    const coins = document.querySelector('[data-ui="coins"]')?.textContent ?? '';
    return {
      phase: lc.ui.fly.phase,
      at: lc.empire.state.at,
      target: cam.target,
      zoom: cam.zoom,
      least: window.__fc.flatStart(),
      land: window.__fc.landNear(cam.target[0], cam.target[2], 8),
      flying: document.querySelector('.lc-flying') !== null,
      charting: lc.view.sea?.charting ?? false,
      coins: coins.replace(/\D/g, ''),
      want: String(Math.floor(lc.empire.state.coins)),
      inFocus: cam.target[0] >= -3 && cam.target[2] >= -3 && cam.target[0] <= 51 && cam.target[2] <= 51,
      seaOpen: lc.session.debug.seaOpen,
    };
  });
  if (v.phase !== 'off') fail(where, `still ${v.phase} after landing`);
  if (!v.land) fail(where, `the builder's view landed over no island (target ${v.target.map((n) => n.toFixed(1))}, region ${v.at})`);
  if (!v.inFocus) fail(where, `the builder's view is not over the focus region (target ${v.target.map((n) => n.toFixed(1))})`);
  if (v.seaOpen && v.zoom < v.least * 0.99) fail(where, `landed drawn back over the flat map (zoom ${v.zoom.toFixed(2)})`);
  if (v.flying) fail(where, 'the tray is still put away');
  if (v.charting) fail(where, 'landed on the flat map');
  if (v.coins && v.want && v.coins !== v.want) fail(where, `the coin count says ${v.coins}, the empire has ${v.want}`);
  await page.screenshot({ path: path.join(OUT, `${where}-landed.png`) });
  return v;
}
/** How different two screenshots look in the middle of the page (8 × 8 blocks, mean colour difference 0 to 255). */
const differ = (page, a, b) =>
  page.evaluate(async ([a, b]) => {
    const load = async (s) => {
      const img = new Image();
      img.src = `data:image/png;base64,${s}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width / 8;
      c.height = img.height / 8;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      return g.getImageData(0, 0, c.width, c.height).data;
    };
    const [p, q] = [await load(a), await load(b)];
    let sum = 0, n = 0;
    for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++, n++) sum += Math.abs(p[i + k] - q[i + k]);
    return sum / n;
  }, [a.toString('base64'), b.toString('base64')]);
const middle = { clip: { x: 200, y: 150, width: W - 400, height: H - 330 } };
/** The first frame of the way in and the last of the way out are the builder's picture: no blank page, no jump. */
async function seams(page, where) {
  const before = await page.screenshot(middle);
  await page.evaluate(() => window.__lc.ui.fly.testHold(0.02));
  await page.keyboard.press('f');
  await page.waitForTimeout(600);
  const first = await page.screenshot(middle);
  const a = await differ(page, before, first);
  await page.evaluate(() => window.__lc.ui.fly.testHold(null));
  await page.waitForTimeout(1200);
  await page.evaluate(() => window.__lc.ui.fly.testHold(0.995));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  const last = await page.screenshot(middle);
  await page.evaluate(() => window.__lc.ui.fly.testHold(null));
  await page.waitForTimeout(1200);
  const after = await page.screenshot(middle);
  const b = await differ(page, last, after);
  fs.writeFileSync(path.join(OUT, `${where}-first.png`), first);
  fs.writeFileSync(path.join(OUT, `${where}-last.png`), last);
  fs.writeFileSync(path.join(OUT, `${where}-after.png`), after);
  console.log(`  ${where}: the way in starts ${a.toFixed(1)} off the builder's picture, the way out ends ${b.toFixed(1)} off`);
  if (a > 12) fail(where, `the way in does not start on the builder's picture (${a.toFixed(1)})`);
  if (b > 12) fail(where, `the way out does not end on the builder's picture (${b.toFixed(1)})`);
}
/**
 * A ruled line across the picture near the horizon (the sea stopping short of it): rows within 24 pixels
 * of where the horizon is, in which most pixels are much darker than three rows above and below.
 */
async function ruled(page, where) {
  const buf = await page.screenshot();
  const found = await page.evaluate(async (b64) => {
    const e = window.__lc.view.getEyeCamera();
    if (!e) return null;
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const scale = img.height / window.innerHeight;
    const focal = img.height / 2 / Math.tan((e.fov * Math.PI) / 360);
    const hy = Math.round(img.height / 2 + Math.tan((e.pitch * Math.PI) / 180) * focal);
    const px = g.getImageData(0, 0, img.width, img.height).data;
    const lum = (x, y) => {
      const i = (y * img.width + x) * 4;
      return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    };
    const reach = Math.round(24 * scale), gap = Math.max(3, Math.round(3 * scale));
    let worst = 0, at = -1;
    for (let y = Math.max(gap, hy - reach); y <= Math.min(img.height - 1 - gap, hy + reach); y++) {
      let n = 0, dark = 0;
      for (let x = 0; x < img.width; x += 4) {
        n++;
        if (lum(x, y) < Math.min(lum(x, y - gap), lum(x, y + gap)) - 25) dark++;
      }
      if (dark / n > worst) [worst, at] = [dark / n, y];
    }
    return { worst, at, hy };
  }, buf.toString('base64'));
  if (found && found.worst > 0.4) fail(where, `a ruled line across the picture at the horizon (row ${found.at}, ${Math.round(found.worst * 100)}% of it)`);
  return found;
}
const errorsOf = (where, errors) => {
  for (const e of errors) fail(where, `page error: ${e.slice(0, 200)}`);
  errors.length = 0;
};

const scenarios = {
  /** 1: down to the ground and into buildings on a built town. */
  async collide() {
    const { page, errors } = await open(TOWN_Q);
    // A few houses two storeys tall, a tower and a windmill on the island, as a player builds them.
    const built = await page.evaluate(() => {
      const lc = window.__lc, t = lc.terrain();
      let n = 0;
      const kinds = ['house', 'house', 'tower', 'house', 'windmill', 'house'];
      for (let z = 14; z < 34 && n < kinds.length; z += 5)
        for (let x = 14; x < 34 && n < kinds.length; x += 5) {
          const h = t.height[x + z * 48] ?? 0;
          if (h <= 0) continue;
          const kind = kinds[n];
          let ok = false;
          for (let y = h; y < h + (kind === 'windmill' ? 1 : 2); y++) ok = lc.edit({ type: 'placeBlock', cell: x | (z << 6) | (y << 12), kind, color: 0, from: null }) || ok;
          if (ok) n++;
        }
      return n;
    });
    if (built < 3) fail('collide', `only ${built} buildings could be built to fly into`);
    await page.waitForTimeout(2500);
    await takeOff(page, 'collide');
    await maxSpeed(page);
    // Straight down, looking down, at full speed.
    await page.evaluate(() => window.__lc.ui.fly.testLook(0, 400));
    await hold(page, ['KeyW', 'ShiftLeft'], 'collide-down', 3000);
    // Into each of a few buildings, from three cells off, at full speed and at the slowest.
    const targets = await page.evaluate(() => {
      const out = [];
      for (const [k, b] of window.__lc.world().blocks) if (['house', 'tower', 'windmill', 'lighthouse'].includes(b.kind)) out.push([k & 63, k >> 12, (k >> 6) & 63, b.kind]);
      return out.filter((_, i) => i % 7 === 0).slice(0, 4);
    });
    for (const [i, [x, y, z]] of targets.entries()) {
      for (const [yaw, dx, dz] of [[-90, -3, 0], [90, 3, 0], [0, 0, 3]]) {
        await page.evaluate(([x, y, z, yaw]) => window.__lc.ui.fly.testPlace([x, y, z], yaw, 0), [x + 0.5 + dx, y * 0.8 + 0.4, z + 0.5 + dz, yaw]);
        await hold(page, ['KeyW'], `collide-b${i}-${yaw}`, 1500);
      }
    }
    // Slowest speed, into the ground.
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 300);
    await hold(page, ['KeyW', 'ShiftLeft'], 'collide-slow', 2000);
    await land(page, 'collide');
    errorsOf('collide', errors);
    await page.context().close();
  },
  /** 2: down to the sea and below it, over open water and at an island's foot. */
  async sea() {
    const { page, errors } = await open(HOME_Q);
    await takeOff(page, 'sea');
    await maxSpeed(page);
    const [cx, cz] = corner(312);
    for (const [sx, sz] of [[cx + 2, cz + 2], [cx + 47, cz + 24], [cx + 24, cz - 1]]) {
      await place(page, sx, 5, sz, 0, -60);
      await hold(page, ['KeyW', 'ShiftLeft'], `sea-${sx}-${sz}`, 2000);
    }
    await land(page, 'sea');
    errorsOf('sea', errors);
    await page.context().close();
  },
  /** 3: out across channels, several regions, a corner of four, zigzag over one channel. */
  async channel() {
    const { page, errors } = await open(HOME_Q);
    await takeOff(page, 'channel');
    await maxSpeed(page);
    const [cx, cz] = corner(312);
    for (const [name, yaw] of [['west', 90], ['east', -90], ['north', 0], ['south', 180], ['nw', 45], ['se', -135]]) {
      await place(page, cx + 24, 6, cz + 24, yaw, 0);
      const seen = await hold(page, ['KeyW'], `channel-${name}`, 9000);
      const regions = new Set(seen.map((r) => r.at));
      if (regions.size < 2) fail(`channel-${name}`, `the focus never followed the eye (stayed ${[...regions]})`);
    }
    // A slow flight over a channel.
    for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 300);
    await place(page, cx + 40, 4, cz + 24, -90, 0);
    await hold(page, ['KeyW'], 'channel-slow', 6000);
    // Zigzag over the channel between home and the east, twenty times, fast.
    await maxSpeed(page);
    await place(page, cx + 48, 5, cz + 24, -90, 0);
    await resetGap(page);
    let worst = 0;
    for (let i = 0; i < 20; i++) {
      await page.keyboard.down(i % 2 ? 'KeyS' : 'KeyW');
      await page.waitForTimeout(900);
      await page.keyboard.up(i % 2 ? 'KeyS' : 'KeyW');
      const { r, fails } = await page.evaluate(() => window.__fc.sample());
      for (const f of fails) fail(`channel-zigzag ${i}`, f);
      worst = Math.max(worst, r.gap);
    }
    console.log(`  zigzag: the longest frame ${worst} ms`);
    if (worst > 250) fail('channel-zigzag', `a frame of ${worst} ms crossing the channel`);
    await land(page, 'channel');
    errorsOf('channel', errors);
    await page.context().close();
  },
  /** 4: into the mist, to the edge of the known sea, to the sea's border, as high as it goes. */
  async mist() {
    const { page, errors } = await open(HOME_Q);
    await takeOff(page, 'mist');
    await maxSpeed(page);
    const [cx, cz] = corner(312);
    for (const [name, yaw] of [['west', 90], ['north', 0], ['ne', -45]]) {
      await place(page, cx + 24, 8, cz + 24, yaw, 0);
      await hold(page, ['KeyW'], `mist-${name}`, 14000);
      await land(page, `mist-${name}`);
      await takeOff(page, `mist-${name}-again`);
      await maxSpeed(page);
    }
    await hold(page, ['Space'], 'mist-up', 6000);
    const d = await fly(page);
    if (d.eye[1] > 48.01) fail('mist-up', `the eye rose to ${d.eye[1].toFixed(1)}`);
    await land(page, 'mist-up');
    errorsOf('mist', errors);
    await page.context().close();
  },
  /** 5: take off from every zoom, the flat map too; land every way, from everywhere. */
  async zooms() {
    const { page, errors } = await open(HOME_Q);
    for (const zoom of [3, 1.6, 0.8, 0.55, 0.45, 0.3, 0.15]) {
      await page.evaluate((zoom) => window.__lc.view.setCamera({ zoom, target: [24, 1, 24] }), zoom);
      await page.waitForTimeout(800);
      await takeOff(page, `zoom-${zoom}`);
      await hold(page, ['KeyW'], `zoom-${zoom}-w`, 1500);
      await land(page, `zoom-${zoom}`, zoom > 1 ? 'Escape' : 'lock');
    }
    for (const zoom of [1.6, 0.6]) {
      await page.evaluate((zoom) => window.__lc.view.setCamera({ zoom, target: [24, 1, 24] }), zoom);
      await page.waitForTimeout(800);
      await seams(page, `seams-${zoom}`);
    }
    // Land over a neighbour, over open sea, after several regions.
    const [cx, cz] = corner(312);
    for (const [name, sx, sz, how] of [['neighbour', cx + 72, cz + 24, 'Escape'], ['open', cx + 50, cz + 50, 'lock'], ['far', cx - 40, cz + 24, 'blur']]) {
      await takeOff(page, `landing-${name}`);
      await place(page, sx, 6, sz, 90, -20);
      await watch(page, `landing-${name}-there`, 800);
      await land(page, `landing-${name}`, how);
    }
    errorsOf('zooms', errors);
    await page.context().close();
  },
  /** 6: before the Flag, in a raid, while she sails herself. */
  async moments() {
    {
      const { page, errors } = await open('empire=new&seed=7', { noSea: true });
      const at = await page.evaluate(() => window.__lc.empire.state.at);
      await takeOff(page, 'noflag');
      await maxSpeed(page);
      await place(page, 12 * 48 + 24, 6, 12 * 48 + 24, 90, 0);
      const seen = await hold(page, ['KeyW'], 'noflag-west', 6000);
      if (seen.some((r) => r.at !== at)) fail('noflag', 'the focus moved before the Flag was planted');
      await land(page, 'noflag');
      errorsOf('noflag', errors);
      await page.context().close();
    }
    {
      const { page, errors } = await open(`${TOWN_Q}&raid=now`);
      // A raid sighted now (a new town is too small for one to come by itself): the player may not leave it.
      await page.evaluate(() => {
        try {
          window.__lc.raids.summon({ at: null, kind: 'landing' });
        } catch {
          // (the picture of one is not needed)
        }
        if (window.__lc.empire.mayLeave()) window.__lc.empire.raid.begun();
      });
      if (await page.evaluate(() => window.__lc.empire.mayLeave())) fail('raid', 'no raid began');
      const at = await page.evaluate(() => window.__lc.empire.state.at);
      await takeOff(page, 'raid');
      await maxSpeed(page);
      await place(page, 12 * 48 + 24, 6, 12 * 48 + 24, 90, 0);
      const seen = await hold(page, ['KeyW'], 'raid-west', 8000);
      if (seen.some((r) => r.at !== at)) fail('raid', 'the focus left the island in a raid');
      if (!(await page.evaluate(() => document.querySelector('[data-ui="fly-note"]')?.hidden === false))) fail('raid', 'nothing says why the eye stays over the island');
      await land(page, 'raid');
      errorsOf('raid', errors);
      await page.context().close();
    }
    {
      const { page, errors } = await open(HOME_Q);
      const ok = await page.evaluate(() => window.__lc.sea?.sailTo(311) ?? false);
      if (!ok) console.log('  (she could not be sent sailing)');
      await page.waitForTimeout(1500);
      await takeOff(page, 'sailing');
      await hold(page, ['KeyW'], 'sailing-w', 5000);
      await land(page, 'sailing');
      errorsOf('sailing', errors);
      await page.context().close();
    }
  },
  /** The sea meets the sky softly at the horizon in every first-person view: flying, the helm's two eyes, fishing. */
  async horizon() {
    const { page, errors } = await open(HOME_Q);
    await takeOff(page, 'horizon');
    const [cx, cz] = corner(312);
    for (const [y, pitch] of [[0.7, 0], [1, 2], [3, -4], [8, 6], [20, -10], [47, -25]])
      for (const yaw of [0, 90, 180, -90]) {
        await place(page, cx + 24 + Math.sin((yaw * Math.PI) / 180) * -30, y, cz + 24 + Math.cos((yaw * Math.PI) / 180) * -30, yaw, pitch);
        await page.waitForTimeout(500);
        const r = await ruled(page, `horizon-fly-${y}-${yaw}`);
        if (yaw === 180) await page.screenshot({ path: path.join(OUT, `horizon-fly-${y}.png`) });
        if (r && r.worst > 0.25) console.log(`  horizon-fly-${y}-${yaw}: ${JSON.stringify(r)}`);
      }
    await land(page, 'horizon');
    // The helm, from behind her and at the wheel (home, where she lies).
    await page.evaluate(() => {
      window.__lc.session.focus(312);
      window.__lc.view.setCamera({ target: [24, 1, 24], zoom: 1.6 });
    });
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => window.__lc.sea?.helm() ?? false)) {
      await page.waitForTimeout(2500);
      await ruled(page, 'horizon-helm');
      await page.screenshot({ path: path.join(OUT, 'horizon-helm.png') });
      await page.click('[data-ui="sea-eyes"]', { force: true }).catch(() => undefined);
      await page.waitForTimeout(1500);
      await ruled(page, 'horizon-helm-wheel');
      await page.screenshot({ path: path.join(OUT, 'horizon-helm-wheel.png') });
      await page.evaluate(() => window.__lc.jobs.frame.leave());
      await page.waitForTimeout(1500);
    } else fail('horizon', 'the helm could not be taken');
    // Fishing from her deck.
    const fishing = await page.evaluate(() => {
      const b = window.__lc.sea.voyage.boat;
      return !!b && window.__lc.jobs.startFishingAt(b.pos, (b.heading + 90) % 360, 1.2);
    });
    if (fishing) {
      await page.waitForTimeout(2500);
      await ruled(page, 'horizon-fishing');
      await page.screenshot({ path: path.join(OUT, 'horizon-fishing.png') });
      await page.evaluate(() => window.__lc.jobs.frame.leave());
    } else fail('horizon', 'fishing from the deck could not start');
    errorsOf('horizon', errors);
    await page.context().close();
  },
  /** 7: resize and reload mid-flight. */
  async page() {
    const { page, errors } = await open(HOME_Q);
    await takeOff(page, 'resize');
    await maxSpeed(page);
    await page.keyboard.down('KeyW');
    await page.setViewportSize({ width: 900, height: 1000 });
    await watch(page, 'resize-narrow', 1500);
    await page.setViewportSize({ width: W, height: H });
    await watch(page, 'resize-back', 1500);
    await page.keyboard.up('KeyW');
    await land(page, 'resize');
    await takeOff(page, 'reload');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(800);
    await page.keyboard.up('KeyW');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__lc?.ui?.fly && window.__lc?.session?.debug.seaOpen, null, { timeout: 120000 });
    await page.waitForTimeout(2000);
    await page.evaluate(install);
    const v = await fly(page);
    if (v.phase !== 'off') fail('reload', `fly mode is ${v.phase} after a reload`);
    await takeOff(page, 'reload-again');
    await land(page, 'reload-again');
    errorsOf('page', errors);
    await page.context().close();
  },
  /** A phone: the wings, the stick, Land. */
  async touch() {
    const { page, errors } = await open(HOME_Q, { width: 390, height: 844, hasTouch: true, isMobile: true, scale: 2 });
    const at = await page.evaluate(() => window.__lc.empire.state.at);
    await page.tap('[data-ui="fly"]');
    const seen = await watch(page, 'touch-in', 2500, 250);
    if (seen.some((r) => r.phase === 'in' && r.at !== at)) fail('touch', 'the focus ran off while gliding in');
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', 70, 740);
    for (let i = 1; i <= 6; i++) await touch('touchMove', 70, 740 - i * 12);
    await watch(page, 'touch-stick', 6000);
    await touch('touchEnd', 0, 0);
    await page.evaluate(() => window.__lc.ui.fly.testPlace([24 + 60, 5, 24], -90, 0));
    await land(page, 'touch', 'land');
    errorsOf('touch', errors);
    await page.context().close();
  },
};

try {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only.length && !only.includes(name)) continue;
    console.log(`${name}…`);
    try {
      await run();
    } catch (e) {
      fail(name, `the run broke: ${String(e?.message ?? e).split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
if (hitches.length) console.log(`changes of focus: ${hitches.length}, the longest frame round them ${Math.max(...hitches)} ms, median ${hitches.sort((a, b) => a - b)[hitches.length >> 1]} ms`);
console.log(failures.length ? `\n${failures.length} failure(s)` : '\nno failures');
process.exitCode = failures.length ? 1 : 0;
