/* global console */
// Makes shape5-before-09.json: a real Empire record on the wide chart (landing shape 5, seed 7) as the trunk's code
// wrote it before World 09 (no island chains: the outer sea was open water with stamped places). Kept so the re-lay
// World 09 causes (the outer sea's number changes: ../relay.ts) is always tested against a save the old code made.
// Run once, on the code before World 09:
//
//   node src/world/big/fixtures/make-shape5-save.mjs
//
// It holds: her town of 40 pieces round home's fire; six pieces of hers on Greenhaven's island; five on ground she
// raised out of open sea in the Hanging Crags, where an island of the Green Arc now stands; four at Red Harbour;
// the World Tree's light lit; a cog at home and a skiff anchored out in the Strait at (600, 352), now land.
// `seen` is written as runs ([from, length] of seen columns), the rest as the record is.

import fs from 'node:fs';
import path from 'node:path';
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
  if (ew.LANDING !== 5) throw new Error('run this on the code before World 09 (landing 5)');
  if (fs.existsSync(path.join(ROOT, 'src/world/big/geography'))) throw new Error('run this on the code before World 09 (no geography)');
  const g = ew.generateEmpireWorld(SEED, { landing: 5 });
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
  out(304, 48, 6, 'Greenhaven');
  out(460, 560, 4, 'Red Harbour');
  // Five on ground she raised out of the open sea in the Crags.
  const land = [];
  for (let k = 0; k < 5; k++) {
    const x = 588 + k, z = 44, i = x + z * size;
    if (h[i] !== 0) throw new Error(`(${x}, ${z}) is not open sea`);
    land.push([i, 1]);
    blocks.set(key(x, 1, z), { kind: k === 0 ? 'house' : 'auto', color: 5, rot: 0, seq: seq++ });
  }
  const tree = g.plan.lighthouses.find((l) => l.id === 'wonder-world-tree');
  if (!tree) throw new Error('no World Tree light');
  const state = st.newState(SEED, NOW);
  Object.assign(state, {
    gold: 4321,
    chapter: 5,
    played: 7200,
    baseSeq,
    boatRepaired: true,
    launchedEver: true,
    seen: ['beacon', tree.id],
    relit: [{ id: tree.id, x: tree.x, z: tree.z }],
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
  for (const [cx, cz, r] of [[fire.x, fire.z, 70], [304, 48, 50], [460, 560, 50], [590, 44, 30], [tree.x, tree.z, 40], [600, 352, 20]])
    for (let z = Math.max(0, cz - r); z < Math.min(size, cz + r); z++) for (let x = Math.max(0, cx - r); x < Math.min(size, cx + r); x++) if (Math.hypot(x - cx, z - cz) < r) seen[x + z * size] = 1;
  const full = { landing: 5, outer: relay.outerHash(), empire: state, play: 7200, voyage: { ships: { 2: { x: 600.5, z: 352.5, heading: 0.8 } } } };
  const rec = save.toRecord('main', world, size, seen, full, NOW, relay.groundOf(world, state, terrain, size));
  const runs = [];
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i]) continue;
    let j = i;
    while (j < seen.length && seen[j]) j++;
    runs.push([i, j - i]);
    i = j;
  }
  const file = path.join(ROOT, 'src/world/big/fixtures/shape5-before-09.json');
  fs.writeFileSync(file, JSON.stringify({ ...rec, seen: { runs } }));
  console.log(`wrote ${file}: ${rec.blocks.length} pieces, baseSeq ${baseSeq}, nextSeq ${seq}, ground ${rec.ground?.length}, outer ${full.outer}`);
} finally {
  await server.close();
}
