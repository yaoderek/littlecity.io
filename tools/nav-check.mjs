#!/usr/bin/env node
/* global performance, requestAnimationFrame */
// Getting round the one world (src/ui/nav.ts), checked with the real pointer, wheel, keys and fingers.
// Plays the one world under its mist (?size=256&seed=5&towns=4&mist=1, Empire's map controls) and Free
// build, and asserts what must be true:
//
//   the wheel with a piece held zooms (12% a notch) and never changes its size; Shift + scroll does
//   a drag pans exactly (the ground under the pointer stays under it) and places nothing, also when it
//     starts on a building; a click still places; a right click erases, a right drag does not; X + click erases
//   W A S D pan, Q and E turn smoothly (no steps, no snapping); the compass turns north up
//   H glides home; M goes to the flat map and back to exactly where the view was; zooming in from the
//     map lands on what the pointer is over; the change to the map takes the same time for a slow wheel
//     and a fast one, and a wheel jittering at the line does not flutter it
//   the view cannot leave the world, however far it is dragged, flung or zoomed out
//   (the stitched sea's cases, Esc to the island under the view and a double-click on an island on the
//   chart, went with the lattice)
//   no frame shows clipped geometry at a list of awkward poses (each pose drawn with the clip planes as
//     they are and far wider: anything the planes cut differs)
//   touch on a 390 × 844 page: one finger pans and places nothing, a tap places, a long press erases
//     nothing, two fingers pinch, twist and tilt
//   Free build: a left drag still turns, a right drag pans, the wheel with House held still sets its
//     length, a right click still erases
//
//   tools/turn.sh gpu node tools/nav-check.mjs [--only <name part>]
//
// Exits 1 when any check fails. Writes nothing but its log.

/* global setTimeout */
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const only = flags.only ? String(flags.only) : null;
const EMPIRE = `/?${flags.q ?? 'size=256&seed=5&towns=4&mist=1'}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const wanted = (name) => !only || name.includes(only);

const server = await startServer();
const browser = await launchBrowser();

/** Where the view first looks (the first town): home. */
let HOME = [24, 1, 24];
/** Opens the one world and waits for its first town and the map controls. */
async function empirePage(opts = {}) {
  const { page, errors } = await openPage(browser, server.url + EMPIRE, { width: 1440, height: 900, ...opts });
  await page.waitForFunction(() => window.__lc?.game?.shape && window.__lc.ui?.debug?.().nav, null, { timeout: 180_000 });
  await wait(2500);
  HOME = await page.evaluate(() => window.__lc.view.getCamera().target);
  return { page, errors };
}

// In the page: the point of the sea's level (columns) under a canvas point, the camera, and waiting for it to come to rest.
const seaAt = (page, x, y) =>
  page.evaluate(([x, y]) => {
    const r = window.__lc.view.screenToRay(x, y);
    const o = r.origin, d = r.dir;
    if (Math.abs(d[1]) < 1e-6) return null;
    const t = -o[1] / d[1];
    return [o[0] + d[0] * t, o[2] + d[2] * t];
  }, [x, y]);
const cam = (page) => page.evaluate(() => window.__lc.view.getCamera());
const nav = (page) => page.evaluate(() => window.__lc.ui.debug().nav);
const blocks = (page) => page.evaluate(() => window.__lc.world().blocks.size);
const length = (page) => page.evaluate(() => window.__lc.ui.debug().length);
async function rest(page) {
  await page.waitForFunction(
    () => {
      const lc = window.__lc, a = lc.view.getCamera(), b = lc.view.nav.shown(), n = lc.ui.debug().nav;
      return !n.gliding && !n.flinging && !lc.view.nav.map().moving && Math.abs(Math.log(a.zoom / b.zoom)) < 1e-3 && Math.abs(a.yaw - b.yaw) < 0.05 && Math.abs(a.pitch - b.pitch) < 0.05 && Math.hypot(a.target[0] - b.target[0], a.target[2] - b.target[2]) < 0.01;
    },
    null,
    { timeout: 10_000 },
  );
  await wait(120);
}
/** The camera's target (columns). */
const targetSea = (page) =>
  page.evaluate(() => {
    const t = window.__lc.view.getCamera().target;
    return [t[0], t[2]];
  });
/** A slow, real drag with the mouse, held still at the end so it does not glide on. */
async function drag(page, x0, y0, x1, y1, button = 'left', steps = 20) {
  await page.mouse.move(x0, y0);
  await page.mouse.down({ button });
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps);
    await wait(16);
  }
  await wait(150);
  await page.mouse.up({ button });
}

try {
  // ── Empire, mouse and keys ────────────────────────────────────────────
  {
    const { page, errors } = await empirePage();
    await page.evaluate((home) => window.__lc.view.setCamera({ yaw: 45, pitch: 35, zoom: 1.6, target: home }), HOME);
    await rest(page);
    await page.keyboard.press('2'); // House
    await page.keyboard.press(']');
    await page.keyboard.press(']');
    const len0 = await length(page);
    if (wanted('wheel')) {
      const z0 = (await cam(page)).zoom;
      await page.mouse.move(700, 470);
      for (let i = 0; i < 3; i++) {
        await page.mouse.wheel(0, -100);
        await wait(60);
      }
      await rest(page);
      const z1 = (await cam(page)).zoom;
      check('wheel with a piece held zooms, 12% a notch', near(z1 / z0, 1.12 ** 3, 0.01), `x${(z1 / z0).toFixed(3)}`);
      check('wheel with a piece held leaves its size', (await length(page)) === len0 && len0 === 3, `length ${await length(page)}`);
      await page.keyboard.down('Shift');
      await page.mouse.wheel(0, -100);
      await page.keyboard.up('Shift');
      await wait(300);
      check('Shift + scroll sets the size and does not zoom', (await length(page)) === 4 && near((await cam(page)).zoom, z1, 1e-6), `length ${await length(page)}`);
      await page.evaluate((home) => window.__lc.view.setCamera({ yaw: 45, pitch: 35, zoom: 1.6, target: home }), HOME);
      await page.keyboard.press('[');
      await page.keyboard.press('[');
      await page.keyboard.press('[');
      check('[ and ] set the size', (await length(page)) === 1, `length ${await length(page)}`);
      await rest(page);
    }
    if (wanted('drag') || wanted('click')) {
      const n0 = await blocks(page);
      await page.mouse.click(720, 450);
      await wait(400);
      const n1 = await blocks(page);
      check('a click places', n1 > n0, `${n0} -> ${n1}`);
      // A drag that starts on the house just placed.
      const p0 = await seaAt(page, 720, 450);
      await drag(page, 720, 450, 980, 520);
      await rest(page);
      const p1 = await seaAt(page, 980, 520);
      const off = p0 && p1 ? Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) : 99;
      check('a drag pans exactly: the ground under the pointer stays under it', off < 0.35, `${off.toFixed(3)} columns`);
      check('a drag that starts on a building places nothing', (await blocks(page)) === n1);
      // Back, and a right click on the house.
      await drag(page, 980, 520, 720, 450);
      await rest(page);
      await page.mouse.click(720, 440, { button: 'right' });
      await wait(400);
      check('a right click erases what is under it', (await blocks(page)) === n1 - 1);
      // A right DRAG over a building turns the view and erases nothing.
      const n2 = await blocks(page);
      await page.mouse.move(720, 440);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(760, 446, { steps: 6 });
      await page.mouse.up({ button: 'right' });
      await wait(300);
      check('a right drag erases nothing', (await blocks(page)) === n2);
      await page.keyboard.down('x');
      await page.mouse.click(720, 440);
      await page.keyboard.up('x');
      await wait(400);
      check('X + click erases', (await blocks(page)) < n1, `${n1} -> ${await blocks(page)}`);
      // A fast drag let go glides on a little, then stops.
      const t0 = await targetSea(page);
      await page.mouse.move(600, 450);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(600 - i * 25, 450);
        await wait(16);
      }
      await page.mouse.up();
      const flung = (await nav(page)).flinging;
      await rest(page);
      const t1 = await targetSea(page);
      check('a drag let go while moving glides on, then stops', flung && Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) > 3, `${Math.hypot(t1[0] - t0[0], t1[1] - t0[1]).toFixed(1)} columns`);
    }
    if (wanted('keys')) {
      await page.keyboard.press('Escape');
      await wait(100);
      await page.keyboard.press('Escape');
      await rest(page);
      const a = await targetSea(page);
      await page.keyboard.down('w');
      await wait(700);
      await page.keyboard.up('w');
      await rest(page);
      const b = await targetSea(page);
      check('W pans', Math.hypot(b[0] - a[0], b[1] - a[1]) > 4, `${Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1)} columns`);
      // Q held: the yaw every frame, smooth, and not snapped to any angle when let go.
      await page.evaluate(() => {
        window.__yaws = [];
        const step = () => {
          window.__yaws.push(window.__lc.view.nav.shown().yaw);
          if (window.__yaws.length < 90) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      });
      await page.keyboard.down('q');
      await wait(650);
      await page.keyboard.up('q');
      await wait(900);
      const yaws = await page.evaluate(() => window.__yaws);
      let jump = 0;
      for (let i = 1; i < yaws.length; i++) jump = Math.max(jump, Math.abs(yaws[i] - yaws[i - 1]));
      const turned = yaws.at(-1) - yaws[0];
      const end = (((yaws.at(-1) % 45) + 45) % 45);
      check('Q turns smoothly while held', Math.abs(turned) > 30 && jump < 4, `${turned.toFixed(1)} degrees, largest step ${jump.toFixed(2)}`);
      check('a turn is never snapped to a fixed angle', end > 0.5 && end < 44.5, `ends at ${yaws.at(-1).toFixed(2)}`);
      // The compass: north up, pitch kept.
      await page.evaluate(() => window.__lc.view.setCamera({ yaw: 130, pitch: 41 }));
      await page.click('.lc-corner-left [aria-haspopup], .lc-corner-left button');
      await page.click('[data-menu="north"]');
      await rest(page);
      const c = await cam(page);
      check('the menu turns north up and keeps the pitch', near((((c.yaw % 360) + 360) % 360) % 360, 0, 0.01) || near((((c.yaw % 360) + 360) % 360), 360, 0.01), `yaw ${c.yaw.toFixed(2)}, pitch ${c.pitch}`);
      check('… keeping the pitch', near(c.pitch, 41, 0.01));
    }
    if (wanted('home') || wanted('map')) {
      // Away to the east, then home; away to the west, then home: the same place, the first town's.
      await page.evaluate((home) => window.__lc.view.setCamera({ zoom: 1.2, target: [home[0] + 96, 1, home[2]] }), HOME);
      await rest(page);
      await page.keyboard.press('h');
      await rest(page);
      const h = await targetSea(page);
      await page.evaluate((home) => window.__lc.view.setCamera({ zoom: 1.2, target: [home[0] - 40, 1, home[2] + 60] }), HOME);
      await rest(page);
      await page.keyboard.press('h');
      await rest(page);
      const h2 = await targetSea(page);
      check('H glides home', Math.hypot(h[0] - h2[0], h[1] - h2[1]) < 1 && Math.hypot(h[0] - HOME[0], h[1] - HOME[2]) < 48, `target at ${h.map((v) => v.toFixed(1))} and ${h2.map((v) => v.toFixed(1))}`);
      HOME = [h[0], 1, h[1]];
      // M and back.
      await page.evaluate(() => window.__lc.view.setCamera({ yaw: 70, pitch: 40, zoom: 2.4 }));
      await rest(page);
      const before = await cam(page), beforeSea = await targetSea(page);
      await page.keyboard.press('m');
      await rest(page);
      const charting = await page.evaluate(() => window.__lc.view.nav.map());
      check('M goes to the flat map', charting.on && charting.k === 1, `zoom ${(await cam(page)).zoom.toFixed(3)}`);
      await page.keyboard.press('m');
      await rest(page);
      const after = await cam(page), afterSea = await targetSea(page);
      check(
        'M again comes back to exactly where the view was',
        near(after.zoom, before.zoom, 1e-3) && near(after.yaw, before.yaw, 0.01) && near(after.pitch, before.pitch, 0.01) && Math.hypot(afterSea[0] - beforeSea[0], afterSea[1] - beforeSea[1]) < 0.6,
        `zoom ${after.zoom.toFixed(3)}/${before.zoom.toFixed(3)}, ${Math.hypot(afterSea[0] - beforeSea[0], afterSea[1] - beforeSea[1]).toFixed(2)} columns`,
      );
    }
    if (wanted('map')) {
      // Zooming in from the map lands on what the pointer is over.
      await page.keyboard.press('h');
      await rest(page);
      await page.keyboard.press('m');
      await rest(page);
      const spot = await page.evaluate((home) => {
        const [sx, sy] = window.__lc.view.worldToScreen([home[0] + 30, 0, home[2] + 10]);
        return { sx, sy };
      }, HOME);
      const under0 = await seaAt(page, spot.sx, spot.sy);
      await page.mouse.move(spot.sx, spot.sy);
      for (let i = 0; i < 22; i++) {
        await page.mouse.wheel(0, -100);
        await wait(50);
      }
      await rest(page);
      const under1 = await seaAt(page, spot.sx, spot.sy);
      const charted = await page.evaluate(() => window.__lc.view.nav.map().on);
      const drift = under0 && under1 ? Math.hypot(under0[0] - under1[0], under0[1] - under1[1]) : 99;
      check('zooming in from the map lands on what the pointer is over', !charted && drift < 1.5, `${drift.toFixed(2)} columns off, ${charted ? 'still the map' : 'down in 3D'}`);
    }
    if (wanted('map')) {
      // The change to the map takes the same time however fast the wheel turns, and a wheel jittering
      // about the line does not flutter it.
      const watch = () =>
        page.evaluate(
          () =>
            new Promise((done) => {
              const n = window.__lc.view.nav, t0 = performance.now();
              let from = null, starts = 0, was = n.map();
              const step = () => {
                const s = n.map(), now = performance.now();
                if (s.moving && (!was.moving || s.on !== was.on)) starts++;
                if (from === null && s.k > 0 && s.on) from = now;
                was = s;
                if (now - t0 > 2600) return done({ seconds: -1, starts, end: s });
                if (from !== null && s.on && s.k >= 1) return done({ seconds: (now - from) / 1000, starts, end: s });
                requestAnimationFrame(step);
              };
              requestAnimationFrame(step);
            }),
        );
      const took = [];
      for (const gap of [10, 160]) {
        await page.keyboard.press('h');
        await rest(page);
        await page.evaluate(() => window.__lc.view.setCamera({ zoom: 0.62 }));
        await rest(page);
        await page.mouse.move(720, 450);
        const w = watch();
        for (let i = 0; i < 6; i++) {
          await page.mouse.wheel(0, 100);
          await wait(gap);
        }
        took.push((await w).seconds);
        await rest(page);
      }
      check('the change to the map takes the same time for a fast wheel and a slow one', took.every((s) => s > 0.45 && s < 0.85) && Math.abs(took[0] - took[1]) < 0.15, took.map((s) => `${s.toFixed(2)} s`).join(', '));
      // Jitter: a notch out, a notch in, about the line the map comes in at, for two seconds.
      await page.evaluate(() => window.__lc.view.setCamera({ zoom: 0.62 }));
      await rest(page);
      const line = await page.evaluate(() => {
        const c = window.__lc.view.canvas;
        return (24 * Math.max(1, c.clientWidth / c.clientHeight)) / 72 / 1.25;
      });
      await page.evaluate((z) => window.__lc.view.setCamera({ zoom: z * 1.02 }), line);
      await rest(page);
      const jw = page.evaluate(
        () =>
          new Promise((done) => {
            const n = window.__lc.view.nav, t0 = performance.now();
            let starts = 0, was = n.map();
            const step = () => {
              const s = n.map();
              if (s.moving && (!was.moving || s.on !== was.on)) starts++;
              was = s;
              if (performance.now() - t0 > 2200) return done(starts);
              requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }),
      );
      for (let i = 0; i < 20; i++) {
        await page.mouse.wheel(0, i % 2 ? -100 : 100);
        await wait(90);
      }
      const starts = await jw;
      check('a wheel jittering about the line does not flutter the map', starts <= 1, `${starts} changes started`);
      await rest(page);
    }
    if (wanted('sea')) {
      // However far it goes: over the world (and a margin round it), and H brings it back.
      const box = await page.evaluate(() => {
        const n = Math.round(Math.sqrt(window.__lc.terrain().height.length));
        return [-48, -48, n + 48, n + 48];
      });
      let inside = true;
      for (const key of ['d', 's', 'a', 'w']) {
        await page.keyboard.down(key);
        await wait(2500);
        await page.keyboard.up(key);
        await rest(page);
        const t = await targetSea(page);
        inside &&= t[0] >= box[0] && t[0] <= box[2] && t[1] >= box[1] && t[1] <= box[3];
      }
      for (let i = 0; i < 8; i++) {
        await page.mouse.move(900, 450);
        await page.mouse.down();
        for (let k = 1; k <= 6; k++) {
          await page.mouse.move(900 - k * 60, 450 - k * 30);
          await wait(16);
        }
        await page.mouse.up();
        await wait(100);
      }
      await rest(page);
      let t = await targetSea(page);
      inside &&= t[0] >= box[0] && t[0] <= box[2] && t[1] >= box[1] && t[1] <= box[3];
      await page.mouse.move(720, 450);
      for (let i = 0; i < 60; i++) {
        await page.mouse.wheel(0, 100);
        await wait(20);
      }
      await rest(page);
      t = await targetSea(page);
      inside &&= t[0] >= box[0] && t[0] <= box[2] && t[1] >= box[1] && t[1] <= box[3];
      check('the view cannot leave the world', inside, `target ${t.map((v) => v.toFixed(0))} in ${box}`);
      await page.keyboard.press('h');
      await rest(page);
      const h = await targetSea(page);
      check('… and H brings it back from anywhere', Math.hypot(h[0] - HOME[0], h[1] - HOME[2]) < 6);
    }
    if (wanted('clip')) {
      // A tall town, then awkward poses: low over the land, close in against the towers, far off over other regions.
      await page.evaluate(async (home) => {
        const lc = window.__lc, { key } = await import('/src/core/grid.ts');
        const n = Math.round(Math.sqrt(lc.terrain().height.length));
        for (const [dx, dz] of [[-4, -4], [0, 2], [6, -2], [-6, 6], [4, 6]]) {
          const x = Math.round(home[0]) + dx, z = Math.round(home[2]) + dz;
          const base = lc.terrain().height[x + z * n];
          for (let y = base; y < base + 52 && y < 64; y++) lc.edit({ type: 'placeBlock', cell: key(x, y, z), kind: 'tower', color: 'auto', from: null });
        }
      }, HOME);
      await wait(3000);
      const poses = [];
      const [hx, , hz] = HOME;
      for (const pitch of [0, 24, 35, 60, 85]) for (const zoom of [0.6, 1, 3, 14]) for (const yaw of [45, 225]) poses.push({ pitch, zoom, yaw, target: [hx, 1, hz] });
      for (const t of [[hx - 14, 3, hz + 16], [hx, 6, hz], [hx + 16, 0, hz - 16]]) poses.push({ pitch: 24, zoom: 9, yaw: 300, target: t });
      poses.push({ pitch: 24, zoom: 0.8, yaw: 10, target: [hx + 40, 1, hz + 20] }, { pitch: 24, zoom: 1, yaw: 200, target: [hx - 44, 1, hz + 6] });
      let worst = { bad: 0 };
      for (const p of poses) {
        const r = await page.evaluate(async (pose) => {
          const lc = window.__lc;
          const canvas = lc.view.canvas;
          const grab = (wide) => {
            globalThis.__lcClipWide = wide;
            lc.view.setCamera(pose);
            lc.view.render(lc.signals);
            const c = document.createElement('canvas');
            c.width = canvas.width;
            c.height = canvas.height;
            const g = c.getContext('2d');
            g.drawImage(canvas, 0, 0);
            return g.getImageData(0, 0, c.width, c.height).data;
          };
          // (The first frame drawn after a cut differs from the next in the sea's own vessels: both compared are second frames.)
          grab(1);
          const a = grab(1), b = grab(2.5);
          globalThis.__lcClipWide = 1;
          lc.view.setCamera(pose);
          const W = canvas.width, H = canvas.height, diff = new Uint8Array(W * H);
          for (let i = 0, k = 0; i < a.length; i += 4, k++) diff[k] = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60 ? 1 : 0;
          // Only a pixel whose whole 7 × 7 neighbourhood differs: an outline moving by a pixel, or a lamp's glow, is not a cut.
          let bad = 0;
          for (let y = 3; y < H - 3; y++)
            for (let x = 3; x < W - 3; x++) {
              if (!diff[y * W + x]) continue;
              let all = true;
              for (let dy = -3; all && dy <= 3; dy++) for (let dx = -3; all && dx <= 3; dx++) if (!diff[(y + dy) * W + x + dx]) all = false;
              if (all) bad++;
            }
          return { bad, pose: lc.view.getCamera() };
        }, p);
        if (r.bad > worst.bad) worst = { ...r, asked: p };
      }
      check('no frame shows clipped geometry at the awkward poses', worst.bad < 400, worst.bad ? `worst ${worst.bad} px at ${JSON.stringify(worst.asked)}` : `${poses.length} poses`);
      // (The stitched sea's floor of 24 degrees went with it: on the one world the mist closes the far view.)
    }
    check('Empire: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await page.context().close();
  }

  // ── Empire, touch on a phone ──────────────────────────────────────────
  if (wanted('touch')) {
    const { page, errors } = await empirePage({ width: 390, height: 844, hasTouch: true, isMobile: true, scale: 1 });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
    const fingerDrag = async (x0, y0, x1, y1, steps = 16) => {
      await touch('touchStart', [[x0, y0]]);
      for (let i = 1; i <= steps; i++) {
        await touch('touchMove', [[x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]]);
        await wait(16);
      }
      await wait(150);
      await touch('touchEnd', []);
    };
    await page.evaluate((home) => window.__lc.view.setCamera({ yaw: 45, pitch: 35, zoom: 1.4, target: home }), HOME);
    await rest(page);
    await page.evaluate(() => window.__lc.ui.tray.pickNumber?.(2));
    await wait(200);
    const n0 = await blocks(page);
    await touch('touchStart', [[195, 400]]);
    await wait(60);
    await touch('touchEnd', []);
    await wait(500);
    const n1 = await blocks(page);
    check('touch: a tap places', n1 > n0, `${n0} -> ${n1}`);
    const p0 = await seaAt(page, 195, 400);
    await fingerDrag(195, 400, 260, 520);
    await rest(page);
    const p1 = await seaAt(page, 260, 520);
    const off = p0 && p1 ? Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) : 99;
    check('touch: one finger pans exactly', off < 0.5, `${off.toFixed(3)} columns`);
    check('touch: a drag that starts on a building places nothing', (await blocks(page)) === n1);
    await fingerDrag(260, 520, 195, 400);
    await rest(page);
    await touch('touchStart', [[195, 395]]);
    await wait(900);
    await touch('touchEnd', []);
    await wait(400);
    check('touch: a long press erases nothing', (await blocks(page)) === n1);
    // Pinch out about the middle.
    const z0 = (await cam(page)).zoom;
    await touch('touchStart', [[150, 420], [240, 420]]);
    for (let i = 1; i <= 10; i++) {
      await touch('touchMove', [[150 - i * 5, 420], [240 + i * 5, 420]]);
      await wait(16);
    }
    await touch('touchEnd', []);
    await rest(page);
    const z1 = (await cam(page)).zoom;
    check('touch: two fingers pinch to zoom', z1 / z0 > 1.6, `x${(z1 / z0).toFixed(2)}`);
    // Twist.
    const y0 = (await cam(page)).yaw;
    await touch('touchStart', [[145, 420], [245, 420]]);
    for (let i = 1; i <= 12; i++) {
      const a = (i * 3 * Math.PI) / 180;
      await touch('touchMove', [[195 - 50 * Math.cos(a), 420 - 50 * Math.sin(a)], [195 + 50 * Math.cos(a), 420 + 50 * Math.sin(a)]]);
      await wait(16);
    }
    await touch('touchEnd', []);
    await rest(page);
    const y1 = (await cam(page)).yaw;
    // Turned clockwise on screen: the world turns with them, so north (yaw, clockwise from up) goes clockwise too.
    check('touch: two fingers twist to turn, the world going round with them', y1 - y0 > 15, `${(y1 - y0).toFixed(1)} degrees`);
    // Tilt: both fingers up together.
    const pitch0 = (await cam(page)).pitch;
    await touch('touchStart', [[150, 500], [240, 500]]);
    for (let i = 1; i <= 12; i++) {
      await touch('touchMove', [[150, 500 - i * 6], [240, 500 - i * 6]]);
      await wait(16);
    }
    await touch('touchEnd', []);
    await rest(page);
    const pitch1 = (await cam(page)).pitch;
    check('touch: two fingers dragged up together tilt', Math.abs(pitch1 - pitch0) > 8, `${pitch0.toFixed(1)} -> ${pitch1.toFixed(1)}`);
    // The tray still scrolls itself: a swipe on it moves no camera.
    const before = await cam(page);
    const tray = await page.evaluate(() => {
      const r = document.querySelector('[data-ui="root"] .lc-tray')?.getBoundingClientRect();
      return r ? [r.left + r.width / 2, r.top + r.height / 2] : null;
    });
    if (tray) {
      await touch('touchStart', [[tray[0] + 40, tray[1]]]);
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove', [[tray[0] + 40 - i * 10, tray[1]]]);
        await wait(16);
      }
      await touch('touchEnd', []);
      await wait(400);
      const after = await cam(page);
      check('touch: a swipe on the tray moves no camera', JSON.stringify(after) === JSON.stringify(before));
    }
    check('touch: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await page.context().close();
  }

  // ── Free build: untouched ─────────────────────────────────────────────
  if (wanted('free')) {
    const { page, errors } = await openPage(browser, `${server.url}/?seed=3`, { width: 1440, height: 900 });
    await page.waitForFunction(() => window.__lc?.ui && window.__lc.view, null, { timeout: 90_000 });
    await wait(2500);
    check('Free build: the pointer is read as ever', (await page.evaluate(() => window.__lc.ui.debug().nav)) === null);
    const c0 = await cam(page);
    await drag(page, 700, 450, 800, 450);
    await wait(600);
    const c1 = await cam(page);
    check('Free build: a left drag turns', !near(c1.yaw, c0.yaw, 5) && near(c1.target[0], c0.target[0], 1e-6) && near(c1.target[2], c0.target[2], 1e-6));
    await drag(page, 700, 450, 800, 450, 'right');
    await wait(600);
    const c2 = await cam(page);
    check('Free build: a right drag pans', near(c2.yaw, c1.yaw, 1e-6) && Math.hypot(c2.target[0] - c1.target[0], c2.target[2] - c1.target[2]) > 1);
    await page.evaluate(() => window.__lc.view.setCamera({ yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24] }));
    await page.keyboard.press('2');
    await wait(200);
    const item = await page.evaluate(() => window.__lc.ui.debug().item);
    const n0 = await blocks(page);
    await page.mouse.click(720, 450);
    await wait(500);
    const n1 = await blocks(page);
    const z0 = (await cam(page)).zoom, l0 = await length(page);
    await page.mouse.move(720, 470);
    await page.mouse.wheel(0, -100);
    await wait(500);
    check('Free build: the wheel with House held sets its length, not the zoom', item === 'house' && (await length(page)) !== l0 && (await cam(page)).zoom === z0, `${item}: length ${l0} -> ${await length(page)}`);
    await page.mouse.click(720, 445, { button: 'right' });
    await wait(500);
    check('Free build: a click places and a right click erases', n1 > n0 && (await blocks(page)) < n1, `${n0} -> ${n1} -> ${await blocks(page)}`);
    check('Free build: no compass, no home button', (await page.locator('[data-ui="places"]').count()) === 0);
    check('Free build: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await page.context().close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} of ${results.length} checks pass.`);
process.exit(failed.length ? 1 : 0);
