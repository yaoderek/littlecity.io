// What the Red Sails show from the rules, noticing, and an assault's way (./plan.ts).

import { describe, expect, test } from 'vitest';
import { abreast, ABREAST, harbourShow, smooth, Voyage, Way, withinNotice } from './plan';
import { lyingAt } from './nations.system';

const full = { strength: 5, garrison: 20, weakenedFor: 0, beaten: false };

describe('the harbour follows the rules', () => {
  test('full strength: five ships, four lookouts, two guards, crews at work, banners flying', () => {
    expect(harbourShow(full, 6, 2, 0)).toEqual({ ships: 5, hauled: 0, lookouts: 4, guards: 2, crews: 3, flying: true });
  });
  test('weakened: a ship fewer, one or two hauled out, fewer on the walls', () => {
    const h = harbourShow({ strength: 4, garrison: 16, weakenedFor: 1200, beaten: false }, 6, 2, 0);
    expect(h.ships).toBe(4);
    expect(h.hauled).toBe(2);
    expect(h.lookouts).toBe(3);
    expect(h.guards).toBe(1);
  });
  test('an assault out: those ships are not in harbour', () => {
    expect(harbourShow(full, 6, 2, 3).ships).toBe(2);
    expect(harbourShow(full, 6, 2, 7).ships).toBe(0);
  });
  test('beaten: the ships it had lie on, nobody on the walls, the banners down', () => {
    const h = harbourShow({ strength: 0, garrison: 0, weakenedFor: 0, beaten: true }, 6, 2, 0, 3);
    expect(h).toEqual({ ships: 3, hauled: 0, lookouts: 0, guards: 0, crews: 0, flying: false });
  });
  test('the berths: an assault’s leave theirs empty, the sea fight takes the first that lie there', () => {
    expect(lyingAt(6, 5, new Set(), 0)).toEqual([true, true, true, true, true, false]);
    expect(lyingAt(6, 2, new Set([2, 3, 4]), 0)).toEqual([true, true, false, false, false, false]);
    expect(lyingAt(6, 5, new Set(), 2)).toEqual([false, false, true, true, true, false]);
  });
});

describe('noticing', () => {
  const size = 64;
  const waters = { x: 40, z: 40, r: 6 };
  test('nothing seen near their waters: not noticed', () => {
    const bytes = new Uint8Array(size * size);
    bytes[2 + 2 * size] = 2;
    expect(withinNotice(bytes, size, waters, 20)).toBe(false);
  });
  test('an explored column within the reach of their waters’ edge: noticed', () => {
    const bytes = new Uint8Array(size * size);
    bytes[40 + 15 * size] = 1; // 25 from the middle: 19 from the edge
    expect(withinNotice(bytes, size, waters, 20)).toBe(true);
    expect(withinNotice(bytes, size, waters, 18)).toBe(false);
  });
});

describe('an assault’s voyage', () => {
  const way = new Way(smooth([{ x: 10, z: 10 }, { x: 10, z: 60 }, { x: 60, z: 100 }]));
  const exits = [0, 1, 2].map((k) => new Way([{ x: 4 + k * 3, z: 2 }, { x: 4 + k * 3, z: 6 }, { x: 10, z: 10 }]));
  test('each lies at her berth until she casts off, rows out, sails the way, and they lie abreast at its end', () => {
    const v = new Voyage(way, exits, 1.7, { row: 0.9, delay: 4 });
    // At first: all at their berths, none under sail.
    for (let k = 0; k < 3; k++) {
      const s = v.ship(k);
      expect(s.x).toBeCloseTo(4 + k * 3, 5);
      expect(s.under).toBe(false);
    }
    let t = 0;
    while (!v.arrived && t < 400) {
      v.step(0.1);
      t += 0.1;
    }
    expect(v.arrived).toBe(true);
    expect(t).toBeLessThanOrEqual(v.seconds + 0.2);
    // Abreast as the raid's fleet comes out of the mist: 0, +5, −5 across the way's heading at its end.
    const end = way.at(way.length);
    for (let k = 0; k < 3; k++) {
      const s = v.ship(k);
      const side = (s.x - end.x) * -end.dz + (s.z - end.z) * end.dx;
      expect(side).toBeCloseTo(abreast(k), 1);
      expect(s.under).toBe(false);
    }
    expect(abreast(1)).toBe(ABREAST);
    expect(abreast(2)).toBe(-ABREAST);
  });
  test('turned back, they sail home to their berths', () => {
    const v = new Voyage(way, exits, 1.7, { row: 0.9, delay: 4 });
    for (let i = 0; i < 4000 && !v.arrived; i++) v.step(0.1);
    v.goHome();
    for (let i = 0; i < 4000 && !v.docked; i++) v.step(0.1);
    expect(v.docked).toBe(true);
    expect(v.ship(1).x).toBeCloseTo(7, 5);
  });
  test('moves smoothly: no ship jumps between frames', () => {
    const v = new Voyage(way, exits, 1.7, { row: 0.9, delay: 4 });
    let was = [0, 1, 2].map((k) => v.ship(k));
    for (let i = 0; i < 1200; i++) {
      v.step(1 / 30);
      const now = [0, 1, 2].map((k) => v.ship(k));
      now.forEach((s, k) => expect(Math.hypot(s.x - was[k]!.x, s.z - was[k]!.z)).toBeLessThan(0.4));
      was = now;
    }
  });
});
