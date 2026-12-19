// Chapter 3's finds in the world (design 4, 5, 8; CONTRACTS Stage 2), on 20 seeds: where a player sailing
// the coast comes upon them, none inside the home light, the beacon within a skiff's reach.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { FIRE_REACH, LAND_SIGHT, BOAT_SIGHT } from '@/empire/light';
import { ruinStage } from '@/world/damage';
import { EMPIRE_SIZE, generateEmpireWorld, MARGIN_HOME, type EmpireWorld } from './empire-world';
import { FIND_REACH, SEAWAY_CLEAR, SKIFF_BAND, distanceToLand, distanceToWater } from './finds';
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
const at = (x: number, z: number): number => x + z * n;

/** The share of the way across, as the generator has it. */
const shareIn = (w: EmpireWorld) => {
  const home = w.plan.lands[w.plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(w.plan.capital.x - home.x, w.plan.capital.z - home.z);
  return (x: number, z: number): number => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
};

describe('chapter 3’s finds', () => {
  test.each(seeds)('seed %i: each find where a boat sailing the coast comes upon it', (seed) => {
    const w = worldOf(seed);
    const { plan, terrain, world } = w;
    const finds = plan.finds.filter(ofChapter3);
    const of = (k: string) => finds.filter((f) => f.kind === k);
    const fire = plan.landing.fire;
    const share = shareIn(w);
    // What there is.
    expect(of('beacon').length).toBe(1);
    expect(of('wreck').filter((f) => f.id.startsWith('wreck-')).length).toBe(2);
    expect(of('ruin').filter((f) => f.id.startsWith('ruin-')).length).toBeGreaterThanOrEqual(1);
    expect(of('shoal').length).toBeGreaterThanOrEqual(1);
    expect(of('fragment').length).toBe(1);
    expect(of('timber').length).toBe(1);
    expect(finds.find((f) => f.id === 'hut')?.kind).toBe('ruin');
    expect(new Set(finds.map((f) => f.id)).size).toBe(finds.length);
    // None inside the home light; nothing out at sea seen from the start (found by sailing).
    for (const f of finds) {
      const d = Math.hypot(f.x - fire.x, f.z - fire.z);
      expect(d, f.id).toBeGreaterThan(FIRE_REACH);
      if (f.landmass !== plan.landing.land || f.kind === 'wreck' || f.kind === 'shoal' || f.kind === 'fragment') expect(d, f.id).toBeGreaterThan(FIRE_REACH + LAND_SIGHT);
    }
    // In the water or on land as their kind says; the first two bands' margin from the edges.
    for (const f of finds) {
      const wet = terrain.height[at(f.x, f.z)] === 0;
      expect(wet, f.id).toBe(f.kind === 'wreck' || f.kind === 'shoal' || f.kind === 'fragment');
      expect(Math.min(f.x, f.z, n - 1 - f.x, n - 1 - f.z), f.id).toBeGreaterThanOrEqual(MARGIN_HOME);
    }
    // The beacon: on the landmass nearest home (other than home), a headland inside the skiff's band.
    const beacon = of('beacon')[0]!;
    const home = plan.lands[plan.landing.land]!;
    const near = plan.near.filter(([a, b]) => a === home.id || b === home.id).map(([a, b, g]) => [a === home.id ? b : a, g] as const).filter(([l]) => plan.lands[l]!.band === 'wilds' && !plan.lands[l]!.islet);
    const nearest = near.length ? near.reduce((p, q) => (q[1] < p[1] ? q : p))[0] : null;
    expect(plan.lands[beacon.landmass]!.band).toBe('wilds');
    // The nearest wild landmass by water (or one as near).
    if (nearest !== null) expect(near.find(([l]) => l === beacon.landmass)?.[1], 'beacon on the nearest').toBe(near.find(([l]) => l === nearest)![1]);
    expect(share(beacon.x, beacon.z)).toBeLessThan(SKIFF_BAND);
    let wet = 0, all = 0;
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dz) <= 4.2) {
      all++;
      if (terrain.height[at(beacon.x + dx, beacon.z + dz)] === 0) wet++;
    }
    expect(wet / all, 'a headland: water on most sides').toBeGreaterThanOrEqual(0.3);
    // The seaway: open water from the cove's mouth to within reach of the beacon, inside the band.
    const dl = distanceToLand(terrain.height, n);
    const way = plan.seaway;
    expect(way.length).toBeGreaterThan(5);
    for (const p of way) {
      expect(terrain.height[at(p.x, p.z)]).toBe(0);
      expect(dl[at(p.x, p.z)]).toBeGreaterThanOrEqual(SEAWAY_CLEAR - 1);
      expect(share(p.x, p.z)).toBeLessThan(SKIFF_BAND);
    }
    const end = way[way.length - 1]!;
    expect(Math.hypot(end.x - beacon.x, end.z - beacon.z)).toBeLessThanOrEqual(FIND_REACH);
    expect(Math.hypot(way[0]!.x - plan.landing.cove.x, way[0]!.z - plan.landing.cove.z)).toBeLessThan(30);
    // Every find out at sea or on the way is in sight of the seaway (the boat sees 14), and reachable.
    const nearWay = (x: number, z: number): number => Math.min(...way.map((p) => Math.hypot(p.x - x, p.z - z)));
    for (const f of finds) {
      if (f.id === 'hut' || f.id === 'timber' || f.id.startsWith('islet-') || f.id.startsWith('ruin-')) continue;
      expect(nearWay(f.x, f.z), f.id).toBeLessThanOrEqual(BOAT_SIGHT - 2);
    }
    // Ruins: real blocks at damage stage 3 on a wild landmass, near enough its shore to be seen from the sea.
    for (const r of of('ruin')) {
      expect(r.cells?.length, r.id).toBeGreaterThan(0);
      for (const c of r.cells ?? []) {
        expect(ruinStage(world.blocks.get(c)?.ruin), r.id).toBeGreaterThanOrEqual(r.id === 'hut' || world.blocks.get(c)?.kind !== 'pillar' ? 3 : 2);
        if (r.id !== 'hut') expect(['marble', 'pillar']).toContain(world.blocks.get(c)?.kind);
        expect(keyY(c)).toBeGreaterThanOrEqual(terrain.height[at(keyX(c), keyZ(c))]!);
      }
      if (r.id === 'hut') continue;
      expect(plan.lands[r.landmass]!.band).toBe('wilds');
      expect(distanceToWater(terrain.height, n)[at(r.x, r.z)]).toBeLessThanOrEqual(BOAT_SIGHT - 6);
    }
    // Wrecks on reefs: rock in the sea beside them.
    for (const wk of of('wreck').filter((f) => f.id.startsWith('wreck-'))) {
      expect(wk.reef!.length).toBeGreaterThanOrEqual(2);
      for (const q of wk.reef!) expect(terrain.height[at(q.x, q.z)]).toBe(1);
      expect(Math.min(...wk.reef!.map((q) => Math.hypot(q.x - wk.x, q.z - wk.z)))).toBeLessThanOrEqual(2);
    }
    // The fragment shows a far shape: the first survivor town's island (Towns, Stage 3: within a skiff's reach).
    const frag = of('fragment')[0]!;
    expect(frag.shows).toBeDefined();
    expect(frag.shows!.landmass).toBe(plan.towns[0]!.landmass);
    expect(share(frag.shows!.x, frag.shows!.z)).toBeGreaterThan(0.2);
  });
});
