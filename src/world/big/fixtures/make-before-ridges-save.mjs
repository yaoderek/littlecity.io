/* global console, structuredClone, URLSearchParams */
// Makes before-ridges.json.gz: a real Empire record on landing 7 (seed 7) as lights/main wrote it before the mountains
// had ridges (World 17), and what that code opened it as (`opened`: a hash of every part). ../save-before-ridges.test.ts
// holds today's code to that. Run once, on the code before that change (6adfb196c):
//
//   node src/world/big/fixtures/make-before-ridges-save.mjs
//
// It holds: her town of 40 pieces round home's fire; a town of 24 high on Greycrown (the ground 9 levels or more) and 16
// at its foot by the sea; 12 on Strand Fell; ground she cut and raised on both, some of it built on; two ships lying off
// the mountains; what she had seen round them all.
import { createHash } from 'node:crypto';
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
const sha = (x) => createHash('sha1').update(x).digest('hex');
try {
  await server.ssrLoadModule('/src/life/lights/towns/grow.ts');
  const load = (p) => server.ssrLoadModule(p);
  const { key, keyX, keyZ, setMapSize } = await load('/src/core/grid.ts');
  const ew = await load('/src/world/big/empire-world.ts');
  const save = await load('/src/world/big/save.ts');
  const relay = await load('/src/world/big/relay.ts');
  const st = await load('/src/empire/lights/shared/state.ts');
  const lights = await load('/src/app/lights.ts');
  if (ew.LANDING !== 7) throw new Error('run this on the code before the ridges (landing 7)');
  const SEED = 7, NOW = Date.UTC(2026, 11, 23, 12);
  const g = ew.generateEmpireWorld(SEED, { landing: 7 });
  if ((g.plan.places ?? []).length < 20) throw new Error('the places are not laid: their recipes did not load');
  const size = g.plan.size, h = g.terrain.height.slice(), m = g.terrain.material.slice();
  const blocks = new Map(g.world.blocks);
  const baseSeq = g.world.nextSeq;
  let seq = baseSeq;
  const used = new Set([...blocks.keys()].map((c) => keyX(c) + keyZ(c) * size));
  const near = (cx, cz, r, ok) => {
    const out = [];
    for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) {
      const i = x + z * size;
      if (h[i] > 0 && m[i] !== 0 && m[i] !== 4 && !used.has(i) && ok(h[i])) out.push([x, z, Math.hypot(x - cx, z - cz)]);
    }
    return out.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  };
  const kinds = ['auto', 'auto', 'house', 'auto', 'tree', 'auto', 'wall'];
  const town = (cx, cz, r, want, ok, what) => {
    const at = near(cx, cz, r, ok).slice(0, want);
    if (at.length !== want) throw new Error(`only ${at.length} pieces at ${what}`);
    at.forEach(([x, z], n) => {
      blocks.set(key(x, h[x + z * size], z), { kind: kinds[n % kinds.length], color: n % 8, rot: n % 4, seq: seq++ });
      used.add(x + z * size);
    });
    return at;
  };
  const fire = g.plan.landing.fire;
  // Ground she shaped: a shelf cut into the summit (built on below), a bank raised by the shore.
  const land = [];
  const shape = (cx, cz, r, ok, n, to) => near(cx, cz, r, ok).slice(0, n).forEach(([x, z]) => {
    const i = x + z * size;
    h[i] = to(h[i]);
    land.push([i, h[i]]);
  });
  shape(606, 74, 14, (y) => y >= 12, 6, (y) => y - 2);
  shape(630, 110, 24, (y) => y >= 1 && y <= 2, 6, (y) => y + 2);
  shape(694, 322, 14, (y) => y >= 8, 5, (y) => y + 1);
  town(fire.x + 4, fire.z + 4, 18, 40, () => true, 'home');
  const high = town(606, 74, 20, 24, (y) => y >= 9, 'Greycrown');
  const foot = town(630, 110, 30, 16, (y) => y <= 4, 'the foot of Greycrown');
  town(694, 322, 20, 12, (y) => y >= 7, 'Strand Fell');
  /** Open water, five columns clear all round, nearest a point. */
  const water = (cx, cz) => {
    for (let r = 0; r < 60; r++) for (let q = 0; q < 24; q++) {
      const x = Math.round(cx + Math.cos(q) * r), z = Math.round(cz + Math.sin(q) * r);
      let ok = true;
      for (let dz = -5; dz <= 5 && ok; dz++) for (let dx = -5; dx <= 5 && ok; dx++) if (h[x + dx + (z + dz) * size] !== 0) ok = false;
      if (ok) return { x: x + 0.5, z: z + 0.5, heading: 40 };
    }
    throw new Error('no open water');
  };
  const cog = water(640, 120), skiff = water(690, 350);
  const lit = g.plan.lighthouses.find((l) => l.id === 'wonder-upside-down');
  const state = st.newState(SEED, NOW);
  Object.assign(state, {
    gold: 9876, chapter: 5, played: 7200, baseSeq, boatRepaired: true, launchedEver: true,
    seen: ['beacon', lit.id],
    relit: [{ id: lit.id, x: lit.x, z: lit.z }],
    fire: { level: 2, x: fire.x, z: fire.z },
    ships: [
      { id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'home', route: null },
      { id: 2, kind: 'skiff', state: 'idle', startedAt: 0, yard: 'home', route: null },
    ],
    nextShip: 3,
  });
  const world = { ...g.world, nextSeq: seq, blocks, terrainEdits: new Map(land) };
  const seen = new Uint8Array(size * size);
  for (const [cx, cz, r] of [[fire.x, fire.z, 70], [606, 90, 70], [694, 330, 45]])
    for (let z = Math.max(0, cz - r); z < cz + r; z++) for (let x = cx - r; x < cx + r; x++) if (Math.hypot(x - cx, z - cz) < r) seen[x + z * size] = 1;
  const full = { landing: 7, outer: relay.outerHash(), empire: state, play: 7200, voyage: { ships: { 1: cog, 2: skiff } } };
  const rec = save.toRecord('main', world, size, seen, full, NOW, relay.groundOf(world, state, { ...g.terrain, height: h, material: m }, size));
  // As the player opens it on this code.
  setMapSize(48);
  const rows = new Map([['main', structuredClone(rec)]]);
  const shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
  const b = await lights.bootLights(new URLSearchParams('empire=1'), NOW + 1000, async () => shelf);
  if (b.fresh || b.say.length) throw new Error('not opened as it was saved');
  const opened = {
    height: sha(b.terrain.height), material: sha(b.terrain.material), shelf: sha(b.terrain.shelf),
    blocks: sha(JSON.stringify([...b.world.blocks])), floors: sha(JSON.stringify([...b.world.floors])), edges: sha(JSON.stringify([...b.world.edges])),
    land: sha(JSON.stringify([...b.world.terrainEdits])), seen: sha(b.seen), state: sha(JSON.stringify(b.state)), plan: sha(JSON.stringify(b.plan)),
  };
  const runs = [];
  for (let i = 0; i < seen.length; i++) {
    if (!seen[i]) continue;
    let j = i;
    while (j < seen.length && seen[j]) j++;
    runs.push([i, j - i]);
    i = j;
  }
  const file = path.join(ROOT, 'src/world/big/fixtures/before-ridges.json.gz');
  fs.writeFileSync(file, gzipSync(JSON.stringify({ rec: { ...rec, seen: { runs } }, opened }), { level: 9 }));
  console.log(`wrote ${file}: ${rec.blocks.length} pieces, baseSeq ${baseSeq}, nextSeq ${seq}, ground ${rec.ground?.length}, outer ${full.outer}`);
  console.log(`high ${high.map(([x, z]) => h[x + z * size])}; foot ${foot.map(([x, z]) => h[x + z * size])}; cog ${JSON.stringify(cog)} skiff ${JSON.stringify(skiff)}`, opened);
} finally {
  await server.close();
}
