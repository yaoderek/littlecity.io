#!/usr/bin/env node
/* global setTimeout, WebGL2RenderingContext */
// What a fight leaves behind (Platform 37): one fight begun and won again and again, headless, and after each what the page
// still holds: the heap (swept first), nodes and listeners, and the graphics card's own things, counted as they are made and deleted.
//   tools/turn.sh gpu node tools/hunt-fights.mjs sea raid  [--times 20] [--fight 4] [--rest 4] [--heap]
// sea: a Grey Court patrol laid before her fleet, then sunk. raid: brigs off her town, then sunk. A number that rises by the same
// step every time is a leak; one that rises and then stands still is a store being filled. `--heap` takes two pictures of the heap
// (after a third of the times, and at the end) and says what the new things hang on.
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags, positional } = parseArgs(process.argv.slice(2));
const wait = (ms) => new Promise((go) => setTimeout(go, ms)), times = Number(flags.times ?? 20);
const server = await startServer(), browser = await launchBrowser();
for (const kind of positional) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage(), said = new Set();
  page.on('pageerror', (e) => said.add(`threw: ${String(e?.stack ?? e).slice(0, 300)}`));
  page.on('console', (m) => m.type() === 'error' && said.add(`console: ${m.text().slice(0, 300)}`));
  await page.addInitScript(() => {
    const n = (window.__gl = {}), p = WebGL2RenderingContext.prototype;
    for (const k of ['Buffer', 'Texture', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'Program']) {
      n[k] = 0;
      const make = p[`create${k}`], gone = p[`delete${k}`];
      p[`create${k}`] = function (...a) { n[k]++; return make.apply(this, a); };
      p[`delete${k}`] = function (o) { if (o) n[k]--; return gone.call(this, o); };
    }
  });
  await page.route('**/src/empire/lights/shared/content.ts*', async (r) => {
    const got = await r.fetch(), body = await got.text();
    await r.fulfill({ response: got, body: body.replace(/(function installContent\([^)]*\)\s*\{)/, '$1 globalThis.__ctx = ctx;') });
  });
  await page.goto(`${server.url}/?empire=new&seed=7&ready=${kind === 'raid' ? 'earning-town' : 'hard-fight'}`, { waitUntil: 'load', timeout: 200000 });
  await page.waitForFunction(() => window.__ctx && window.__lc?.lights && window.__lc.costs().length > 60, null, { timeout: 200000 });
  await page.evaluate(async (kind) => {
    const get = (p) => import(/* @vite-ignore */ p), ctx = window.__ctx, lc = window.__lc;
    const [foes, content, attack, navy, scene] = await Promise.all(['/src/empire/lights/fighting/foes.ts', '/src/empire/lights/shared/content.ts', '/src/life/lights/fighting/town-attack/town-attack.rules.ts', '/src/life/lights/fighting/foes/grey-navy/grey-navy.rules.ts', '/src/life/lights/fighting/foes/grey-navy/grey-patrol.scene.ts'].map(get));
    let mid = { x: 0, z: 0 };
    // (Those of this fight, not all there are at sea.)
    const sink = () => { let n = 0; for (const f of foes.foesOf(ctx)) if (foes.enemy(f) && Math.hypot(f.x - mid.x, f.z - mid.z) < 70 && f.taken < f.hits) n += foes.blowFoe(ctx, f.id, 999) ? 1 : 0; return n; };
    window.__fight = {
      begin() {
        if (kind === 'raid') {
          const a = content.contentOf(lc.lights, attack.default), came = a.come('shelling', 1, { near: 0.9 });
          if (came) mid = { ...a.town };
          return came;
        }
        const h = foes.herOf(ctx) ?? foes.atHelmOf(ctx);
        mid = { x: h.x, z: h.z };
        const [fx, fz] = [Math.sin((h.heading * Math.PI) / 180), -Math.cos((h.heading * Math.PI) / 180)], c = { x: h.x + fx * 14, z: h.z + fz * 14 };
        content.contentOf(lc.lights, navy.default).lay('court', { route: [[c.x, c.z]], harbour: { ...scene.PATROL_SCENE.harbour }, ships: ['line', 'frigate', 'frigate', 'frigate'].map((k, i) => ({ kind: k, x: Math.floor(c.x + (i - 1.5) * 6) + 0.5, z: Math.floor(c.z) + 0.5, heading: (h.heading + 180) % 360 })) });
        return 'laid';
      },
      end: sink,
    };
  }, kind);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('Performance.enable');
  const held = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics'), g = (k) => metrics.find((m) => m.name === k).value;
    return { heap: +(g('JSHeapUsedSize') / 1e6).toFixed(2), nodes: g('Nodes'), listeners: g('JSEventListeners'), ...(await page.evaluate(() => window.__gl)) };
  };
  // What the heap is made of. The later picture is asked for what is new since the earlier, by the way it is held: from
  // the page's root down, the last names of it.
  const picture = async () => {
    const bits = [], add = (e) => bits.push(e.chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', add);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', add);
    return JSON.parse(bits.join(''));
  };
  const idsOf = (p) => { const w = p.snapshot.meta.node_fields.length, at = p.snapshot.meta.node_fields.indexOf('id'), ids = new Set(); for (let i = 0; i < p.nodes.length; i += w) ids.add(p.nodes[i + at]); return ids; };
  const heldBy = (p, was) => {
    const nf = p.snapshot.meta.node_fields, ef = p.snapshot.meta.edge_fields, w = nf.length, e = ef.length, at = (k) => nf.indexOf(k), et = p.snapshot.meta.edge_types[0], n = p.nodes.length / w;
    const first = new Uint32Array(n + 1), from = new Int32Array(n).fill(-1), by = new Int32Array(n);
    for (let i = 0; i < n; i++) first[i + 1] = first[i] + p.nodes[i * w + at('edge_count')];
    const line = [0];
    from[0] = 0;
    for (let q = 0; q < line.length; q++) for (let k = first[line[q]]; k < first[line[q] + 1]; k++) {
      if (et[p.edges[k * e]] === 'weak') continue;
      const to = p.edges[k * e + 2] / w;
      if (from[to] < 0) { from[to] = line[q]; by[to] = k; line.push(to); }
    }
    const name = (k) => { const t = et[p.edges[k * e]], v = p.edges[k * e + 1]; return t === 'element' || t === 'hidden' ? '[]' : p.strings[v].slice(0, 40); };
    const out = new Map();
    for (let i = 0; i < n; i++) {
      if (from[i] < 0 || was.has(p.nodes[i * w + at('id')])) continue;
      const way = [];
      // (Up to what was there before: that is what holds it.)
      let q = i, over = 0;
      for (; q !== 0 && way.length < 12 && over < 5; q = from[q]) { way.unshift(name(by[q])); if (was.has(p.nodes[from[q] * w + at('id')])) over++; }
      const k = way.join('.').replace(/(\[\]\.?)+/g, '[].'), x = out.get(k) ?? [0, 0];
      out.set(k, [x[0] + 1, x[1] + p.nodes[i * w + at('self_size')]]);
    }
    return [...out].sort((a, b) => b[1][1] - a[1][1]);
  };
  const dom = () => page.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('body *')) { const k = `${e.tagName}.${String(e.className?.baseVal ?? e.className).split(' ').slice(0, 2).join('.')}`; o[k] = (o[k] ?? 0) + 1; } return o; });
  await wait(3000);
  console.log(`${kind} before ${JSON.stringify(await held())}`);
  let early = null;
  for (let i = 1; i <= times; i++) {
    // (A raid comes once the last is over.)
    const b = await page.evaluate(async () => { for (let k = 0; k < 240; k++) { const g = window.__fight.begin(); if (g) return String(g); await new Promise((go) => setTimeout(go, 250)); } return 'refused'; });
    await wait(Number(flags.fight ?? 4) * 1000);
    const e = await page.evaluate(() => window.__fight.end());
    await wait(Number(flags.rest ?? 4) * 1000);
    console.log(`${kind} ${i} (${b}, ${e} sunk) ${JSON.stringify(await held())}`);
    if (flags.heap && i === Math.ceil(times / 3)) early = { ids: idsOf(await picture()), dom: await dom() };
    if (i === 2 || i === times) await page.screenshot({ path: `.context/saves/fights-${kind}-${i}.jpg`, type: 'jpeg', quality: 60 }).catch(() => null);
  }
  if (early) {
    const late = await dom();
    console.log(`  new on the page: ${Object.keys(late).filter((k) => late[k] > (early.dom[k] ?? 0)).map((k) => `${k} +${late[k] - (early.dom[k] ?? 0)}`).join(', ')}`);
    console.log(`  new in the heap, by what holds it:\n${heldBy(await picture(), early.ids).slice(0, 40).map(([k, [n, z]]) => `    ${(z / 1024).toFixed(0)} KB  ${n}  ${k.replace(/\s+/g, ' ').slice(0, 260)}`).join('\n')}`);
  }
  for (const s of said) console.log(`  ${s}`);
  await page.context().close();
}
await browser.close();
await server.close();
process.exit(0);
