#!/usr/bin/env node
// Do ships pass through docks, land or each other? (Empire; Derek: "boats will often glitch through docks
// as they come in".) Plays the real game in Empire on a few seeds and records every vessel's hull
// footprint every frame, through: the settlers' cog at the pier and the founding, a grown harbour town's
// own traffic (cogs, galleons, galleys, freighters and their tugs, barges, rowing, fishing and sail boats),
// a rank's gift ship, a raid (the longship and its boats), the player's flagship sailing off and back
// ("Sail there") and a trader's voyage. Reports every frame in which a hull covers a dock (any block at the
// water's level), land, or another hull. Exits 1 when there is any.
//
//   tools/turn.sh gpu node tools/ships-overlap.mjs [--seeds 3,5,7,11] [--seconds 90] [--size 1280x800]
//
// A hull's footprint is its length by its beam, taken a little in (85% by 80%: the rounded bow and stern,
// the tumblehome), so a ship lying alongside a dock touches it without counting. A raid's longship run up
// on its beach (and its boats) may touch land: only docks count for them.

/* global setTimeout, requestAnimationFrame */
import { launchBrowser, openPage } from './lib/browser.mjs';
import { parseArgs, startServer } from './lib/vite.mjs';

const { flags } = parseArgs(process.argv.slice(2));
const seeds = String(flags.seeds ?? '3,5,7,11').split(',').map(Number);
const seconds = Number(flags.seconds ?? 90);
const [width, height] = String(flags.size ?? '1280x800').split('x').map(Number);

const server = await startServer();
const browser = await launchBrowser();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const totals = {};
let failed;
try {
  for (const seed of seeds) {
    const { page, errors } = await openPage(browser, `${server.url}/?empire=new&seed=${seed}&ship=cog&coins=9999&stock=99`, { width, height });
    await page.waitForFunction(() => window.__lc?.sea && window.__lc?.session, null, { timeout: 90_000 });
    await wait(1500);
    // The watcher, in the page: wraps the stage so every ship drawn is known, and checks every frame.
    await page.evaluate(async () => {
      const lc = window.__lc;
      const rig = await import('/src/parts/actors/ships/rig.ts');
      const boats = await import('/src/style/boats.ts');
      const B = boats.BOATS;
      const size = {};
      for (const k of ['galleon', 'cog', 'galley', 'barge', 'freighter']) {
        const s = rig.rigOf(k).spec;
        size[k] = [s.length, s.beam];
      }
      size.tug = [1.55, 0.66];
      size.rowboat = [B.rowLength, B.rowBeam];
      size.sailboat = [B.sailLength, B.sailBeam];
      size['fishing-boat'] = [B.fishLength, B.fishBeam];
      const { resolveDressing } = await import('/src/resolve/index.ts');
      const boatTypes = new Set(['rowboat', 'sailboat', 'fishing-boat', 'barge']);
      let typesFor = null, types = new Map();
      /** The dressing's boats by item id (worked out again when the town changed). */
      const typeOf = (id) => {
        const shape = lc.shape();
        if (typesFor !== shape) {
          typesFor = shape;
          types = new Map();
          for (const a of resolveDressing(shape).actors) if (boatTypes.has(a.type)) types.set(a.id, a.type);
        }
        return types.get(id);
      };
      const tracked = new Map();
      const stage = lc.view.stage;
      const wrap = (h, kind, tag) => {
        const rec = { kind, m: null, tag };
        tracked.set(h, rec);
        const set = h.setMatrix.bind(h), rel = h.release?.bind(h), vis = h.setVisible?.bind(h);
        h.setMatrix = (m) => {
          rec.m = Array.from(m);
          set(m);
        };
        if (vis) h.setVisible = (v) => {
          rec.hidden = !v;
          vis(v);
        };
        if (rel) h.release = () => {
          tracked.delete(h);
          rel();
        };
        return h;
      };
      const spawn = stage.spawn.bind(stage);
      stage.spawn = (part, at) => {
        const h = spawn(part, at);
        const a = part.actor;
        if (a && size[a]) wrap(h, a, 'spawn');
        if (h && a && size[a]) h.setMatrix(at);
        return h;
      };
      const inst = stage.instance.bind(stage);
      stage.instance = (id) => {
        const h = inst(id);
        const type = h ? typeOf(id) : undefined;
        if (h && type && !tracked.has(h)) wrap(h, type, 'dressing');
        return h;
      };
      const w = { frames: 0, hits: {}, examples: [] };
      window.__watch = w;
      const hit = (what, kind, detail) => {
        const k = `${kind}:${what}`;
        w.hits[k] = (w.hits[k] ?? 0) + 1;
        if (w.examples.length < 40 && w.hits[k] <= 2) w.examples.push({ k, ...detail, t: w.frames });
      };
      /** Sample points of a hull: centre (x, z), unit forward (fx, fz), length and beam, taken in. */
      const pts = (x, z, fx, fz, L, Bm) => {
        const out = [];
        for (let a = -0.5; a <= 0.5001; a += 0.125) for (const b of [-0.5, 0, 0.5]) out.push([x + fx * a * L * 0.85 + fz * b * Bm * 0.8, z + fz * a * L * 0.85 - fx * b * Bm * 0.8]);
        return out;
      };
      const hulls = () => {
        const out = [];
        for (const rec of tracked.values()) {
          const m = rec.m;
          if (!m || rec.hidden || (m[0] === 0 && m[10] === 0 && m[5] === 0)) continue;
          const sc = Math.hypot(m[8], m[9], m[10]) || 1;
          const [L, Bm] = size[rec.kind];
          // Boats waiting out of sight beyond the map's edge (the town's own traffic between its turns) are not on the water.
          if (m[12] < -1 || m[14] < -1 || m[12] > 49 || m[14] > 49) continue;
          out.push({ kind: rec.kind, x: m[12], z: m[14], fx: m[8] / sc, fz: m[10] / sc, L: L * sc, B: Bm * sc, land: true });
        }
        for (const raid of lc.raids?.list ?? []) {
          for (const v of [raid.ship, ...raid.boats]) {
            if (!v || raid.shipState === 'gone' && v === raid.ship) continue;
            const beached = v !== raid.ship || ['in', 'beached', 'out', 'spin-out'].includes(raid.shipState);
            out.push({ kind: v === raid.ship ? 'longship' : 'raid-boat', x: v.x, z: v.z, fx: Math.sin(v.yaw), fz: Math.cos(v.yaw), L: v.length ?? 5.4, B: v === raid.ship ? 1.2 : 0.8, land: !beached });
          }
        }
        // The player's ships and traders (the sea view draws them): their own sizes.
        const own = { skiff: [B.sailLength, B.sailBeam], cog: size.cog, galleon: size.galleon };
        for (const v of lc.sea?.voyage.vessels() ?? []) {
          if (v.kind === 'longship') continue;
          const r = (v.heading * Math.PI) / 180;
          const [L, Bm] = own[v.kind] ?? size.cog;
          out.push({ kind: `player-${v.kind}`, x: v.x, z: v.z, fx: -Math.sin(r), fz: -Math.cos(r), L, B: Bm, land: true, sea: true });
        }
        return out;
      };
      let focus = lc.empire.state.at;
      const step = () => {
        w.frames++;
        // A change of focus: the old town's dressing boats are no longer drawn (their handles are not released).
        if (lc.empire.state.at !== focus) {
          focus = lc.empire.state.at;
          for (const [h, rec] of tracked) if (rec.tag === 'dressing') tracked.delete(h);
        }
        const shape = lc.shape();
        const t = shape.terrain;
        const list = hulls();
        for (const hl of list) {
          const P = pts(hl.x, hl.z, hl.fx, hl.fz, hl.L, hl.B);
          let dock = false, land = false;
          for (const [px, pz] of P) {
            if (hl.sea) {
              // Sea positions: the voyage's own mask of every region (land, and blocks at the water's level).
              const s = lc.session.toSea(px, pz);
              if (lc.sea.voyage.solid(s.sx, s.sz)) land = true;
              continue;
            }
            const cx = Math.floor(px), cz = Math.floor(pz);
            if (cx < 0 || cz < 0 || cx > 47 || cz > 47) continue;
            if (shape.kinds.has(cx | (cz << 6))) dock = true;
            else if (t.height[cx + cz * 48] > 0 && hl.land) land = true;
          }
          if (dock) hit('dock', hl.kind, { x: +hl.x.toFixed(1), z: +hl.z.toFixed(1) });
          if (land) hit('land', hl.kind, { x: +hl.x.toFixed(1), z: +hl.z.toFixed(1) });
        }
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          if (Math.hypot(a.x - b.x, a.z - b.z) > (a.L + b.L) / 2) continue;
          // Some sample point of one inside the other's footprint.
          const inside = (h, [px, pz]) => {
            const dx = px - h.x, dz = pz - h.z;
            const along = dx * h.fx + dz * h.fz, across = dx * h.fz - dz * h.fx;
            return Math.abs(along) < h.L * 0.425 && Math.abs(across) < h.B * 0.4;
          };
          if (pts(a.x, a.z, a.fx, a.fz, a.L, a.B).some((p) => inside(b, p))) hit('hull', `${a.kind}+${b.kind}`, { x: +a.x.toFixed(1), z: +a.z.toFixed(1) });
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      // The town opened again, so everything the life draws is drawn through the wrapped stage.
      const home = lc.empire.state.at;
      lc.session.focus(home + 1);
      lc.session.focus(home);
    });
    const phase = async (name, ms) => {
      await wait(ms);
      const w = await page.evaluate(() => ({ ...window.__watch, hits: { ...window.__watch.hits } }));
      console.log(`seed ${seed} ${name}: ${w.frames} frames, ${JSON.stringify(w.hits)}`);
    };
    // 1. The settlers' cog at the pier, then the Flag: founding (the crates come ashore, the cog sails).
    await phase('settlers', 8000);
    await page.evaluate(() => {
      const lc = window.__lc, t = lc.terrain(), w = lc.world();
      for (let z = 6; z < 42; z++) for (let x = 6; x < 42; x++) {
        const h = t.height[x + z * 48];
        if (h > 1 && lc.edit({ type: 'placeBlock', cell: x | (z << 6) | (h << 12), kind: 'flag', color: 0, from: null })) return;
      }
      void w;
    });
    await phase('founding', seconds * 400);
    // 2. A harbour town grown on home (quays, a port, a shipyard, piers, a boathouse), then its traffic.
    await page.evaluate(async () => {
      const lc = window.__lc;
      const { planTown } = await import('/src/townmaker/index.ts');
      const plan = planTown(lc.terrain(), lc.world().seed, { character: 'harbour' });
      lc.game.editAll(plan.edits);
      const home = lc.empire.state.at;
      lc.session.focus(home + 1);
      lc.session.focus(home);
    });
    await phase('harbour', seconds * 1000);
    // 3. A rank's gift ship.
    await page.evaluate(() => {
      const lc = window.__lc;
      lc.empire.state.giftDue = 2;
      const home = lc.empire.state.at;
      lc.session.focus(home + 1);
      lc.session.focus(home);
    });
    await phase('gift', seconds * 500);
    // 4. A raid.
    await page.evaluate(() => window.__lc.raids.summon({ at: null }));
    await phase('raid', seconds * 600);
    // 5. The flagship sails off to a neighbour and back, then a trader is given a route.
    await page.evaluate(() => {
      const lc = window.__lc;
      const id = lc.empire.chart.regions.find((r) => r.ring === 1 && r.bounty === 'forest').id;
      lc.sea.sailTo(id);
    });
    await phase('sail-there', 20_000);
    await page.evaluate(() => window.__lc.sea.sailTo(window.__lc.empire.chart.regions.find((r) => r.ring === 0).id));
    await phase('sail-home', 20_000);
    const w = await page.evaluate(() => window.__watch);
    for (const [k, n] of Object.entries(w.hits)) totals[k] = (totals[k] ?? 0) + n;
    if (w.examples.length) console.log(`seed ${seed} examples:`, JSON.stringify(w.examples.slice(0, 12)));
    if (errors.length) console.log(`seed ${seed} page errors:`, errors.slice(0, 4).join('\n'));
    await page.context().close();
  }
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  console.log(`\nOverlapping frames by vessel and what it went through: ${JSON.stringify(totals)}\nIn all: ${sum}`);
  failed = sum > 0;
} catch (e) {
  console.error(e);
  failed = true;
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
