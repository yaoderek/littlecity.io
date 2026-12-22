/* global console */
// Makes before-cathedral-2.json.gz: a real Empire record on today's chart (landing 7, seed 7) as lights/main wrote it before the
// Drowned Cathedral's apse was opened (its recipe's version 1 to 2, Fighting 25). ../save-before-cathedral.test.ts opens it.
// Run once, on the code before that change:
//
//   node src/world/big/fixtures/make-before-cathedral-save.mjs
//
// It holds: her town of 40 pieces round home's fire; four pieces on another land; three on a reef of the Cathedral's own; two lights
// lit, two wonders won and an outpost taken; gold; a cog out at sea far from the Cathedral, a skiff lying in the Cathedral's water.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { ROOT } from '../../../../tools/lib/vite.mjs';

const server = await createServer({
  root: ROOT,
  configFile: path.join(ROOT, 'vite.config.ts'),
  cacheDir: path.join(ROOT, 'node_modules', '.vite-tools'),
  appType: 'custom',
  logLevel: 'error',
  clearScreen: false,
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  await server.ssrLoadModule('/src/life/lights/towns/grow.ts');
  const grid = await server.ssrLoadModule('/src/core/grid.ts');
  const ew = await server.ssrLoadModule('/src/world/big/empire-world.ts');
  const save = await server.ssrLoadModule('/src/world/big/save.ts');
  const relay = await server.ssrLoadModule('/src/world/big/relay.ts');
  const st = await server.ssrLoadModule('/src/empire/lights/shared/state.ts');
  const { key, keyX, keyZ } = grid;
  const SEED = 7, NOW = Date.UTC(2026, 11, 15, 12);
  const chart = await server.ssrLoadModule('/src/world/big/chart.ts');
  const wonders = await server.ssrLoadModule('/src/world/big/wonders.ts');
  if (wonders.wonderVersion('cathedral') !== 1) throw new Error('run this on the code before the Cathedral was opened');
  const g = ew.generateEmpireWorld(SEED, { landing: ew.LANDING });
  const size = g.plan.size;
  if ((g.plan.places ?? []).length < 20) throw new Error('the places are not laid: their recipes did not load');
  const h = g.terrain.height, m = g.terrain.material;
  const blocks = new Map(g.world.blocks);
  const baseSeq = g.world.nextSeq;
  let seq = baseSeq;
  const used = new Set([...blocks.keys()].map((c) => keyX(c) + keyZ(c) * size));
  const free = (x, z) => h[x + z * size] > 0 && m[x + z * size] !== 0 && !used.has(x + z * size);
  const near = (cx, cz, r) => {
    const out = [];
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && z >= 0 && x < size && z < size && free(x, z)) out.push([x, z, Math.hypot(x - cx, z - cz)]);
    return out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  };
  const fire = g.plan.landing.fire;
  const kinds = ['auto', 'auto', 'auto', 'house', 'auto', 'tree', 'auto', 'wall'];
  let n = 0;
  for (const [x, z, d] of near(fire.x, fire.z, 16)) {
    if (n >= 40) break;
    if (d < 3) continue;
    blocks.set(key(x, h[x + z * size], z), { kind: kinds[n % kinds.length], color: n % 8, rot: n % 4, seq: seq++ });
    used.add(x + z * size);
    n++;
  }
  if (n !== 40) throw new Error(`only ${n} town pieces`);
  // Out in the regions: on a place's own land, as it stands.
  const out = (cx, cz, want, what) => {
    let k = 0;
    for (const [x, z] of near(cx, cz, 22)) {
      if (k >= want) break;
      blocks.set(key(x, h[x + z * size], z), { kind: k === 0 ? 'house' : 'auto', color: 3, rot: 0, seq: seq++ });
      used.add(x + z * size);
      k++;
    }
    if (k !== want) throw new Error(`only ${k} pieces at ${what}`);
  };
  const place = (g.plan.places ?? []).find((p) => p.kind === 'outpost' && !chart.inNear(p.x, p.z));
  if (!place) throw new Error('no outpost beyond the near sea');
  const [cx0, cz0] = chart.slotBox(chart.slotOf('cathedral'));
  const far = (g.plan.places ?? []).find((p) => !chart.inNear(p.x, p.z) && p.id !== place.id && near(p.x, p.z, 22).length > 40);
  out(far.x, far.z, 4, far.id);
  out(cx0 + 54, cz0 + 50, 3, 'the reef of the Cathedral');
  const land = [];
  const lit = ['wonder-world-tree', 'wonder-colossus'].map((id) => g.plan.lighthouses.find((l) => l.id === id));
  const tree = lit[0];
  /** Open water, nine columns clear all round, nearest a point. */
  const water = (cx, cz) => {
    for (let r = 0; r < 60; r++) for (let q = 0; q < 24; q++) {
      const x = Math.round(cx + Math.cos(q) * r), z = Math.round(cz + Math.sin(q) * r);
      let ok = true;
      for (let dz = -4; dz <= 4 && ok; dz++) for (let dx = -4; dx <= 4 && ok; dx++) if (h[x + dx + (z + dz) * size] !== 0) ok = false;
      if (ok) return { x: x + 0.5, z: z + 0.5, heading: 40 };
    }
    throw new Error('no open water');
  };
  const cog = water(cx0 + 110, cz0 + 40), skiff = water(cx0 + 58, cz0 + 32);
  const state = st.newState(SEED, NOW);
  Object.assign(state, {
    gold: 4321,
    chapter: 5,
    played: 7200,
    baseSeq,
    boatRepaired: true,
    launchedEver: true,
    seen: ['beacon', tree.id],
    relit: lit.map((l) => ({ id: l.id, x: l.x, z: l.z })),
    content: { conquest: { won: ['colossus', 'sea-wall'] }, places: { taken: [place.id], done: [] } },
    fire: { level: 2, x: fire.x, z: fire.z },
    ships: [
      { id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'home', route: null },
      { id: 2, kind: 'skiff', state: 'idle', startedAt: 0, yard: 'home', route: null },
    ],
    nextShip: 3,
  });
  const world = { ...g.world, nextSeq: seq, blocks, terrainEdits: new Map(land) };
  const terrain = { ...g.terrain, height: h.slice(), material: m.slice() };
  for (const [i, y] of land) {
    terrain.height[i] = y;
    terrain.material[i] = 2;
  }
  const seen = new Uint8Array(size * size);
  for (const [cx, cz, r] of [[fire.x, fire.z, 70], [far.x, far.z, 40], [cx0 + 32, cz0 + 32, 60], [tree.x, tree.z, 40], [cog.x | 0, cog.z | 0, 20]])
    for (let z = Math.max(0, cz - r); z < Math.min(size, cz + r); z++) for (let x = Math.max(0, cx - r); x < Math.min(size, cx + r); x++) if (Math.hypot(x - cx, z - cz) < r) seen[x + z * size] = 1;
  const full = { landing: ew.LANDING, outer: relay.outerHash(), empire: state, play: 7200, voyage: { ships: { 1: cog, 2: skiff } } };
  const rec = save.toRecord('main', world, size, seen, full, NOW, relay.groundOf(world, state, terrain, size));
  const runs = [];
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i]) continue;
    let j = i;
    while (j < seen.length && seen[j]) j++;
    runs.push([i, j - i]);
    i = j;
  }
  const file = path.join(ROOT, 'src/world/big/fixtures/before-cathedral-2.json.gz');
  fs.writeFileSync(file, gzipSync(JSON.stringify({ ...rec, seen: { runs } }), { level: 9 }));
  console.log(`wrote ${file}: ${rec.blocks.length} pieces, baseSeq ${baseSeq}, nextSeq ${seq}, ground ${rec.ground?.length}, outer ${full.outer}`);
} finally {
  await server.close();
}
