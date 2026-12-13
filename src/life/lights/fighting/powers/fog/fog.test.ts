// Fog (Fighting, order 08a): 150 gold, a circle of 8 columns on the water for 30 s. No gun laid at a ship inside
// draws tighter than wide, hers at a foe or a foe's at her; a longship inside at the bell beaches 20 s later; it
// wrecks nothing.
import { describe, expect, it } from 'vitest';
import type { Empire } from '@/empire/lights-api';
import type { Foe } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { GUN } from '@/life/lights/sea/acts/gun.rules';
import { gunSea, HER, off } from '../../guns/sea';
import powers from '../powers.rules';
import { powersTown } from '../town';
import fog from './fog.rules';

/** An armed foe beside her, its gun laid at the nearest of her ships. */
const gunner = defineRules({
  name: 'gunner',
  read: () => ({}),
  install({ ctx }) {
    ctx.claimFoes('gunner', () => [{ id: 'gunner-1', x: HER.x + 6, z: HER.z, hits: 3, taken: 0, afloat: true, heading: 0, armed: { reach: 8, lay: 3, wait: 6, reload: 6 } }], () => {});
    return {};
  },
});
const layOf = (e: Empire): number => (e as unknown as { foes(): readonly Foe[] }).foes().find((f) => f.id === 'gunner-1')!.armed!.lay;

describe('fog', () => {
  it('costs 150 gold: a circle of 8 columns on the water that lasts 30 s, every ring wide, longships 20 s late, no hits', () => {
    expect(fog).toMatchObject({ name: 'fog', price: 150, mark: { kind: 'circle', r: 8, on: 'water' }, lasts: 30, foe: { hits: 0, carry: 0, wide: true, late: 20 }, own: { hits: 0, carry: 0, wide: true, ruins: 0 } });
  });

  it('holds her gun wide on a foe inside it, and every foe gun laid at her inside it; tight again when it lifts', () => {
    const s = gunSea({ more: [powers, gunner] });
    const p = contentOf(s.e, powers)!;
    s.put(off(90, 6));
    expect(p.buyPower('fog')).toBe(true);
    expect(s.e.gold).toBe(850);
    // Laid on a foe in the fog: the ring stays wide however long she bears.
    expect(p.usePower('fog', { x: s.target.x, z: s.target.z + 3 })).not.toBe(null);
    s.run(5);
    expect(s.g.state('target-1')).toBe('fire');
    expect(s.g.ring('target-1')).toBe(GUN.wide);
    // Her inside it (the fog covers her too): the foe's gun never draws tight.
    expect(layOf(s.e)).toBe(Infinity);
    expect(p.fogs()).toHaveLength(1);
    // 30 s on it lifts: her ring draws tight, the foe's gun lays as before.
    s.run(25.1);
    expect(p.fogs()).toHaveLength(0);
    s.run(2);
    expect(s.g.ring('target-1')).toBeCloseTo(GUN.tight, 5);
    expect(layOf(s.e)).toBe(3);
  });

  it('a fog away from her and the foe holds no ring', () => {
    const s = gunSea({ more: [powers, gunner] });
    const p = contentOf(s.e, powers)!;
    s.put(off(90, 6));
    p.buyPower('fog');
    p.usePower('fog', { x: HER.x - 30, z: HER.z });
    s.run(2);
    expect(s.g.ring('target-1')).toBeCloseTo(GUN.tight, 5);
    expect(layOf(s.e)).toBe(3);
  });

  it('a longship inside it at the bell beaches 20 s later; outside, on time; it wrecks nothing', () => {
    const { p, boats } = powersTown({ boats: [{ id: 'raider-1', x: 20, z: 20 }] });
    p.buyPower('fog');
    expect(p.usePower('fog', { x: 25, z: 20 })).toEqual({ power: 'fog', foes: [], own: [], ruins: [], broke: [] });
    expect(p.late('raider-1', boats[0])).toBe(20);
    expect(p.late('raider-1', { x: 34, z: 20 })).toBe(0);
    expect(boats[0]!.taken).toBe(0);
  });

  it('is kept through a save while it lasts', () => {
    const a = powersTown({ boats: [] });
    a.p.buyPower('fog');
    a.p.usePower('fog', { x: 25, z: 20 });
    const b = powersTown({ saved: a.e.snapshot() as Record<string, unknown> });
    expect(b.p.fogs()).toEqual([{ x: 25, z: 20, r: 8, until: 30 }]);
    expect(b.p.late('raider-9', { x: 26, z: 21 })).toBe(20);
  });
});
