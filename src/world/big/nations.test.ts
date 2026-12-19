// The Red Sails in the world (design 5, 11.2; CONTRACTS Stage 5a), on 20 seeds: their fort on a headland of their
// band, a landing beach with a walking way up to the gate, a harbour with piers and berths, a cog's way home from
// it, two or three outposts; never on a town's island or a find; nothing made before them moved.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { EMPIRE_SIZE, generateEmpireWorld, type EmpireWorld } from './empire-world';
import { FORT_RADIUS, FORT_SHARE, nationAt } from './nations';
import { TOWN_REACH, traderWay } from './towns';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

/** The chain's lighthouses appended to the finds (./lighthouses.ts; their own test holds them). */
const ofChapter3 = (f: { id: string }): boolean => !/^beacon-\d+$|^great$/.test(f.id);

// (Platform 32) In the gate a few seeds, 7 and 12 among them; every seed in the full run.
const seeds = sized([1, 2, 7, 12], Array.from({ length: 20 }, (_, i) => i + 1));
const made = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!made.has(seed)) made.set(seed, generateEmpireWorld(seed));
  return made.get(seed)!;
};
const n = EMPIRE_SIZE;

const shareIn = (w: EmpireWorld) => {
  const home = w.plan.lands[w.plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(w.plan.capital.x - home.x, w.plan.capital.z - home.z);
  return (x: number, z: number): number => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
};

describe('the Red Sails', () => {
  test.each(seeds)('seed %i: their fort on a headland of their band, its yard level, nobody else’s', (seed) => {
    const w = worldOf(seed);
    const { plan, terrain } = w;
    const H = (x: number, z: number): number => terrain.height[x + z * n]!;
    expect(plan.nations.map((x) => x.id)).toEqual(['red-sails']);
    const rs = plan.nations[0]!;
    const s = shareIn(w)(rs.x, rs.z);
    expect(s).toBeGreaterThanOrEqual(FORT_SHARE[0]);
    expect(s).toBeLessThanOrEqual(FORT_SHARE[1]);
    // The one fort of the band, on its landmass.
    const forts = plan.lands.flatMap((l) => l.holds.filter((h) => h.kind === 'fort' && h.nation === 'red-sails').map(() => l.id));
    expect(forts).toEqual([rs.landmass]);
    // The yard: land at one terrace, the ring and everything inside it.
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      if (Math.hypot(dx, dz) > FORT_RADIUS + 0.5) continue;
      expect(H(rs.x + dx, rs.z + dz), `yard ${dx},${dz}`).toBe(rs.level);
    }
    // A headland: open water within a few columns of its ring.
    let wet = 0;
    for (let a = 0; a < 32; a++) for (let r = FORT_RADIUS + 1; r <= FORT_RADIUS + 7; r++) if (H(Math.floor(rs.x + 0.5 + Math.cos(a / 5) * r), Math.floor(rs.z + 0.5 + Math.sin(a / 5) * r)) === 0) wet++;
    expect(wet).toBeGreaterThan(0);
    // Not a town's island, far from any town; no find on its land or near it.
    for (const t of plan.towns) {
      expect(rs.landmass).not.toBe(t.landmass);
      expect(Math.hypot(t.x - rs.x, t.z - rs.z)).toBeGreaterThan(TOWN_REACH + 20);
      for (const o of rs.outposts) expect(o.landmass).not.toBe(t.landmass);
    }
    for (const f of plan.finds) {
      expect(Math.hypot(f.x - rs.x, f.z - rs.z), f.id).toBeGreaterThan(FORT_RADIUS + 10);
      if (f.kind !== 'wreck' && f.kind !== 'shoal') expect(f.landmass).not.toBe(rs.landmass);
    }
    // Their waters hold the fort and the outposts.
    expect(nationAt(plan.nations, rs.x, rs.z)).toBe(0);
    for (const o of rs.outposts) expect(nationAt(plan.nations, o.x, o.z)).toBe(0);
  });

  test.each(seeds)('seed %i: a beach to land on, a walking way up to the gate', (seed) => {
    const { plan, terrain } = worldOf(seed);
    const H = (x: number, z: number): number => terrain.height[x + z * n]!;
    const rs = plan.nations[0]!;
    expect(H(rs.beach.x, rs.beach.z)).toBe(1);
    expect(H(rs.landing.x, rs.landing.z)).toBe(0);
    expect(Math.abs(rs.landing.x - rs.beach.x) + Math.abs(rs.landing.z - rs.beach.z)).toBe(1);
    // The gate on the ring.
    expect(Math.hypot(rs.gate.x - rs.x - 0.5, rs.gate.z - rs.z - 0.5)).toBeCloseTo(FORT_RADIUS, 5);
    const way = rs.way;
    expect(way[0]).toEqual(rs.beach);
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1]!, b = way[i]!;
      expect(Math.abs(a.x - b.x) + Math.abs(a.z - b.z)).toBe(1);
      expect(H(b.x, b.z)).toBeGreaterThan(0);
      expect(Math.abs(H(a.x, a.z) - H(b.x, b.z))).toBeLessThanOrEqual(1);
    }
    const last = way[way.length - 1]!;
    expect(Math.hypot(last.x + 0.5 - rs.gate.x, last.z + 0.5 - rs.gate.z)).toBeLessThan(2.2);
    expect(Math.abs(H(last.x, last.z) - rs.level)).toBeLessThanOrEqual(1);
  });

  test.each(seeds)('seed %i: a harbour of piers and berths, and a cog’s way home from it', (seed) => {
    const { plan, terrain, world } = worldOf(seed);
    const H = (x: number, z: number): number => terrain.height[x + z * n]!;
    const rs = plan.nations[0]!;
    expect(rs.piers.length).toBeGreaterThanOrEqual(1);
    for (const p of rs.piers) for (let i = 0; i < p.n; i++) expect(H(p.x + p.dx * i, p.z + p.dz * i)).toBe(0);
    // Their land end on their land.
    for (const p of rs.piers) expect(H(p.x - p.dx, p.z - p.dz)).toBeGreaterThan(0);
    // Five berths at least, each a longship's length of open water.
    expect(rs.berths.length).toBeGreaterThanOrEqual(5);
    for (const b of rs.berths) {
      for (let t = -2.7; t <= 2.75; t += 0.5) {
        const x = Math.floor(b.x + Math.sin(b.yaw) * t), z = Math.floor(b.z + Math.cos(b.yaw) * t);
        expect(H(x, z), `berth at ${b.x},${b.z}`).toBe(0);
      }
    }
    for (const h of rs.hauls) expect(H(Math.floor(h.x + Math.sin(h.yaw) * 1.4), Math.floor(h.z + Math.cos(h.yaw) * 1.4))).toBe(1);
    const atSea = new Set<number>();
    for (const c of world.blocks.keys()) if (keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * n);
    const start = plan.seaway[0]!;
    expect(traderWay(terrain.height, n, atSea, rs.mouth.x + rs.mouth.z * n, start.x + start.z * n)).not.toBeNull();
  });

  test.each(seeds)('seed %i: two or three outposts with watchfires; the fort’s buildings on its ground; nothing of theirs a block', (seed) => {
    const { plan, terrain } = worldOf(seed);
    const H = (x: number, z: number): number => terrain.height[Math.floor(x) + Math.floor(z) * n]!;
    const rs = plan.nations[0]!;
    expect(rs.outposts.length).toBeGreaterThanOrEqual(2);
    expect(rs.outposts.length).toBeLessThanOrEqual(3);
    for (const o of rs.outposts) {
      expect(H(o.x, o.z)).toBeGreaterThan(0);
      expect(Math.hypot(o.x - rs.x, o.z - rs.z)).toBeGreaterThan(FORT_RADIUS + 5);
    }
    // The watchtower, the longhouse and the yard's huts inside the ring on the yard; the harbour's on land.
    const cx = rs.x + 0.5, cz = rs.z + 0.5;
    for (const p of [rs.tower, rs.longhouse, ...rs.huts.slice(0, 2)]) {
      expect(Math.hypot(p.x - cx, p.z - cz)).toBeLessThan(FORT_RADIUS - 1);
      expect(H(p.x, p.z)).toBe(rs.level);
    }
    for (const h of rs.huts.slice(2)) expect(H(h.x, h.z)).toBeGreaterThan(0);
    // The beacon's middle is clear of them.
    for (const p of [rs.tower, ...rs.huts]) expect(Math.hypot(p.x - cx, p.z - cz)).toBeGreaterThan(1.5);
    expect(Math.hypot(rs.longhouse.x - cx, rs.longhouse.z - cz)).toBeGreaterThan(2);
  });

  test.each(sized([7, 11], [3, 7, 11, 14, 19]))('seed %i: nothing made before them moved (the landing, the towns, the finds, their pieces)', (seed) => {
    const w = worldOf(seed);
    const without = generateEmpireWorld(seed, { nations: false });
    expect(w.plan.landing).toEqual(without.plan.landing);
    expect(w.plan.towns).toEqual(without.plan.towns);
    expect(w.plan.finds.filter(ofChapter3)).toEqual(without.plan.finds.filter(ofChapter3));
    expect(w.plan.seaway).toEqual(without.plan.seaway);
    // The same pieces: theirs are drawn, never blocks.
    expect(w.world.blocks.size).toBe(without.world.blocks.size);
    for (const [c, b] of without.world.blocks) expect(w.world.blocks.get(c)).toEqual(b);
    // The home landmass's ground is as it was.
    const home = w.plan.lands[w.plan.landing.land]!;
    const [x0, z0, x1, z1] = home.box;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) expect(w.terrain.height[x + z * n]).toBe(without.terrain.height[x + z * n]);
  });
});
