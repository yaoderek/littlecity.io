// Sea order 02, lit water and the lamp: where the sea is lit, how far each craft's lamp carries her, what she
// feels past it, the rough patches, and the next lighthouse to chase.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Find } from '../lights-api';
import { craftOf, darkAt, lampOf, nextLighthouse, seaAt } from './sea/water';
import { BOAT_REPAIR, BEACON, CRAFT, HEAVY, LAMP, LIT_WATER, TAKING } from './tuning';

describe('lit water', () => {
  test('within 30 columns of a light is lit; beyond, the dark is the columns past it; a sea light has its own reach', () => {
    expect(LIT_WATER).toBe(30);
    const pier = [{ x: 0, z: 0 }];
    expect(darkAt(pier, 10, 0)).toBe(0);
    expect(darkAt(pier, 30, 0)).toBe(0);
    expect(darkAt(pier, 50, 0)).toBe(20);
    expect(darkAt([...pier, { x: 100, z: 0, reach: 5 }], 90, 0)).toBe(5);
    expect(darkAt([], 0, 0)).toBe(Infinity);
  });

  test('the Empire lights the sea at its fire, at each relit beacon and at its sea lights', () => {
    const finds: Find[] = [{ id: 'b1', kind: 'beacon', x: 300, z: 100, landmass: 0 }];
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3, gold: BOAT_REPAIR + BEACON.price }, 0);
    e.setFinds(finds);
    const before = e.litWater().length;
    e.repairBoat();
    e.found('b1');
    expect(e.relight('b1')).not.toBeNull();
    expect(e.litWater()).toContainEqual({ id: 'beacon:b1', x: 300, z: 100, reach: LIT_WATER });
    e.addSeaLight({ id: 'buoy', x: 9, z: 9, reach: 12 });
    e.addSeaLight({ id: 'buoy', x: 10, z: 10, reach: 12 }); // the same light moved, not two
    expect(e.litWater()).toContainEqual({ id: 'buoy', x: 10, z: 10, reach: 12 });
    expect(e.litWater().length).toBe(before + 2);
  });
});

describe('the lamp', () => {
  test('reach by kind: first boat 45, skiff 45, cog 80, galleon 140, the dinghy none', () => {
    expect(LAMP).toEqual({ first: 45, skiff: 45, cog: 80, galleon: 140 });
    expect(lampOf('dinghy')).toBe(0);
    expect(lampOf('galleon')).toBe(140);
  });

  test('lamp 1 in lit water falling evenly to 0 at her reach; past it heavy, taking over 8 columns', () => {
    const at = (dark: number) => seaAt('first', dark, [], 0, 0);
    expect(at(0)).toEqual({ dark: 0, lamp: 1, heavy: 0, taking: 0, speed: 1 });
    expect(at(22.5).lamp).toBeCloseTo(0.5);
    expect(at(45)).toMatchObject({ lamp: 0, heavy: 0, taking: 0, speed: 1 });
    expect(at(49)).toMatchObject({ lamp: 0, heavy: 1, taking: 0.5, speed: HEAVY.speed });
    expect(at(45 + TAKING).taking).toBe(1);
    expect(at(500).taking).toBe(1);
    expect(HEAVY.speed).toBe(0.6);
    // A galleon is still lit where the first boat founders.
    expect(seaAt('galleon', 53, [], 0, 0)).toMatchObject({ heavy: 0, taking: 0 });
    // The dinghy feels nothing.
    expect(seaAt('dinghy', 500, [], 0, 0)).toMatchObject({ heavy: 0, taking: 0, speed: 1 });
  });

  test('a rough patch adds its dark to a small craft and makes the sea heavy; a cog or a galleon rides it at 85%', () => {
    const patch = [{ x: 0, z: 0, radius: 10, adds: 20 }];
    expect(seaAt('first', 5, patch, 3, 0)).toMatchObject({ dark: 25, heavy: 1, speed: HEAVY.speed });
    expect(seaAt('first', 5, patch, 30, 0)).toMatchObject({ dark: 5, heavy: 0, speed: 1 });
    expect(seaAt('cog', 5, patch, 3, 0)).toMatchObject({ dark: 5, heavy: 0, speed: 0.85 });
    expect(HEAVY.ride).toBe(0.85);
  });

  test('speed and turn at the helm by kind', () => {
    expect(craftOf('first')).toEqual({ top: 2.6, turn: 45 });
    expect(craftOf('skiff')).toEqual({ top: 3.0, turn: 50 });
    expect(craftOf('cog')).toEqual({ top: 2.2, turn: 36 });
    expect(craftOf('galleon')).toEqual({ top: 1.9, turn: 28 });
    expect(CRAFT.dinghy).toEqual({ top: 1.5, turn: 60 });
  });
});

describe('the next lighthouse', () => {
  const dead = [
    { id: 'a', x: 100, z: 0 },
    { id: 'b', x: 0, z: 40 },
    { id: 'c', x: 200, z: 0 },
  ];
  test('nearest to home before any is lit, then nearest to the last one lit', () => {
    expect(nextLighthouse(dead, [], { x: 0, z: 0 })!.id).toBe('b');
    expect(nextLighthouse(dead, [{ x: 0, z: 40 }, { x: 190, z: 0 }], { x: 0, z: 0 })!.id).toBe('c');
    expect(nextLighthouse([], [], { x: 0, z: 0 })).toBeNull();
  });

  test('the Empire names its nearest dead beacon', () => {
    const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 3 }, 0);
    e.setFinds([
      { id: 'far', kind: 'beacon', x: 5000, z: 5000, landmass: 0 },
      { id: 'near', kind: 'beacon', x: 10, z: 10, landmass: 0 },
      { id: 'w', kind: 'wreck', x: 1, z: 1, landmass: 0 },
    ]);
    expect(e.nextLighthouse()?.id).toBe('near');
  });
});
