// (World 07) The regions' places on the wide chart, on seeds 1 to 12 (their turns and mirrors are seeded): where
// they lie, how big they are, and that they are stamped whole (WORLD-PLAN §2 and §6; ./region.ts).
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyZ, setMapSize } from '@/core/grid';
import { BLOCK, CHART_SIZE, SLOTS } from '../chart';
import { generateEmpireWorld, LANDING, type EmpireWorld } from '../empire-world';
import { placeOf, poseOf, turnXZ } from '../places';
import { REGIONS } from './index';
import { LOOKOUT } from '../towers';
import { sized } from '../../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

// (Platform 32) In the gate a few seeds, 7 and 12 among them; every seed in the full run.
const seeds = sized([1, 7, 12], Array.from({ length: 12 }, (_, i) => i + 1));
const made = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!made.has(seed)) made.set(seed, generateEmpireWorld(seed, { landing: LANDING }));
  return made.get(seed)!;
};
type Box = readonly [number, number, number, number];
/** The gap between two boxes (x0 ≤ x < x1), along whichever axis it is widest. */
const gap = (a: Box, b: Box): number => Math.max(0, a[0] - b[2] + 1, b[0] - a[2] + 1, a[1] - b[3] + 1, b[1] - a[3] + 1);
/** How far a column lies from the nearest block line. */
const fromLine = (v: number): number => Math.min(v % BLOCK, BLOCK - 1 - (v % BLOCK));

describe('the regions’ places', () => {
  test('every place in a table has a recipe, and each id is one place', () => {
    expect(REGIONS.map((r) => r.id)).toContain('greenwood');
    expect(REGIONS.map((r) => r.id)).toContain('red-sails-waters');
    for (const r of REGIONS) {
      expect(new Set(r.places.map((p) => p.id)).size, r.id).toBe(r.places.length);
      expect(r.places.filter((p) => p.signature).length, r.id).toBeLessThanOrEqual(1);
      for (const p of r.places) expect(placeOf(p.kind, p.variant), `${r.id}.${p.id}`).not.toBeNull();
    }
    const kinds = new Set(REGIONS.flatMap((r) => r.places.map((p) => p.kind)));
    for (const k of ['fishing-village', 'trading-post', 'lone-house', 'wreck', 'small-island', 'ruin', 'shrine', 'watchtower', 'outpost', 'raider-camp']) expect(kinds).toContain(k);
  });

  test('places at least 40 apart middle to middle and 10 edge to edge', () => {
    for (const r of REGIONS) {
      for (const [i, a] of r.places.entries()) {
        for (const b of r.places.slice(i + 1)) {
          expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id}–${b.id}`).toBeGreaterThanOrEqual(40);
          const A = placeOf(a.kind, a.variant)!.across, B = placeOf(b.kind, b.variant)!.across;
          const ba: Box = [a.x - Math.floor(A / 2), a.z - Math.floor(A / 2), a.x - Math.floor(A / 2) + A, a.z - Math.floor(A / 2) + A];
          const bb: Box = [b.x - Math.floor(B / 2), b.z - Math.floor(B / 2), b.x - Math.floor(B / 2) + B, b.z - Math.floor(B / 2) + B];
          expect(gap(ba, bb), `${a.id}–${b.id}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  });

  test.each(seeds)('seed %i: laid whole, clear of block lines and wonders, small', (seed) => {
    const { plan, world, terrain } = worldOf(seed);
    // (World 11: the lookout towers are places of the chart too, laid on their own: src/life/lights/fighting/towers.)
    const places = (plan.places ?? []).filter((p) => p.kind !== LOOKOUT);
    expect(places.length).toBe(REGIONS.reduce((n, r) => n + r.places.length, 0));
    const perRegion = new Map<string, number>();
    for (const p of places) {
      const rp = REGIONS.find((r) => r.id === p.region)!.places.find((q) => q.id === p.id)!;
      const made = placeOf(p.kind, p.variant)!;
      const A = made.across, [x0, z0] = p.box;
      const { turn, mirror } = poseOf(rp, seed);
      // Its land, where its recipe says, at least 12 from a block line.
      for (let z = 0; z < A; z++) {
        for (let x = 0; x < A; x++) {
          const h = made.height[x + z * A]!;
          if (!h) continue;
          const [a, b] = turnXZ(x, z, A, turn, mirror);
          const cx = a + x0, cz = b + z0;
          expect(terrain.height[cx + cz * CHART_SIZE], `${p.id} ${cx},${cz}`).toBe(h);
          expect(Math.min(fromLine(cx), fromLine(cz)), `${p.id} land ${cx},${cz}`).toBeGreaterThanOrEqual(12);
        }
      }
      // Its pieces, in the world, at least 12 from a block line.
      expect(p.cells.length, p.id).toBe(made.blocks.length);
      for (const c of p.cells) {
        expect(world.blocks.has(c), p.id).toBe(true);
        expect(Math.min(fromLine(keyX(c)), fromLine(keyZ(c))), `${p.id} piece`).toBeGreaterThanOrEqual(12);
      }
      // Nothing within 24 of a wonder's box; (World 08) but a guarded wonder's outposts, which may stand in its ring
      // (clear of its box by 6).
      for (const w of plan.wonders ?? []) {
        const ring = p.kind === 'outpost' && !!SLOTS.find((s) => s.id === w.id)?.guarded && p.region === REGIONS.find((r) => r.wonder === w.id)?.id;
        expect(gap(p.box, w.box), `${p.id}–${w.id}`).toBeGreaterThanOrEqual(ring ? 6 : 24);
      }
      // None on a road light or a bell buoy. (No region has any yet: World 06's step 6 is not built, so these lists
      // are empty and this is a check kept for when they come.)
      for (const r of REGIONS) {
        for (const l of [...r.roads, ...r.buoys]) expect(l.x >= p.box[0] - 10 && l.x < p.box[2] + 10 && l.z >= p.box[1] - 10 && l.z < p.box[3] + 10, `${p.id} on a light`).toBe(false);
      }
      // Every structure under 150 cells (the whole place is), but the signature place's.
      if (!p.signature) expect(p.cells.length, p.id).toBeLessThan(150);
      perRegion.set(p.region, (perRegion.get(p.region) ?? 0) + p.cells.length);
      // Its marks on its own land or the water beside it.
      for (const m of p.marks) expect(m.x >= p.box[0] && m.x < p.box[2] && m.z >= p.box[1] && m.z < p.box[3], `${p.id} ${m.kind}`).toBe(true);
    }
    for (const [r, n] of perRegion) expect(n, r).toBeLessThanOrEqual(3000);
    // The signature place: up to 40 across and 800 pieces.
    for (const p of places.filter((q) => q.signature)) {
      expect(p.box[2] - p.box[0]).toBeLessThanOrEqual(40);
      expect(p.cells.length).toBeLessThanOrEqual(800);
    }
  }, 60_000);
});
