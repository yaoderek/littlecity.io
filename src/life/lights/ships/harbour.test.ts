// Sea 06b: the ships at the home pier lie where berths.ts puts them, and a cog casting off by her side's lane keeps
// clear of every hull and of the pier at every step, at the poses the fleet draws (its Keeper, its pace).
import { describe, expect, it } from 'vitest';
import type { ShipKind } from '@/empire/lights-api';
import { hullGap, hullOf, type HullBox } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { Keeper } from '@/empire/voyage/keepoff';
import type { YardGeo } from '@/life/town/chains/shipyard';
import { berthWayOut, boxOf, harbourLies, LIE_GAP, pierOfHead, pierOfYard } from './harbour';

/** The fleet's cast-off pace (fleet.system.ts CAST_PACE) and frame. */
const CAST_PACE = 0.9;
const DT = 1 / 60;

/** A home pier like seed 7's, `n` columns of dock at z 96 from the shore (x ≥ 60) out toward −x. */
function harbour(n: number) {
  const dock = (x: number, z: number): boolean => z === 96 && x >= 60 - n && x < 60;
  const land = (x: number, _z: number): boolean => x >= 60;
  const solid = (x: number, z: number): boolean => land(Math.floor(x), Math.floor(z)) || dock(Math.floor(x), Math.floor(z));
  return { dock, land, solid };
}

describe('the home pier from its head (Sea 06b)', () => {
  it('finds the land end, the way out, the length and the width', () => {
    const { dock, land } = harbour(3);
    expect(pierOfHead({ x: 57.5, z: 96.5 }, dock, land)).toEqual({ x: 60, z: 96.5, dx: -1, dz: 0, n: 3, w: 1 });
    expect(pierOfHead({ x: 50.5, z: 96.5 }, dock, land)).toBeNull();
  });

  it("a yard's slip with both side decks is three wide", () => {
    const g = { ox: 60, oz: 104.5, sx: 1, sz: 0, yaw: 0, n: 6, slip: [], left: [1], right: [2], head: 0 } as unknown as YardGeo;
    expect(pierOfYard(g)).toEqual({ x: 60, z: 104.5, dx: 1, dz: 0, n: 6, w: 3 });
  });
});

describe('a cast-off at the home pier (Sea 06b)', () => {
  for (const n of [3, 4]) {
    it(`pier ${n} long: every hull in clear, and the cog casting off never touches a hull or the pier`, () => {
      const { dock, land, solid } = harbour(n);
      const pier = pierOfHead({ x: 60 - n + 0.5, z: 96.5 }, dock, land)!;
      // The first boat alongside on the south side (the voyage's, lying there already).
      const [fl, fb] = hullOf('first' as ShipKind);
      const first: HullBox = { x: 60 - fl / 2 - 0.5, z: 97 + fb / 2 + 0.4, heading: 90, long: fl, beam: fb };
      const ships: { id: number; kind: ShipKind }[] = [
        { id: 1, kind: 'cog' },
        { id: 2, kind: 'cog' },
        { id: 3, kind: 'skiff' },
      ];
      const lies = harbourLies(pier, ships, solid, [first]);
      expect(lies).toHaveLength(3);
      const boxes = lies.map((l) => boxOf(ships.find((s) => s.id === l.id)!.kind, l.x, l.z, l.yaw));
      for (const [i, b] of boxes.entries()) {
        expect(depthIn(solid, b)).toBeLessThanOrEqual(SOLID_TOL);
        expect(hullGap(b, first)).toBeGreaterThanOrEqual(LIE_GAP - 1e-6);
        for (const o of boxes.slice(i + 1)) expect(hullGap(b, o)).toBeGreaterThanOrEqual(LIE_GAP - 1e-6);
      }

      // Every ship lying alongside casts off in turn, the others lying still.
      const berthed = lies.filter((l) => l.at === 'berth');
      expect(berthed.length).toBeGreaterThan(0);
      for (const lie of berthed) {
        const i = lies.indexOf(lie);
        const others = [first, ...boxes.filter((_, j) => j !== i)];
        const [long, beam] = hullOf(ships[i]!.kind);
        const way = berthWayOut(pier, lie);
        const keep = new Keeper(long, beam, way.lane, 0, boxes[i]!.heading);
        let s = 0;
        let t = 0;
        for (; t < 60 && s < way.length - 1e-3; t += DT) {
          s = Math.min(way.length, s + DT * CAST_PACE * Math.min(1, 0.35 + s));
          const k = keep.step(way.lane, way.length, s, DT, others, solid, Infinity);
          if (k.held) s = k.s;
          const me: HullBox = { x: k.x, z: k.z, heading: k.heading, long, beam };
          for (const o of others) expect(hullGap(me, o)).toBeGreaterThan(0);
          expect(depthIn(solid, me)).toBeLessThanOrEqual(SOLID_TOL);
        }
        // She gets out, and within the ten seconds the scene gives her.
        expect(s).toBeGreaterThanOrEqual(way.length - 1e-3);
        expect(t).toBeLessThan(10);
      }
    });
  }
});
