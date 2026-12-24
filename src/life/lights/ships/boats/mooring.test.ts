// Where a Boatyard's boats lie (Sea 43): off its slip's end, clear of one another and of the lane the next is launched down.
import { expect, test } from 'vitest';
import { BOAT_KINDS } from '@/empire/lights/sea/boats';
import { hullOf, hullsWithin, type HullBox } from '@/empire/voyage/sailing';
import type { YardGeo } from '@/life/town/chains/shipyard';
import type { ShapePlan } from '@/resolve/plan';
import { boatMooring } from '../fleet.system';
import { headingOf } from '../harbour';

test('eighteen boats of every kind lie clear of each other and of the launching lane', () => {
  const sea = { kinds: new Map(), heightfield: { height: new Int8Array(0), sizeX: 0, sizeZ: 0 } } as unknown as ShapePlan;
  const g: YardGeo = { ox: 100, oz: 100, sx: 0, sz: 1, yaw: 0, n: 5, slip: [], left: [], right: [], head: 0 };
  const laid: HullBox[] = [];
  for (let i = 0; i < 18; i++) {
    const kind = BOAT_KINDS[i % BOAT_KINDS.length]!;
    const [long, beam] = hullOf(kind);
    const box = (p: { x: number; z: number; yaw: number }): HullBox => ({ x: p.x, z: p.z, heading: headingOf(p.yaw), long, beam });
    const m = boatMooring(sea, g, kind, (p) => !laid.some((o) => hullsWithin(box(p), o, 0.5)));
    expect(m, `${i} ${kind}`).not.toBeNull();
    laid.push(box(m!));
  }
  const widest = Math.max(...BOAT_KINDS.map((k) => hullOf(k)[1]));
  const lane: HullBox = { x: 100, z: 116, heading: headingOf(0), long: 24, beam: widest };
  for (const b of laid) expect(hullsWithin(b, lane, 0.3)).toBe(false);
});
