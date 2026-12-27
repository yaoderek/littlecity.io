// The boat of chapter 3 on one world (CONTRACTS Stage 2): her state, sailing, seeing, reaching, landing,
// relighting and saving, on the real worlds of seeds 3, 7 and 11 with the Light owner's real field.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { BEACON_REACH, maskOf, FIRE_REACH, type Light } from '@/empire/light';
import { generateEmpireWorld, type EmpireWorld } from '@/world/big/empire-world';
import { FIND_REACH } from '@/world/big/finds';
import { CRAFT, LAMP, LIT_WATER, TAKING } from '@/empire/lights/tuning';
import { directionOf, HELM, HULL, hullFits, hullPoints, stepBoat, steerToward, targetSpeed, turnFrom, type Afloat } from './sailing';
import { depthIn, SOLID_TOL } from './solid';
import { BERTH_REACH, createVoyage, EDGE, EDGE_SOFT, LOOK_STEP, SAIL_SIGHT, sweep, type Voyage, type VoyageHost, type VoyageRules } from './voyage';
import { sized } from '../../../tests/helpers/tier';

// (Platform 32) Seed 7 in the gate; 3, 7 and 11 in the full run.
const SEEDS = sized([7], [3, 7, 11]);

afterAll(() => setMapSize(48));

const worlds = new Map<number, EmpireWorld>();
const worldOf = (seed: number): EmpireWorld => {
  if (!worlds.has(seed)) worlds.set(seed, generateEmpireWorld(seed));
  return worlds.get(seed)!;
};

/** A stand-in for the Rules owner's Empire: the boat, the finds, the lights. */
function fakeRules(repaired = true, gold = 2000): VoyageRules & { told: string[]; relit: string[]; gold: number } {
  const r = {
    chapter: 3,
    gold,
    boat: { repaired, cost: 20 },
    told: [] as string[],
    relit: [] as string[],
    found(id: string) {
      if (r.told.includes(id)) return false;
      r.told.push(id);
      return true;
    },
    relight(id: string): Light | null {
      if (r.relit.includes(id)) return null;
      r.relit.push(id);
      return { id: `beacon:${id}`, x: 0, z: 0, great: true, reach: BEACON_REACH };
    },
    finds: () => ({ seen: r.told, relit: r.relit }),
  };
  return r;
}

function boatIn(seed: number, rules = fakeRules(), saved?: unknown, wreck?: VoyageHost['wreck']): { v: Voyage; w: EmpireWorld; field: ReturnType<typeof maskOf>; rules: typeof rules } {
  const w = worldOf(seed);
  const fire = w.plan.landing.fire;
  const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(w.plan.size ** 2));
  const v = createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules, saved, ...(wreck ? { wreck } : {}) });
  return { v, w, field, rules };
}

const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };
const CALM = { dirX: 1, dirZ: 0, strength: 0 };

/** A helmsman along the seaway to its end: seconds taken (or Infinity), never through anything solid. */
function sailTheWay(v: Voyage, w: EmpireWorld, upTo = 600): number {
  const way = w.plan.seaway;
  const end = way[way.length - 1]!;
  v.takeHelm(true);
  v.throttle = 1;
  let t = 0;
  for (; t < upTo; t += 0.1) {
    const b = v.boat;
    if (Math.hypot(b.x - end.x - 0.5, b.z - end.z - 0.5) < 1.2) return t;
    // Aim at the way a little ahead of where she is.
    let k = 0, bd = Infinity;
    way.forEach((p, i) => {
      const d = Math.hypot(p.x + 0.5 - b.x, p.z + 0.5 - b.z);
      if (d < bd) [bd, k] = [d, i];
    });
    const aim = way[Math.min(way.length - 1, k + 2)]!;
    v.steer = steerToward(b as never, aim.x + 0.5, aim.z + 0.5, v.solid);
    v.step(0.1, WIND);
    expect(hullFits(v.solid, b.x, b.z, b.heading), `t ${t.toFixed(1)}`).toBe(true);
  }
  return Infinity;
}

describe('the boat', () => {
  test('wrecked, she lies still and sees nothing', () => {
    const { v, field } = boatIn(3, fakeRules(false));
    const before = field.version;
    v.takeHelm(true);
    v.throttle = 1;
    for (let i = 0; i < 50; i++) v.step(0.1, WIND);
    expect(v.helm).toBe(false);
    expect(v.boat.speed).toBe(0);
    expect(field.version).toBe(before);
    expect(v.reached).toBeNull();
  });

  test.each(SEEDS)('(Sea 46) seed %i: from the mend on her helm is hers, she sails as she floats, and left alone she never drifts off', (seed) => {
    const rules = fakeRules(false);
    const { v } = boatIn(seed, rules);
    v.step(0.1, WIND);
    rules.boat.repaired = true;
    v.step(0.1, WIND);
    expect(v.launching).toBe(true);
    const at = { x: v.boat.x, z: v.boat.z };
    expect(hullFits(v.solid, at.x, at.z, v.boat.heading)).toBe(true);
    for (let i = 0; i < 100; i++) v.step(0.1, WIND);
    expect([v.launching, v.boat.x, v.boat.z]).toEqual([false, at.x, at.z]);
    // Taken while she still slides: held, and she answers the moment she floats.
    const early = boatIn(seed, fakeRules(false));
    early.v.step(0.1, WIND);
    early.rules.boat.repaired = true;
    early.v.step(0.1, WIND);
    expect(early.v.takeHelm(true)).toBe(true);
    early.v.throttle = 1;
    for (let i = 0; i < 90; i++) early.v.step(0.1, WIND);
    expect(Math.hypot(early.v.boat.x - at.x, early.v.boat.z - at.z)).toBeGreaterThan(2);
    expect(hullFits(early.v.solid, early.v.boat.x, early.v.boat.z, early.v.boat.heading)).toBe(true);
  });

  test.each(SEEDS)('seed %i: repaired, she sails the coast to the beacon, seeing as she goes', (seed) => {
    const { v, w, rules } = boatIn(seed);
    expect(hullFits(v.solid, v.berth.x, v.berth.z, v.berth.heading)).toBe(true);
    // Her berth is off the landing, near the cove.
    expect(Math.hypot(v.berth.x - w.plan.landing.cove.x, v.berth.z - w.plan.landing.cove.z)).toBeLessThan(32);
    const secs = sailTheWay(v, w);
    expect(secs).toBeLessThan(160);
    // The beacon is reached and its wrecks were found on the way.
    const beacon = w.plan.finds.find((f) => f.kind === 'beacon')!;
    expect(v.reached?.id).toBe('beacon');
    expect(Math.hypot(v.boat.x - beacon.x - 0.5, v.boat.z - beacon.z - 0.5)).toBeLessThanOrEqual(FIND_REACH + 2);
    for (const id of ['wreck-1', 'wreck-2', 'beacon']) expect(rules.told, id).toContain(id);
  });

  test.each(SEEDS)('seed %i: "Sail there" takes her to the first wreck and on to the beacon by herself', (seed) => {
    const { v, w } = boatIn(seed);
    v.takeHelm(true);
    let secs = 0;
    for (const id of ['wreck-1', 'beacon']) {
      const f = w.plan.finds.find((x) => x.id === id)!;
      v.setCourse({ id, x: f.x, z: f.z });
      let t = 0;
      while (v.course && t < 400) {
        v.step(0.1, WIND);
        t += 0.1;
      }
      expect(v.course, `${id} not reached in ${t.toFixed(0)} s`).toBeNull();
      expect(v.reached?.id).toBe(id);
      secs += t;
    }
    expect(secs).toBeLessThan(400);
    // And home to her berth, round the island, by herself.
    v.setCourse({ id: 'home', x: Math.floor(v.berth.x), z: Math.floor(v.berth.z) });
    let t = 0;
    while (v.course && t < 400) {
      v.step(0.1, WIND);
      t += 0.1;
    }
    expect(v.course, `home not reached in ${t.toFixed(0)} s: at ${v.boat.x.toFixed(1)},${v.boat.z.toFixed(1)} speed ${v.boat.speed.toFixed(2)} berth ${v.berth.x.toFixed(1)},${v.berth.z.toFixed(1)} held ${v.held.toFixed(2)}`).toBeNull();
  });

  test.each([3, 7])('seed %i: "Sail there" steers round a hulk lying across her way (Sea 16d)', (seed) => {
    // Her way to the beacon with nothing on it, then a hulk laid across it halfway (as seed 12's lies off Saltash).
    const w = worldOf(seed);
    const f = w.plan.finds.find((x) => x.id === 'beacon')!;
    const sailTo = (hulls: () => Afloat[]): { t: number; path: { x: number; z: number; heading: number }[]; v: Voyage } => {
      const fire = w.plan.landing.fire;
      const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(w.plan.size ** 2));
      const v = createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules: fakeRules(), hulls });
      v.takeHelm(true);
      v.setCourse({ id: f.id, x: f.x, z: f.z });
      const path: { x: number; z: number; heading: number }[] = [];
      let t = 0;
      for (; v.course && t < 400; t += 0.1) {
        v.step(0.1, WIND);
        path.push({ x: v.boat.x, z: v.boat.z, heading: v.boat.heading });
      }
      return { t, path, v };
    };
    const free = sailTo(() => []);
    expect(free.v.course).toBeNull();
    const mid = free.path[Math.floor(free.path.length / 2)]!;
    const hulk: Afloat = { what: 'foe:hulk-1', x: mid.x, z: mid.z, heading: mid.heading + 90, long: 4.4, beam: 1.6 };
    const held = sailTo(() => [hulk]);
    expect(held.v.course, `held at ${held.v.boat.x.toFixed(1)},${held.v.boat.z.toFixed(1)} after ${held.t.toFixed(0)} s`).toBeNull();
    expect(held.v.reached?.id).toBe('beacon');
    expect(held.t).toBeLessThan(free.t + 60);
  });

  test.each(SEEDS)('seed %i: beside a wreck she lies off it, never through it, and stays there when the helm is left', (seed) => {
    const { v, w } = boatIn(seed);
    v.takeHelm(true);
    const f = w.plan.finds.find((x) => x.id === 'wreck-1')!;
    v.setCourse({ id: f.id, x: f.x, z: f.z });
    for (let t = 0; t < 300 && v.course; t += 0.1) {
      v.step(0.1, WIND);
      for (const [px, pz] of hullPoints(v.boat.x, v.boat.z, v.boat.heading)) expect(Math.hypot(px - f.x - 0.5, pz - f.z - 0.5)).toBeGreaterThan(1.5);
    }
    expect(v.course).toBeNull();
    expect(v.boat.throttle).toBe(0);
    expect(v.reached?.id).toBe('wreck-1');
    v.takeHelm(false);
    expect(v.sailingIn).toBe(false);
    const at = { x: v.boat.x, z: v.boat.z };
    for (let i = 0; i < 50; i++) v.step(0.1, WIND);
    expect(Math.hypot(v.boat.x - at.x, v.boat.z - at.z)).toBeLessThan(1.5);
    expect(v.reached?.id).toBe('wreck-1');
  });

  test('W and S: forward and back; A and D: steer, also while stopped', () => {
    const solid = () => false;
    const calm = { dirX: 1, dirZ: 0, strength: 0 };
    const b = { x: 100, z: 100, heading: 0, speed: 0, throttle: 1 };
    let t = 0;
    while (b.speed < 0.9 * targetSpeed(b, calm) && t < 5) {
      stepBoat(b, 0, calm, solid, 0.05);
      t += 0.05;
    }
    expect(t).toBeLessThanOrEqual(1.1);
    // Let go: she glides to a stop over about two seconds.
    b.throttle = 0;
    t = 0;
    while (b.speed > 0.05 && t < 6) {
      stepBoat(b, 0, calm, solid, 0.05);
      t += 0.05;
    }
    expect(t).toBeGreaterThan(1.2);
    expect(t).toBeLessThan(3.2);
    // S: she backs, gently.
    b.throttle = -1;
    for (let i = 0; i < 60; i++) stepBoat(b, 0, calm, solid, 0.05);
    expect(b.speed).toBeLessThan(0);
    expect(b.speed).toBeGreaterThan(-HELM.top * 0.35);
    // Stopped, A still turns her.
    b.throttle = 0;
    for (let i = 0; i < 80; i++) stepBoat(b, 0, calm, solid, 0.05);
    const h = b.heading;
    for (let i = 0; i < 20; i++) stepBoat(b, -1, calm, solid, 0.05);
    expect(Math.abs(turnFrom(h, b.heading))).toBeGreaterThan(10);
  });

  test('a straight run of 60 columns leaves no unexplored column within 14 of her track, however long the frames', () => {
    const n = 256;
    for (const stepLen of [0.1, 0.43, 0.75, 1.3, 2.9]) {
      const field = maskOf(n, [], new Uint8Array(n * n));
      const a = { x: 60.3, z: 100.7 }, b = { x: 60.3 + 60 * Math.cos(0.4), z: 100.7 + 60 * Math.sin(0.4) };
      let last: { x: number; z: number } | null = null;
      // As the voyage does: a look each time she has moved LOOK_STEP, swept from the last.
      for (let s = 0; s <= 60; s += stepLen) {
        const p = { x: a.x + (b.x - a.x) * (s / 60), z: a.z + (b.z - a.z) * (s / 60) };
        if (!last || Math.hypot(p.x - last.x, p.z - last.z) >= LOOK_STEP) {
          sweep(field, last, p);
          last = p;
        }
      }
      sweep(field, last, b);
      const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
      for (let z = 70; z < 160; z++)
        for (let x = 40; x < 140; x++) {
          const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2));
          if (Math.hypot(x - a.x - dx * u, z - a.z - dz * u) <= 14) expect(field.seen(x, z), `${x},${z} at step ${stepLen}`).toBe(true);
        }
    }
  });

  test('the explored swath follows her whole voyage and is kept', () => {
    const { v, w, field } = boatIn(7);
    const track: { x: number; z: number }[] = [];
    v.takeHelm(true);
    v.throttle = 1;
    const way = w.plan.seaway;
    const end = way[way.length - 1]!;
    for (let t = 0; t < 120; t += 0.1) {
      const b = v.boat;
      if (Math.hypot(b.x - end.x - 0.5, b.z - end.z - 0.5) < 1.5) break;
      let k = 0, bd = Infinity;
      way.forEach((p, i) => {
        const d = Math.hypot(p.x + 0.5 - b.x, p.z + 0.5 - b.z);
        if (d < bd) [bd, k] = [d, i];
      });
      const aim = way[Math.min(way.length - 1, k + 2)]!;
      v.steer = steerToward(b as never, aim.x + 0.5, aim.z + 0.5, v.solid);
      v.step(0.25, WIND);
      track.push({ x: b.x, z: b.z });
    }
    for (const p of track) for (const [dx, dz] of [[14, 0], [-14, 0], [0, 14], [0, -14], [9, 9], [-9, -9]] as const) expect(field.seen(Math.floor(p.x + dx), Math.floor(p.z + dz))).toBe(true);
  });

  test('(Sea 33) far out past her old lamp end her lane is explored SAIL_SIGHT either side, into the saved seen array (its size fixed however far she sails); a bright lamp widens it', () => {
    const w = worldOf(7);
    const fire = w.plan.landing.fire;
    const run = (share?: number) => {
      const seen = new Uint8Array(w.plan.size ** 2);
      const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], seen);
      const v = createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules: fakeRules(), ...(share ? { sightShare: () => share } : {}) });
      sailTheWay(v, w);
      const cap = w.plan.capital;
      const track: { x: number; z: number; far: number }[] = [];
      for (let t = 0; t < 240; t += 0.1) {
        v.steer = steerToward(v.boat as never, cap.x, cap.z, v.solid);
        v.step(0.1, WIND);
        track.push({ x: v.boat.x, z: v.boat.z, far: v.darkAt(v.boat.x, v.boat.z) });
      }
      return { seen, field, track, bytes: seen.byteLength };
    };
    const plain = run();
    const far = plain.track.filter((p) => p.far > LAMP.first + TAKING);
    expect(far.length).toBeGreaterThan(100);
    // Square across her track either side, SAIL_SIGHT − 1 out: explored (whatever her heading, one of the pair lies across it).
    const r = SAIL_SIGHT - 1.5;
    for (const p of far.filter((_, i) => i % 10 === 0)) {
      const across = [[r, 0], [-r, 0], [0, r], [0, -r]].filter(([dx, dz]) => plain.field.seen(Math.floor(p.x + dx!), Math.floor(p.z + dz!)));
      expect(across.length, `${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBeGreaterThanOrEqual(2);
    }
    expect(plain.bytes).toBe(w.plan.size ** 2);
    // Kept: a field made again from the saved array sees the same lane.
    const again = maskOf(w.plan.size, [], new Uint8Array(plain.seen));
    for (const p of far.filter((_, i) => i % 25 === 0)) expect(again.seen(Math.floor(p.x), Math.floor(p.z))).toBe(true);
    // The bright lamp (1.5): more explored for the same voyage.
    const count = (a: Uint8Array) => a.reduce((n, x) => n + (x ? 1 : 0), 0);
    expect(count(run(1.5).seen)).toBeGreaterThan(count(plain.seen) * 1.2);
  });

  test('the wind never slows her; a following wind adds 15%', () => {
    const run = targetSpeed({ x: 0, z: 0, heading: 270, speed: 0, throttle: 1 }, { dirX: 1, dirZ: 0, strength: 0.7 });
    const reach = targetSpeed({ x: 0, z: 0, heading: 0, speed: 0, throttle: 1 }, { dirX: 1, dirZ: 0, strength: 0.7 });
    const beat = targetSpeed({ x: 0, z: 0, heading: 90, speed: 0, throttle: 1 }, { dirX: 1, dirZ: 0, strength: 0.7 });
    expect(run).toBeCloseTo(2.6 * 1.15, 1);
    expect(reach).toBeCloseTo(2.6, 1);
    expect(beat).toBeCloseTo(2.6, 1);
  });

  test('she cannot pass through land, docks or the world’s last columns', () => {
    const { v, w } = boatIn(7);
    // Straight at the home landmass's middle, full sail, for a long while.
    v.takeHelm(true);
    v.throttle = 1;
    const mid = { x: w.plan.landing.x, z: w.plan.landing.z };
    let held = { x: 0, z: 0 }, moved = 0;
    for (let t = 0; t < 60; t += 0.1) {
      v.steer = steerToward(v.boat as never, mid.x, mid.z, () => false);
      v.step(0.1, WIND);
      expect(hullFits(v.solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
      if (t < 55) held = { x: v.boat.x, z: v.boat.z };
      else moved = Math.max(moved, Math.hypot(v.boat.x - held.x, v.boat.z - held.z));
    }
    // (Sea 19: held at the shore; the slide may nudge her a few hundredths of a column along it and back.)
    expect(moved).toBeLessThan(0.2);
    // A dock across her bow stops her the same.
    const b = { x: v.boat.x, z: v.boat.z };
    v.world([Math.floor(b.x) + Math.floor(b.z) * w.plan.size]);
    expect(v.solid(b.x, b.z)).toBe(true);
    // (Sea 19) Lying where it was built, she is moved out of it, onto open water.
    expect(depthIn(v.solid, { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long: HULL[0], beam: HULL[1] })).toBeLessThanOrEqual(SOLID_TOL);
    // The world's edge is a shore.
    expect(v.solid(1, 128)).toBe(true);
    expect(v.solid(w.plan.size - 1, 128)).toBe(true);
  });

  test.each(SEEDS)('seed %i: (Sea 33) nothing turns her back: out toward the capital, far past her old lamp end, nothing slows, warns or holds her', (seed) => {
    const { v, w } = boatIn(seed);
    // Out along the seaway to the beacon, then straight on out toward the capital at full sail.
    sailTheWay(v, w);
    const cap = w.plan.capital;
    let most = 0, felt = 0, least = 1, edge = 0;
    for (let t = 0; t < 240; t += 0.1) {
      v.steer = steerToward(v.boat as never, cap.x, cap.z, v.solid);
      v.step(0.1, WIND);
      most = Math.max(most, v.darkAt(v.boat.x, v.boat.z));
      felt = Math.max(felt, v.heavy, v.taking);
      least = Math.min(least, v.lamp);
      edge = Math.max(edge, v.edge);
      expect(v.rough).toBe(v.heavy);
    }
    expect(felt).toBe(0);
    expect(least).toBe(1);
    expect(edge).toBe(0);
    // (Before Sea 33 she was held at 45 + 8 columns from lit water.)
    expect(most).toBeGreaterThan(LAMP.first + TAKING + 20);
    expect(LIT_WATER).toBe(30);
  });

  test('(Sea 33) at the chart\'s edge alone she eases and is held at its soft line, short of the world\'s last columns; she turns away freely', () => {
    const { v, w } = boatIn(7);
    const size = w.plan.size;
    // Laid in open water 30 columns in from an edge (the first such found, clear of the corners), bow straight out.
    let at: { x: number; z: number; heading: number } | null = null;
    for (let k = Math.floor(size / 4); k < size - 40 && !at; k++)
      for (const [x, z, heading] of [[EDGE + 30, k, 90], [size - EDGE - 30, k, 270], [k, EDGE + 30, 0], [k, size - EDGE - 30, 180]] as const) {
        let open = true;
        const [fx, fz] = directionOf(heading);
        for (let d = -3; d <= 30 && open; d++) for (let s2 = -2; s2 <= 2 && open; s2++) if (v.solid(x + 0.5 + fx * d - fz * s2, z + 0.5 + fz * d + fx * s2)) open = false;
        if (open) {
          at = { x: x + 0.5, z: z + 0.5, heading };
          break;
        }
      }
    expect(at).not.toBeNull();
    v.takeHelm(true);
    Object.assign(v.boat, { ...at!, speed: 0, throttle: 0 });
    v.throttle = 1;
    v.steer = 0;
    const off = (): number => Math.min(v.boat.x, v.boat.z, size - v.boat.x, size - v.boat.z);
    let slowest = Infinity;
    for (let t = 0; t < 60; t += 0.1) {
      v.step(0.1, CALM);
      if (v.edge > 0.5 && v.edge < 0.9) slowest = Math.min(slowest, v.boat.speed);
    }
    expect(v.edge).toBeGreaterThan(0.95);
    expect(off()).toBeGreaterThan(EDGE + EDGE_SOFT.off - 0.6);
    expect(off()).toBeLessThan(EDGE + EDGE_SOFT.off + 0.6);
    expect(slowest).toBeLessThan(CRAFT.first.top * 0.9);
    // Nothing else: no water, no heavy sea, her lamp whole.
    expect(v.taking).toBe(0);
    expect(v.heavy).toBe(0);
    // Turned about (held still, she turns at her least rate: HELM.minTurn of her turn), she sails off at once.
    const [ox, oz] = directionOf(at!.heading);
    const h0 = v.boat.heading;
    let turning = 0;
    v.steer = 1;
    for (; turning < 12; turning += 0.1) {
      v.step(0.1, CALM);
      const [fx, fz] = directionOf(v.boat.heading);
      if (fx * ox + fz * oz < -0.95) break;
    }
    expect(v.boat.heading).not.toBe(h0);
    expect(turning).toBeLessThan(12);
    v.steer = 0;
    for (let t = 0; t < 20; t += 0.1) v.step(0.1, CALM);
    expect(off()).toBeGreaterThan(EDGE + EDGE_SOFT.off + 10);
    expect(v.edge).toBe(0);
  });

  test('her bow is never turned by the sea: in the heavy sea, the helm let be, she holds her heading', () => {
    const { v } = boatIn(7);
    v.takeHelm(true);
    v.throttle = 1;
    // Steered by hand only; the rules add no turn whatever the dark.
    let turned = 0;
    for (let t = 0; t < 400; t += 0.1) {
      const h = v.boat.heading;
      v.steer = 0;
      v.step(0.1, WIND);
      if (v.held < 0.05) turned = Math.max(turned, Math.abs(turnFrom(h, v.boat.heading)));
    }
    expect(turned).toBeLessThan(1e-6);
  });

  test('a shoal nearer than the dead beacon does not keep her from lighting it', () => {
    const w = worldOf(7), end = w.plan.seaway[w.plan.seaway.length - 1]!, fire = w.plan.landing.fire;
    const shoal = { ...w.plan.finds.find((f) => f.id === 'beacon')!, id: 'shoal', kind: 'shoal', x: end.x, z: end.z } as (typeof w.plan.finds)[number];
    const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(w.plan.size ** 2));
    const v = createVoyage({ plan: { ...w.plan, finds: [...w.plan.finds, shoal] }, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules: fakeRules() });
    sailTheWay(v, w);
    expect(v.reached?.id).toBe('beacon');
    expect(v.relight()).toBeNull();
    expect(v.reached?.id).toBe('shoal');
  });

  test.each(SEEDS)('seed %i: lying off the dead beacon E lights it at once, free; and home', (seed) => {
    const { v, w, rules } = boatIn(seed);
    sailTheWay(v, w);
    v.takeHelm(false);
    for (let i = 0; i < 60; i++) v.step(0.1, WIND);
    expect(v.boat.speed).toBeLessThan(0.45);
    expect(v.offersRelight()).toBe(true);
    let lit: { id: string; light: Light } | null = null;
    v.on('lit', (p) => (lit = p));
    expect(v.relight()).toBeNull();
    expect(lit!.id).toBe('beacon');
    expect(lit!.light.reach).toBe(BEACON_REACH);
    expect(rules.gold).toBe(2000);
    expect(v.offersRelight()).toBe(false);
    expect(v.relight()).toBe('done');
    // And home again: off the beach she lay at, back along the way, in to her berth.
    const home = sailTheWay(v, { ...w, plan: { ...w.plan, seaway: [...w.plan.seaway].reverse() } });
    expect(home).toBeLessThan(200);
    v.takeHelm(false);
    for (let i = 0; i < 40; i++) v.step(0.1, WIND);
    expect(Math.hypot(v.boat.x - v.berth.x, v.boat.z - v.berth.z)).toBeLessThan(12);
  });

  test('the offer asks the lights: not offered while it is held or asleep, and E then says it is held', () => {
    let block: ReturnType<NonNullable<VoyageRules['relightBlock']>> = null;
    const fake = fakeRules();
    const { v, w } = boatIn(3, { ...fake, relightBlock: () => block, relight: (id) => (block ? null : fake.relight(id)) } as typeof fake);
    sailTheWay(v, w);
    v.takeHelm(false);
    for (let i = 0; i < 60; i++) v.step(0.1, WIND);
    expect(v.offersRelight()).toBe(true);
    for (const b of ['asleep', 'held'] as const) {
      block = b;
      expect(v.offersRelight(), b).toBe(false);
      expect(v.relight(), b).toBe('held');
    }
    block = null;
    expect(v.relight()).toBeNull();
  });

  test('(Lighthouses 10) travel: at once to where she is sent, stopped, her hull clear; refused where no water is, or the boat unmended', () => {
    const { v, w } = boatIn(7);
    const b = w.plan.finds.find((f) => f.id === 'beacon')!;
    expect(v.travel({ x: b.x + 0.5, z: b.z + 0.5, heading: 90 })).toBe(true); // on the rock: laid in the nearest clear water
    expect(Math.hypot(v.boat.x - b.x, v.boat.z - b.z)).toBeLessThan(20);
    expect(v.boat.speed).toBe(0);
    expect(hullFits(v.solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
    const was = { x: v.boat.x, z: v.boat.z };
    expect(v.travel({ x: Number.NaN, z: 1, heading: 0 })).toBe(false);
    expect({ x: v.boat.x, z: v.boat.z }).toEqual(was);
    expect(boatIn(7, fakeRules(false)).v.travel({ x: b.x, z: b.z, heading: 0 })).toBe(false);
  });

  test('(Sea 35) leaving the helm anywhere, by her berth too, she glides to a stop where she is and lies there; E Moor by her berth brings her in', () => {
    const { v, w } = boatIn(3);
    // A little way out from her berth, then left: she glides on a little, stops and lies there, still.
    v.takeHelm(true);
    v.throttle = 1;
    for (let i = 0; i < 30; i++) v.step(0.1, WIND);
    const left = { x: v.boat.x, z: v.boat.z };
    v.takeHelm(false);
    expect(v.sailingIn).toBe(false);
    expect(v.coming).toBe(false);
    let moored = false;
    v.on('moored', () => (moored = true));
    for (let i = 0; i < 100; i++) v.step(0.1, WIND);
    expect(moored).toBe(false);
    const still = { x: v.boat.x, z: v.boat.z, heading: v.boat.heading };
    expect(Math.hypot(still.x - left.x, still.z - left.z)).toBeLessThan(4);
    for (let i = 0; i < 600; i++) v.step(0.1, WIND);
    expect([v.boat.x, v.boat.z, v.boat.heading]).toEqual([still.x, still.z, still.heading]);
    // E Moor within reach of her berth: she sails in to lie at it, the helm still held (Sea 37).
    v.takeHelm(true);
    expect(v.dock()?.how).toBe('berth');
    expect(v.moor()).not.toBeNull();
    expect(v.helm).toBe(true);
    for (let i = 0; i < 400 && v.sailingIn; i++) v.step(0.1, WIND);
    expect(moored).toBe(true);
    expect(hullFits(v.solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
    // Far out on the seaway, mid-way: left where she is, and nothing to moor at.
    const { v: v2, w: w2 } = boatIn(3);
    void w;
    sailTheWay(v2, { ...w2, plan: { ...w2.plan, seaway: w2.plan.seaway.slice(0, Math.floor(w2.plan.seaway.length / 2)) } });
    const at = { x: v2.boat.x, z: v2.boat.z };
    v2.takeHelm(false);
    expect(v2.sailingIn).toBe(false);
    for (let i = 0; i < 40; i++) v2.step(0.1, WIND);
    expect(Math.hypot(v2.boat.x - at.x, v2.boat.z - at.z)).toBeLessThan(4);
  });

  test('saved with the empire: she lies where she was left', () => {
    const { v, w } = boatIn(7);
    sailTheWay(v, { ...w, plan: { ...w.plan, seaway: w.plan.seaway.slice(0, 8) } });
    v.takeHelm(false);
    for (let i = 0; i < 40; i++) v.step(0.1, WIND);
    const s = JSON.parse(JSON.stringify(v.snapshot()));
    const { v: back } = boatIn(7, fakeRules(), s);
    expect(back.boat.x).toBeCloseTo(v.boat.x, 1);
    expect(back.boat.z).toBeCloseTo(v.boat.z, 1);
    // A broken record: back at her berth.
    const { v: fresh } = boatIn(7, fakeRules(), { x: 'nope' });
    expect(fresh.boat.x).toBe(fresh.berth.x);
  });

  test('(Sea 19) an old save with her and a galleon lying inside a pier built since loads with both moved out to open water', () => {
    const { v, w } = boatIn(7);
    sailTheWay(v, { ...w, plan: { ...w.plan, seaway: w.plan.seaway.slice(0, 8) } });
    v.takeHelm(false);
    for (let i = 0; i < 40; i++) v.step(0.1, WIND);
    const at = { x: v.boat.x, z: v.boat.z, heading: v.boat.heading };
    const size = w.plan.size;
    // A pier three columns wide right through where both lie (as built while the game was shut, or by an older build).
    const pier: number[] = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -3; dx <= 3; dx++) pier.push(Math.floor(at.x) + dx + (Math.floor(at.z) + dz) * size);
    const s = JSON.parse(JSON.stringify(v.snapshot())) as Record<string, unknown>;
    s.ships = { 7: { ...at } };
    s.craft = 7;
    const rules = Object.assign(fakeRules(), { ships: () => [{ id: 7, kind: 'galleon' as const, state: 'idle' as const }] });
    const fire = w.plan.landing.fire;
    const field = maskOf(size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(size ** 2));
    const back = createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: pier, field, rules, saved: s });
    expect(back.solid(at.x, at.z)).toBe(true);
    expect(back.craft).toEqual({ kind: 'galleon', ship: 7 });
    const g = back.boat;
    expect(depthIn(back.solid, { x: g.x, z: g.z, heading: g.heading, long: 6.04, beam: 1.5 })).toBeLessThanOrEqual(SOLID_TOL);
    expect(Math.hypot(g.x - at.x, g.z - at.z)).toBeLessThan(8);
    back.takeHelm(true);
    const f = back.boat;
    expect(depthIn(back.solid, { x: f.x, z: f.z, heading: f.heading, long: HULL[0], beam: HULL[1] })).toBeLessThanOrEqual(SOLID_TOL);
  });
});

describe('she moors at her own berth (Sea 12)', () => {
  type Pose = { x: number; z: number; heading: number };
  // In the game her berth is laid off where the town's beach put the wreck; on seed 7 that berth lies at
  // (57.4, 102.4), 6.1 columns from the bottle (Fighting 05d). A test world has no beach: the wreck is set there.
  const WRECK7 = { x: 57.4, z: 102.4 };
  const wreckOf = (seed: number): VoyageHost['wreck'] => (seed === 7 ? WRECK7 : undefined);
  const HEADINGS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  /** Rules whose finds say these were salvaged (a bottle read, a wreck brought up). */
  const taking = (salvaged: string[]): ReturnType<typeof fakeRules> => {
    const r = fakeRules();
    r.finds = () => ({ seen: r.told, relit: r.relit, salvaged, mended: [] });
    return r;
  };
  /** Poses afloat whose middle lies within reach of this find, nearest it first (or nearest home's berth), kept by `keep`. */
  function posesBy(seed: number, id: string, keep: (p: Pose, v: Voyage) => boolean, byBerth = false): Pose[] {
    const { v, w } = boatIn(seed, fakeRules(), undefined, wreckOf(seed));
    const f = w.plan.finds.find((x) => x.id === id)!;
    const out: (Pose & { d: number })[] = [];
    for (let dz = -FIND_REACH; dz <= FIND_REACH; dz += 0.5) {
      for (let dx = -FIND_REACH; dx <= FIND_REACH; dx += 0.5) {
        const x = f.x + 0.5 + dx, z = f.z + 0.5 + dz;
        if (Math.hypot(dx, dz) > FIND_REACH) continue;
        const d = byBerth ? Math.hypot(x - v.berth.x, z - v.berth.z) : Math.hypot(dx, dz);
        for (const heading of HEADINGS) if (hullFits(v.solid, x, z, heading) && keep({ x, z, heading }, v)) out.push({ x, z, heading, d });
      }
    }
    return out.sort((a, b) => a.d - b.d);
  }
  /** (Sea 35) She is moored from this pose (E Moor; `leave`: Escape instead): whether she comes in, and whether she lies at home's berth when she has. */
  function leaveAt(seed: number, p: Pose, rules = fakeRules(), leave = false): { reached: string | null; mooring: boolean; atBerth: boolean } {
    const { v } = boatIn(seed, rules, p, wreckOf(seed));
    v.takeHelm(true);
    const reached = v.reached?.id ?? null;
    if (leave || !v.moor()) v.takeHelm(false);
    const mooring = v.sailingIn;
    for (let i = 0; i < 120; i++) v.step(0.1, WIND);
    return { reached, mooring, atBerth: Math.hypot(v.boat.x - v.berth.x, v.boat.z - v.berth.z) < 0.05 };
  }

  test('seed 7: the bottle lies within reach of home’s berth; moored there (E Moor), she comes in to her berth, the bottle unread or read; left (Escape), she lies where she is', () => {
    // Left right by her berth (the nearest pose to it with the bottle in reach), and a little further out.
    const near = posesBy(7, 'fragment', (p, v) => Math.hypot(p.x - v.berth.x, p.z - v.berth.z) < BERTH_REACH, true);
    expect(near.length).toBeGreaterThan(0);
    expect(Math.hypot(near[0]!.x - (57 + 0.5), near[0]!.z - (108 + 0.5))).toBeLessThanOrEqual(FIND_REACH);
    const out = near.filter((p, i) => i === 0 || Math.hypot(p.x - near[0]!.x, p.z - near[0]!.z) >= 3);
    expect(out.length).toBeGreaterThan(1);
    for (const [k, at] of [near[0]!, out[1]!].entries()) {
      for (const rules of [fakeRules(), taking(['fragment'])]) {
        const r = leaveAt(7, at, rules);
        expect(r.reached).toBe('fragment');
        expect(r.mooring).toBe(true);
        // Right by it she lies at her berth; further out, at her berth or the dock nearer her.
        if (k === 0) expect(r.atBerth).toBe(true);
        // (Sea 35) Escape: she lies where she is.
        expect(leaveAt(7, at, rules, true).mooring).toBe(false);
      }
    }
  });

  test('(Sea 35) away from home, beside a find taken or not, left or asked to moor, she lies where she is: a beach is no mooring', () => {
    // A find of seed 7 or 3 out of reach of home's berth, with a shore she could come in to.
    let done = false;
    for (const seed of [7, 3]) {
      const { w } = boatIn(seed);
      for (const f of w.plan.finds.filter((x) => x.kind === 'wreck' || x.kind === 'fragment')) {
        const ps = posesBy(seed, f.id, (p, v) => Math.hypot(p.x - v.berth.x, p.z - v.berth.z) > BERTH_REACH + 2);
        const p = ps.find((q) => {
          const { v } = boatIn(seed, fakeRules(), q, wreckOf(seed));
          v.takeHelm(true);
          return v.reached?.id === f.id && v.landing() !== null;
        });
        if (!p) continue;
        const untaken = leaveAt(seed, p);
        expect(untaken.reached).toBe(f.id);
        expect(untaken.mooring).toBe(false);
        const taken = leaveAt(seed, p, taking([f.id]));
        expect(taken.reached).toBe(f.id);
        expect(taken.mooring).toBe(false);
        expect(leaveAt(seed, p, taking([f.id]), true).mooring).toBe(false);
        done = true;
        break;
      }
      if (done) break;
    }
    expect(done).toBe(true);
  });

  test('an old save (her pose alone, rules that know only seen and relit) loads beside the bottle where it was; E Moor brings her in to her berth', () => {
    const { v: probe } = boatIn(7, fakeRules(), undefined, WRECK7);
    const at = posesBy(7, 'fragment', (p) => Math.hypot(p.x - probe.berth.x, p.z - probe.berth.z) < BERTH_REACH, true)[0]!;
    const old = JSON.parse(JSON.stringify({ x: at.x, z: at.z, heading: at.heading }));
    const { v } = boatIn(7, fakeRules(), old, WRECK7);
    expect(v.boat.x).toBeCloseTo(at.x, 5);
    v.takeHelm(true);
    expect(v.moor()).not.toBeNull();
    let moored = false;
    v.on('moored', () => (moored = true));
    for (let i = 0; i < 120; i++) v.step(0.1, WIND);
    expect(moored).toBe(true);
    expect(Math.hypot(v.boat.x - v.berth.x, v.boat.z - v.berth.z)).toBeLessThan(0.05);
    expect(hullFits(v.solid, v.boat.x, v.boat.z, v.boat.heading)).toBe(true);
  });
});

describe('moored, she lies at her berth (Sea 16h; Sea 35: E Moor, not Leave)', () => {
  test('moored from anywhere in home water, she comes to lie within half a column of her berth, never into a pier', () => {
    const HEADINGS = [0, 90, 180, 270];
    for (const seed of SEEDS) {
      const { v: probe } = boatIn(seed);
      const b = probe.berth;
      let tried = 0;
      const far: string[] = [];
      for (let dz = -BERTH_REACH + 1; dz <= BERTH_REACH - 1; dz += 2)
        for (let dx = -BERTH_REACH + 1; dx <= BERTH_REACH - 1; dx += 2) {
          if (Math.hypot(dx, dz) > BERTH_REACH - 1) continue;
          const x = b.x + dx, z = b.z + dz;
          for (const heading of HEADINGS) {
            if (!hullFits(probe.solid, x, z, heading)) continue;
            const { v } = boatIn(seed, fakeRules(), { x, z, heading });
            v.takeHelm(true);
            // (Only where her berth is the nearest place to lie, beach or dock, as Leave once took her: Moor passes a
            // nearer beach by for her berth, and from there her way round is the next test's ask, not this one's.)
            if (v.landing()?.how !== 'berth') continue;
            if (v.moor()?.how !== 'berth') continue;
            tried++;
            const deep = (): number => depthIn(v.solid, { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long: HULL[0], beam: HULL[1] });
            let most = deep();
            for (let i = 0; i < 600 && v.sailingIn; i++) {
              v.step(0.1, WIND);
              const d = deep();
              expect(d, `seed ${seed} from ${x},${z} ${heading}`).toBeLessThanOrEqual(Math.max(SOLID_TOL, most) + 1e-6);
              most = Math.max(SOLID_TOL, Math.min(most, d));
            }
            const off = Math.hypot(v.boat.x - b.x, v.boat.z - b.z);
            if (off > 0.5) far.push(`${x},${z} ${heading}: ${off.toFixed(2)}`);
          }
        }
      expect(tried, `seed ${seed}`).toBeGreaterThan(10);
      expect(far, `seed ${seed}`).toEqual([]);
    }
  }, 120000);
});
