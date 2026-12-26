#!/usr/bin/env node
/* global setTimeout */
// (Home 40) Plays what she takes back with a real mouse: `?empire=new&ready=take-back`. Every special building standing is
// right-clicked at several places on its drawing, with a piece in hand and with none; then undo. Prints what came back.
// `--turn`: points at each instead and presses R, then undoes it.
//   tools/turn.sh gpu node tools/take-back.mjs [--turn] [--only stall,seafort] [--hand none|house] [--shots]
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, ROOT, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const OUT = path.join(ROOT, '.context/home40');
fs.mkdirSync(OUT, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await startServer(), browser = await launchBrowser();
const t0 = Date.now();
try {
  const { page, errors } = await openPage(browser, `${server.url}/?empire=new&ready=take-back&seed=7&at=day`, { width: 1440, height: 900 });
  await page.waitForFunction(() => window.__lc?.lights && window.__lc.ui, null, { timeout: 120000 });
  await wait(2500);
  console.log('up after', Math.round((Date.now() - t0) / 1000), 's');
  await page.screenshot({ path: path.join(OUT, 'take-back.png') });
  const state = () => page.evaluate(() => {
    const e = window.__lc.lights, held = {};
    for (const s of e.snapshot ? Object.entries(e.snapshot().owned) : []) held[s[0]] = 0;
    for (const s of e.specials()) if (s.held) held[s.piece] = s.held;
    for (const k of Object.keys(held)) if (!held[k]) delete held[k];
    return { blocks: e.blocks, gold: e.gold, held, size: window.__lc.world().blocks.size };
  });
  // The last of each kind she laid, all its cells.
  const list = await page.evaluate(async () => {
    const lc = window.__lc, base = lc.lights.snapshot().baseSeq, last = new Map(), w = lc.world();
    const g = await import('/src/core/grid.ts'), { wholeAt } = await import('/src/core/whole.ts');
    const K = ['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'monument', 'sawpit', 'quarry', 'brickworks', 'factory', 'marketpost', 'countinghouse', 'glassworks', 'exchange', 'mint', 'fishmarket', 'greatmarket', 'drydock', 'seafort'];
    for (const [c, b] of w.blocks) if (b.seq >= base && K.includes(b.kind) && !(w.blocks.get(last.get(b.kind))?.seq > b.seq)) last.set(b.kind, c);
    return [...last].map(([k, c]) => [k, k === 'windmill' || k === 'lighthouse' ? [...w.blocks].filter(([q, b]) => b.kind === k && g.keyX(q) === g.keyX(c) && g.keyZ(q) === g.keyZ(c)).map(([q]) => q) : wholeAt(w.blocks, c)]);
  });
  console.log('standing:', list.map(([k, c]) => `${k}(${c.length})`).join(' '));
  const base = await page.evaluate(() => window.__lc.lights.snapshot().baseSeq);
  const only = flags.only ? String(flags.only).split(',') : null;
  if (flags.hand === 'none') await page.evaluate(() => window.__lc.ui.tray?.setIdle?.(true));
  for (const [kind, cells] of list) {
    if (only && !only.includes(kind)) continue;
    const box = await page.evaluate(async (cs) => {
      const g = await import('/src/core/grid.ts');
      const xs = cs.map(g.keyX), ys = cs.map(g.keyY), zs = cs.map(g.keyZ);
      return { x0: Math.min(...xs), x1: Math.max(...xs) + 1, y0: Math.min(...ys) * g.CELL_H, y1: (Math.max(...ys) + 1) * g.CELL_H, z0: Math.min(...zs), z1: Math.max(...zs) + 1 };
    }, cells);
    const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2;
    await page.evaluate(([x, z]) => window.__lc.view.setCamera({ target: [x, 1, z], zoom: 3, yaw: 45, pitch: 35 }), [cx, cz]);
    await wait(150);
    if (flags.shots) await page.screenshot({ path: path.join(OUT, `tb-${kind}.png`) });
    const said = [];
    if (flags.turn) {
      const look = () => page.evaluate((from) => JSON.stringify([...window.__lc.world().blocks].filter(([, b]) => b.seq >= from).map(([c, b]) => [c, b.kind, b.rot, b.front ?? 0, b.color, b.seq]).sort((a, b) => a[5] - b[5])), base);
      const kindsIn = (was, now) => {
        const rows = new Set(JSON.parse(was).map((r) => JSON.stringify(r)));
        return [...new Set(JSON.parse(now).filter((r) => !rows.has(JSON.stringify(r))).map((r) => r[1]))];
      };
      // At its foot, and where something stands before that, higher up or at its sides.
      const tries = [[cx, box.y0 + 0.4, cz], [cx, box.y1 - 0.2, cz], [cx, box.y1 + 0.4, cz], [box.x0 + 0.2, box.y0 + 0.5, box.z1 - 0.2], [box.x1 - 0.2, box.y0 + 0.5, box.z0 + 0.2]];
      let told = 'never under the pointer';
      for (const at of tries) {
        const [sx, sy] = await page.evaluate((p) => window.__lc.view.worldToScreen(p), at);
        await page.mouse.move(sx + 1, sy);
        await wait(250);
        const tag = await page.evaluate(() => { const t = document.querySelector('[data-ui="keys-tag"]'); return t.hidden ? 'no keys' : [...t.children].filter((c) => !c.hidden).map((c) => c.textContent).join(' + '); });
        const was = await look();
        await page.keyboard.press('r');
        if (flags.shots) await page.screenshot({ path: path.join(OUT, `turn-${kind}-hop.png`) });
        const line = await page.evaluate(() => document.querySelector('[data-ui="refusal"]')?.textContent ?? '');
        await wait(500);
        const now = await look(), what = kindsIn(was, now);
        if (now !== was) {
          if (flags.shots && what.includes(kind)) await page.screenshot({ path: path.join(OUT, `turn-${kind}.png`) });
          await page.keyboard.press('Meta+z');
          await wait(200);
        }
        if (now !== was && !what.includes(kind)) continue;
        told = `[${tag}] ${now === was ? `stays ${line}` : 'turned'} ${(await look()) === was ? '| undo ok' : '| undo WRONG'}`;
        if (now !== was || line) break;
      }
      console.log(kind.padEnd(14), told);
      continue;
    }
    // (Where something stands before it, higher up or at its sides: a click there takes that, and is undone.)
    const spots = [['foot', [cx, box.y0 + 0.15, cz]], ['roof', [cx, box.y1 + 0.3, cz]], ['middle', [cx, (box.y0 + box.y1) / 2, cz]], ['near side', [box.x1 - 0.15, box.y0 + 0.5, box.z1 - 0.15]], ['left', [box.x0 + 0.15, box.y0 + 0.6, box.z1 - 0.15]]];
    let times = 0;
    for (const [name, at] of spots) {
      if (times === 2) break;
      const [sx, sy] = await page.evaluate((p) => window.__lc.view.worldToScreen(p), at);
      const was = await state();
      await page.mouse.move(sx, sy);
      await wait(60);
      await page.mouse.click(sx, sy, { button: 'right' });
      // (On its way to the bar.)
      if (flags.shots && times === 0) await page.screenshot({ path: path.join(OUT, `tb-${kind}-back.png`) });
      await wait(200);
      const now = await state();
      const got = (now.held[kind] ?? 0) - (was.held[kind] ?? 0);
      if (got) times++;
      said.push(`${name}: ${got ? 'back' : 'another'}${now.blocks !== was.blocks ? ` blocks ${now.blocks - was.blocks}` : ''}${now.size !== was.size ? ` (${was.size - now.size} gone)` : ''}`);
      if (now.size !== was.size) {
        await page.keyboard.press('Meta+z');
        await wait(200);
        const un = await state();
        said.push(`undo ${un.size === was.size && Math.abs(un.blocks - was.blocks) <= 1 && (un.held[kind] ?? 0) === (was.held[kind] ?? 0) ? 'ok' : `WRONG ${JSON.stringify(un)} was ${JSON.stringify(was)}`}`);
      }
    }
    console.log(kind.padEnd(14), said.join(' | '));
  }
  if (errors.length) console.log('errors:', errors.slice(0, 5));
} finally {
  await browser.close();
  await server.close();
  console.log('done in', Math.round((Date.now() - t0) / 1000), 's');
}
