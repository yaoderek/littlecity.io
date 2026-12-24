// The long gun in the weapons' slot (Fighting, order 08a): found by file name with 02a's numbers unchanged, the gun's
// `GUN` read from it, and the slot's order (the longest reach first).
import { describe, expect, it } from 'vitest';
import { GUN, GUNS } from '@/life/lights/sea/acts/gun.rules';
import longGun from './long-gun.rules';

describe('the long gun', () => {
  it("is 02a's gun moved in unchanged: 250 gold, off her sides, reach 15 (12 till Derek asked for more range, 2026-12-15), laid in 2.0 s, reloaded in 3.6 s", () => {
    expect(longGun).toMatchObject({ name: 'long-gun', price: 250, reach: 15, bears: { kind: 'sides', arc: 35 }, lay: 2.0, reload: 3.6, hit: { hull: 1 }, built: true });
    expect([...longGun.fits]).toEqual(['first', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'greenship', 'explorer', 'steamer']);
    expect(GUN).toMatchObject({ reach: 15, arc: 35, lay: 2.0, reload: 3.6, price: 250, wide: 3.0, tight: 0.5 });
  });

  it('is found by its file name, first of the slot (the longest reach)', () => {
    expect(GUNS[0]).toBe(longGun);
    for (let i = 1; i < GUNS.length; i++) expect(GUNS[i]!.reach).toBeLessThanOrEqual(GUNS[i - 1]!.reach);
  });
});
