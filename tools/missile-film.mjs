#!/usr/bin/env node
/* global setTimeout, requestAnimationFrame, performance, createImageBitmap, OffscreenCanvas, Buffer */
// (Fighting 36) A whole flight of the submersible's missile, flown by a script in a headless browser and pictured as it goes.
//   tools/turn.sh gpu node tools/missile-film.mjs --scene missile --plan city --label a [--every 0.25] [--width 1440 --height 900]
//   --key KeyV: what flies is lit by a key (Fighting 41: the firework); --to foe: flown at the nearest foe; --pop s: burst after so long.
//   --shown n: her n-th firework, so its colours. --touch: a phone, lit by its button; its page at the burst is burst.png.
//   --bare, with --raise: the mending is timed and not pictured (a picture is itself a long frame).
// Pictures: .context/tmp/missile/<label>/f<nn>.jpg and strip.jpg; prints the frames' times in flight.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const label = String(flags.label ?? 'a'), OUT = path.join(ROOT, '.context/tmp/missile', label);
// Where it is flown: points in turn, [ahead of the launch, to its right, height, boost], columns; then what is in the way.
const PLANS = {
  none: null, // (the scene flies it itself: blast-wall, blast-air)
  city: [[30, 0, 5, 0], [70, 10, 2, 0], [118, 0, 9, 1], [140, -6, 8, 1]],
  skim: [[25, 0, 3, 0], [45, 0, 0.5, 0], [80, 3, 0.4, 1], [130, 0, 0.4, 1]],
  fleet: [[20, -14, 6, 0], [40, -10, 2, 0], [62, 0, 0.9, 0], [90, 0, 0.6, 0]],
  tour: [[40, 25, 9, 0], [80, 60, 14, 1], [40, 100, 6, 0], [-20, 80, 1, 0], [-40, 20, 0.5, 1], [30, 0, 10, 0], [118, 0, 12, 0], [140, 0, 2, 0]],
  home: [[30, 0, 5, 0], [70, 0, 1.5, 0], [140, 0, 1, 0]],
  great: [[40, 6, 20, 0], [100, 0, Number(flags.at ?? 50), 0], [140, 0, Number(flags.at ?? 50), 0]],
  beacon: [[24, 0, Number(flags.at ?? 8), 0], [60, 0, Number(flags.at ?? 8), 0]],
  wonder: [[30, Number(flags.side ?? 0) / 2, Number(flags.at ?? 14), 0], [140, Number(flags.side ?? 0), Number(flags.at ?? 14), 0]],
  rocket: [[20, 4, 5, 0], [50, 0, Number(flags.at ?? 6), 0], [120, 0, Number(flags.at ?? 6), 0]],
  high: [[40, 10, 14, 0], [90, 20, 24, 0], [118, 0, 4, 1]],
};
const plan = PLANS[flags.plan ?? 'city'], every = Number(flags.every ?? 0.25);
/** Each long frame by itself: what had the page between the two pictures. `gaps`: [what, ms, at (s), when it ended (ms of the page's clock)]. */
function longFrames(profile, p0, gaps) {
  const node = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  let clock = p0;
  const longs = gaps.filter((g) => g[1] > 34).map((g) => ({ g, end: g[3], by: new Map(), self: new Map(), busy: 0 }));
  profile.samples.forEach((id, i) => {
    const dt = profile.timeDeltas[i] / 1000;
    clock += dt;
    const q = longs.find((l) => clock > l.end - l.g[1] && clock <= l.end);
    if (!q) return;
    const me = node.get(id).callFrame, own = `${me.functionName || '?'} ${me.url.split('/').pop().split('?')[0]}:${me.lineNumber + 1}`;
    if (me.functionName === '(idle)' || me.functionName === '(program)') return;
    q.busy += dt;
    q.self.set(own, (q.self.get(own) ?? 0) + dt);
    const seen = new Set();
    for (let k = id; k !== undefined; k = up.get(k)) {
      const f = node.get(k).callFrame, name = `${f.functionName || '?'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`;
      if (!seen.has(name)) q.by.set(name, (q.by.get(name) ?? 0) + dt);
      seen.add(name);
    }
  });
  const line = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(', ');
  for (const q of longs.sort((a, b) => b.g[1] - a.g[1]).slice(0, 7)) console.log(`${q.g[1].toFixed(0)} ms ${q.g[0]} at ${q.g[2].toFixed(2)}, busy ${q.busy.toFixed(0)}: ${line(q.by, 26)}\n   self: ${line(q.self, 7)}`);
}
// --from blast: pictures only from the blast on. --second s: a second one is set off there so many seconds later.
const from = flags.from === 'blast', small = Number(flags.pics ?? 0);
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const server = flags.url ? { url: String(flags.url), close() {} } : await startServer();
const browser = await launchBrowser();
try {
  const t0 = Date.now();
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=${flags.scene ?? 'missile'}`, { width, height, ...(flags.touch ? { hasTouch: true, isMobile: true, scale: 2 } : {}) });
  // (A page that has thrown is told of at once, not waited for.)
  let open = false;
  const threw = (async () => {
    while (!open && !errors.length) await new Promise((r) => setTimeout(r, 300));
    if (!open) throw new Error(`the page threw: ${errors.map(String).join('\n').slice(0, 1500)}`);
  })();
  await Promise.race([page.waitForFunction(() => window.__lc?.jobs?.frame?.active === 'helm' && !window.__lc.jobs.frame.gliding && document.querySelector('.lc-loading')?.dataset.state !== 'loading', null, { timeout: 60000 }), threw]);
  open = true;
  // --calm: as reduced motion has it.
  if (flags.calm) await page.emulateMedia({ reducedMotion: 'reduce' });
  console.log('open', ((Date.now() - t0) / 1000).toFixed(1), 's');
  if (flags.scene !== 'missile-flight') {
    await new Promise((r) => setTimeout(r, Number(flags.wait ?? 2.5) * 1000));
    await page.screenshot({ path: path.join(OUT, 'helm.png') });
  }
  if (flags.key) await page.evaluate(() => void (window.__soon = true)); // (A firework's flight may be under a second.)
  if (flags.key) await page.evaluate(async (shown) => {
    const { contentOf } = await import('/src/empire/lights/shared/content.ts'), f = contentOf(window.__lc.lights, (await import('/src/life/lights/sea/firework/firework.rules.ts')).default);
    const shop = contentOf(window.__lc.lights, (await import('/src/life/lights/sea/shop/shop.rules.ts')).default);
    for (let i = 0; i <= shown; i++) shop?.buy('firework');
    while (shown > f.flown + 1 && f.light());
  }, Number(flags.shown ?? 0));
  // --profile: who had the page in its long frames.
  const cdp = flags.profile ? await page.context().newCDPSession(page) : null;
  let p0 = 0;
  if (cdp) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
    p0 = await page.evaluate(() => performance.now());
    await cdp.send('Profiler.start');
  }
  // --to x,y,z: flown straight at that point of the world instead.
  // --probe 'js of lc': asked five seconds after the blast (--probe-at s). --draws: what goes to the card, each half second.
  const shot = page.evaluate(async ({ plan, every, launch, from, small, second, probe, draws, staged, to, key, pop, probeAt }) => {
    let probed = null;
        const { blowAt } = second ? await import('/src/life/lights/lighthouses/fall/falls.ts') : {};
    let hitAt = 0;
    // (What goes to the card: writes, their bytes, and the size of what they are written into, each half second.)
    const bins = new Map(), sizes = new WeakMap(), bound = new Map();
    let bin = null;
    if (draws) {
      const gl = window.__lc.view.canvas.getContext('webgl2'), wrap = (n, f) => {
        const had = gl[n].bind(gl);
        gl[n] = (...a) => (f(a), had(...a));
      };
      wrap('bindBuffer', ([t, b]) => bound.set(t, b));
      wrap('bufferData', ([t, d]) => {
        const n = typeof d === 'number' ? d : d.byteLength;
        sizes.set(bound.get(t) ?? gl, n);
        if (bin) [bin.made, bin.madeMB] = [bin.made + 1, bin.madeMB + n / 1e6];
      });
      wrap('bufferSubData', ([t, , d, , len]) => {
        if (!bin) return;
        const size = sizes.get(bound.get(t)) ?? 0;
        bin.writes++;
        bin.MB += ((len || d.length) * d.BYTES_PER_ELEMENT) / 1e6;
        bin.intoMB += size / 1e6;
        if (size > 2e7) bin.big++;
      });
      for (const n of ['texSubImage2D', 'texImage2D']) wrap(n, () => bin && bin.tex++);
      for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'multiDrawArraysWEBGL']) if (gl[n]) wrap(n, () => bin && bin.draws++);
    }
    // (--staged: an experiment: writes into great buffers go through a small one.)
    if (staged) {
      const gl = window.__lc.view.canvas.getContext('webgl2'), had = gl.bufferSubData.bind(gl), small = gl.createBuffer(), size = new WeakMap(), at = new Map(), bind = gl.bindBuffer.bind(gl), data = gl.bufferData.bind(gl);
      gl.bindBuffer = (t, b) => (at.set(t, b), bind(t, b));
      gl.bufferData = (t, d, ...a) => (at.get(t) && size.set(at.get(t), typeof d === 'number' ? d : d.byteLength), data(t, d, ...a));
      gl.bufferSubData = (t, off, d, from = 0, len = 0) => {
        const n = (len || d.length - from) * d.BYTES_PER_ELEMENT;
        // (What was made before the patch is not known: asked once.)
        const b = at.get(t);
        if (b && !size.has(b)) size.set(b, gl.getBufferParameter(t, gl.BUFFER_SIZE));
        if (!b || size.get(b) < 4e6 || n > size.get(b) / 4) return had(t, off, d, from, len);
        bind(gl.COPY_READ_BUFFER, small);
        data(gl.COPY_READ_BUFFER, d, gl.STREAM_DRAW, from, len || d.length - from);
        gl.copyBufferSubData(gl.COPY_READ_BUFFER, t, 0, off, n);
      };
    }
    const lc = window.__lc, canvas = lc.view.canvas, pics = [], gaps = [], log = [];
    if (key && window.matchMedia('(pointer: coarse)').matches) document.querySelector('[data-belt="firework"]').click();
    else if (key) window.dispatchEvent(new window.KeyboardEvent('keydown', { code: key, key: key.slice(3).toLowerCase(), bubbles: true, cancelable: true }));
    else if (launch) {
      const layer = document.querySelector('[data-ui="job-layer"]'), at = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: 700, clientY: 400 };
      layer.dispatchEvent(new window.PointerEvent('pointerdown', at));
      layer.dispatchEvent(new window.PointerEvent('pointerup', at));
    }
    const asked = performance.now();
    const writes = [];
    let town = lc.game.world, struck = 0;
    let aim = to && to[0] !== 'foe' ? to : null;
    let last = asked, begun = 0, next = 0, i = 0, way = null, gone = 0, sum = null;
    await new Promise((done) => {
      const step = (now) => {
        const o = lc.sea.debug().flown, gap = now - last;
        last = now;
        if (!o && begun) gone ||= now;
        if (o && !begun) begun = now;
        if (!begun) return now - asked > 9000 ? done() : requestAnimationFrame(step);
        if (now - begun > 34000) return done();
        if (o?.phase === 'blast') struck ||= now;
        if (struck && lc.game.world !== town) writes.push(Math.round(now - struck));
        town = lc.game.world;
        gaps.push([o?.phase ?? 'home', gap, (now - begun) / 1000, now]);
        if (probe && hitAt && !probed && now - hitAt > probeAt) probed = new Function('lc', `return (${probe})`)(lc);
        if (draws) {
          const k = Math.floor((now - begun) / 500);
          if (!bins.has(k)) bins.set(k, (bin = { s: k / 2, frames: 0, late: 0, worst: 0, writes: 0, MB: 0, big: 0, intoMB: 0, made: 0, madeMB: 0, tex: 0, draws: 0, tri: 0 }));
          bin.frames++;
          bin.late += Math.max(0, gap - 17);
          bin.worst = Math.max(bin.worst, gap);
          bin.tri = Math.max(bin.tri, lc.view.stats().triangles / 1000);
        }
        if ((plan || to) && o?.phase === 'flight') {
          const f = o.f;
          if (to?.[0] === 'foe') {
            const near = lc.sea.debug().foes.map((q) => [Math.hypot(q.x - f.x, q.z - f.z), q]).sort((a, b) => a[0] - b[0])[0]?.[1];
            aim = near ? [near.x, (near.muzzle ?? 1.1) + Math.max(0, Math.hypot(near.x - f.x, near.z - f.z) - 9) * 0.16, near.z] : [f.x, 5, f.z - 9];
          }
          way ??= { x: o.from.x, z: o.from.z, h: (f.heading * Math.PI) / 180 };
          const at = aim ? [0, 0, aim[1], 0] : plan[Math.min(i, plan.length - 1)], fx = -Math.sin(way.h), fz = -Math.cos(way.h);
          const tx = aim ? aim[0] : way.x + fx * at[0] - fz * at[1], tz = aim ? aim[2] : way.z + fz * at[0] + fx * at[1], dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
          if (d < 9 && i < plan.length - 1) i++;
          const off = ((((Math.atan2(-dx, -dz) * 180) / Math.PI - f.heading) % 360) + 540) % 360 - 180, up = (Math.atan2(at[2] - f.y, Math.max(4, d)) * 180) / Math.PI - f.pitch;
          lc.jobs.frame.testInput({ moveX: Math.max(-1, Math.min(1, -off / 14)), moveY: Math.max(-1, Math.min(1, up / 10)), boost: !!at[3], ...(pop && o.t > pop ? { click: true } : {}) });
        }
        // (--second: another blast on the same tower so long after, from the side.)
        if (o?.at) hitAt ||= now;
        if (second && hitAt && now - hitAt > second * 1000) {
          second = 0;
          blowAt(lc.view.stage, { x: sum.at[0], y: 26, z: sum.at[2], dir: [1, 0], near: 14, reach: 6.5 });
        }
        if (o?.at) sum = { at: o.at, buildings: o.buildings, age: o.f.age, fuel: o.f.fuel };
        if (from && !sum) next = (now - begun) / 1000 + every * 0.5;
        if ((now - begun) / 1000 >= next) {
          next += every;
          pics.push(small ? createImageBitmap(canvas, { resizeWidth: small }) : createImageBitmap(canvas));
          log.push(`${((now - begun) / 1000).toFixed(2)} ${o ? `${o.phase} y${o.f.y.toFixed(1)} v${o.f.speed.toFixed(0)} p${o.f.pitch.toFixed(0)} b${o.f.bank.toFixed(2)} near${o.near.toFixed(1)}${o.phase === 'breath' ? ` whole ${lc.view.expectWhole()}` : ''}` : 'home'}`);
        }
        if (gone && now - gone > 3000) return done();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const out = [];
    for (const p of pics) {
      const b = await p, c = new OffscreenCanvas(b.width, b.height);
      c.getContext('2d').drawImage(b, 0, 0);
      const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer());
      let s = '';
      for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192));
      out.push(window.btoa(s));
    }
    return { out, gaps, log, sum, writes, probed: await probed, bins: [...bins.values()] };
  }, { probe: flags.probe ? String(flags.probe) : '', draws: !!flags.draws, staged: !!flags.staged, to: flags.to ? (flags.to === 'foe' ? ['foe'] : String(flags.to).split(',').map(Number)) : null, key: flags.key ? String(flags.key) : '', pop: Number(flags.pop ?? 0), probeAt: Number(flags['probe-at'] ?? 5) * 1000, plan, every, from, small, second: Number(flags.second ?? 0), launch: flags.scene !== 'missile-flight' });
  // The page in flight, words and all.
  await page.waitForFunction(() => window.__lc.sea.debug().flown?.phase === 'flight' && window.__lc.sea.debug().flown.t > (window.__soon ? 0.35 : 1.3), null, { timeout: 25000 }).then(() => page.screenshot({ path: path.join(OUT, 'page.png') })).catch((e) => console.log('no flight', String(e).slice(0, 200)));
  // What is on the page over the picture, as it counts what the blast did.
  await page.waitForFunction(() => window.__lc.sea.debug().flown?.phase === 'blast' && window.__lc.sea.debug().flown.t > (window.__soon ? 1 : 2), null, { timeout: 25000 }).then(() => page.screenshot({ path: path.join(OUT, 'count.png') })).catch((e) => console.log('no blast', String(e).slice(0, 200)));
  // --trace: four seconds of the browser's own trace (every process), --trace-at seconds after the count's picture.
  if (flags.trace) {
    await new Promise((res) => setTimeout(res, Number(flags['trace-at'] ?? 4) * 1000));
    await browser.startTracing(page, { path: path.join(OUT, 'trace.json'), categories: ['toplevel', 'gpu', 'viz', 'cc', 'blink.user_timing', 'devtools.timeline', 'v8', 'disabled-by-default-gpu.service', 'disabled-by-default-v8.gc'] });
    await new Promise((res) => setTimeout(res, 4000));
    await browser.stopTracing();
  }
  // (No use filming on once something in the page has failed.)
  let over = false;
  const failed = (async () => {
    while (!over && !errors.length) await new Promise((res) => setTimeout(res, 300));
    if (!over) throw new Error(`the page failed: ${errors.map(String).join('\n').slice(0, 1500)}`);
  })();
  const r = await Promise.race([shot, failed]);
  over = true;
  if (cdp) {
    const { profile } = await cdp.send('Profiler.stop');
    longFrames(profile, p0, r.gaps);
  }
  // --raise: it is told its time has come, and going up again is pictured from her helm.
  if (flags.raise) {
    const u0 = await page.evaluate(() => performance.now());
    if (cdp) await cdp.send('Profiler.start');
    const up = await page.evaluate(async (small) => {
      const { UP } = await import('/src/life/lights/lighthouses/fall/falling.ts'), { MONUMENT } = await import('/src/life/lights/wonders/mending/monuments.rules.ts');
      UP.after = MONUMENT.after = 1;
      const lc = window.__lc, out = [], from = performance.now(), said = [];
      const [{ mischiefOf }, { contentOf }, { empireOf }, { default: rules }] = await Promise.all(['/src/life/mischief/director.ts', '/src/empire/lights/shared/content.ts', '/src/life/lights/empire.ts', '/src/life/lights/wonders/mending/monuments.rules.ts'].map((m) => import(m)));
      const state = () => {
        const d = mischiefOf(lc.view.stage), m = contentOf(empireOf(lc.view.stage), rules);
        return `${m.down.length} down, ${m.broken().length}/${m.broken(true).length} broken${d.busy ? ', busy' : ''}${d.blowing ? `, blowing (${[d.engine.flying && 'pieces', d.engine.undermining && 'footings', d.bombs.length && 'bombs', d.waves.length && 'waves', d.strikes.length && 'strikes'].filter(Boolean)})` : ''}${d.asked ? `, asked ${d.asked.length}` : ''}, ${d.engine.burning().length} burn, ${(lc.falling?.coming ?? []).map((c) => c.phase)}`;
      };
      const worst = [];
      let last = from;
      for (let next = 0; performance.now() - from < 30000;) {
        const now = await new Promise((r) => requestAnimationFrame(r));
        worst.push(['rising', now - last, (now - from) / 1000, now]);
        last = now;
        if (now - from < next) continue;
        next += 1500;
        said.push(await state());
        if (!small) continue;
        const b = await createImageBitmap(lc.view.canvas, { resizeWidth: small }), c = new OffscreenCanvas(b.width, b.height);
        c.getContext('2d').drawImage(b, 0, 0);
        const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer());
        let s = '';
        for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192));
        out.push(window.btoa(s));
      }
      return { out, gaps: worst, said };
    }, flags.bare ? 0 : small || 720);
    console.log(`rising: ${up.said.join(' | ')}`);
    console.log('rising, worst frames', up.gaps.map((g) => Math.round(g[1])).sort((a, b) => b - a).slice(0, 8).join(' '));
    if (cdp) {
      const { profile } = await cdp.send('Profiler.stop');
      longFrames(profile, u0, up.gaps);
    }
    up.out.forEach((b, i) => fs.writeFileSync(path.join(OUT, `up${String(i).padStart(2, '0')}.jpg`), Buffer.from(b, 'base64')));
    if (up.out.length) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'up%02d.jpg'), '-vf', `scale=480:-1,tile=6x${Math.ceil(up.out.length / 6)}`, '-frames:v', '1', path.join(OUT, 'up.jpg')]);
  }
  r.out.forEach((b, i) => fs.writeFileSync(path.join(OUT, `f${String(i).padStart(3, '0')}.jpg`), Buffer.from(b, 'base64')));
  console.log('the town written, ms after the strike:', r.writes.slice(0, 40).join(' '));
  r.log.forEach((l, i) => console.log(String(i).padStart(2, '0'), l));
  for (const ph of ['breath', 'flight', 'blast', 'home']) {
    const g = r.gaps.filter((q) => q[0] === ph).map((q) => q[1]).sort((a, b) => a - b);
    if (g.length) console.log(ph, 'frames', g.length, 'median', g[g.length >> 1].toFixed(1), 'p95', g[Math.floor(g.length * 0.95)].toFixed(1), 'worst', g.slice(-4).map((x) => x.toFixed(0)).join(' '), 'over 34 ms', g.filter((x) => x > 34).length);
  }
  console.log('long', r.gaps.filter((g) => g[1] > 34).map((g) => `${g[0]} ${g[2].toFixed(2)}: ${g[1].toFixed(0)}`).join(', '));
  if (flags.probe) console.log('probe', JSON.stringify(r.probed));
  if (flags.draws) console.table(r.bins.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, +v.toFixed(1)]))));
  console.log(JSON.stringify(r.sum), 'errors', errors.slice(0, 5));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'f%03d.jpg'), '-vf', `scale=480:-1,tile=8x${Math.ceil(r.out.length / 8)}`, '-frames:v', '1', path.join(OUT, 'strip.jpg')]);
} finally {
  await browser.close();
  server.close();
}
