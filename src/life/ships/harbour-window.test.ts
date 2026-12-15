// Platform 14c: on a big map a harbour plans its ships' ways inside a window round the berth (visit.ts
// HARBOUR_WINDOW), so a visit's planning costs the window, not the map: the same harbour in the middle of a map
// half again and twice as wide plans the very same way in and out (moved with it), over a search of the same size.
// A way beyond the window's edge is out at sea: it is checked clear all along, past the edge too.

import { afterAll, describe, expect, it } from 'vitest';
import { columnIndex, setMapSize, withScanBox } from '@/core/grid';
import { hullSize, SEA_MARGIN } from '@/rules/life/berths.fact';
import { graphFrom, inSeaWindow, mooringAt, pathClear, planArrival, planDeparture, SEA_WINDOW_PAD, seaFieldUncached, type Voyage } from '@/rules/life/ship-routes';
import { SHIPS } from '@/style/ships';
import { HARBOUR_WINDOW } from './visit';

afterAll(() => setMapSize(48));

const W = HARBOUR_WINDOW;

/** An island with a quay on its east face, at the middle of the map, and (`rock`) a reef just past the window. */
function harbourAt(size: number, rock: boolean) {
  setMapSize(size);
  const c = size / 2;
  const mask = new Uint8Array(size * size);
  for (let z = c - 8; z < c + 8; z++) for (let x = c - 10; x < c + 6; x++) mask[columnIndex(x, z)] = 1;
  // Another island off to the west, inside the window.
  for (let z = c - 30; z < c - 18; z++) for (let x = c - 50; x < c - 36; x++) mask[columnIndex(x, z)] = 1;
  const h = hullSize('galleon');
  const m = mooringAt(h, { ax: c + 6, az: c - 5, dx: 0, dz: 1, len: 10, ox: 1, oz: 0 }, 1, SHIPS.alongside, SHIPS.warpGap);
  const cx = Math.floor(m.x), cz = Math.floor(m.z);
  // A reef all along the east edge of the window, a few columns beyond it.
  if (rock) for (let z = cz - W - 10; z < cz + W + 10; z++) for (let x = cx + W + 3; x < cx + W + 5; x++) mask[columnIndex(x, z)] = 1;
  const box = [cx - W, cz - W, cx + W, cz + W] as const;
  const field = withScanBox(box[0] - SEA_WINDOW_PAD, box[1] - SEA_WINDOW_PAD, box[2] + SEA_WINDOW_PAD, box[3] + SEA_WINDOW_PAD, () => seaFieldUncached(mask));
  const plan = <T>(fn: () => T): T => inSeaWindow(box[0], box[1], box[2], box[3], fn);
  return { c, h, m, field, plan };
}

/** Two voyages are the same way, one moved by (d, d): the same edge, swing and points (to rounding). */
function sameWay(a: Voyage, b: Voyage, d: number): void {
  expect([b.edge.side, b.swing, b.path.points.length]).toEqual([a.edge.side, a.swing, a.path.points.length]);
  let worst = 0;
  a.path.points.forEach(([x, z], i) => (worst = Math.max(worst, Math.abs(b.path.points[i]![0] - x - d), Math.abs(b.path.points[i]![1] - z - d))));
  expect(worst).toBeLessThan(1e-6);
}

describe('a harbour on a big map plans in a window round its berth (Platform 14c)', () => {
  it('plans the very same ways (moved with it) on a map half again and twice as wide, over a search of the window', () => {
    const ways: [Voyage, Voyage, number][] = [];
    const searched: number[] = [];
    for (const size of [256, 384, 512]) {
      const { c, h, m, field, plan } = harbourAt(size, false);
      const arrive = plan(() => planArrival(field, h, m, SHIPS.edgeIn, SEA_MARGIN, 0.4));
      const leave = plan(() => planDeparture(field, h, m, SHIPS.edgeIn, SEA_MARGIN, 0.7));
      expect(arrive).not.toBeNull();
      expect(leave).not.toBeNull();
      ways.push([arrive!, leave!, c]);
      searched.push(plan(() => graphFrom(field, [m.wx + 6, m.wz], h.halfBeam + SEA_MARGIN)).cost.length);
      // Its way in starts out at sea past the window's edge and is clear all along.
      expect(pathClear(field, h, arrive!.path, SEA_MARGIN, 0, arrive!.path.length - (h.bow - h.stern) * 1.6)).toBe(true);
    }
    for (const [a, l, c] of ways.slice(1)) {
      sameWay(ways[0]![0], a, c - ways[0]![2]);
      sameWay(ways[0]![1], l, c - ways[0]![2]);
    }
    expect(searched).toEqual([(2 * W) ** 2, (2 * W) ** 2, (2 * W) ** 2]);
  });

  it('never comes up or goes down over the window edge through a reef just beyond it', () => {
    for (const size of [256, 512]) {
      const { h, m, field, plan } = harbourAt(size, true);
      for (const pick of [0, 0.3, 0.6, 0.9]) {
        const arrive = plan(() => planArrival(field, h, m, SHIPS.edgeIn, SEA_MARGIN, pick));
        const leave = plan(() => planDeparture(field, h, m, SHIPS.edgeIn, SEA_MARGIN, pick));
        for (const v of [arrive, leave]) {
          if (!v) continue;
          // Not over the east edge (the reef lies past it), and clear all along.
          expect(v.edge.side).not.toBe(1);
          expect(pathClear(field, h, v.path, 0, 0, v.path.length)).toBe(true);
        }
      }
    }
  });
});
