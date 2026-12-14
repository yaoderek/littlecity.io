// (Fighting 06c) Hulls as drawn: each craft's rectangle in the rules (sailing.ts's `drawnHullOf`, the foes' claims) covers
// its drawing, measured from the meshes at the rail and below (y ≤ 1.2 at the drawn size), and is no more than a
// little bigger. A ship's drawing is laid `hullMiddleOf` astern so the rectangle round where she is covers it.
import { describe, expect, test } from 'vitest';
import type { MeshData } from '@/gen/mesh';
import { allParts } from '@/gen/discover';
import { drawnHullOf, HULL, hullMiddleOf, hullOf } from '@/empire/voyage/sailing';
import { longshipMesh } from '@/parts/raid/longship';
import type { Actor } from '@/resolve/plan';
import { resolveTown } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { boatMesh } from '@/life/lights/sea/meshes';
import { LONGSHIP_BEAM, LONGSHIP_LONG } from '../foes/longship/longship.rules';
import { LONGSHIP_SIZE } from '../foes/longship/longship.show';
import { SLOOP_BEAM, SLOOP_DRAWN, SLOOP_LONG, SLOOP_MIDDLE } from '../foes/sloop/sloop.rules';
import { sloopMesh } from '../foes/sloop/sloop.show';

const terrain = flatTerrain(5);
const plan = resolveTown(new TownBuilder(emptyWorld(5), terrain).world, terrain).shape;
const parts = allParts();
const ship = (type: 'cog' | 'galleon'): MeshData => parts.actor({ id: `${type}@hulls`, type, variant: undefined, params: { look: 0 }, at: null, rule: 'test', hash: 1 } as Actor, { plan }).mesh;

/** Bow to stern (+Z ahead) and side to side of every point at or below `top`, at `scale`. */
function extent(m: MeshData, scale = 1, top = 1.2): { stern: number; bow: number; beam: number } {
  let z0 = Infinity, z1 = -Infinity, x = 0;
  for (let i = 0; i < m.position.length; i += 3) {
    if (m.position[i + 1]! * scale > top) continue;
    z0 = Math.min(z0, m.position[i + 2]! * scale);
    z1 = Math.max(z1, m.position[i + 2]! * scale);
    x = Math.max(x, Math.abs(m.position[i]! * scale));
  }
  return { stern: z0, bow: z1, beam: 2 * x };
}

/** The rectangle (centred `mid` ahead of the drawing's origin) covers the drawing, to within `tol`, and is no more than `slack` longer or wider. */
function covers(e: ReturnType<typeof extent>, long: number, beam: number, mid = 0, tol = 0.03, slack = 0.35): void {
  expect(mid + long / 2).toBeGreaterThanOrEqual(e.bow - tol);
  expect(mid - long / 2).toBeLessThanOrEqual(e.stern + tol);
  expect(beam).toBeGreaterThanOrEqual(e.beam - tol);
  expect(long).toBeLessThanOrEqual(e.bow - e.stern + slack);
  expect(beam).toBeLessThanOrEqual(e.beam + slack);
}

describe('every craft keeps off the hull it is drawn with', () => {
  test.each([['cog'], ['galleon']] as const)("her %s: her drawn hull, round where she is drawn, is her drawing; Sea's rig hull is within a room of it", (kind) => {
    const [long, beam] = drawnHullOf(kind);
    const [rigLong, rigBeam] = hullOf(kind);
    expect(long - rigLong).toBeLessThan(2 * 0.5);
    expect(beam - rigBeam).toBeLessThan(0.15);
    covers(extent(ship(kind)), long, beam, hullMiddleOf(kind));
  });

  test('the first boat: HULL is her drawing', () => {
    expect(hullOf('first')).toBe(HULL);
    covers(extent(boatMesh()), HULL[0], HULL[1], 0, 0.15, 0.5);
  });

  test("the raiders' longship, drawn small enough for its posts to lie inside", () => {
    covers(extent(longshipMesh(LONGSHIP_SIZE), 1, 0.6), LONGSHIP_LONG, LONGSHIP_BEAM, 0, 0.03, 0.4);
  });

  test("the sloop's", () => {
    covers(extent(sloopMesh(0, false), SLOOP_DRAWN), SLOOP_LONG, SLOOP_BEAM, SLOOP_MIDDLE);
  });
});
