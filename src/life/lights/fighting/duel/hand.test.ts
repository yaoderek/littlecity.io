// The duel tuned by a seeded hand (order 05c; her gun aimed by her hand since order 10a): three hands, twenty seeded
// fights each, in the rules alone (./hand.ts). Aiming where the sloop is and never turning away loses nearly always;
// leading it and turning hard at about half its shots wins most, in a minute or more; leading it and turning at every
// shot wins nearly always, in about a minute. The numbers are in order 10a's Result.
import { beforeAll, describe, expect, test } from 'vitest';
import { appendFileSync } from 'node:fs';
import { rand } from '@/core/rand';
import { loadContentRules } from '@/empire/lights/shared/content';
import { fight, hand } from './hand';
import { FULL } from '../../../../../tests/helpers/tier';

describe('the duel against a seeded hand', () => {
  beforeAll(async () => {
    await loadContentRules();
  }, 60_000);

  test('a hard turn while its ring closes spoils the shot; holding her course does not', () => {
    // (Seed 2 since Fighting 32: with the long gun's reach at 19 she ends seed 4's sloop before it lands a ball when she holds her course.)
    const held = fight(2, () => false), turned = fight(2, () => true);
    expect(held.shots).toBeGreaterThan(0);
    expect(held.spoiled).toBeLessThanOrEqual(1);
    expect(turned.spoiled).toBeGreaterThanOrEqual(turned.shots - 1);
    expect(turned.taken).toBeLessThan(held.taken);
  }, 60_000);

  // (Platform 32) The hulls' promise in the gate on five fights a hand; the twenty-fight tuning record in the full run.
  test('alongside, not through: the hulls never overlap, five seeded fights a hand', () => {
    for (const h of [hand(() => false, 5, 'now'), hand((seed, shot) => rand(seed, 'half', shot) < 0.5, 5), hand(() => true, 5)])
      for (const f of h.fights) {
        expect(f.grappledGap).toBeGreaterThanOrEqual(0);
        expect(f.leastGap).toBeGreaterThanOrEqual(0);
        for (const a of f.square) expect(a).toBeLessThanOrEqual(15);
      }
  }, 60_000);

  test.runIf(FULL)('three hands, twenty seeded fights each', () => {
    const never = hand(() => false, 20, 'now');
    const half = hand((seed, shot) => rand(seed, 'half', shot) < 0.5);
    const every = hand(() => true);
    if (process.env.DUEL_HAND)
      for (const [name, h] of [['never', never], ['half', half], ['every', every]] as const)
        appendFileSync(process.env.DUEL_HAND, [name, h.wins, h.seconds.join(','), 'given', h.given, 'taken', h.taken, 'takenWon', h.fights.filter((f) => f.won).map((f) => f.taken).join(','), 'fired', h.fights.reduce((n, f) => n + f.fired, 0), 'shots', h.shots, 'spoiled', h.spoiled, 'least', Math.min(...h.fights.map((f) => f.leastGap)).toFixed(2), 'grappled', Math.min(...h.fights.map((f) => f.grappledGap)).toFixed(2)].join(' ') + '\n');
    // Alongside, not through: grapnels thrown beam to beam on most approaches, and the hulls (drawn long, the beam
    // the claim says) never overlap at any tick, on any hand: not when she holds her course, nor when her own hard
    // turns run her into it (05e).
    expect(never.fights.filter((f) => f.grapnels > 0).length).toBeGreaterThanOrEqual(15);
    for (const f of [...never.fights, ...half.fights, ...every.fights]) {
      expect(f.grappledGap).toBeGreaterThanOrEqual(0);
      expect(f.leastGap).toBeGreaterThanOrEqual(0);
      // Square on at every throw of the grapnels: its hull within 15 degrees of parallel to hers.
      for (const a of f.square) expect(a).toBeLessThanOrEqual(15);
    }
    expect(never.wins).toBeLessThanOrEqual(4);
    // Order 10a: her hand aims. Where the sloop is now mostly misses it under way; led, most balls hit.
    expect(never.given).toBeLessThan(never.fights.reduce((n, f) => n + f.fired, 0) * 0.5);
    // (Its spoils are its own gentle helm edging off: at full gentle lock she turns 18 to 19 degrees a second, a hair
    // under DUEL.hard's 20 and over it on some ticks. Square-on grapnels (05e) keep the sloop near a little longer:
    // 28 of 96, was 20 of 98.)
    expect(never.spoiled).toBeLessThan(never.shots * 0.3);
    expect(half.wins).toBeGreaterThanOrEqual(15);
    const won = (h: typeof half): number[] => h.fights.filter((f) => f.won).map((f) => f.seconds).sort((a, b) => a - b);
    // (Its winning fights: none under 45 s or over 120, half of them a minute or more.)
    expect(Math.min(...won(half))).toBeGreaterThan(45);
    expect(Math.max(...won(half))).toBeLessThanOrEqual(120);
    expect(won(half)[Math.floor(half.wins / 2)]).toBeGreaterThanOrEqual(57);
    expect(half.spoiled).toBeGreaterThan(half.shots / 3);
    expect(every.wins).toBeGreaterThanOrEqual(18);
    expect(Math.min(...every.seconds)).toBeGreaterThan(45);
    // About a minute: its middle fight between 55 and 75 s.
    expect(won(every)[10]).toBeGreaterThanOrEqual(55);
    expect(won(every)[10]).toBeLessThanOrEqual(75);
    expect(every.spoiled).toBeGreaterThan(every.shots * 0.85);
  }, 240_000);
});
