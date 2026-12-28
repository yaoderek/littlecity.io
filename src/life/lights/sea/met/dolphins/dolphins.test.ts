// Dolphins that speed her up (Sea 36): 30% quicker, eased in over a second, while they ride with her; longer on a steady
// course, never past the most; none with a fight on, and off at once when one comes; nothing to shoot; gone with the helm.
import { describe, expect, test } from 'vitest';
import { foesOf } from '@/empire/lights/fighting/foes';
import { seaWith } from '../kit/testing';
import dolphins, { DOLPHINS } from './dolphins.rules';

/** Under way straight, a pod dealt, run till it rides. */
function riding(o: Parameters<typeof seaWith>[1] = {}) {
  const s = seaWith([], o);
  s.helm.throttle = 1;
  s.run(20);
  const plain = s.boat.speed;
  s.d.prepare('dolphins');
  expect(s.run(DOLPHINS.come + 2, undefined, () => s.pods.riding)).toBe(true);
  return { s, plain };
}

describe('dolphins', () => {
  test('30% quicker with them, eased in over a second, and back to her own pace after', () => {
    const { s, plain } = riding();
    expect(s.pods.pace).toBeLessThan(1.02);
    s.run(0.5);
    expect(s.pods.pace).toBeGreaterThan(1.1);
    expect(s.pods.pace).toBeLessThan(1.2);
    s.run(0.6);
    expect(s.pods.pace).toBeCloseTo(1.3, 5);
    s.run(8);
    expect(s.boat.speed / plain).toBeGreaterThan(1.27);
    expect(s.boat.speed / plain).toBeLessThan(1.33);
    s.run(60, undefined, () => !s.pods.riding);
    s.run(1.1);
    expect(s.pods.pace).toBe(1);
    s.run(8);
    expect(s.boat.speed / plain).toBeLessThan(1.03);
    expect(s.pods.now).toBeNull();
  });

  test('about 20 s with her turning, longer on a steady course, never past the most', () => {
    const a = riding().s, t0 = a.played();
    a.run(90, () => (a.helm.steer = 1), () => !a.pods.riding);
    const turning = a.played() - t0;
    expect(turning).toBeGreaterThan(18);
    expect(turning).toBeLessThan(23);
    const b = riding().s, t1 = b.played();
    b.run(90, undefined, () => !b.pods.riding);
    const steady = b.played() - t1;
    expect(steady).toBeGreaterThan(turning * 1.7);
    expect(steady).toBeLessThanOrEqual(DOLPHINS.most + 0.2);
  });

  test('never in a fight: an armed foe near, they are off at once and carry her no more', () => {
    const { s } = riding();
    s.run(3);
    expect(s.pods.pace).toBeCloseTo(1.3, 5);
    s.ctx().claimFoes('test-foe', () => [{ id: 'test-foe-1', x: s.boat.x + 12, z: s.boat.z, hits: 4, taken: 0, afloat: true, armed: { reach: 10, lay: 3, wait: 8, reload: 11 } }], () => {});
    s.run(0.1);
    expect(s.pods.riding).toBe(false);
    s.run(DOLPHINS.ease + 0.1);
    expect(s.pods.pace).toBe(1);
    // And none comes while it is there.
    s.run(10);
    expect(s.pods.now).toBeNull();
    s.d.prepare('dolphins');
    s.run(5);
    expect(s.pods.now).toBeNull();
  });

  test('nothing of theirs can be shot, and the helm left they are gone', () => {
    const { s } = riding();
    s.run(2);
    expect(foesOf(s.ctx())).toEqual([]);
    s.her.helm = false;
    // (Sea 52: off ahead and away, not gone before her eyes.)
    for (let t = 0; t < 6; t += 0.05) s.d.step(0.05, s.her);
    expect(s.pods.now).toBeNull();
    expect(s.pods.pace).toBe(1);
  });

  test('lying still they do not carry her, and go; none in cold water; a broken bag reads as none', () => {
    const { s } = riding();
    s.helm.throttle = 0;
    s.run(DOLPHINS.idle + 6, undefined, () => !s.pods.riding);
    expect(s.pods.riding).toBe(false);
    s.run(1.2);
    expect(s.pods.pace).toBe(1);
    const cold = seaWith([], { at: { x: 900, z: 200 } });
    cold.helm.throttle = 1;
    cold.run(5);
    cold.d.prepare('dolphins');
    cold.run(3);
    expect(cold.pods.now).toBeNull();
    for (const bag of [null, 7, [], { last: 'x' }, { last: Infinity }]) expect(dolphins.read(bag)).toEqual({ last: null });
  });
});
