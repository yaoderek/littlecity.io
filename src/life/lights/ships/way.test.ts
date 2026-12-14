// (Sea 19c) Every lane gets there: a way with no room round what is built near it is searched over the whole sea;
// only a way built across from shore to shore is `walled`, and then her ship and the trader stay at their berths.
import { describe, expect, test } from 'vitest';
import { layRound } from '@/empire/voyage/keepoff';
import { hullOf, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { SeaRoute, TraderBoat } from '../towns/trader';
import { clearMooring } from './fleet.system';
import { Ply } from './ply';
import way from './way.lines';

const SIZE = 64;
const [LONG, BEAM] = hullOf('cog');

/** Open sea SIZE a side with a wall across it at x 30 to 31, open only where `gap` says. */
const walledSea = (gap: (z: number) => boolean): Solid => (x, z) => x < 1 || z < 1 || x >= SIZE - 1 || z >= SIZE - 1 || (x >= 30 && x < 32 && !gap(Math.floor(z)));

/** The worst a cog's hull lies in the solid sailing the way (sampled every fifth of a column). */
function worst(route: SeaRoute, solid: Solid): number {
  let d = 0;
  for (let s = 0; s <= route.length; s += 0.2) {
    const a = route.at(s);
    d = Math.max(d, depthIn(solid, { x: a.x, z: a.z, heading: (((a.yaw * 180) / Math.PI + 180) % 360 + 360) % 360, long: LONG, beam: BEAM }));
  }
  return d;
}

describe('Sea 19c: every lane gets there', () => {
  test('a wall with its only gap 40 columns off the lane: the whole sea is searched and she goes round by it', () => {
    const solid = walledSea((z) => z >= 52 && z < 58);
    const lane = new SeaRoute([{ x: 10, z: 10 }, { x: 50, z: 10 }], false);
    const t0 = performance.now();
    const laid = layRound(lane, solid, LONG, BEAM, SIZE);
    const ms = performance.now() - t0;
    expect(laid).not.toBeNull();
    expect(laid!.walled).toBe(false);
    const r = new SeaRoute(laid!.points, false);
    expect(worst(r, solid)).toBeLessThanOrEqual(SOLID_TOL);
    // Through the gap, and to the far end.
    expect(Math.max(...laid!.points.map((p) => p.z))).toBeGreaterThan(50);
    expect(Math.hypot(r.at(r.length).x - 50, r.at(r.length).z - 10)).toBeLessThan(0.5);
    expect(ms).toBeLessThan(250);
  });

  test('a wall from shore to shore: the way is walled, and laid again the same while nothing changes', () => {
    const solid = walledSea(() => false);
    const lane = new SeaRoute([{ x: 10, z: 20 }, { x: 50, z: 20 }], false);
    expect(layRound(lane, solid, LONG, BEAM, SIZE)?.walled).toBe(true);
    const r = SeaRoute.round(lane, solid, LONG, BEAM);
    expect(r.walled).toBe(true);
    expect(SeaRoute.round(lane, solid, LONG, BEAM)).toBe(r);
    // Open water: never walled.
    expect(SeaRoute.round(lane, walledSea(() => true), LONG, BEAM).walled).toBe(false);
  });

  test('her ship on a walled route lies at the quay; outward bound she comes about and comes home', () => {
    const ply = new Ply(40);
    ply.state = 'idle' as Ply['state'];
    for (let i = 0; i < 300; i++) ply.step(0.1, true, false, true);
    expect([ply.state, ply.p]).toEqual(['idle', 0]);
    ply.step(0.1, true, false, false);
    expect(ply.state).toBe('out');
    for (let i = 0; i < 40; i++) ply.step(0.1, true);
    expect(ply.p).toBeGreaterThan(0);
    for (let i = 0; i < 600 && ply.state !== 'home'; i++) ply.step(0.1, true, false, true);
    expect([ply.state, ply.p]).toEqual(['home', 0]);
    for (let i = 0; i < 300; i++) ply.step(0.1, true, false, true);
    expect(ply.state).toBe('home');
  });

  test('the trader on a walled way does not cast off for a call, and comes about if she was out', () => {
    const boat = new TraderBoat(60);
    boat.step(0, { due: null, here: false, route: false });
    for (let i = 0; i < 300; i++) boat.step(0.1, { due: 5, here: false, route: true, walled: true });
    expect([boat.state, boat.p]).toEqual(['home', 0]);
    for (let i = 0; i < 30; i++) boat.step(0.1, { due: 30, here: false, route: true });
    expect(boat.state).toBe('out');
    for (let i = 0; i < 600 && boat.state !== 'home'; i++) boat.step(0.1, { due: 30, here: false, route: true, walled: true });
    expect([boat.state, boat.p]).toEqual(['home', 0]);
  });

  test("her card's line is in all nine languages", () => {
    for (const lang of ['en', 'zh', 'es', 'fr', 'pt', 'ja', 'ko', 'de', 'tr'] as const) expect((way.byLang[lang] as Record<string, string>)['way.walled']?.length ?? 0).toBeGreaterThan(10);
  });
});

describe('Sea 19c: an idle ship saved lying in a quay or a pier', () => {
  test('her mooring is moved out to open water where her whole hull lies clear; on open water it stays as it was', () => {
    // A pier from the shore (x < 2) out to x 20, rows 30 and 31; her mooring saved across it.
    const solid: Solid = (x, z) => x < 2 || z < 1 || x >= SIZE - 1 || z >= SIZE - 1 || (x < 20 && z >= 30 && z < 32);
    const saved = { x: 12, z: 30.5, yaw: Math.PI / 2 };
    const at = clearMooring(saved, 'cog', solid);
    expect(at).not.toBe(saved);
    const heading = (((at.yaw * 180) / Math.PI + 180) % 360 + 360) % 360;
    expect(depthIn(solid, { x: at.x, z: at.z, heading, long: LONG, beam: BEAM })).toBeLessThanOrEqual(SOLID_TOL);
    expect(Math.hypot(at.x - saved.x, at.z - saved.z)).toBeLessThan(6);
    const open = { x: 40, z: 40, yaw: 1 };
    expect(clearMooring(open, 'cog', solid)).toBe(open);
    // No voyage yet: where it was.
    expect(clearMooring(saved, 'cog', null)).toBe(saved);
  });
});
