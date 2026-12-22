#!/usr/bin/env node
/* global setTimeout, clearTimeout, performance, HTMLCanvasElement, Buffer, navigator */
// (Platform 17b) A page's memory over its first minutes, in the BUILT game: the JS heap (and the array buffers'
// backing stores), the graphics memory the page has asked for (every texture, render buffer and vertex buffer it
// made and has not deleted, counted from the WebGL calls themselves, and the canvas), and the processes' resident
// memory. Through tools/turn.sh gpu only, after a `npx vite build` into the folder named:
//
//   tools/turn.sh gpu node tools/page-memory.mjs --dist dir [--port 5393] [--url '?empire=new&seed=7'] [--seconds 120]
//        [--scale 1|2] [--every 10] [--width 1440 --height 900] [--phone] [--label now] [--chunks] [--pools]
//
// Samples every `every` seconds; prints the peak of each and, at the peak of the graphics memory, the ten biggest
// things on the card. --chunks: every script the page fetched, and which of them carry Empire code (in a build
// with `--minify false` each module keeps its `// src/...` line: src/empire, src/life/lights, src/world/big,
// src/app/lights, src/ui/lights). (Platform 22) --pools: the view's vertex pools by kind, room and use, at the end.

import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { launchBrowser } from './lib/browser.mjs';
import { parseArgs, ROOT } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const dist = path.resolve(ROOT, flags.dist ?? 'dist');
const port = Number(flags.port ?? 5393);
const seconds = Number(flags.seconds ?? 120);
const every = Number(flags.every ?? 10);
const scale = Number(flags.scale ?? 1);
const width = Number(flags.width ?? 1440), height = Number(flags.height ?? 900);
const label = flags.label ?? 'now';
const query = String(flags.url ?? '?empire=new&seed=7');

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

/** Counts what the page asks of the graphics card (runs in the page before its scripts). */
function hookGl() {
  const BPP = {
    0x8058: 4, // RGBA8
    0x8c43: 4, // SRGB8_ALPHA8
    0x8051: 4, // RGB8 (padded)
    0x881a: 8, // RGBA16F
    0x8814: 16, // RGBA32F
    0x881b: 8, // RGB16F (padded)
    0x8815: 16, // RGB32F
    0x8229: 1, // R8
    0x822b: 2, // RG8
    0x822d: 2, // R16F
    0x822f: 4, // RG16F
    0x822e: 4, // R32F
    0x8230: 8, // RG32F
    0x8c3a: 4, // R11F_G11F_B10F
    0x8059: 4, // RGB10_A2
    0x88f0: 4, // DEPTH24_STENCIL8
    0x81a6: 4, // DEPTH_COMPONENT24
    0x8cac: 4, // DEPTH_COMPONENT32F
    0x81a5: 2, // DEPTH_COMPONENT16
    0x8cad: 8, // DEPTH32F_STENCIL8
    0x1908: 4, // RGBA
    0x1907: 4, // RGB
    0x1909: 1, // LUMINANCE
    0x190a: 2, // LUMINANCE_ALPHA
    0x1906: 1, // ALPHA
    0x1902: 4, // DEPTH_COMPONENT
    0x84f9: 4, // DEPTH_STENCIL
    0x8d48: 1, // STENCIL_INDEX8
    0x8d62: 2, // RGB565
    0x8056: 2, // RGBA4
    0x8057: 2, // RGB5_A1
  };
  const bpp = (f, type) => {
    let b = BPP[f] ?? 4;
    // An unsized format with a float or half-float type.
    if ((f === 0x1908 || f === 0x1907) && type === 0x1406) b = 16;
    if ((f === 0x1908 || f === 0x1907) && (type === 0x140b || type === 0x8d61)) b = 8;
    return b;
  };
  const mem = { textures: new Map(), renderbuffers: new Map(), buffers: new Map(), canvases: new Set() };
  window.__gpuMem = mem;
  const bindingOf = (gl, target) => {
    const T = gl;
    if (target === T.TEXTURE_2D) return gl.getParameter(T.TEXTURE_BINDING_2D);
    if (target >= T.TEXTURE_CUBE_MAP_POSITIVE_X && target <= T.TEXTURE_CUBE_MAP_NEGATIVE_Z) return gl.getParameter(T.TEXTURE_BINDING_CUBE_MAP);
    if (target === T.TEXTURE_CUBE_MAP) return gl.getParameter(T.TEXTURE_BINDING_CUBE_MAP);
    if (T.TEXTURE_3D && target === T.TEXTURE_3D) return gl.getParameter(T.TEXTURE_BINDING_3D);
    if (T.TEXTURE_2D_ARRAY && target === T.TEXTURE_2D_ARRAY) return gl.getParameter(T.TEXTURE_BINDING_2D_ARRAY);
    return null;
  };
  const texRec = (tex) => {
    let r = mem.textures.get(tex);
    if (!r) mem.textures.set(tex, (r = { levels: new Map(), w: 0, h: 0, d: 1, fmt: 0, faces: 1, mips: false, storage: 0 }));
    return r;
  };
  const wrap = (proto) => {
    if (!proto) return;
    const o = {};
    for (const k of ['texImage2D', 'texStorage2D', 'texImage3D', 'texStorage3D', 'generateMipmap', 'deleteTexture', 'renderbufferStorage', 'renderbufferStorageMultisample', 'deleteRenderbuffer', 'bufferData', 'deleteBuffer']) o[k] = proto[k];
    proto.texImage2D = function (target, level, ifmt, a, b, c, d, e) {
      try {
        const t = bindingOf(this, target);
        if (t) {
          const r = texRec(t);
          let w, h, type;
          if (arguments.length >= 8) {
            w = a;
            h = b;
            type = e;
          } else {
            // texImage2D(target, level, internalformat, format, type, source)
            w = c?.width ?? c?.videoWidth ?? 0;
            h = c?.height ?? c?.videoHeight ?? 0;
            type = b;
          }
          const face = target === this.TEXTURE_2D ? 0 : target - this.TEXTURE_CUBE_MAP_POSITIVE_X;
          if (face > 0) r.faces = 6;
          r.levels.set(`${face}:${level}`, w * h * bpp(ifmt, type));
          if (level === 0) {
            r.w = w;
            r.h = h;
            r.fmt = ifmt;
          }
        }
      } catch {
        // counted as nothing
      }
      return o.texImage2D.apply(this, arguments);
    };
    if (o.texStorage2D) {
      proto.texStorage2D = function (target, levels, ifmt, w, h) {
        try {
          const t = bindingOf(this, target);
          if (t) {
            const r = texRec(t);
            let sum = 0;
            for (let l = 0, lw = w, lh = h; l < levels; l++, lw = Math.max(1, lw >> 1), lh = Math.max(1, lh >> 1)) sum += lw * lh * bpp(ifmt);
            r.storage = sum * (target === this.TEXTURE_CUBE_MAP ? 6 : 1);
            r.w = w;
            r.h = h;
            r.fmt = ifmt;
            r.levelsN = levels;
          }
        } catch {
          // counted as nothing
        }
        return o.texStorage2D.apply(this, arguments);
      };
    }
    if (o.texStorage3D) {
      proto.texStorage3D = function (target, levels, ifmt, w, h, d) {
        try {
          const t = bindingOf(this, target);
          if (t) {
            const r = texRec(t);
            let sum = 0;
            for (let l = 0, lw = w, lh = h; l < levels; l++, lw = Math.max(1, lw >> 1), lh = Math.max(1, lh >> 1)) sum += lw * lh * bpp(ifmt);
            r.storage = sum * d;
            r.w = w;
            r.h = h;
            r.d = d;
            r.fmt = ifmt;
          }
        } catch {
          // counted as nothing
        }
        return o.texStorage3D.apply(this, arguments);
      };
    }
    if (o.texImage3D) {
      proto.texImage3D = function (target, level, ifmt, w, h, d) {
        try {
          const t = bindingOf(this, target);
          if (t && typeof w === 'number') {
            const r = texRec(t);
            r.levels.set(`0:${level}`, w * h * d * bpp(ifmt, arguments[8]));
            if (level === 0) Object.assign(r, { w, h, d, fmt: ifmt });
          }
        } catch {
          // counted as nothing
        }
        return o.texImage3D.apply(this, arguments);
      };
    }
    proto.generateMipmap = function (target) {
      try {
        const t = bindingOf(this, target);
        if (t) texRec(t).mips = true;
      } catch {
        // counted as nothing
      }
      return o.generateMipmap.apply(this, arguments);
    };
    proto.deleteTexture = function (t) {
      mem.textures.delete(t);
      return o.deleteTexture.apply(this, arguments);
    };
    const rb = function (samples, ifmt, w, h) {
      try {
        const r = this.getParameter(this.RENDERBUFFER_BINDING);
        if (r) mem.renderbuffers.set(r, { w, h, fmt: ifmt, samples, bytes: w * h * bpp(ifmt) * Math.max(1, samples) });
      } catch {
        // counted as nothing
      }
    };
    proto.renderbufferStorage = function (target, ifmt, w, h) {
      rb.call(this, 1, ifmt, w, h);
      return o.renderbufferStorage.apply(this, arguments);
    };
    if (o.renderbufferStorageMultisample) {
      proto.renderbufferStorageMultisample = function (target, samples, ifmt, w, h) {
        rb.call(this, samples, ifmt, w, h);
        return o.renderbufferStorageMultisample.apply(this, arguments);
      };
    }
    proto.deleteRenderbuffer = function (r) {
      mem.renderbuffers.delete(r);
      return o.deleteRenderbuffer.apply(this, arguments);
    };
    proto.bufferData = function (target, data) {
      try {
        const binding = target === this.ARRAY_BUFFER ? this.ARRAY_BUFFER_BINDING : target === this.ELEMENT_ARRAY_BUFFER ? this.ELEMENT_ARRAY_BUFFER_BINDING : target === this.UNIFORM_BUFFER ? this.UNIFORM_BUFFER_BINDING : null;
        const b = binding !== null ? this.getParameter(binding) : null;
        if (b) mem.buffers.set(b, typeof data === 'number' ? data : (data?.byteLength ?? 0));
      } catch {
        // counted as nothing
      }
      return o.bufferData.apply(this, arguments);
    };
    proto.deleteBuffer = function (b) {
      mem.buffers.delete(b);
      return o.deleteBuffer.apply(this, arguments);
    };
  };
  wrap(window.WebGL2RenderingContext?.prototype);
  wrap(window.WebGLRenderingContext?.prototype);
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, attrs) {
    const c = getContext.apply(this, arguments);
    if (c && /webgl/.test(kind)) mem.canvases.add({ canvas: this, gl: c, attrs: attrs ?? {} });
    return c;
  };
  window.__gpuSum = () => {
    let tex = 0, rbs = 0, bufs = 0, canv = 0;
    const big = [];
    for (const r of mem.textures.values()) {
      let b = r.storage;
      if (!b) {
        for (const v of r.levels.values()) b += v;
        if (r.mips && r.levelsN === undefined) b *= 4 / 3;
      }
      tex += b;
      big.push([b, `texture ${r.w}×${r.h}${r.d > 1 ? `×${r.d}` : ''}${r.faces > 1 ? ' cube' : ''} fmt 0x${r.fmt.toString(16)}${r.mips ? ' +mips' : ''}`]);
    }
    for (const r of mem.renderbuffers.values()) {
      rbs += r.bytes;
      big.push([r.bytes, `renderbuffer ${r.w}×${r.h} fmt 0x${r.fmt.toString(16)} ×${r.samples}`]);
    }
    for (const v of mem.buffers.values()) bufs += v;
    for (const { gl, attrs } of mem.canvases) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      // Colour and depth-stencil, twice over for the page's double buffer; four samples more if antialiased.
      const b = w * h * 8 * (attrs.antialias === false ? 1 : 4) + w * h * 4;
      canv += b;
      big.push([b, `canvas ${w}×${h}${attrs.antialias === false ? '' : ' msaa'}`]);
    }
    big.sort((a, b) => b[0] - a[0]);
    return { tex, rbs, bufs, canv, total: tex + rbs + bufs + canv, nTex: mem.textures.size, nRb: mem.renderbuffers.size, nBuf: mem.buffers.size, big: big.slice(0, 12) };
  };
}

const MB = (b) => `${(b / 1048576).toFixed(0)} MB`;
const browser = await launchBrowser();
try {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, ...(flags.phone ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem('lc:welcomed', '1');
    } catch {
      // no storage
    }
  });
  await ctx.addInitScript(hookGl);
  // --big-buffers mb: every typed array or ArrayBuffer of at least mb made by the page's own thread, by where.
  if (flags['big-buffers']) {
    await ctx.addInitScript((min) => {
      const seen = new Map();
      window.__bigBuffers = () => [...seen].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, 25);
      const note = (bytes) => {
        if (bytes < min) return;
        const at = (new Error().stack ?? '').split('\n').slice(3, 7).map((l) => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/assets\//, '').replace(/\)$/, '')).join(' < ');
        const r = seen.get(at) ?? { bytes: 0, n: 0 };
        r.bytes += bytes;
        r.n++;
        seen.set(at, r);
      };
      for (const name of ['Float32Array', 'Float64Array', 'Uint8Array', 'Uint8ClampedArray', 'Uint16Array', 'Int16Array', 'Uint32Array', 'Int32Array', 'ArrayBuffer']) {
        const Base = window[name];
        const Hooked = class extends Base {
          constructor(...a) {
            super(...a);
            note(this.byteLength);
          }
        };
        Object.defineProperty(Hooked, 'name', { value: name });
        window[name] = Hooked;
      }
    }, Number(flags['big-buffers']) * 1048576);
  }
  // (An iPhone tells a page of 4 cores: one tile builder, not this Mac's four.)
  if (flags.phone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const scripts = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'script' || /\.js(\?|$)/.test(r.url())) scripts.push(r.url());
  });
  const cdp = await ctx.newCDPSession(page);
  const bs = await browser.newBrowserCDPSession();
  // The page's workers' JS heaps (each its own isolate in the renderer process), through the browser's session.
  const workerSessions = new Map();
  let msgId = 0;
  const pending = new Map();
  bs.on('Target.receivedMessageFromTarget', ({ message }) => {
    const m = JSON.parse(message);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m.result ?? null);
      pending.delete(m.id);
    }
  });
  const workerHeaps = async () => {
    let total = 0, n = 0;
    try {
      const { targetInfos } = await bs.send('Target.getTargets');
      for (const t of targetInfos) {
        if (t.type !== 'worker') continue;
        let sid = workerSessions.get(t.targetId);
        if (!sid) {
          ({ sessionId: sid } = await bs.send('Target.attachToTarget', { targetId: t.targetId, flatten: false }));
          workerSessions.set(t.targetId, sid);
        }
        const id = ++msgId;
        const got = new Promise((resolve) => {
          pending.set(id, resolve);
          setTimeout(() => resolve(null), 1000);
        });
        await bs.send('Target.sendMessageToTarget', { sessionId: sid, message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }) });
        const r = await got;
        if (r) {
          total += r.usedSize + (r.backingStorageSize ?? 0);
          n++;
        }
      }
    } catch {
      // none
    }
    return { total, n };
  };
  const rss = async () => {
    const out = {};
    try {
      const { processInfo } = await bs.send('SystemInfo.getProcessInfo');
      for (const p of processInfo) {
        if (p.type !== 'renderer' && p.type !== 'GPU') continue;
        const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)], { encoding: 'utf8' }).trim() || 0);
        out[p.type] = (out[p.type] ?? 0) + kb * 1024;
      }
    } catch {
      // none
    }
    return out;
  };
  // --alloc s: what is alive s seconds in, by the function that made it (the sampling heap profiler); with
  // --alloc-all, everything made by then, collected or not (the churn).
  if (flags.alloc) {
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, ...(flags['alloc-all'] ? { includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true } : {}) });
  }
  const t0 = performance.now();
  await page.goto(`http://127.0.0.1:${port}/${query}${query.includes('?') ? '&' : '?'}quality=auto`, { waitUntil: 'load' });
  const peak = { heap: 0, stores: 0, gpu: 0, renderer: 0, gpuProc: 0 };
  let atPeak = null;
  const rows = [];
  for (let s = every; s <= seconds; s += every) {
    await page.waitForTimeout(Math.max(0, t0 + s * 1000 - performance.now()));
    if (flags.alloc && s >= Number(flags.alloc) && !page.__allocDone) {
      page.__allocDone = true;
      const { profile } = await cdp.send('HeapProfiler.stopSampling');
      const by = new Map();
      const byFn = new Map();
      let total = 0;
      const walk = (n, stack) => {
        const k = `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url || '')}:${n.callFrame.lineNumber + 1}`;
        const st = stack ? `${k} < ${stack}` : k;
        if (n.selfSize) by.set(st, (by.get(st) ?? 0) + n.selfSize);
        if (n.selfSize) byFn.set(k, (byFn.get(k) ?? 0) + n.selfSize);
        total += n.selfSize;
        for (const c of n.children ?? []) walk(c, stack === null ? null : k + (stack ? ` < ${stack.split(' < ')[0]}` : ''));
      };
      walk(profile.head, '');
      console.log(`  alive at ${s} s by what made it: ${MB(total)}; top 25:\n` + [...by].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, b]) => `    ${MB(b).padStart(7)}  ${k}`).join('\n'));
      console.log('  by the function alone, top 20:\n' + [...byFn].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, b]) => `    ${MB(b).padStart(7)}  ${k}`).join('\n'));
    }
    const u = await cdp.send('Runtime.getHeapUsage');
    const g = await page.evaluate(() => window.__gpuSum?.() ?? null);
    const r = await rss();
    const wk = await workerHeaps();
    const q = await page.evaluate(() => window.__lc?.quality?.()?.level ?? null);
    rows.push(`  ${String(s).padStart(4)} s  heap ${MB(u.usedSize).padStart(7)} (+${MB(u.backingStorageSize ?? 0)} buffers)  gpu ${g ? MB(g.total).padStart(7) : '      ?'} (tex ${g ? MB(g.tex) : '?'} in ${g?.nTex}, rb ${g ? MB(g.rbs) : '?'}, buffers ${g ? MB(g.bufs) : '?'} in ${g?.nBuf}, canvas ${g ? MB(g.canv) : '?'})  renderer ${MB(r.renderer ?? 0)} (workers ${MB(wk.total)} in ${wk.n})  gpu process ${MB(r.GPU ?? 0)}  level ${q}`);
    peak.heap = Math.max(peak.heap, u.usedSize);
    peak.stores = Math.max(peak.stores, u.backingStorageSize ?? 0);
    peak.renderer = Math.max(peak.renderer, r.renderer ?? 0);
    peak.gpuProc = Math.max(peak.gpuProc, r.GPU ?? 0);
    if (g && g.total >= peak.gpu) {
      peak.gpu = g.total;
      atPeak = g;
    }
  }
  // (Look 04) The page's footprint as macOS counts it (what iOS ends a page by), its peak and now.
  const footprint = async () => {
    try {
      const { processInfo } = await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo');
      return processInfo.filter((p) => p.type === 'renderer').map((p) => {
        const said = execFileSync('footprint', ['-p', String(p.id)], { encoding: 'utf8' });
        if (flags.kinds) console.log(said.split('\n').slice(0, 26).join('\n'));
        return `${/phys_footprint: (.*)/.exec(said)?.[1] ?? '?'} (peak ${/phys_footprint_peak: (.*)/.exec(said)?.[1] ?? '?'})`;
      }).join(', ');
    } catch (e) {
      return `not told (${String(e).split('\n')[0]})`;
    }
  };
  // The live heap at the end: what is left once the garbage is collected (the peak above is mostly garbage).
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.collectGarbage');
  const live = await cdp.send('Runtime.getHeapUsage');
  console.log(`[${label}] ${query} at ${width}×${height} ×${scale}, ${seconds} s:`);
  console.log(rows.join('\n'));
  console.log(`  LIVE at the end (after a collection): js heap ${MB(live.usedSize)}`);
  console.log(`  FOOTPRINT of the page at the end: ${await footprint()}`);
  console.log(`  PEAK: js heap ${MB(peak.heap)}, graphics ${MB(peak.gpu)}, renderer resident ${MB(peak.renderer)}, gpu process resident ${MB(peak.gpuProc)}`);
  if (atPeak) console.log('  biggest on the card at the peak:\n' + atPeak.big.map(([b, k]) => `    ${MB(b).padStart(7)}  ${k}`).join('\n'));
  if (flags.pools) {
    // (Platform 22) The view's vertex pools by kind: room (on the card and in the page) and use, in vertices.
    const by = await page.evaluate(() => window.__lc?.view?.stats().gpu?.by ?? {});
    const kinds = [...new Set(Object.keys(by).filter((k) => k.startsWith('pool:')).map((k) => k.split(':')[1]))];
    console.log('  vertex pools (room / used, vertices; bytes at 26 a vertex):\n' + kinds.map((k) => `    ${k.padEnd(8)} ${String(by[`pool:${k}:n`] ?? 0).padStart(5)} pools  ${(by[`pool:${k}:cap`] / 1e6).toFixed(2)} M / ${(by[`pool:${k}:used`] / 1e6).toFixed(2)} M, ${(by[`pool:${k}:garbage`] / 1e6).toFixed(2)} M of it retired  (${MB(by[`pool:${k}:cap`] * 26)})`).join('\n'));
    console.log(`  chunk pools packed when still: ${by['pool:chunk:fits'] ?? '?'} (of ${by['pool:chunk:runs'] ?? '?'} looks; ${by['pool:chunk:still'] ?? '?'} still now)`);
    const parts = Object.entries(by).filter(([k]) => !k.startsWith('pool:')).sort((a, b) => b[1] - a[1]).slice(0, 12);
    console.log('  vertices by what they draw: ' + parts.map(([k, n]) => `${k} ${(n / 1e6).toFixed(2)} M`).join(', '));
  }
  if (flags['big-buffers']) {
    const big = await page.evaluate(() => window.__bigBuffers?.() ?? []);
    console.log('  big buffers made, by where (total, count):\n' + big.map(([k, r]) => `    ${MB(r.bytes).padStart(7)} ×${String(r.n).padStart(4)}  ${k}`).join('\n'));
  }
  if (errors.length) console.log(`  errors ${errors.length}: ${errors[0]}`);
  if (flags.chunks) {
    const local = [...new Set(scripts)].filter((u) => u.includes(`127.0.0.1:${port}`));
    const empire = [];
    let raw = 0, gz = 0;
    for (const u of local) {
      const file = path.join(dist, new URL(u).pathname);
      const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      raw += Buffer.byteLength(text);
      gz += zlib.gzipSync(text).length;
      const hits = [...new Set([...text.matchAll(/^\/\/ (src\/(?:empire|life\/lights|world\/big|app\/lights|ui\/lights)[^\s]*)/gm)].map((m) => m[1]))];
      if (hits.length) empire.push(`${path.basename(file)} (${hits.slice(0, 3).join(', ')}${hits.length > 3 ? `, +${hits.length - 3}` : ''})`);
    }
    console.log(`  scripts fetched: ${local.length} (${(raw / 1048576).toFixed(1)} MB, ${(gz / 1048576).toFixed(2)} MB gzipped; built --minify false); with Empire code: ${empire.length}${empire.length ? '\n    ' + empire.join('\n    ') : ''}`);
  }
  await ctx.close();
} finally {
  await browser.close();
  server.kill();
}
