// Sea 16b: the voyage's home berth follows her pier (the rules' `pierBerth`): a save with her moored at the
// landing's berth (off the pier's end) opens with her alongside it; a pier raised later, she makes her way round
// (Sea 23: as she comes alongside any pier, `coming`).
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { FIRE_REACH, maskOf } from '@/empire/light';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { directionOf, hullFits } from '@/empire/voyage/sailing';
import { createVoyage, type VoyageRules } from '@/empire/voyage/voyage';

afterAll(() => setMapSize(48));

const CALM = { dirX: 1, dirZ: 0, strength: 0.8 };
const world = generateEmpireWorld(7);
const fire = world.plan.landing.fire;
const field = () => maskOf(world.plan.size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(world.plan.size ** 2));

function rules(pier: () => { x: number; z: number; heading: number } | null): VoyageRules {
  return {
    chapter: 3,
    gold: 0,
    boat: { repaired: true, cost: 0 },
    beaconPrice: 0,
    found: () => false,
    relight: () => null,
    finds: () => ({ seen: [], relit: [] }),
    pierBerth: pier,
  };
}
const voyage = (pier: () => { x: number; z: number; heading: number } | null, saved: unknown = null) =>
  createVoyage({ plan: world.plan, height: world.terrain.height, material: world.terrain.material, atSea: [], field: field(), rules: rules(pier), saved });

/** A spot her hull fits a few columns from the landing's berth: a stand-in for alongside her pier. */
function spotNear(b: { x: number; z: number; heading: number }): { x: number; z: number; heading: number } {
  const solid = voyage(() => null).solid;
  for (let d = 3; d < 12; d += 0.5)
    for (let k = 0; k < 16; k++) {
      const [dx, dz] = directionOf(k * 22.5);
      const at = { x: b.x + dx * d, z: b.z + dz * d, heading: (b.heading + 90) % 360 };
      if (hullFits(solid, at.x, at.z, at.heading)) return at;
    }
  throw new Error('no spot');
}

describe('her berth follows her pier (Sea 16b)', () => {
  const landing = voyage(() => null).berth;
  const pier = spotNear(landing);

  test('no pier: the landing berth, as always', () => {
    const v = voyage(() => null);
    v.step(0.1, CALM);
    expect(v.berth).toMatchObject({ x: landing.x, z: landing.z, heading: landing.heading });
  });

  test('a save moored at the landing berth (off the pier\'s end) opens alongside her pier', () => {
    const v = voyage(() => pier, { x: landing.x, z: landing.z, heading: landing.heading });
    v.step(0.1, CALM);
    expect(v.berth).toMatchObject(pier);
    expect(v.first).toMatchObject({ x: pier.x, z: pier.z, heading: pier.heading });
    expect(v.launching).toBe(false);
  });

  test('a save lying elsewhere stays where she lies', () => {
    const away = spotNear({ ...pier, x: pier.x + 6 });
    const v = voyage(() => pier, away), was = voyage(() => null, away).first;
    v.step(0.1, CALM);
    expect(v.first).toMatchObject({ x: was.x, z: was.z });
    expect(Math.hypot(was.x - pier.x, was.z - pier.z)).toBeGreaterThan(3);
  });

  test('her pier raised while she lies at the landing berth: she makes her way round to lie alongside it', () => {
    let on = false;
    const v = voyage(() => (on ? pier : null), { x: landing.x, z: landing.z, heading: landing.heading });
    for (let t = 0; t < 3; t += 0.1) v.step(0.1, CALM);
    on = true;
    v.step(0.1, CALM);
    // (Sea 23) Round as she comes alongside any pier (the voyage's `coming`), not by the beach launch's way.
    expect(v.coming).toBe(true);
    expect(Math.hypot(v.first.x - landing.x, v.first.z - landing.z)).toBeLessThan(0.5);
    for (let t = 0; t < 40 && v.coming; t += 0.1) v.step(0.1, CALM);
    expect(v.coming).toBe(false);
    expect(v.first.x).toBeCloseTo(pier.x, 6);
    expect(v.first.z).toBeCloseTo(pier.z, 6);
  });
});
