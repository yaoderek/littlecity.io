// Fishing (Life 01): a haul in a shoal pays its fish's gold once and thins the shoal; it comes back after
// FISHING.again seconds of play; the bag saves; the first shoal is seen once. The net's question answers yes until
// the shop answers. The scene opens as the shell opens it, her ship at the helm just short of a shoal, bow on it.
import { PAY } from '@/empire/lights/sea/pay';
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { watersOf } from '@/life/lights/sea/life/waters';
import fishing, { FISHING } from './fishing.rules';
import { answerHasNet, hasNet } from './net';
import { catchOf, SPOTS, spotsOf } from './spots';

function sea() {
  const e = createEmpire(1, null, 0, [fishing]);
  let play = 0;
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) e.tick(play * 1000, play++);
    e.tick(play * 1000, play);
  };
  return { e, f: contentOf(e, fishing)!, run, gold: () => (e.snapshot() as { gold: number }).gold };
}

describe('fishing', () => {
  test('a haul pays its fish’s gold once, the shoal thins, and comes back', () => {
    const { f, run, gold } = sea();
    run(2);
    const before = gold();
    expect(f.thin('fishing:3,4')).toBe(false);
    expect(f.haul('fishing:3,4', 100, 120, 'mackerel')).toBe(PAY.fish.mackerel[0]);
    run(1);
    expect(gold()).toBe(before + PAY.fish.mackerel[0]);
    expect(f.caught).toBe(1);
    expect(f.thin('fishing:3,4')).toBe(true);
    expect(f.haul('fishing:3,4', 100, 120, 'mackerel')).toBe(0);
    expect(f.haul('fishing:5,4', 160, 120, 'tuna')).toBe(PAY.fish.tuna[0]);
    run(FISHING.again + 2);
    expect(f.thin('fishing:3,4')).toBe(false);
  });

  test('the first shoal is seen once; the bag saves; a broken bag reads as new', () => {
    const { e, f } = sea();
    expect(f.see()).toBe(true);
    expect(f.see()).toBe(false);
    f.haul('a', 1, 1, 'cod');
    const back = contentOf(createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [fishing]), fishing)!;
    expect(back.seen).toBe(true);
    expect(back.caught).toBe(1);
    expect(back.thin('a')).toBe(true);
    expect(fishing.read({ thin: 'x', seen: 3, caught: -2 })).toEqual({ thin: {}, seen: false, caught: 0 });
  });

  test('has she a net: yes until the shop answers', () => {
    expect(hasNet(null)).toBe(true);
    answerHasNet((ship) => ship === 4);
    expect(hasNet(null)).toBe(false);
    expect(hasNet(4)).toBe(true);
    answerHasNet(null);
    expect(hasNet(2)).toBe(true);
  });

  test('fishing-spot: her ship at the helm a few columns short of a shoal, her bow on it', () => {
    const b = readyBoot(new URLSearchParams('empire=new&ready=fishing-spot&seed=7'), 1_800_000_000_000, []);
    const v = b.state.voyage as { x: number; z: number; heading: number };
    const w = watersOf(b.terrain);
    const spot = spotsOf(7).near(w, v.x, v.z, 30, 1)[0]!;
    expect(spot).toBeTruthy();
    const d = Math.hypot(spot.x - v.x, spot.z - v.z);
    expect(d).toBeGreaterThan(SPOTS.radius);
    expect(d).toBeLessThan(14);
    const [fx, fz] = directionOf(v.heading);
    expect(((spot.x - v.x) * fx + (spot.z - v.z) * fz) / d).toBeGreaterThan(0.9);
    expect(['cod', 'mackerel', 'snapper', 'tuna']).toContain(catchOf(w, spot));
  }, 240_000);
});
