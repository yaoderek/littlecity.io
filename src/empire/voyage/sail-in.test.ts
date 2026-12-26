// (Sea 37, Derek 2026-12-22: "First it escapes and then teleports the ship to the dock") Mooring by sailing in: every
// craft of hers, at a pier's side, its head, a second pier close by, a jetty off a cliff and a crowded pier, from the
// side, bow on, stern on, still and fast. On every frame: she moves no further than her speed allows, turns no quicker
// than she can, lies clear of land, planks and every hull; from E to alongside is one movement, and she lies then
// exactly where she is said to be moored, for good.
import { describe, expect, test } from 'vitest';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { deepestIn, directionOf, hullOf, MOMENTUM, turnFrom, type Afloat } from './sailing';
import { depthIn, SOLID_TOL } from './solid';
import { createVoyage, type Voyage, type VoyageHost } from './voyage';
import { sized } from '../../../tests/helpers/tier';

const SIZE = 96, WIND = { dirX: 1, dirZ: 0, strength: 0.8 }, DT = 1 / 60;
type Pose = { x: number; z: number; heading: number };

/** A coast west of x 30, its docks out over the water, and her craft (ship 1 of `kind`, or the first boat) at `at`. */
function harbour(docks: readonly [number, number][], kind: CraftKind, at: Pose, hulls: Afloat[] = []): { v: Voyage; ship: true | number } {
  const height = new Uint8Array(SIZE * SIZE), material = new Uint8Array(SIZE * SIZE);
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < 30; x++) height[x + z * SIZE] = 3;
  const land = { id: 0, x: 15, z: 48, area: 900 };
  const plan = { size: SIZE, finds: [], lands: [land], landing: { land: 0, cove: { x: 32, z: 80 }, fire: { x: 20, z: 80 } }, capital: { x: 90, z: 48 } };
  const first = kind === 'first';
  const rules = { chapter: 5, gold: 0, boat: { repaired: true, cost: 0 }, found: () => false, relight: () => null, finds: () => ({ seen: [], relit: [] }), ships: () => (first ? [] : [{ id: 1, kind, state: 'idle' }]) };
  const host = {
    plan, height, material, atSea: docks.map(([x, z]) => x + z * SIZE), field: { look: () => false, seen: () => true, version: 0 }, rules, hulls: () => hulls,
    saved: first ? at : { x: 40, z: 80, heading: 0, craft: 1, ships: { 1: at } },
  } as unknown as VoyageHost;
  return { v: createVoyage(host), ship: first ? true : 1 };
}

const row = (z: number, from: number, to: number): [number, number][] => Array.from({ length: to - from + 1 }, (_, i) => [from + i, z]);
const PIERS: Record<string, readonly [number, number][]> = {
  pier: row(48, 30, 36),
  'short pier': row(48, 30, 32),
  'two piers': [...row(45, 30, 36), ...row(52, 30, 36)],
  jetty: [[30, 48], [30, 49], [31, 48], [31, 49]],
};
const KINDS: readonly CraftKind[] = ['first', 'skiff', 'cog', 'pathfinder', 'frigate', 'galleon'];

/** One pose in so many is sailed (5 comes round every craft, side, heading and pace); all of them in the full run. */
const EACH = sized(5, 1);

const costs: [number, number][] = [];
/** Sails her in from here, every frame looked at; what is wrong, and how long to alongside. Null: not offered there. */
function sailIn(v: Voyage, kind: CraftKind, hulls: readonly Afloat[], speed: number): { bad: string[]; seconds: number; drop: number } | null {
  const b = v.boat as { x: number; z: number; heading: number; speed: number };
  b.speed = speed;
  const t0 = performance.now();
  const offered = v.dock();
  const t1 = performance.now();
  const to = v.moor();
  costs.push([t1 - t0, performance.now() - t1]);
  // (Offered is true: where the word stands, she can sail in.)
  expect(!!to).toBe(!!offered);
  if (!to) return null;
  const [long, beam] = hullOf(kind), top = Math.max(CRAFT[kind].top, Math.abs(speed));
  const bad: string[] = [];
  const [fx, fz] = directionOf(b.heading);
  let at = 0, moored = 0, seconds = 0, was = { x: b.x, z: b.z, heading: b.heading }, pace = [fx * speed, fz * speed], drop = 0;
  v.on('alongside', () => (at = seconds));
  v.on('moored', () => (moored = seconds));
  for (; seconds < 16 && !moored; ) {
    v.step(DT, WIND);
    seconds += DT;
    const d = Math.hypot(b.x - was.x, b.z - was.z), turn = Math.abs(turnFrom(was.heading, b.heading)), now = [(b.x - was.x) / DT, (b.z - was.z) / DT];
    if (d > top * DT + 1e-6) bad.push(`${seconds.toFixed(2)} s: ${d.toFixed(3)} columns in a frame`);
    if (turn > Math.max(30, CRAFT[kind].turn * 1.25) * DT + 0.45) bad.push(`${seconds.toFixed(2)} s: turned ${turn.toFixed(2)}`);
    // One unbroken movement: her way (its pace and where it points) never leaps.
    drop = Math.max(drop, Math.hypot(now[0]! - pace[0]!, now[1]! - pace[1]!));
    pace = now;
    const box = { x: b.x, z: b.z, heading: b.heading, long, beam };
    if (depthIn(v.solid, box) > SOLID_TOL + 1e-6) bad.push(`${seconds.toFixed(2)} s: in the planks`);
    if (deepestIn(box, hulls) > 1e-6) bad.push(`${seconds.toFixed(2)} s: in a hull`);
    was = { x: b.x, z: b.z, heading: b.heading };
  }
  if (!moored) bad.push('never moored');
  if (Math.hypot(b.x - to.x, b.z - to.z) > 1e-9) bad.push('not where she was to lie');
  for (let i = 0; i < 60; i++) v.step(DT, WIND);
  if (Math.hypot(b.x - was.x, b.z - was.z) > 1e-9 || Math.abs(turnFrom(b.heading, was.heading)) > 1e-9) bad.push('moved after she was moored');
  return { bad, seconds: at, drop };
}

const rank = (i: 0 | 1, q: number): string => [...costs].map((c) => c[i]).sort((a, b) => a - b)[Math.floor((costs.length - 1) * q)]!.toFixed(1);

describe('sailing in to moor (Sea 37)', () => {
  for (const [name, docks] of Object.entries(PIERS))
    test(`${name}: every craft from every side, still, sailing and at a run: no frame past her speed, one movement, and she stays`, () => {
      const bad: string[] = [], drops: number[] = [];
      let n = 0, tried = 0, offered = 0, slow = 0, near = 0, longest = 0, total = 0;
      for (const kind of KINDS)
        for (const [dx, dz] of [[5, 0], [3.5, 5], [0, 5.5], [-1, -5.5], [6, -4], [-2, 3], [1, 3.2]] as const)
          for (const heading of [0, 60, 90, 135, 180, 270])
            for (const speed of [0, CRAFT[kind].top * 0.8, CRAFT[kind].top * (1 + MOMENTUM.gain), -0.6]) {
              if (n++ % EACH) continue;
              const at = { x: 35.5 + dx, z: 48.5 + dz, heading };
              const { v, ship } = harbour(docks, kind, at);
              if (Math.hypot(v.boat.x - at.x, v.boat.z - at.z) > 0.01) continue;
              v.takeHelm(ship);
              // (Not a run straight at the shore: no way in from there but through it.)
              const [fx, fz] = directionOf(heading);
              const [long, beam] = hullOf(kind), run = Math.max(0, speed) ** 2 / 6 + 0.5;
              if (depthIn(v.solid, { x: at.x + fx * run, z: at.z + fz * run, heading, long, beam }) > 0) continue;
              tried++;
              const r = sailIn(v, kind, [], speed);
              if (!r) continue;
              offered++;
              total += r.seconds;
              longest = Math.max(longest, r.seconds);
              if (r.seconds > 6.5) slow++;
              if (r.seconds < 1.5) near++;
              drops.push(r.drop);
              if (r.drop > 0.35) bad.push(`${kind} ${at.x},${at.z} ${heading} at ${speed.toFixed(1)}: her way leapt ${r.drop.toFixed(2)}`);
              bad.push(...r.bad.slice(0, 2).map((s) => `${kind} ${at.x},${at.z} ${heading} at ${speed.toFixed(1)}: ${s}`));
            }
      process.stderr.write(`${name}: ${offered} of ${tried} offered, mean ${(total / offered).toFixed(1)} s, longest ${longest.toFixed(1)}, over 6.5 s ${slow}, under 1.5 s ${near}; leaps over .35: ${drops.filter((d) => d > 0.35).length}, over 1: ${drops.filter((d) => d > 1).length}, bad ${bad.length}; ms: offer ${[0.5, 0.99, 1].map((q) => rank(0, q)).join('/')}, ask ${[0.5, 0.99, 1].map((q) => rank(1, q)).join('/')}\n`);
      expect(bad.slice(0, 12)).toEqual([]);
      expect(offered / tried).toBeGreaterThan(0.8);
      expect(slow / offered).toBeLessThan(0.1);
    }, 60_000);

  const lying = (what: string, x: number, z: number, heading: number, kind: CraftKind = 'cog'): Afloat => ({ what, x, z, heading, long: hullOf(kind)[0], beam: hullOf(kind)[1] });

  test('a crowded pier: she takes the free water, touching no hull; none free (Sea 47): she lies at anchor by it, clear of them all', () => {
    const [, beam] = hullOf('cog'), off = 0.5 + beam / 2 + 0.15;
    const north = lying('ship:2', 33, 48.5 - off, 90), south = lying('ship:3', 33.5, 48.5 + off, 90);
    for (const kind of KINDS)
      for (const heading of [0, 90, 200, 300]) {
        const one = harbour(PIERS.pier!, kind, { x: 41, z: 51, heading }, [north]);
        one.v.takeHelm(one.ship);
        const r = sailIn(one.v, kind, [north], 1);
        expect(r?.bad, `${kind} ${heading}`).toEqual([]);
        // Both sides and the head taken (a galleon lying across it): no side free.
        const full = [north, south, lying('ship:4', 38.6, 48.5, 0, 'galleon'), lying('ship:5', 29.4, 48.5 - off, 90), lying('ship:6', 29.4, 48.5 + off, 90)];
        const two = harbour(row(48, 30, 35), kind, { x: 42, z: 52, heading }, full);
        two.v.takeHelm(two.ship);
        // (A long hull laid here may start in one of theirs: nobody is at the helm there.)
        if (deepestIn({ x: 42, z: 52, heading, long: hullOf(kind)[0], beam: hullOf(kind)[1] }, full) > 0) continue;
        const at = sailIn(two.v, kind, full, 0);
        expect(at, `${kind} ${heading}`).not.toBeNull();
        expect(at!.bad, `${kind} ${heading}`).toEqual([]);
      }
  });

  test('a ship crossing her way in: she waits for it or finds another way, never through it, and still comes to lie', () => {
    const cross = lying('foe:1', 39, 60, 0);
    const { v, ship } = harbour(PIERS.pier!, 'cog', { x: 42, z: 51, heading: 60 }, [cross]);
    v.takeHelm(ship);
    expect(v.moor()).not.toBeNull();
    let moored = false, worst = 0;
    v.on('moored', () => (moored = true));
    const [long, beam] = hullOf('cog');
    for (let t = 0; t < 30 && !moored; t += DT) {
      // (It sails by at two columns a second and does not look; it stops short of her side, as every craft does.)
      const on = { ...cross, z: cross.z - 2 * DT };
      if (deepestIn({ x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam }, [on]) <= 0) cross.z = on.z;
      v.step(DT, WIND);
      worst = Math.max(worst, deepestIn({ x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam }, [cross]));
      if (!v.sailingIn && !moored) v.moor();
    }
    expect(worst).toBe(0);
    expect(moored).toBe(true);
  });

  test('(Platform 33) looked for a part each frame as she sails by, the word comes and goes within half a second of the truth', () => {
    for (const kind of ['cog', 'galleon'] as const) {
      // Down the coast past the pier's head, from out of reach on one side to out of reach on the other.
      const { v, ship } = harbour(PIERS.pier!, kind, { x: 41.5, z: 12, heading: 180 });
      v.takeHelm(ship);
      v.throttle = 1;
      let apart = 0, worst = 0, seen = 0, changes = 0, was = false;
      for (let i = 0; i < 60 * 40 && v.boat.z < 84; i++) {
        v.step(DT, WIND);
        const said = !!v.dock(), b = v.boat;
        if (said !== was) changes++;
        was = said;
        // (What one asking there for the first time is told, everything gone through at once.)
        const fresh = harbour(PIERS.pier!, kind, { x: b.x, z: b.z, heading: b.heading });
        fresh.v.takeHelm(fresh.ship);
        (fresh.v.boat as { speed: number }).speed = b.speed;
        const truth = !!fresh.v.dock();
        if (truth) seen++;
        apart = truth === said ? 0 : apart + DT;
        worst = Math.max(worst, apart);
      }
      expect(v.boat.z, kind).toBeGreaterThan(80);
      expect(seen, kind).toBeGreaterThan(60);
      expect(worst, kind).toBeLessThan(0.5);
      expect(was, kind).toBe(false);
      process.stderr.write(`${kind} sailing by: offered ${(seen * DT).toFixed(1)} s, the word at most ${worst.toFixed(2)} s behind, ${changes} changes\n`);
    }
  }, 60_000);

  test('W, S or steering gives her straight back where she is, as she is going; a key held since before E does not', () => {
    for (const key of ['throttle', 'steer'] as const) {
      const { v, ship } = harbour(PIERS.pier!, 'cog', { x: 42, z: 52, heading: 60 });
      v.takeHelm(ship);
      v.throttle = 1;
      for (let i = 0; i < 30; i++) v.step(DT, WIND);
      expect(v.moor()).not.toBeNull();
      for (let i = 0; i < 50; i++) v.step(DT, WIND);
      expect(v.sailingIn, 'W held on from before').toBe(true);
      v.throttle = 0;
      v.step(DT, WIND);
      const was = { x: v.boat.x, z: v.boat.z };
      v[key] = 1;
      v.step(DT, WIND);
      expect(v.sailingIn).toBe(false);
      expect(v.helm).toBe(true);
      expect(Math.hypot(v.boat.x - was.x, v.boat.z - was.z)).toBeLessThan(CRAFT.cog.top * DT + 1e-6);
    }
  });

  test('saved as she lies moored and opened again, she lies there', () => {
    const { v, ship } = harbour(PIERS.pier!, 'galleon', { x: 42, z: 52, heading: 60 });
    v.takeHelm(ship);
    const r = sailIn(v, 'galleon', [], 0)!;
    expect(r.bad).toEqual([]);
    v.takeHelm(false);
    const s = JSON.parse(JSON.stringify(v.snapshot())) as { ships: Record<string, Pose> };
    const again = harbour(PIERS.pier!, 'galleon', s.ships['1']!).v;
    expect(Math.hypot(again.boat.x - v.boat.x, again.boat.z - v.boat.z)).toBeLessThan(0.01);
    expect(Math.abs(turnFrom(again.boat.heading, v.boat.heading))).toBeLessThan(0.1);
  });
});
