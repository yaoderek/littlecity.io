// (Sea 34) The click on the shipyard: met on its own pieces (each Dock, its houses, the room over the slip), taken
// whatever is in hand, never beside it, and never on a pale square of its next part (that click builds the part).
import { expect, test } from 'vitest';
import { CELL_H, SEA_Y } from '@/core/grid';
import type { Yard } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import { tapAt, tapTargetAt, tapsDrawn, addTapTargets } from '../taps';
import { onNextPart, rayBox, yardBoxes, yardHit, yardOnScreen } from './yard-hover';

/** A yard of two tiers out along +x from the shore at x 10: the slip of four Docks (10–11 by 20–21), a small house behind. */
const yard = (grow: Yard['grow'] = { part: 'long', cols: [{ x: 12, z: 20 }, { x: 12, z: 21 }, { x: 13, z: 20 }, { x: 13, z: 21 }], y: 0 }): Pick<Yard, 'pieces' | 'grow'> => ({
  pieces: [
    { kind: 'slip', cols: [{ x: 10, z: 20 }, { x: 10, z: 21 }, { x: 11, z: 20 }, { x: 11, z: 21 }], y: 0, dx: 1, dz: 0, n: 2, x: 10, z: 20 },
    { kind: 'shed', cols: [{ x: 7, z: 20 }, { x: 7, z: 21 }, { x: 8, z: 20 }, { x: 8, z: 21 }], y: 2, dx: 1, dz: 0, n: 2, x: 7, z: 20 },
  ],
  grow,
});
const down = (x: number, z: number) => ({ o: { x, y: 40, z }, d: { x: 0, y: -1, z: 0 } });
const slant = (x: number, z: number, y = 0) => {
  // From up and to the side, as the builder's view looks (yaw 45, pitch 35), aimed at (x, y, z).
  const d = { x: -0.58, y: -0.57, z: -0.58 };
  const l = Math.hypot(d.x, d.y, d.z);
  const u = { x: d.x / l, y: d.y / l, z: d.z / l };
  return { o: { x: x - u.x * 50, y: y - u.y * 50, z: z - u.z * 50 }, d: u };
};

test('its boxes: each Dock to a cell up, the room for a hull over the slip, each house its storeys and roof', () => {
  const b = yardBoxes(yard());
  expect(b).toHaveLength(8);
  expect(b[0]).toEqual({ x0: 10, y0: 0, z0: 20, x1: 11, y1: SEA_Y + 2.2, z1: 21 });
  expect(b[4]!.y0).toBeCloseTo(2 * CELL_H);
  expect(b[4]!.y1).toBeCloseTo(3 * CELL_H + 0.75);
  expect(yardBoxes({ pieces: [] })).toEqual([]);
  expect(yardBoxes({})).toEqual([]);
});

test('a ray meets a box, or misses it', () => {
  const box = { x0: 0, y0: 0, z0: 0, x1: 1, y1: 1, z1: 1 };
  expect(rayBox({ x: 0.5, y: 10, z: 0.5 }, { x: 0, y: -1, z: 0 }, box)).toBeCloseTo(9);
  expect(rayBox({ x: 1.5, y: 10, z: 0.5 }, { x: 0, y: -1, z: 0 }, box)).toBeNull();
  expect(rayBox({ x: -5, y: 0.5, z: 0.5 }, { x: 1, y: 0, z: 0 }, box)).toBeCloseTo(5);
});

test('the yard is met on any of its pieces, not beside them', () => {
  const y = yard();
  for (const [x, z] of [[10.5, 20.5], [11.5, 21.5], [7.5, 20.5], [8.9, 21.9]] as const) expect(yardHit(y, down(x, z).o, down(x, z).d)).not.toBeNull();
  // Beside the slip, past the house, on the shore between them.
  for (const [x, z] of [[10.5, 22.5], [6.5, 20.5], [9.5, 20.5], [10.5, 19.5]] as const) expect(yardHit(y, down(x, z).o, down(x, z).d)).toBeNull();
  // From the builder's slanted view too: aimed at the house's walls and at the slip's deck.
  expect(yardHit(y, slant(8, 21, 2.4).o, slant(8, 21, 2.4).d)).not.toBeNull();
  expect(yardHit(y, slant(11, 21).o, slant(11, 21).d)).not.toBeNull();
});

test('a click on a pale square of its next part is not the yard\'s: it builds the part', () => {
  const y = yard();
  expect(onNextPart(y, down(12.5, 20.5).o, down(12.5, 20.5).d)).toBe(true);
  expect(yardHit(y, down(12.5, 20.5).o, down(12.5, 20.5).d)).toBeNull();
  // Seen past the slip's room from the slant, a square behind it is still the builder's.
  expect(yardHit(y, slant(12.5, 20.5).o, slant(12.5, 20.5).d)).toBeNull();
  // At the top (no next part), or the next part's squares not drawn (cramped), the slip is the yard's as ever.
  expect(onNextPart(yard(null), down(12.5, 20.5).o, down(12.5, 20.5).d)).toBe(false);
  expect(onNextPart(yard({ part: 'loft', cols: [], y: 2, cramped: true }), down(10.5, 20.5).o, down(10.5, 20.5).d)).toBe(false);
  // A house's squares lie on its ground's top.
  const house = yard({ part: 'shed', cols: [{ x: 3, z: 3 }], y: 2 });
  const r = { o: { x: 3.5, y: 40, z: 3.5 }, d: { x: 0, y: -1, z: 0 } };
  expect(onNextPart(house, r.o, r.d)).toBe(true);
});

test("the town's taps: the yard's card opens with an empty hand, the hand shows over it then; with a piece in hand the click and the preview are the piece's", () => {
  const stage = {} as LifeStage;
  const y = yard();
  let opened = 0, card = 0;
  addTapTargets(stage, () => [
    { hit: (o, d) => yardHit(y, o, d), act: () => void opened++, card: true, shows: true },
    // Another building's card (Slice 04f): never with a piece in hand.
    { hit: (o, d) => (Math.abs(o.x + d.x * 40 - 30.5) < 0.5 && Math.abs(o.z + d.z * 40 - 30.5) < 0.5 ? 39 : null), act: () => void card++, card: true },
  ]);
  const ray = (x: number, z: number) => ({ origin: [x, 40, z] as const, dir: [0, -1, 0] as const });
  expect(tapAt(stage, ray(10.5, 20.5), { held: true })).toBe(false);
  expect(opened).toBe(0);
  expect(tapAt(stage, ray(7.5, 21.5), { held: false })).toBe(true);
  expect(opened).toBe(1);
  // On the next part's square, and beside the yard: the builder's.
  expect(tapAt(stage, ray(12.5, 21.5), { held: true })).toBe(false);
  expect(tapAt(stage, ray(10.5, 23.5), { held: true })).toBe(false);
  expect(opened).toBe(1);
  // The other card: not with a piece in hand.
  expect(tapAt(stage, ray(30.5, 30.5), { held: true })).toBe(false);
  expect(card).toBe(0);
  // The hand and no preview over the yard; nothing over the next part's square.
  expect(tapTargetAt(stage, ray(11.5, 20.5))).not.toBeNull();
  expect(tapsDrawn(stage, ray(11.5, 20.5))).toBe(true);
  expect(tapTargetAt(stage, ray(11.5, 20.5), true)).toBeNull();
  expect(tapsDrawn(stage, ray(11.5, 20.5), true)).toBe(false);
  expect(tapsDrawn(stage, ray(12.5, 20.5))).toBe(false);
});

test('what the hover draws: a shape a piece and the tag over the highest house', () => {
  const s = yardOnScreen(yard(), ([x, y, z]) => [x * 10 - z * 10, (x + z) * 5 - y * 20]);
  expect(s?.shapes).toHaveLength(2);
  const houseTop = Math.min(...s!.shapes[1]!.map((p) => p[1]));
  expect(s!.tag[1]).toBeCloseTo(houseTop);
  expect(yardOnScreen({ pieces: [] }, () => [0, 0])).toBeNull();
});
