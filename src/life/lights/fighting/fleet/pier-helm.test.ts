// (Lighthouses 08c, Slice 05b, Sea 27) Any ship of hers is hers to sail from the builder's view: which ships are looked
// at, and the one under the pointer found by her drawing as laid on the screen (never the neighbour's). (The click is
// the helm job's `askHelm`: src/empire/jobs/helm.test.ts.)
import { describe, expect, test } from 'vitest';
import { rigOf } from '@/parts/actors/ships/rig';
import type { FleetShipView } from './fleet.rules';
import { boatParts, inside, outline, PIER_HELM, pierHelmShips, pointedAt, shipParts, under, type OnScreen, type P2 } from './pier-helm';

const ship = (ship: number | 'first', o: Partial<FleetShipView> = {}): FleetShipView => ({
  ship, key: ship === 'first' ? 'first' : `cog-${ship}`, kind: ship === 'first' ? 'first' : 'cog', x: 0, z: 0, heading: 0,
  out: false, order: null, following: false, lies: 'home', helm: false, guns: 0, ...o,
});

describe('her ships, each hers to sail', () => {
  test('every ship of hers wherever she lies (out, following, the first boat) but the one at the helm and the voyage\'s own; none while she is at a helm', () => {
    const all = [ship('first'), ship(1), ship(2, { out: true }), ship(3, { helm: true }), ship(4, { kind: 'galleon', key: 'galleon-4' }), ship(5, { out: true, following: true }), ship(6, { x: NaN })];
    expect(pierHelmShips(all, false).map((s) => s.ship)).toEqual([1, 2, 4, 5]);
    // (The voyage's craft a cog she last sailed: the first boat is looked at as one more.)
    expect(pierHelmShips(all, false, 1).map((s) => s.ship)).toEqual(['first', 2, 4, 5]);
    expect(pierHelmShips(all, true)).toEqual([]);
    expect(pierHelmShips(Array.from({ length: 20 }, (_, i) => ship(i + 1)), false)).toHaveLength(PIER_HELM.cap);
  });
});

describe('(Sea 27) the ship under the pointer, by her drawing', () => {
  /** A ship drawn on the screen: her hull a rectangle, one mast standing up from its middle to `top`. */
  const drawn = (x0: number, x1: number, y0: number, y1: number, top: number, z: number): OnScreen => ({
    hull: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
    lines: [{ a: [(x0 + x1) / 2, y0], b: [(x0 + x1) / 2, top], w: 4 }],
    room: [],
    mid: [0, 0, z],
  });
  const depth = (s: OnScreen): number => s.mid[2];

  test('on her hull, or on her mast, she is pointed at; beside her, nothing', () => {
    const a = drawn(100, 200, 300, 330, 200, 10);
    expect(pointedAt([150, 315], [a], depth)).toBe(0);
    expect(pointedAt([152, 230], [a], depth)).toBe(0);
    expect(pointedAt([150 + 2 + PIER_HELM.pad + 3, 230], [a], depth)).toBe(-1);
    expect(pointedAt([240, 315], [a], depth)).toBe(-1);
    expect(pointedAt(null, [a], depth)).toBe(-1);
  });

  test('ships side by side: the one whose hull is under the pointer, never her neighbour\'s (whose mast rises over her)', () => {
    // Two cogs side by side, the second's mast high over the first's hull's right end on the screen.
    const a = drawn(100, 200, 300, 330, 200, 10), b = drawn(205, 305, 290, 320, 120, 12);
    expect(pointedAt([120, 315], [a, b], depth)).toBe(0);
    expect(pointedAt([280, 305], [a, b], depth)).toBe(1);
    // Where both are drawn, the nearer the eye.
    const c = drawn(150, 250, 295, 325, 200, 8);
    expect(pointedAt([180, 310], [a, c], depth)).toBe(1);
  });

  test('the outline of a hull\'s corners holds its middle and not a point off it', () => {
    const pts: P2[] = [[0, 0], [10, 0], [10, 4], [0, 4], [5, 2], [3, 1]];
    const o = outline(pts);
    expect(o).toHaveLength(4);
    expect(inside([5, 2], o)).toBe(true);
    expect(inside([12, 2], o)).toBe(false);
    expect(under([5, 2], { hull: o, lines: [], room: [], mid: [0, 0, 0] })).toBe(true);
  });

  test('a ship\'s pieces from her rig: the hull from stern to bow over her beam, a line for each mast and yard', () => {
    const rig = rigOf('cog', 0);
    const p = shipParts(rig);
    expect(Math.min(...p.hull.map((q) => q[2]))).toBeCloseTo(rig.stern);
    expect(Math.max(...p.hull.map((q) => q[2]))).toBeCloseTo(rig.bow);
    expect(Math.max(...p.hull.map((q) => q[0]))).toBeCloseTo(rig.halfBeam);
    expect(p.lines.length).toBeGreaterThanOrEqual(rig.masts.length);
    for (const m of rig.masts) expect(p.lines.some(([a, b]) => a[2] === m.z && b[1] === m.head)).toBe(true);
    const boat = boatParts();
    expect(boat.hull.length).toBeGreaterThan(8);
    expect(boat.lines.length).toBe(2);
  });
});
