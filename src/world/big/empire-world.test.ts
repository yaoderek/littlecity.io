// The world of the design (section 5): the bands' promises, the margins and the landing's shape, on 20
// seeds.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { FIRE_REACH, maskOf, SMALL_REACH, TETHER, type Light } from '@/empire/light';
import { ruinStage } from '@/world/damage';
import { inNear, NEAR_AT, NEAR_SIZE, nearOf } from './chart';
import { BANDS, bandOf, EMPIRE_SIZE, generateEmpireWorld, generateEmpireWorldSoon, MARGIN_CAPITAL, MARGIN_HOME, MARGIN_LAND, SHAPED_FOR, type Band, type EmpireWorld } from './empire-world';
import { sized } from '../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

// (Platform 32) In the gate a few seeds, 7 and 12 among them; every seed in the full run.
const seeds = sized([1, 2, 7, 12], Array.from({ length: 20 }, (_, i) => i + 1));
const made = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!made.has(seed)) made.set(seed, generateEmpireWorld(seed));
  return made.get(seed)!;
};
const n = EMPIRE_SIZE;
const at = (x: number, z: number): number => x + z * n;
const fireOf = (w: EmpireWorld): Light => ({ id: 'fire', x: w.plan.landing.fire.x, z: w.plan.landing.fire.z, great: true, reach: FIRE_REACH });
/** Columns of the home landmass (its land after the cove and stream were cut): the land joined to the fire's column. */
const homeCols = (w: EmpireWorld): number[] => {
  const h = w.terrain.height;
  const start = at(w.plan.landing.fire.x, w.plan.landing.fire.z);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const c = stack.pop()!;
    for (const m of [c - 1, c + 1, c - n, c + n]) {
      if (h[m]! === 0 || seen.has(m)) continue;
      seen.add(m);
      stack.push(m);
    }
  }
  return [...seen];
};
const edgeDistance = (x: number, z: number): number => Math.min(x, z, n - 1 - x, n - 1 - z);

describe('the empire world', () => {
  test('the light numbers it is shaped for are the light’s own', () => {
    expect(SHAPED_FOR).toEqual({ fireReach: FIRE_REACH, tether: TETHER, smallReach: SMALL_REACH });
  });

  test.each(seeds)('seed %i keeps the bands’ promises', (seed) => {
    const { world, terrain, plan } = worldOf(seed);
    expect(plan.size).toBe(n);
    expect(terrain.height.length).toBe(n * n);
    const lands = plan.lands;
    // Every landmass is in the band its distance puts it in.
    for (const l of lands) expect(l.band).toBe(bandOf(l.share));
    // The landing: the first band, with its fire on dry grass, a cove and a stream of water, and woods.
    const landing = lands[plan.landing.land]!;
    expect(landing.band).toBe('landing');
    expect(terrain.height[at(plan.landing.fire.x, plan.landing.fire.z)]).toBeGreaterThan(0);
    expect(terrain.material[at(plan.landing.fire.x, plan.landing.fire.z)]).toBe(MAT.grass);
    expect(terrain.height[at(plan.landing.cove.x, plan.landing.cove.z)]).toBe(0);
    expect(plan.landing.stream.length).toBeGreaterThanOrEqual(6);
    for (const c of plan.landing.stream) expect(terrain.height[c]).toBe(0);
    expect(world.blocks.size).toBeGreaterThanOrEqual(30);
    // (Nations, Stage 5a: the Red Sails' fort and harbour are pieces of theirs, sound, as a town's are.)
    // (World 01: and the chart's wonders, whole and new, in their slots beyond the seeded world.)
    const inTown = (c: number): boolean => plan.towns.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 13) || plan.nations.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 22) || plan.wonders.some((w) => keyX(c) >= w.box[0] && keyX(c) < w.box[2] && keyZ(c) >= w.box[1] && keyZ(c) < w.box[3]);
    for (const [c, b] of world.blocks) {
      // Trees, the old empire's ruins (damage stage 3) and the survivor towns (Stage 3, ./towns.test.ts).
      if (b.kind !== 'tree' && !inTown(c)) expect(ruinStage(b.ruin), b.kind).toBeGreaterThanOrEqual(2);
      if (!inTown(c)) expect(terrain.height[at(keyX(c), keyZ(c))]).toBeGreaterThan(0);
    }
    // The capital toward the far corner, with the Great Lighthouse.
    const capital = lands[plan.capital.land]!;
    expect(capital.band).toBe('capital');
    // (World 01: the far corner of the seeded world, the chart's near sea.)
    expect(plan.capital.x).toBeGreaterThan(NEAR_SIZE / 2);
    expect(plan.capital.z).toBeGreaterThan(NEAR_SIZE / 2);
    expect(capital.holds.some((h) => h.kind === 'great-lighthouse')).toBe(true);
    // Every band between has land, and holds what the design says.
    const of = (b: Band) => lands.filter((l) => l.band === b && !l.islet);
    for (const { band } of BANDS) expect(of(band).length, band).toBeGreaterThanOrEqual(1);
    const kinds = (b: Band) => new Set(lands.filter((l) => l.band === b).flatMap((l) => l.holds.map((h) => h.kind)));
    for (const k of ['ruins', 'dead-beacon'] as const) expect(kinds('wilds').has(k), `${k} in ${[...kinds('wilds')].join(',')} on ${lands.filter((l) => l.band === 'wilds').length}`).toBe(true);
    expect(plan.finds.filter((f) => f.kind === 'wreck').length).toBeGreaterThanOrEqual(2);
    expect(lands.filter((l) => l.holds.some((h) => h.kind === 'survivor-town' && !h.nation)).length).toBeGreaterThanOrEqual(2);
    // (Nations, Stage 5a: the Red Sails hold one fort, on one landmass of their band's broken coast.)
    expect(lands.filter((l) => l.holds.some((h) => h.kind === 'fort' && h.nation === 'red-sails')).map((l) => l.id)).toEqual([plan.nations[0]!.landmass]);
    expect(of('grey-court').every((l) => l.holds.some((h) => h.kind === 'fort' && h.nation === 'grey-court'))).toBe(true);
    expect(lands.filter((l) => l.islet).length).toBeGreaterThanOrEqual(3);
    // Landmasses near enough to bridge.
    expect(plan.near.length).toBeGreaterThanOrEqual(1);
    for (const [a, b, gap] of plan.near) {
      expect(gap).toBeGreaterThanOrEqual(1);
      expect(gap).toBeLessThanOrEqual(12);
      expect(a).not.toBe(b);
    }
    // Finds in the water are in the water, finds on land on land.
    for (const l of lands) {
      for (const h of l.holds) {
        const wet = terrain.height[at(h.x, h.z)] === 0;
        if (h.kind === 'wreck' || h.kind === 'shoal') expect(wet, `${h.kind} on ${l.id}`).toBe(true);
        if (['fort', 'survivor-town', 'ruins', 'dead-beacon', 'good-timber', 'ruined-hut'].includes(h.kind)) expect(wet, `${h.kind} on ${l.id}`).toBe(false);
      }
    }
  });

  test.each(seeds)('seed %i: the landing is 48 in', (seed) => {
    const { terrain, plan } = worldOf(seed);
    const { fire } = plan.landing;
    expect(edgeDistance(fire.x, fire.z)).toBeGreaterThanOrEqual(MARGIN_HOME);
    // Everything of the first two bands, land and finds, as far in; the capital 40 in.
    for (const l of plan.lands) {
      const m = l.band === 'landing' || l.band === 'wilds' ? MARGIN_HOME : l.band === 'capital' ? MARGIN_CAPITAL : MARGIN_LAND;
      expect(edgeDistance(l.box[0], l.box[1]), `${l.band} ${l.id}`).toBeGreaterThanOrEqual(m);
      expect(edgeDistance(l.box[2] - 1, l.box[3] - 1), `${l.band} ${l.id}`).toBeGreaterThanOrEqual(m);
      for (const h of l.holds) expect(edgeDistance(h.x, h.z), `${h.kind} of ${l.band}`).toBeGreaterThanOrEqual(m);
    }
    // No land at all within 12 of an edge: open sea runs to every edge.
    for (let i = 0; i < n * n; i++) if (terrain.height[i]! > 0) expect(edgeDistance(i % n, Math.floor(i / n))).toBeGreaterThanOrEqual(MARGIN_LAND);
  });

  test.each(seeds)('seed %i: the fire lights only the cove', (seed) => {
    const w = worldOf(seed);
    const { plan } = w;
    const home = plan.lands[plan.landing.land]!;
    // The home landmass is 60 to 80 across (its longer side; a little less for a long narrow one).
    expect(Math.max(home.box[2] - home.box[0], home.box[3] - home.box[1])).toBeGreaterThanOrEqual(58);
    expect(Math.max(home.box[2] - home.box[0], home.box[3] - home.box[1])).toBeLessThanOrEqual(80);
    const land = homeCols(w);
    const mask = maskOf(n, [fireOf(w)], new Uint8Array(n * n));
    const lit = land.filter((c) => mask.clear(c % n, Math.floor(c / n)));
    // The cove's head and a clearing with room for about ten houses, and no more than a sixth of the land.
    expect(mask.clear(plan.landing.cove.x, plan.landing.cove.z)).toBe(true);
    expect(lit.length).toBeGreaterThanOrEqual(120);
    expect(lit.length).toBeLessThanOrEqual(land.length * 0.15);
    // A town can grow from the fire across the whole landmass: every column within a tethered house's light.
    const { fire } = plan.landing;
    for (const c of land) expect(Math.hypot((c % n) - fire.x, Math.floor(c / n) - fire.z)).toBeLessThanOrEqual(TETHER + SMALL_REACH);
    // The first hour's finds lie in the misted part, within the tether.
    const finds = plan.landing.finds;
    expect(finds.map((f) => f.kind).sort()).toEqual(['good-timber', 'ruined-hut']);
    for (const f of finds) {
      expect(home.holds).toContainEqual(f);
      expect(mask.clear(f.x, f.z), f.kind).toBe(false);
      expect(Math.hypot(f.x - fire.x, f.z - fire.z)).toBeLessThanOrEqual(TETHER);
    }
    // Past the far side, the next thing to reach: an island of the wilds near enough to bridge (and so
    // seen in pencil from a house on the far shore: its light, 5, and the land's sight, 8).
    const next = plan.near.filter(([a, b]) => a === home.id || b === home.id).map(([a, b]) => plan.lands[a === home.id ? b : a]!);
    expect(next.some((l) => l.band === 'wilds')).toBe(true);
  });

  test.each(seeds)('seed %i: the first house beyond the cove reveals land, not sea', (seed) => {
    const w = worldOf(seed);
    const { plan, terrain } = w;
    const fire = fireOf(w);
    const mask = maskOf(n, [fire], new Uint8Array(n * n));
    // The house: on lit land at the clearing's inland edge (toward the landmass's middle).
    const inland = Math.atan2(plan.landing.z - fire.z, plan.landing.x - fire.x);
    let house: [number, number] | null = null;
    let best = -Infinity;
    for (const c of homeCols(w)) {
      const x = c % n, z = Math.floor(c / n), d = Math.hypot(x - fire.x, z - fire.z);
      if (!mask.clear(x, z) || d < FIRE_REACH - 1.5) continue;
      const lean = Math.cos(Math.atan2(z - fire.z, x - fire.x) - inland);
      if (lean > best) [best, house] = [lean, [x, z]];
    }
    expect(house).not.toBeNull();
    const before = new Set<number>();
    for (let i = 0; i < n * n; i++) if (terrain.height[i]! > 0 && mask.clear(i % n, Math.floor(i / n))) before.add(i);
    mask.setLights([fire, { id: 'house', x: house![0], z: house![1], great: false, reach: SMALL_REACH }]);
    let land = 0;
    for (let i = 0; i < n * n; i++) if (terrain.height[i]! > 0 && mask.clear(i % n, Math.floor(i / n)) && !before.has(i)) land++;
    expect(land).toBeGreaterThanOrEqual(12);
  });

  test('the same seed makes the same world', () => {
    const a = generateEmpireWorld(9), b = generateEmpireWorld(9);
    expect(Buffer.from(a.terrain.height).equals(Buffer.from(b.terrain.height))).toBe(true);
    expect(Buffer.from(a.terrain.material).equals(Buffer.from(b.terrain.material))).toBe(true);
    expect(JSON.stringify(a.plan)).toBe(JSON.stringify(b.plan));
    expect([...a.world.blocks.keys()]).toEqual([...b.world.blocks.keys()]);
  });
});

// (World 15) A new Empire's near sea is laid in the chart's block (1,1): the same seeded world, every column, piece and
// point of it moved there whole.
describe('the near sea laid in the middle (landing 7)', () => {
  test.each([7, 12])('seed %i: the near sea as made, moved whole to NEAR_AT', async (seed) => {
    // The near sea as it is made, on its own map: what the page keeps between loads.
    let raw: EmpireWorld | null = null;
    const now = await generateEmpireWorldSoon(seed, { landing: 7 }, Promise.resolve(), { get: async () => null, put: (_k, w) => void (raw = structuredClone(w)) });
    const was = raw as unknown as EmpireWorld;
    const N = NEAR_SIZE;
    expect(was.plan.size).toBe(N);
    expect(now.plan.size).toBe(EMPIRE_SIZE);
    // The land, column for column.
    expect(Buffer.from(nearOf(now.terrain.height, NEAR_AT)).equals(Buffer.from(was.terrain.height))).toBe(true);
    expect(Buffer.from(nearOf(now.terrain.material, NEAR_AT)).equals(Buffer.from(was.terrain.material))).toBe(true);
    // Every piece of the near sea, moved, and nothing else in it.
    for (const [c, b] of was.world.blocks) {
      const moved = key(keyX(c) + NEAR_AT.x, keyY(c), keyZ(c) + NEAR_AT.z);
      expect(now.world.blocks.get(moved)?.kind, `${keyX(c)},${keyZ(c)}`).toBe(b.kind);
    }
    expect([...now.world.blocks.keys()].filter((c) => inNear(keyX(c), keyZ(c)))).toHaveLength(was.world.blocks.size);
    expect([...now.world.floors.keys()].filter((c) => inNear(keyX(c), keyZ(c)))).toHaveLength(was.world.floors.size);
    for (const [e, k] of was.world.edges) {
      const c = e >> 1;
      expect(now.world.edges.get(key(keyX(c) + NEAR_AT.x, keyY(c), keyZ(c) + NEAR_AT.z) * 2 + (e & 1))).toBe(k);
    }
    // Every point of its plan inside it, and each the one made moved (the bay's way out a way, unmoved).
    const parts = (w: EmpireWorld): unknown => ({ landing: w.plan.landing, lands: w.plan.lands, towns: w.plan.towns, nations: w.plan.nations, seaway: w.plan.seaway, capital: w.plan.capital });
    const points = (v: unknown, out: [number, number][] = []): [number, number][] => {
      if (Array.isArray(v)) for (const e of v) points(e, out);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.x === 'number' && typeof o.z === 'number') out.push([o.x, o.z]);
        for (const [k, e] of Object.entries(o)) if (!(k === 'out' && 'across' in o)) points(e, out);
      }
      return out;
    };
    const a = points(parts(was)), b = points(parts(now));
    expect(a.length).toBeGreaterThan(100);
    expect(b).toHaveLength(a.length);
    b.forEach(([x, z], i) => {
      expect([x, z]).toEqual([a[i]![0] + NEAR_AT.x, a[i]![1] + NEAR_AT.z]);
      expect(inNear(Math.floor(x), Math.floor(z)), `${x},${z}`).toBe(true);
    });
    for (const l of now.plan.lands) {
      const o = was.plan.lands[l.id]!;
      expect(l.box).toEqual([o.box[0] + NEAR_AT.x, o.box[1] + NEAR_AT.z, o.box[2] + NEAR_AT.x, o.box[3] + NEAR_AT.z]);
    }
    expect(now.plan.near).toEqual(was.plan.near);
    expect(now.plan.landing.bay!.out).toEqual(was.plan.landing.bay!.out);
    for (let i = 0; i < now.plan.landing.stream.length; i++) {
      const s = was.plan.landing.stream[i]!, t = now.plan.landing.stream[i]!;
      expect([t % n, Math.floor(t / n)]).toEqual([(s % N) + NEAR_AT.x, Math.floor(s / N) + NEAR_AT.z]);
    }
    for (const f of now.plan.finds) {
      if (!inNear(f.x, f.z)) continue;
      expect(was.plan.finds.some((o) => o.id === f.id && o.x + NEAR_AT.x === f.x && o.z + NEAR_AT.z === f.z), f.id).toBe(true);
      for (const c of f.cells ?? []) expect(now.world.blocks.has(c), f.id).toBe(true);
    }
    // The chart round it: the Drowned Reach where the near sea was designed, in the first corner.
    let corner = 0;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (now.terrain.height[at(x, z)]) corner++;
    expect(corner).toBeGreaterThan(2000);
  }, 120_000);
});
