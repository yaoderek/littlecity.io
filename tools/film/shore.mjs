#!/usr/bin/env node
// The game's own beach as the opening film meets it (landing.ts Shore), written down, so that the film can be graphed and played whole
// without the game (graph.mjs, index.html). Again only if the beach, the wreck's place or the beach's own view have changed.
//   tools/turn.sh gpu node tools/film/shore.mjs
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from '../lib/browser.mjs';
import { ROOT, startServer } from '../lib/vite.mjs';
const server = await startServer(), browser = await launchBrowser(['--mute-audio']);
try {
  const { page } = await openPage(browser, `${server.url}/?empire=new&seed=7&openingAt=30`, { width: 1280, height: 720 });
  await page.evaluate(async () => {
    const { Trailer } = await import('/src/life/lights/opening/trailer/trailer.ts'), was = Trailer.prototype.land;
    Trailer.prototype.land = function (s, t) { if (s) window.__shore = s; return was.call(this, s, t); };
  });
  await page.waitForFunction(() => window.__shore && window.__lcOpening?.up(), null, { timeout: 90000, polling: 250 });
  const o = await page.evaluate(() => {
    const s = window.__shore, r = (v) => +v.toFixed(4), eye = [], her = [], from = 8.8, step = 1 / 30;
    for (let b = from; b <= 14 + 1e-6; b += step) { const e = s.eye(b), h = s.her(b); eye.push([...e.eye, e.yaw, e.pitch, e.fov, e.roll ?? 0].map(r)); her.push([h.x, h.y, h.z, h.yaw, h.pitch, h.roll].map(r)); }
    return { from, step, eye, her, edge: s.edge, dir: s.dir, sea: s.sea, strand: s.strand };
  });
  fs.writeFileSync(path.join(ROOT, 'tools/film/shore.json'), JSON.stringify(o) + '\n');
  console.log(o.eye.length, o.eye[0], o.her[0], o.edge, o.dir, o.sea, o.strand);
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
