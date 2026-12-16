// Settlers arriving (settlers.system.ts): a skiff comes in from far out over open water to the landing's
// shore, its people step off and walk in at the homes' doors, and it sails back out; no more than the cap
// at sea at once; nothing in Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { createSignals } from '@/life/signals';
import { recordingStage } from '../testing/stage';
import { setLanding, useEmpire } from './empire';
import { isLand } from './paths';
import settlers, { aboardOn, FAR, findLandfall, IN_FRAME, landfallFor, sailTime, settlersOn } from './settlers.system';
import { fakeEmpire, type FakeEmpire } from './testing/fake';
import { skiffMesh } from '@/parts/lights/landfall';
import { offerPromised } from './shore/promised';
import { Walker } from './walker';

const LANDING = { fire: { x: 20, z: 10 }, cove: { x: 20, z: 3 } };
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

function town() {
  const terrain = flatTerrain(3);
  const b = new TownBuilder(emptyWorld(3), terrain);
  b.house(22, 10).house(26, 12).path(22, 11, 26, 11);
  const shape = resolveShape(b.world, terrain);
  return { shape, dressing: resolveDressing(shape) };
}

function run(e: FakeEmpire | null) {
  const t = town();
  const rec = recordingStage(t);
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  setLanding(rec.stage, LANDING);
  const st = settlers.create(ctx);
  settlers.sync!(st, t, null, ctx);
  if (e) useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < seconds * 20; i++) settlers.update(st, signals.advance(1 / 20), signals, ctx);
  };
  return { rec, step, shape: t.shape, on: () => settlersOn(rec.stage)! };
}

describe('settlers arriving', () => {
  test('Free build: nothing', () => {
    const { rec, step } = run(null);
    step(1);
    expect(rec.spawned.length).toBe(0);
  });

  test('a skiff sails in over open water, its people step off and go in at the homes, and it sails back out', () => {
    const e = fakeEmpire({ chapter: 2, people: 4, homes: 8 });
    const { step, on, shape } = run(e);
    step(0.1);
    const lf = on().landfall!;
    expect(lf).not.toBeNull();
    // The berth is on the water, the shore point on land, and the way in is open water all along.
    expect(isLand(shape, lf.berth.x, lf.berth.z)).toBe(false);
    expect(isLand(shape, lf.shore.x, lf.shore.z)).toBe(true);
    for (let s = 1; s < FAR; s++) {
      const u = s / FAR;
      expect(isLand(shape, lf.berth.x + (lf.far.x - lf.berth.x) * u, lf.berth.z + (lf.far.z - lf.berth.z) * u)).toBe(false);
    }
    e.emit('settlers', { n: 4 });
    step(0.5);
    const k = on().skiffs[0]!;
    expect(k.phase).toBe('in');
    expect(Math.hypot(k.x - lf.berth.x, k.z - lf.berth.z)).toBeGreaterThan(FAR - 2);
    expect(k.people.length).toBe(4);
    for (let i = 0; i < 120 && on().skiffs[0]!.phase === 'in'; i++) step(0.5);
    expect(on().skiffs[0]!.phase).toBe('off');
    step(20);
    expect(on().skiffs[0]!.people.every((p) => p.at !== 'aboard')).toBe(true);
    for (let i = 0; i < 200 && on().housed < 4; i++) step(0.5);
    expect(on().housed).toBe(4);
    for (let i = 0; i < 200 && on().skiffs.length; i++) step(0.5);
    expect(on().skiffs.length).toBe(0);
  });

  test('never more than two skiffs at sea: the rest wait their turn', () => {
    const e = fakeEmpire({ chapter: 2 });
    const { step, on } = run(e);
    step(0.1);
    for (let i = 0; i < 4; i++) e.emit('settlers', { n: 2 });
    step(0.5);
    expect(on().skiffs.length).toBe(2);
    expect(on().queue).toBe(2);
  });

  test('the boats are seen (Round A): her sail shows at the edge of the light, she lands in landsIn seconds, and the count takes each as they step off', () => {
    const e = fakeEmpire({ chapter: 2, people: 4, homes: 12 });
    const { step, on, rec } = run(e);
    step(0.1);
    e.emit('boat', { n: 3, landsIn: 12 });
    step(0.1);
    const k = on().skiffs[0]!;
    expect(k.phase).toBe('in');
    // Just past the light's reach (10) from the fire: not far out in the mist.
    const d = Math.hypot(k.x - 20.5, k.z - 10.5);
    expect(d).toBeLessThan(13);
    expect(d).toBeGreaterThan(8);
    // Nobody is counted aboard before the rules count them.
    expect(aboardOn(rec.stage)).toBe(0);
    let t = 0.1;
    while (on().skiffs[0]!.phase === 'in' && t < 40) {
      step(0.1);
      t += 0.1;
    }
    expect(t).toBeGreaterThan(10.5);
    expect(t).toBeLessThan(13.5);
    // She lands: the rules count her people; the count leaves out those not yet on the sand.
    e.emit('settlers', { n: 3 });
    expect(on().skiffs.length).toBe(1);
    expect(aboardOn(rec.stage)).toBe(3);
    const seen: number[] = [];
    for (let i = 0; i < 100 && aboardOn(rec.stage) > 0; i++) {
      step(0.1);
      if (seen[seen.length - 1] !== aboardOn(rec.stage)) seen.push(aboardOn(rec.stage));
    }
    // One at a time.
    expect(seen).toEqual([3, 2, 1, 0]);
  });

  test('Home 05b: the boat promised in the night is the boat that comes, from where she lies, with whom she has aboard', () => {
    const e = fakeEmpire({ chapter: 2, people: 2, homes: 3 });
    const { rec, step, on } = run(e);
    step(0.1);
    const lf = on().landfall!;
    const one = new Walker(rec.stage, 1, 1);
    let taken = 0, let_go = 0;
    const lamp = { pose: () => undefined, release: () => void let_go++ };
    offerPromised(rec.stage, () => (taken++ ? null : { run: lf, s: FAR - 3.2, hull: rec.stage.spawnMesh(skiffMesh(), HIDDEN), boatman: new Walker(rec.stage, 1, 0), people: [one], lamp }));
    // The bed the fire's survivor was owed: no boat is called, the rules only count her in.
    e.emit('settlers', { n: 1 });
    step(0.2);
    expect(taken).toBe(1);
    const k = on().skiffs[0]!;
    expect(on().skiffs.length).toBe(1);
    expect(Math.hypot(k.x - lf.berth.x, k.z - lf.berth.z)).toBeLessThan(4);
    expect(k.people.length).toBe(1);
    for (let i = 0; i < 200 && on().housed < 1; i++) step(0.5);
    expect(on().housed).toBe(1);
    for (let i = 0; i < 200 && on().skiffs.length; i++) step(0.5);
    expect(on().skiffs.length).toBe(0);
    expect(let_go).toBe(1);
    // The next boat is an ordinary one, from far out.
    e.emit('settlers', { n: 1 });
    step(0.2);
    expect(Math.hypot(on().skiffs[0]!.x - lf.berth.x, on().skiffs[0]!.z - lf.berth.z)).toBeGreaterThan(FAR - 2);
    offerPromised(rec.stage, null);
  });

  test('Home 05b: where the shore nearest the cove has no way in, the next that has one is taken, the fire\u2019s bank first', () => {
    const { shape } = run(null);
    const cove = { x: 20, z: 3 };
    const first = findLandfall(shape, cove, null)!;
    // Shut the nearest out: the landfall is another shore, not none.
    const shut = (x: number, z: number): boolean => !(x === Math.floor(first.shore.x) && z === Math.floor(first.shore.z));
    const next = findLandfall(shape, cove, null, shut)!;
    expect(next).not.toBeNull();
    expect(Math.floor(next.shore.x) === Math.floor(first.shore.x) && Math.floor(next.shore.z) === Math.floor(first.shore.z)).toBe(false);
    expect(findLandfall(shape, cove, null, undefined, 9, { x: 20.5, z: 10.5 })).toEqual(first);
  });

  test('Sea 23: a dock on the water is no water for her: she never lands beside one nor comes in through it', () => {
    const { shape } = run(null);
    const cove = { x: 20, z: 3 };
    const first = findLandfall(shape, cove, null)!;
    // A run of docks out from that very shore, across her berth and her way in.
    const terrain = flatTerrain(3);
    const b = new TownBuilder(emptyWorld(3), terrain);
    b.house(22, 10).house(26, 12).path(22, 11, 26, 11);
    const sx = Math.floor(first.shore.x), sz = Math.floor(first.shore.z);
    const dx = Math.sign(Math.round(first.berth.x - first.shore.x)), dz = Math.sign(Math.round(first.berth.z - first.shore.z));
    for (let i = 1; i <= 4; i++) b.block('dock', sx + dx * i, 0, sz + dz * i);
    const docked = resolveShape(b.world, terrain);
    const lf = findLandfall(docked, cove, null)!;
    expect(lf).not.toBeNull();
    const dock = (x: number, z: number): boolean => b.world.blocks.has(key(Math.floor(x), 0, Math.floor(z)));
    expect(dock(lf.berth.x, lf.berth.z)).toBe(false);
    for (let s = 0; s <= FAR; s += 0.25) {
      const u = s / FAR;
      expect(dock(lf.berth.x + (lf.far.x - lf.berth.x) * u, lf.berth.z + (lf.far.z - lf.berth.z) * u)).toBe(false);
    }
  });

  test('sailing in is timed with its easing (more time for the last columns)', () => {
    expect(sailTime(FAR)).toBe(0);
    expect(sailTime(FAR - 10)).toBeGreaterThan(10);
    expect(sailTime(0)).toBeGreaterThan(sailTime(10));
  });

  test('she lands on the beach nearest the newest home, inside the light, in frame of the landing', () => {
    const { shape } = run(null);
    const fire = { x: 20.5, z: 10.5 };
    const fallback = findLandfall(shape, { x: 20, z: 3 }, null);
    const home = { x: 28, z: 6 };
    const lf = landfallFor(shape, home, fire, null, fallback, null)!;
    expect(Math.hypot(lf.shore.x - fire.x, lf.shore.z - fire.z)).toBeLessThanOrEqual(IN_FRAME + 1);
    expect(Math.hypot(lf.shore.x - home.x, lf.shore.z - home.z)).toBeLessThan(Math.hypot(fallback!.shore.x - home.x, fallback!.shore.z - home.z) + 0.01);
    // No shore in the light: the landing's own.
    expect(landfallFor(shape, home, fire, () => false, fallback, null)).toBe(fallback);
  });
});
