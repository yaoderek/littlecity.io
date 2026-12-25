// Sea 14: hulls are solid. Her helm meets every other craft on the water as it meets a shore: she slides along it
// or loses way, never lies through it, and is never stuck against it. Rules alone (stepBoat on open water), and the
// voyage's one list of every craft afloat (`Voyage.hulls()`).
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { rand } from '@/core/rand';
import { FIRE_REACH, maskOf } from '@/empire/light';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { directionOf, HULL_GAP, hullOf, overlapOf, stepBoat, turnFrom, headingOf, type Afloat, type Boat, type HullBox } from './sailing';
import { sized } from '../../../tests/helpers/tier';
import { createVoyage, type VoyageRules } from './voyage';

afterAll(() => setMapSize(48));

const OPEN = (): boolean => false;
const CALM = { dirX: 1, dirZ: 0, strength: 0.8 };
/** Every craft against every other from all sides, twice in the gate, ten times in the full run. */
const SEEDS = sized(2, 10);
const HELMS = Object.keys(CRAFT) as CraftKind[];
/** One craft of each kind she can meet: her own kinds (her ships, a trader's cog), and the foes as their claims size them. */
const MET: Record<string, readonly [long: number, beam: number]> = {
  first: hullOf('first'),
  skiff: hullOf('skiff'),
  cog: hullOf('cog'),
  galleon: hullOf('galleon'),
  dinghy: hullOf('dinghy'),
  sloop: [4.0, 1.2],
  'foe (r only)': [1.8, 0.6],
};
const boxOf = (b: Boat, kind: CraftKind, widen = 0): HullBox => {
  const [long, beam] = hullOf(kind);
  return { x: b.x, z: b.z, heading: b.heading, long: long + widen, beam: beam + widen };
};

describe('hulls are solid (Sea 14)', () => {
  test('steered straight at a craft of each kind from eight bearings at full sail: she never lies in it', () => {
    let runs = 0, met = 0;
    for (const helm of HELMS)
      for (const [name, [long, beam]] of Object.entries(MET))
        for (let k = 0; k < 8; k++)
          for (let seed = 1; seed <= SEEDS; seed++) {
            const other: HullBox = { x: 0, z: 0, heading: rand(seed, 'h', helm, name, k) * 360, long, beam };
            const from = k * 45 + (rand(seed, 'b', helm, name, k) - 0.5) * 20;
            const [dx, dz] = directionOf(from);
            const far = Math.max(7, (hullOf(helm)[0] + long) / 2 + 0.5) + rand(seed, 'd', helm, name, k) * 6;
            const side = (rand(seed, 's', helm, name, k) - 0.5) * Math.min(long, 2);
            const boat: Boat = { x: -dx * far + dz * side, z: -dz * far - dx * side, heading: from, speed: CRAFT[helm].top, throttle: 1 };
            let least = Infinity;
            for (let t = 0; t < 8; t += 0.1) {
              stepBoat(boat, 0, CALM, OPEN, 0.1, { top: CRAFT[helm].top, turn: CRAFT[helm].turn, hull: hullOf(helm), hulls: [other] });
              expect(overlapOf(boxOf(boat, helm), other), `${helm} at ${name}, bearing ${k * 45}, seed ${seed}, t ${t.toFixed(1)}`).toBeLessThanOrEqual(1e-9);
              least = Math.min(least, Math.hypot(boat.x, boat.z));
            }
            runs++;
            if (least < (hullOf(helm)[0] + long) / 2 + 0.5) met++;
          }
    expect(runs).toBe(HELMS.length * Object.keys(MET).length * 8 * SEEDS);
    // (She really came up against them: nearly every run brings her alongside, not past at a distance.)
    expect(met / runs).toBeGreaterThan(0.9);
  }, 120_000);

  test('lying against one, she is clear within 3 s of turning away, ahead or backing: never stuck', () => {
    const slow: { why: string; t: number }[] = [];
    for (const helm of HELMS)
      for (const [name, [long, beam]] of Object.entries(MET))
        for (let k = 0; k < 8; k++)
          for (const throttle of [1, -1]) {
            const other: HullBox = { x: 0, z: 0, heading: 30, long, beam };
            const [dx, dz] = directionOf(k * 45);
            // Laid right against it, bow on along her bearing (as close as her rectangle may lie), with way on.
            const at = (d: number): Boat => ({ x: -dx * d, z: -dz * d, heading: k * 45 + 10, speed: CRAFT[helm].top * 0.5, throttle: 1 });
            let lo = 0, hi = 20;
            for (let i = 0; i < 40; i++) {
              const mid = (lo + hi) / 2;
              if (overlapOf(boxOf(at(mid), helm, 2 * HULL_GAP), other) > 0) lo = mid;
              else hi = mid;
            }
            const boat = at(hi);
            const opts = { top: CRAFT[helm].top, turn: CRAFT[helm].turn, hull: hullOf(helm), hulls: [other] };
            const why = `${helm} at ${name}, bearing ${k * 45}, throttle ${throttle}`;
            expect(overlapOf(boxOf(boat, helm, 2 * HULL_GAP + 0.02), other), `${why}: she lies against it`).toBeGreaterThan(0);
            // Turned away from it: the helm hard over toward the side it is not on.
            const away = -Math.sign(turnFrom(boat.heading, headingOf(other.x - boat.x, other.z - boat.z)) || 1);
            boat.throttle = throttle;
            let clearAt = Infinity;
            for (let t = 0; t < 4 + 1e-9; t += 0.1) {
              stepBoat(boat, -away, CALM, OPEN, 0.1, opts);
              expect(overlapOf(boxOf(boat, helm), other), why).toBeLessThanOrEqual(1e-9);
              if (overlapOf(boxOf(boat, helm, 0.5), other) === 0) {
                clearAt = t;
                break;
              }
            }
            if (!(clearAt <= 3 + 1e-9)) slow.push({ why, t: clearAt });
          }
    // Three cases take a breath longer: a cog bow on against a galleon's long side (6 columns), turning off it at her
    // least turn (24 degrees a second) with way on, is clear at about 3.1 s; and the
    // World Tree's living ship, the slowest thing afloat, off either long side. Every other one within 3 s.
    expect(slow.map((q) => q.why)).toEqual(['cog at galleon, bearing 90, throttle 1']);
    for (const q of slow) expect(q.t, q.why).toBeLessThanOrEqual(3.3);
  }, 60_000);

  test('with no hulls given she sails exactly as before', () => {
    const a: Boat = { x: 0, z: 0, heading: 10, speed: 0, throttle: 1 };
    const b: Boat = { ...a };
    const far: HullBox = { x: 200, z: 200, heading: 0, long: 3, beam: 1 };
    for (let t = 0; t < 5; t += 0.1) {
      stepBoat(a, 0.4, CALM, OPEN, 0.1);
      stepBoat(b, 0.4, CALM, OPEN, 0.1, { hulls: [far], hull: hullOf('galleon') });
    }
    expect([b.x, b.z, b.heading, b.speed]).toEqual([a.x, a.z, a.heading, a.speed]);
  });
});

describe("every craft afloat, in one list (Sea 14): the voyage's hulls()", () => {
  const rules = (): VoyageRules => ({
    chapter: 3,
    gold: 0,
    boat: { repaired: true, cost: 20 },
    found: () => false,
    relight: () => null,
    finds: () => ({ seen: [], relit: [] }),
  });
  let world: ReturnType<typeof generateEmpireWorld> | null = null;
  const voyageWith = (hulls: () => readonly Afloat[]) => {
    const w = (world ??= generateEmpireWorld(7));
    const fire = w.plan.landing.fire;
    const field = maskOf(w.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(w.plan.size ** 2));
    return createVoyage({ plan: w.plan, height: w.terrain.height, material: w.terrain.material, atSea: [], field, rules: rules(), saved: null, hulls });
  };

  test("gives the host's craft as rectangles, one a craft; a broken entry or a list that throws gives none", () => {
    const sloop: Afloat = { what: 'foe:sloop-1', x: 10, z: 12, heading: 40, long: 4, beam: 1.2 };
    const ship: Afloat = { what: 'ship:2', x: 20, z: 12, heading: 0, long: 3.34, beam: 1.5 };
    const v = voyageWith(() => [sloop, ship, { ...ship, x: 21 }, { what: 'trader', x: NaN, z: 0, heading: 0, long: 3, beam: 1 }, null as never]);
    expect(v.hulls()).toEqual([sloop, { ...ship, x: 21 }]);
    expect(voyageWith(() => { throw new Error('broken'); }).hulls()).toEqual([]);
  });

  test("at the voyage's helm she sails at a sloop lying in her way and never lies in it", () => {
    let other: Afloat | null = null;
    const v = voyageWith(() => (other ? [other] : []));
    expect(v.takeHelm(true)).toBe(true);
    const b = v.boat;
    const [fx, fz] = directionOf(b.heading);
    other = { what: 'foe:sloop-1', x: b.x + fx * 6, z: b.z + fz * 6, heading: b.heading + 90, long: 4, beam: 1.2 };
    v.throttle = 1;
    for (let t = 0; t < 10; t += 0.1) {
      v.step(0.1, CALM);
      expect(overlapOf(boxOf(v.boat as Boat, 'first'), other), `t ${t.toFixed(1)}`).toBeLessThanOrEqual(1e-9);
    }
  });

  test('(Sea 18) a berth is still a berth: she casts off from her pier with ships berthed side by side beside her', () => {
    for (let seed = 1; seed <= 10; seed++) {
      let beside: Afloat[] = [];
      const v = voyageWith(() => beside);
      expect(v.takeHelm(true)).toBe(true);
      const b = v.boat;
      const start = { x: b.x, z: b.z };
      const [fx, fz] = directionOf(b.heading);
      const [, beam] = hullOf('first');
      // A cog each side, berthed alongside (bow the way hers is, as a pier's or a quay's berths lie), a narrow strip
      // of water between; and a galleon further out on one side.
      const gap = HULL_GAP + 0.02 + rand(seed, 'gap') * 0.4;
      const [cl, cb] = hullOf('cog');
      const [gl, gb] = hullOf('galleon');
      const at = (across: number, along: number, long: number, b2: number, what: string): Afloat => ({
        what, x: b.x - fz * across + fx * along, z: b.z + fx * across + fz * along,
        heading: b.heading, long, beam: b2,
      });
      const off = beam / 2 + cb / 2 + gap;
      beside = [
        at(off, (rand(seed, 'a') - 0.5) * 1.5, cl, cb, 'ship:1'),
        at(-off, (rand(seed, 'b') - 0.5) * 1.5, cl, cb, 'ship:2'),
        at(off + cb / 2 + gb / 2 + gap, (rand(seed, 'c') - 0.5) * 2, gl, gb, 'trader'),
      ];
      for (const o of beside) expect(overlapOf(boxOf(b as Boat, 'first'), o), `seed ${seed}: berthed clear`).toBe(0);
      // (Every craft afloat is listed, hers too, for her ships and the trader to keep off.)
      expect(v.afloat().map((h) => h.what).sort()).toEqual(['first', 'ship:1', 'ship:2', 'trader']);
      v.throttle = 1;
      for (let t = 0; t < 10; t += 0.1) {
        v.step(0.1, CALM);
        for (const o of beside) expect(overlapOf(boxOf(v.boat as Boat, 'first'), o), `seed ${seed}, ${o.what}, t ${t.toFixed(1)}`).toBeLessThanOrEqual(1e-9);
      }
      // Out from between them and away.
      expect(Math.hypot(v.boat.x - start.x, v.boat.z - start.z), `seed ${seed}`).toBeGreaterThan(hullOf('first')[0] + 2);
    }
  }, 180_000);
});
