#!/usr/bin/env node
/* global process, console, window, document, performance, requestAnimationFrame, setTimeout, clearTimeout, Buffer */
// (Sea 27) Taking the helm and leaving it, frame by frame, in the BUILT game: every frame the page paints (Chromium's
// screencast) is saved, and every frame's eye (the helm's glide, src/empire/jobs/glide.ts) is logged, so a jump, a
// flash or a wrong turn shows in the pictures and in the numbers.
//
//   npx vite build --outDir .context/sea-27/dist
//   tools/turn.sh gpu node src/life/lights/sea/testing/entry.mjs --dist .context/sea-27/dist --port 5394
//        [--scene helm-entry] [--out .context/sea-27/entry] [--seed 7] [--way bubble|e|call] [--turn 0]
//
// `--turn` degrees: the builder's view is turned this much (Q/E's own turn) before the helm is taken, so the glide
// has a turn to make. Output in --out: in-NN.jpg and out-NN.jpg (each frame painted, its time in ms from the press in
// the name's log), poses.json, sheet-in.jpg and sheet-out.jpg (contact sheets, with ffmpeg if there is one).

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser } from '../../../../../tools/lib/browser.mjs';
import { parseArgs, ROOT } from '../../../../../tools/lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, String(flags.dist ?? '.context/sea-27/dist'));
const port = Number(flags.port ?? 5394);
const scene = String(flags.scene ?? 'helm-entry');
const seed = String(flags.seed ?? '7');
const way = String(flags.way ?? 'call');
const turn = Number(flags.turn ?? 0);
const outDir = path.resolve(ROOT, String(flags.out ?? `.context/sea-27/${scene}`));
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview did not start')), 30000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(port))) {
      clearTimeout(t);
      resolve();
    }
  });
  server.on('exit', (c) => reject(new Error(`preview exited ${c}`)));
});

const browser = await launchBrowser();
let failed = false;
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
    // Every frame: the eye shown (null: the builder's own camera) and the builder's camera.
    const w = window;
    w.__poses = [];
    w.__rec = false;
    const tick = (t) => {
      if (w.__rec) {
        const v = w.__lc?.view;
        const e = v?.getEyeCamera?.() ?? null;
        const c = v?.getCamera?.() ?? null;
        w.__poses.push({ t, eye: e && { eye: [...e.eye], yaw: e.yaw, pitch: e.pitch, fov: e.fov }, cam: c && { target: [...c.target], zoom: c.zoom, yaw: c.yaw, pitch: c.pitch }, job: w.__lc?.jobs?.frame?.active ?? null });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.stack ?? e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const wait = (ms) => page.waitForTimeout(ms);
  await page.goto(`http://127.0.0.1:${port}/?empire=new&ready=${scene}&seed=${seed}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lc?.sea && !document.querySelector('.lc-loading:not([data-state="done"])'), null, { timeout: 120_000 }).catch(() => undefined);
  await wait(7000);
  if (turn) {
    await page.evaluate((turn) => {
      const v = window.__lc.view;
      const c = v.getCamera();
      v.setCamera({ yaw: c.yaw + turn });
    }, turn);
    await wait(1500);
  }
  await page.screenshot({ path: path.join(outDir, 'before.png') });
  await page.mouse.move(720, 450);

  const cdp = await ctx.newCDPSession(page);
  const record = async (name, act, ms) => {
    const frames = [];
    const onFrame = async (f) => {
      frames.push({ data: f.data, ts: f.metadata.timestamp });
      await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined);
    };
    cdp.on('Page.screencastFrame', onFrame);
    await page.evaluate(() => ((window.__poses = []), (window.__rec = true), (window.__t0 = performance.now())));
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1, maxWidth: 1440, maxHeight: 900 });
    await wait(150);
    const pressed = Date.now() / 1000;
    const t0 = await page.evaluate(() => performance.now());
    await act();
    await wait(ms);
    await cdp.send('Page.stopScreencast');
    cdp.off('Page.screencastFrame', onFrame);
    const poses = await page.evaluate(() => ((window.__rec = false), window.__poses));
    const kept = frames.filter((f) => f.ts >= pressed - 0.12);
    const list = kept.map((f, i) => {
      const file = `${name}-${String(i).padStart(2, '0')}.jpg`;
      fs.writeFileSync(path.join(outDir, file), Buffer.from(f.data, 'base64'));
      return { file, ms: Math.round((f.ts - pressed) * 1000) };
    });
    // The eye's moves frame to frame: the biggest steps of the eye and of its turn, against the median step.
    const shown = poses.map((p) => ({ t: Math.round(p.t - t0), job: p.job, eye: p.eye, cam: p.cam }));
    const steps = [];
    for (let i = 1; i < shown.length; i++) {
      const a = shown[i - 1].eye, b = shown[i].eye;
      if (!a || !b) {
        steps.push({ t: shown[i].t, cut: !!a !== !!b });
        continue;
      }
      const dyaw = ((((b.yaw - a.yaw) % 360) + 540) % 360) - 180;
      steps.push({ t: shown[i].t, move: Math.hypot(b.eye[0] - a.eye[0], b.eye[1] - a.eye[1], b.eye[2] - a.eye[2]), yaw: dyaw, pitch: b.pitch - a.pitch, fov: b.fov - a.fov });
    }
    fs.writeFileSync(path.join(outDir, `${name}-poses.json`), JSON.stringify({ frames: list, poses: shown, steps }, null, 1));
    const gaps = shown.slice(1).map((p, i) => p.t - shown[i].t);
    const yawSigns = steps.filter((s) => s.yaw !== undefined && Math.abs(s.yaw) > 0.05).map((s) => Math.sign(s.yaw));
    const reversals = yawSigns.slice(1).filter((s, i) => s !== yawSigns[i]).length;
    console.log(`${name}: ${list.length} pictures, ${shown.length} frames; worst gap ${Math.max(0, ...gaps).toFixed(0)} ms, over 25 ms: ${gaps.filter((g) => g > 25).length}`);
    console.log(`   cuts (eye on/off between frames): ${steps.filter((s) => s.cut).map((s) => s.t).join(', ') || 'none'}`);
    console.log(`   biggest eye step ${Math.max(0, ...steps.map((s) => s.move ?? 0)).toFixed(2)}, biggest turn step ${Math.max(0, ...steps.map((s) => Math.abs(s.yaw ?? 0))).toFixed(2)}°, turn reversals ${reversals}`);
    const first = shown.find((p) => p.eye), last = [...shown].reverse().find((p) => p.eye);
    if (first && last) console.log(`   yaw ${first.eye.yaw.toFixed(1)} → ${last.eye.yaw.toFixed(1)}, pitch ${first.eye.pitch.toFixed(1)} → ${last.eye.pitch.toFixed(1)}, fov ${first.eye.fov.toFixed(1)} → ${last.eye.fov.toFixed(1)}`);
    // The sheet: the frames from the press to a moment after the glide (the first eye frame on to the last change),
    // at most 24 of them evenly.
    const moving = shown.filter((p, i) => i > 0 && JSON.stringify(p.eye) !== JSON.stringify(shown[i - 1].eye));
    const endMs = (moving.length ? moving[moving.length - 1].t : 1200) + 120;
    const near = list.filter((f) => f.ms >= -40 && f.ms <= endMs);
    const pick = near.length <= 24 ? near : Array.from({ length: 24 }, (_, i) => near[Math.round((i * (near.length - 1)) / 23)]);
    const sheetDir = path.join(outDir, `sheet-${name}`);
    fs.mkdirSync(sheetDir, { recursive: true });
    pick.forEach((f, i) => fs.copyFileSync(path.join(outDir, f.file), path.join(sheetDir, `${String(i).padStart(2, '0')}.jpg`)));
    console.log(`   sheet: ${pick.map((f) => f.ms).join(' ')} ms`);
    const sheet = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(sheetDir, '%02d.jpg'), '-frames:v', '1', '-vf', `scale=480:-1,tile=4x${Math.ceil(pick.length / 4)}`, path.join(outDir, `sheet-${name}.jpg`)]);
    if (sheet.status !== 0) console.log(`   (no contact sheet: ${String(sheet.stderr ?? sheet.error).slice(0, 200)})`);
  };

  const take = async () => {
    if (way === 'bubble') {
      const b = await page.$('[data-ui="sea-helm"]:not([hidden])');
      if (b) return b.click();
    }
    if (way === 'e') return page.keyboard.press('KeyE');
    if (way === 'click') {
      // (Sea 27) As a player: the pointer onto her (she glows, a hand), then a click on her.
      const at = await page.evaluate(() => {
        const b = window.__lc.sea.boat();
        return b && window.__lc.view.worldToScreen([b.x, 0.85, b.z]);
      });
      if (at) {
        await page.mouse.move(at[0], at[1]);
        await page.waitForTimeout(80);
        return page.mouse.down().then(() => page.mouse.up());
      }
    }
    await page.evaluate(() => window.__lc.sea.takeHelm());
  };
  await record('in', take, 1600);
  await page.screenshot({ path: path.join(outDir, 'helm.png') });
  await wait(1500);
  await record('out', () => page.keyboard.press('Escape'), 1500);
  await page.screenshot({ path: path.join(outDir, 'after.png') });
  if (errors.length) console.log('page errors:\n' + errors.slice(0, 8).join('\n'));
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  await browser.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
