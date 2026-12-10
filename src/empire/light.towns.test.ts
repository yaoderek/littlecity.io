// A survivor town's clearing (CONTRACTS Stage 3; design 6, 10): its own light clears the mist over it, but it is
// theirs: nothing of the player's is built there, it tethers none of the player's lights, and the player's
// light-reading (the rules, the jobs, the build gate) reads the field without it.
import { describe, expect, test } from 'vitest';
import { edgeKey, key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { lightsOf, maskOf, mayBuild, MIST_REFUSAL, SMALL_REACH, THEIRS_REFUSAL, TOWN_REACH, townLight, type Light, type LightMask } from './light';

const blank = (size: number): Uint8Array => new Uint8Array(size * size);
const fire: Light = { id: 'fire', x: 20, z: 20, great: true, reach: 10 };
const town = townLight({ id: 'town-1', x: 60, z: 20 });
const place = (x: number, z: number): Edit => ({ type: 'placeBlock', cell: key(x, 1, z), kind: 'house', color: 0, from: null });

describe('a survivor town’s clearing', () => {
  test('its light clears the mist over the town, and marks it theirs', () => {
    const m = maskOf(128, [fire, town], blank(128));
    expect(town).toMatchObject({ great: true, reach: TOWN_REACH, town: 'town-1' });
    expect(m.clear(60, 20)).toBe(true);
    expect(m.clear(60 + TOWN_REACH, 20)).toBe(true);
    expect(m.theirs(60, 20)).toBe(true);
    expect(m.theirs(20, 20)).toBe(false);
    expect(m.ownLightsAt(60, 20)).toBe(0);
    expect(m.ownLightsAt(20, 20)).toBe(1);
    // Seen round it, like any light.
    expect(m.seen(60 + TOWN_REACH + 6, 20)).toBe(true);
  });

  test('it tethers none of the player’s small lights', () => {
    // A house of the player's 30 from the town and 50 from the fire: only the town is near enough.
    const hut: Light = { id: 'h', x: 70, z: 40, great: false, reach: SMALL_REACH };
    const m = maskOf(128, [fire, town, hut], blank(128));
    expect(m.clear(70, 40)).toBe(false);
    // Taken away and put back, the same.
    m.setLights([fire, hut]);
    m.setLights([fire, town, hut]);
    expect(m.clear(70, 40)).toBe(false);
    expect(m.theirs(60, 20)).toBe(true);
  });

  test('the build gate refuses there: "This is their town."', () => {
    const m = maskOf(128, [fire, town], blank(128));
    expect(THEIRS_REFUSAL).toBe('This is their town.');
    expect(mayBuild(m, place(60, 20))).toEqual({ ok: false, reason: THEIRS_REFUSAL });
    expect(mayBuild(m, { type: 'eraseBlock', cell: key(62, 1, 22) })).toEqual({ ok: false, reason: THEIRS_REFUSAL });
    expect(mayBuild(m, { type: 'placeEdge', edge: edgeKey(60, 1, 20, 'E'), kind: 'fence' })).toEqual({ ok: false, reason: THEIRS_REFUSAL });
    expect(mayBuild(m, { type: 'land', up: [60 + 20 * 128], down: [] })).toEqual({ ok: false, reason: THEIRS_REFUSAL });
    // Their own damage (a raid's) always goes; the player's own land as ever; the mist as ever.
    expect(mayBuild(m, { type: 'setRuin', cell: key(60, 1, 20), ruin: 1 }).ok).toBe(true);
    expect(mayBuild(m, place(20, 20)).ok).toBe(true);
    expect(mayBuild(m, place(100, 100))).toEqual({ ok: false, reason: MIST_REFUSAL });
  });

  test('a mask without towns asks nothing of them', () => {
    const plain: LightMask = { size: 64, clear: () => true, seen: () => true, mendable: () => false, version: 1, bytes: new Uint8Array(64 * 64) };
    expect(mayBuild(plain, place(10, 10)).ok).toBe(true);
  });

  test('a light with the town flag dropped is the player’s (Stage 5: an ally’s light joins)', () => {
    const { town: _t, ...ally } = town;
    const hut: Light = { id: 'h', x: 70, z: 40, great: false, reach: SMALL_REACH };
    const m = maskOf(128, [fire, ally, hut], blank(128));
    expect(m.theirs(60, 20)).toBe(false);
    expect(m.clear(70, 40)).toBe(true);
    expect(mayBuild(m, place(60, 20)).ok).toBe(true);
  });
});

describe('a town’s buildings light nothing of the player’s', () => {
  test('lightsOf leaves out the structures in a town’s clearing', async () => {
    const { resolveShape } = await import('@/resolve');
    const { terrainOf } = await import('@/terrain/terrain');
    const { applyEdit, emptyWorld } = await import('@/world/world');
    const { setMapSize } = await import('@/core/grid');
    setMapSize(48);
    const t = terrainOf(emptyWorld(1));
    let w = emptyWorld(1);
    for (const [x, z] of [[10, 10], [30, 30]] as const) {
      const ground = t.height[x + z * 48]!;
      w = applyEdit(w, t, { type: 'placeBlock', cell: key(x, ground, z), kind: 'house', color: 0, from: null });
    }
    const shape = resolveShape(w, t);
    const all = lightsOf(w, shape, []);
    const mine = lightsOf(w, shape, [], [{ x: 30, z: 30 }]);
    expect(all.length).toBe(2);
    expect(mine.length).toBe(1);
    expect(mine[0]!.x).toBeCloseTo(10.0);
  });
});
