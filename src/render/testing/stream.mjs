#!/usr/bin/env node
/* global process, console, window */
// A big world, measured (World 02): eight showcase wonders stamped on a big map (./stream.page.ts), drawn at
// 1440 × 900. Through tools/turn.sh gpu only:
//
//   tools/turn.sh gpu node src/render/testing/stream.mjs [--size 256] [--sail 120] [--speed 2.6] [--mist] [--whole] [--shots dir] [--label x]
//   tools/turn.sh gpu node src/render/testing/stream.mjs --pictures .context/world-02 [--mist]
//
// --pictures takes far.png (from her helm, three wonders more than 110 columns off, drawn as silhouettes) and
// near.png (one wonder from 45 columns, in full blocks) and nothing else.
//
// Prints: load time (resolve, view, first frame), then at her helm and from above the frame gaps (median,
// 95th, worst), draw calls, triangles, the geometry held on the graphics card and the JS heap; then a sail
// across the whole world (corner to corner) at `speed` columns a second: frames over 50 ms, the worst, and
// the heap and geometry sampled along the way (flat is the goal).

import fs from "node:fs";
import path from "node:path";
import { launchBrowser, openPage } from "../../../tools/lib/browser.mjs";
import { parseArgs, ROOT, startServer } from "../../../tools/lib/vite.mjs";

const { flags } = parseArgs(process.argv.slice(2));
const size = Number(flags.size ?? 256);
const sailS = Number(flags.sail ?? 120);
const speed = Number(flags.speed ?? 2.6);
const shots = flags.shots ? path.resolve(ROOT, flags.shots) : null;
const label = flags.label ?? "now";
if (shots) fs.mkdirSync(shots, { recursive: true });

const sorted = (xs) => [...xs].sort((a, b) => a - b);
const pct = (xs, p) =>
  xs.length
    ? sorted(xs)[Math.min(xs.length - 1, Math.floor(xs.length * p))]
    : NaN;
const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;
const line = (name, r) => {
  const g = r.gaps;
  const fps = (1000 * g.length) / g.reduce((a, b) => a + b, 0);
  console.log(
    `  ${name.padEnd(22)} ${fps.toFixed(1).padStart(5)} fps  gaps median ${pct(g, 0.5).toFixed(1)} / p95 ${pct(g, 0.95).toFixed(1)} / worst ${Math.max(...g).toFixed(1)} ms` +
      `  over 50 ms: ${g.filter((x) => x > 50).length}${
        r.slow?.length
          ? ` [${r.slow
              .slice(0, 6)
              .map(
                (s) =>
                  `${s.gap.toFixed(0)}: life ${s.life.toFixed(0)} view ${s.view.toFixed(0)} stream ${s.spread.toFixed(0)}`,
              )
              .join("; ")}]`
          : ""
      }  draws ${r.stats.drawCalls}  tris ${(r.stats.triangles / 1000).toFixed(0)}k` +
      `  gpu ${r.stats.gpu ? `${(r.stats.gpu.vertices / 1e6).toFixed(2)}M verts, ${mb(r.stats.gpu.bytes)}` : "?"}  heap ${r.heap[1].toFixed(0)} MB`,
  );
};

const server = await startServer();
const browser = await launchBrowser();
try {
  const t0 = Date.now();
  const { page, errors } = await openPage(
    browser,
    `${server.url}/src/render/testing/stream.html`,
    { width: 1440, height: 900 },
  );
  await page.waitForFunction(() => window.__stream !== undefined, null, {
    timeout: 60000,
  });
  const pageMs = Date.now() - t0;
  const ld = await page.evaluate(
    ({ size, mist, whole }) => window.__stream.load(size, { mist, whole }),
    { size, mist: !!flags.mist, whole: !!flags.whole },
  );
  console.log(
    `\nA big world [${label}]: ${ld.size} a side, ${ld.blocks} blocks, ${ld.structures} structures, ${ld.props} props`,
  );
  console.log(
    `  structures of 150 cells or more: ${ld.big.length} (${ld.big.reduce((a, b) => a + b, 0)} cells)`,
  );
  console.log(
    `  wonders: ${ld.wonders.map((w) => `${w.id} ${w.blocks}`).join(", ")}`,
  );
  console.log(
    `  page ${pageMs} ms; stand-ins ${ld.ms.standIns.toFixed(0)} ms (set-up, not counted)`,
  );
  console.log(
    `  load ${ld.ms.load.toFixed(0)} ms = world ${ld.ms.world.toFixed(0)} + resolve ${ld.ms.resolve.toFixed(0)} + view ${ld.ms.view.toFixed(0)} + first frame ${ld.ms.firstFrame.toFixed(0)}; heap ${ld.heap.toFixed(0)} MB`,
  );
  const lands = ld.lands;
  if (flags.pictures) {
    const dir = path.resolve(ROOT, flags.pictures);
    fs.mkdirSync(dir, { recursive: true });
    const wonders = lands.slice(0, ld.wonders.length).map((l, i) => ({
      id: ld.wonders[i].id,
      x: l.x0 + l.side / 2,
      z: l.z0 + l.side / 2,
    }));
    // The helm (on the sea, inside the world) and the heading that sees the most wonders 110 to 220 columns off
    // within 20 degrees of the bow.
    let best = null;
    for (let x = 12; x < size - 12; x += 6) {
      for (let z = 12; z < size - 12; z += 6) {
        if (wonders.some((w) => Math.hypot(w.x - x, w.z - z) < 70)) continue;
        for (let yaw = 0; yaw < 360; yaw += 5) {
          const r = (yaw * Math.PI) / 180;
          const fx = -Math.sin(r),
            fz = -Math.cos(r);
          const seen = wonders.filter((w) => {
            const d = Math.hypot(w.x - x, w.z - z);
            const cos = ((w.x - x) * fx + (w.z - z) * fz) / d;
            return d > 110 && d < 220 && cos > Math.cos((20 * Math.PI) / 180);
          });
          // Most wonders, then the nearest (the biggest in the picture).
          const score =
            seen.length * 1000 -
            seen.reduce((a, w) => a + Math.hypot(w.x - x, w.z - z), 0) /
              Math.max(1, seen.length);
          if (!best || score > best.score) best = { x, z, yaw, seen, score };
        }
      }
    }
    console.log(
      `  far: helm at ${best.x}, ${best.z} heading ${best.yaw}: ${best.seen.map((w) => `${w.id} ${Math.hypot(w.x - best.x, w.z - best.z).toFixed(0)}`).join(", ")}`,
    );
    await page.evaluate(
      ({ x, z, yaw }) => window.__stream.helm(x, z, yaw),
      best,
    );
    await page.evaluate(() => window.__stream.measure(3));
    const farStats = await page.evaluate(() => window.__stream.stats());
    console.log(
      `  far: ${farStats.drawCalls} draws, ${(farStats.triangles / 1000).toFixed(0)}k tris`,
    );
    await page.screenshot({ path: path.join(dir, "far.png") });
    // Near: the first wonder from 45 columns on the side of the world's middle, looking at it.
    const w = wonders[0];
    const toMid = Math.atan2(size / 2 - w.z, size / 2 - w.x);
    const nx = w.x + 45 * Math.cos(toMid),
      nz = w.z + 45 * Math.sin(toMid);
    const nyaw = (Math.atan2(-(w.x - nx), -(w.z - nz)) * 180) / Math.PI;
    console.log(`  near: ${w.id} from ${nx.toFixed(0)}, ${nz.toFixed(0)}`);
    await page.evaluate(({ x, z, yaw }) => window.__stream.helm(x, z, yaw), {
      x: nx,
      z: nz,
      yaw: nyaw,
    });
    await page.evaluate(() => window.__stream.measure(3));
    await page.screenshot({ path: path.join(dir, "near.png") });
    process.exitCode = 0;
  } else {
    const a = lands[0],
      b = lands[1];
    // Her helm: off the first wonder's island, looking at the second.
    const hx = a.x0 + 24,
      hz = a.z0 + 24;
    const tx = b.x0 + 24,
      tz = b.z0 + 24;
    const yaw = (Math.atan2(-(tx - hx), -(tz - hz)) * 180) / Math.PI;
    // Stand back from the first wonder along the line to the second.
    const d = Math.hypot(tx - hx, tz - hz);
    const sx = hx + ((tx - hx) / d) * 30,
      sz = hz + ((tz - hz) / d) * 30;
    await page.evaluate(
      ({ sx, sz, yaw }) => window.__stream.helm(sx, sz, yaw),
      { sx, sz, yaw },
    );
    await page.evaluate(() => window.__stream.measure(1));
    const helm = await page.evaluate(() => window.__stream.measure(4));
    line("at her helm", helm);
    if (helm.stats.gpu?.by)
      console.log(
        "  vertices by kind: " +
          Object.entries(helm.stats.gpu.by)
            .sort((a, b) => b[1] - a[1])
            .map(([k, n]) => `${k} ${(n / 1e6).toFixed(2)}M`)
            .join(", "),
      );
    if (shots)
      await page.screenshot({ path: path.join(shots, `${label}-helm.png`) });
    await page.evaluate(
      ({ size }) => window.__stream.above(size / 2, size / 2, 48 / size),
      { size },
    );
    await page.evaluate(() => window.__stream.measure(1));
    const above = await page.evaluate(() => window.__stream.measure(4));
    line("from above (all)", above);
    if (shots)
      await page.screenshot({ path: path.join(shots, `${label}-above.png`) });
    if (sailS > 0) {
      // Corner to corner, along the diagonal, at the given speed, for at most sailS seconds. The heap is read
      // after a collection before and after (what stays, not what waits for the collector); the geometry held
      // every ten seconds along the way.
      const cdp = await page.context().newCDPSession(page);
      const heapNow = async () => {
        await cdp.send("HeapProfiler.collectGarbage");
        return (await cdp.send("Runtime.getHeapUsage")).usedSize;
      };
      const len = Math.min(speed * sailS, Math.hypot(size - 40, size - 40));
      const k = len / Math.hypot(size - 40, size - 40);
      const x1 = 20 + (size - 40) * k;
      const h0 = await heapNow();
      await page.evaluate(() => window.__stream.measure(1));
      const sail = await page.evaluate(
        ({ x1, speed }) => window.__stream.sail(20, 20, x1, x1, speed, 10),
        { x1, speed },
      );
      const h1 = await heapNow();
      line(`sailing ${speed}/s`, sail);
      console.log(
        `  heap after a collection: ${mb(h0)} before, ${mb(h1)} after`,
      );
      console.log(
        "  geometry held along the way: " +
          sail.samples
            .map((s) => `${s.t.toFixed(0)}s ${s.gpu ? mb(s.gpu.bytes) : "?"}`)
            .join("  "),
      );
      if (shots)
        await page.screenshot({
          path: path.join(shots, `${label}-sail-end.png`),
        });
    }
  }
  if (errors.length)
    console.log(`  page errors:\n    ${errors.slice(0, 5).join("\n    ")}`);
} finally {
  await browser.close();
  await server.close();
}
