/* global console */
// Makes shape4-save.json: a real Empire record of landing shape 4 on seed 7, as the trunk's code wrote it before
// World 06 (the 512 chart, the wonders at their first slots). Kept so the old-save move (World 06, ../save.ts
// `relayRecord`) is always tested against a save the old code made. Run once, on the old code:
//
//   node src/world/big/fixtures/make-shape4-save.mjs
//
// It holds: her town of 40 pieces round home's fire; five pieces of hers on ground she raised on the Drowned
// Cathedral's old island (its slot was (212, 328)); the World Tree's light lit; a cog at home and a skiff
// anchored at (300, 300). `seen` is written as runs ([from, length] of seen columns), the rest as the record is.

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
  const st = await server.ssrLoadModule('/src/empire/lights/shared/state.ts');
  const { key, keyX, keyZ } = grid;
  const SEED = 7, NOW = Date.UTC(2026, 11, 15, 12);
  const g = ew.generateEmpireWorld(SEED, { landing: 4 });
  const size = g.plan.size;
  if (size !== 512 || ew.LANDING !== 4) throw new Error('run this on the code before World 06 (the 512 chart, landing 4)');
  const h = g.terrain.height, m = g.terrain.material;
  const blocks = new Map(g.world.blocks);
  const baseSeq = g.world.nextSeq;
  let seq = baseSeq;
  const used = new Set([...blocks.keys()].map((c) => keyX(c) + keyZ(c) * size));
  const free = (x, z) => h[x + z * size] > 0 && m[x + z * size] !== 0 && !used.has(x + z * size);
  /** Free land columns nearest (x, z), within r. */
  const near = (cx, cz, r) => {
    const out = [];
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && z >= 0 && x < size && z < size && free(x, z)) out.push([x, z, Math.hypot(x - cx, z - cz)]);
    return out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  };
  // Her town: 40 pieces on the near sea, a ring round the fire (left clear for the fire itself).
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
  // Five pieces on the Cathedral's old island, on ground she raised one level.
  const land = [];
  let k = 0;
  for (const [x, z] of near(212, 328, 32)) {
    if (k >= 5) break;
    const i = x + z * size;
    if (h[i] >= 15) continue;
    land.push([i, h[i] + 1]);
    blocks.set(key(x, h[i] + 1, z), { kind: k === 0 ? 'house' : 'auto', color: 3, rot: 0, seq: seq++ });
    used.add(i);
    k++;
  }
  if (k !== 5) throw new Error(`only ${k} cathedral pieces`);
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
  // Seen: round home, round the Cathedral's old slot and round the World Tree.
  const seen = new Uint8Array(size * size);
  for (const [cx, cz, r] of [[fire.x, fire.z, 70], [212, 328, 50], [tree.x, tree.z, 40], [300, 300, 20]])
    for (let z = Math.max(0, cz - r); z < Math.min(size, cz + r); z++) for (let x = Math.max(0, cx - r); x < Math.min(size, cx + r); x++) if (Math.hypot(x - cx, z - cz) < r) seen[x + z * size] = 1;
  const rec = save.toRecord('main', world, size, seen, { landing: 4, empire: state, play: 7200, voyage: { ships: { 2: { x: 300.5, z: 300.5, heading: 0.8 } } } }, NOW);
  const runs = [];
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i]) continue;
    let j = i;
    while (j < seen.length && seen[j]) j++;
    runs.push([i, j - i]);
    i = j;
  }
  const out = path.join(ROOT, 'src/world/big/fixtures/shape4-save.json');
  fs.writeFileSync(out, JSON.stringify({ ...rec, seen: { runs } }));
  console.log(`wrote ${out}: ${rec.blocks.length} pieces, baseSeq ${baseSeq}, nextSeq ${seq}, ${runs.length} seen runs, tree light at ${tree.x},${tree.z}`);
} finally {
  await server.close();
}
