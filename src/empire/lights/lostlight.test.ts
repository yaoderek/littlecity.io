// A lost light (plan, Review Focus 2): a Lighthouse burnt puts its land under mist; the homes and producers
// there stop counting (people, rate) and come back whole when it is mended.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { packRuin } from '@/world/damage';
import { lightsOf, maskOf } from '../light';
import { createEmpire } from '../lights-api';
import { play, town } from './testing';
import { BOAT_EVERY } from './tuning';

/** A Lighthouse at (30, 30), the only great light; homes and a stall in its light. */
const lit = (b: TownBuilder) => {
  for (let y = 1; y <= 4; y++) b.block('lighthouse', 30, y, 30);
  b.house(34, 26, { w: 4, d: 2 });
  b.put('stall', 34, 30);
  // (Slice 04) A Stall with nothing reaching it sells nothing: an orchard feeds it.
  for (let x = 36; x <= 40; x += 2) for (let z = 33; z <= 35; z += 2) b.put('tree', x, z);
};
const burnt = (b: TownBuilder) => {
  lit(b);
  for (let y = 1; y <= 4; y++) b.edit({ type: 'setRuin', cell: key(30, y, 30), ruin: packRuin({ stage: 3, cause: 'fire' }) });
};
function shown(build: (b: TownBuilder) => void) {
  const t = town(build);
  const mask = maskOf(48, lightsOf(t.world, t.shape, []), new Uint8Array(48 * 48));
  return { t, mask };
}

describe('a lost light', () => {
  test('sleeps its land: its people and rate leave the counts, and all of it returns when mended', () => {
    const e = createEmpire(1, null, 0);
    const empty = town(() => {});
    e.see(empty.world, empty.shape, empty.dressing, null);
    const before = shown(lit);
    expect(before.mask.clear(34, 26)).toBe(true);
    e.see(before.t.world, before.t.shape, before.t.dressing, before.mask);
    let at = play(e, BOAT_EVERY * 3);
    expect(e.people).toBe(4);
    expect(e.rate).toBeGreaterThan(0);
    const people = e.people;
    const rate = e.rate;
    const gold = e.gold;

    const dark = shown(burnt);
    expect(dark.mask.clear(34, 26)).toBe(false);
    e.see(dark.t.world, dark.t.shape, dark.t.dressing, dark.mask);
    expect(e.people).toBe(0);
    expect(e.homes).toBe(0);
    expect(e.rate).toBe(0);
    expect(e.producers().length).toBe(0);
    at = play(e, 120, at);
    expect(e.gold).toBe(gold); // nothing earned under mist
    expect(e.boatDue).toBeNull(); // nobody sails to a dark shore

    e.see(before.t.world, before.t.shape, before.t.dressing, before.mask); // mended
    expect(e.people).toBe(people);
    expect(e.rate).toBeCloseTo(rate, 6);
    // And it survives a save while dark.
    e.see(dark.t.world, dark.t.shape, dark.t.dressing, dark.mask);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), at.now);
    back.see(before.t.world, before.t.shape, before.t.dressing, before.mask);
    expect(back.people).toBe(people);
  });
});
