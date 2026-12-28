// The treasure maps' rules, and (World 25) that every X is laid where she can reach it, past the edge of what she has explored,
// and clear of every enemy, on any seed.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { createVoyage } from '@/empire/voyage/voyage';
import { SLOTS } from '@/world/big/chart';
import { generateEmpireWorld, LANDING, type Shape } from '@/world/big/empire-world';
import { TOWERS } from '@/world/big/towers';
import { layBeach } from '@/life/lights/beach';
import { LAY, laySpot, type LayWorld } from './lay';
import { FIRST } from '@/empire/lights/sea/items';
import gifts from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import { GREAT, KEEPSAKES, MAPS, QUARTERS, type P } from './maps';
import treasure, { readTreasure, TREASURE } from './treasure.rules';
import { sized } from '../../../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

const fresh = (saved: Record<string, unknown> = {}) => {
  const base = createEmpire(1, null, 0, [treasure]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, content: { treasure: saved } }, 0, [treasure]);
  return { e, t: contentOf(e, treasure)! };
};
const at = (x: number, z: number) => ({ x, z, land: false, lie: { x, z } });

describe('the maps', () => {
  test('ten good ones, four quarters and the great one, each thing once', () => {
    expect(MAPS.length).toBe(11);
    expect(QUARTERS).toBe(4);
    expect(new Set(MAPS.map((m) => m.thing)).size).toBe(MAPS.length);
    for (const k of KEEPSAKES) expect(MAPS.some((m) => m.thing === k), k).toBe(true);
  });

  test('found one after another, hauled up at the X, to the great one: always one more, always a place to look', () => {
    const { t } = fresh();
    let i = 0;
    while (t.dug.length < MAPS.length - 1) {
      const m = MAPS[i++]!;
      expect(t.next?.id).toBe(m.id);
      expect(t.lead).toBeNull();
      t.layLead({ x: 10, z: 10 });
      expect(t.sail(10 + TREASURE.take + 1, 10)).toBeNull();
      expect(t.sail(11, 10)).toBe(m.id);
      expect(t.next).toBeNull();
      expect(t.up?.id).toBe(m.id);
      t.laySpot(m.id, at(50, 50));
      expect(t.dig(80, 50)).toBeNull();
      expect(t.dig(52, 50)?.id).toBe(m.id);
      expect(t.has(m.thing)).toBe(true);
    }
    expect(t.quarters).toBe(QUARTERS);
    expect(t.up?.id).toBe(GREAT.id);
    t.laySpot(GREAT.id, at(50, 50));
    expect(t.dig(50, 50)?.thing).toBe('whale');
    expect(t.up).toBeNull();
    expect(t.next).toBeNull();
  });

  test('a beaten captain gives the next map only when it is a captain’s', () => {
    const { t } = fresh();
    expect(t.captain()).toBeNull();
    const upTo = MAPS.findIndex((m) => m.how === 'captain');
    const ids = MAPS.slice(0, upTo).map((m) => m.id);
    const { t: u } = fresh({ found: ids, dug: ids });
    expect(u.captain()).toBe(MAPS[upTo]!.id);
    expect(u.captain()).toBeNull();
  });

  test('a treasure hauled up is an item of the one slot, on her first boat too; an older save has the last one on and loses none', () => {
    const base = createEmpire(1, null, 0, [treasure, gifts]).snapshot() as Record<string, unknown>;
    const old = createEmpire(1, { ...base, boatRepaired: true, content: { treasure: { found: ['stripes', 'ghost', 'parrot'], dug: ['stripes', 'ghost', 'parrot'], off: ['ghost'] } } }, 0, [treasure, gifts]);
    const g = contentOf(old, gifts)!;
    for (const id of ['stripes', 'ghost', 'parrot'] as const) expect(g.has(id), id).toBe(true);
    expect(g.has('kite')).toBe(false);
    expect(g.fit('stripes', FIRST, true)).toBe(true);
    expect(g.worn('first')).toBe('stripes');
    expect(g.on('parrot')).toBeNull();
    const again = createEmpire(1, old.snapshot(), 0, [treasure, gifts]);
    expect(contentOf(again, gifts)!.worn('first')).toBe('stripes');
  });

  test('(World 25) an X of an older save is laid anew once, a pool dug up stays where it is', () => {
    const old = { ...at(50, 50), by: [{ x: 1, z: 1 }] };
    const b = readTreasure({ found: ['moonpool', 'kite'], dug: ['moonpool'], up: 'kite', leg: 2, spots: { moonpool: old, kite: old } });
    expect(b.up).toBe('kite');
    expect(b.spots).toEqual({ moonpool: at(50, 50) });
    expect(readTreasure({ ...b }).spots).toEqual(b.spots);
    expect(readTreasure({ ...b, spots: { kite: at(50, 50) } }).spots.kite).toEqual(at(50, 50));
  });

  test('its bag saves and loads, and nothing broken stops a save', () => {
    const { e, t } = fresh();
    t.layLead({ x: 4, z: 5 });
    const back = fresh((e.snapshot() as { content: { treasure: Record<string, unknown> } }).content.treasure);
    expect(back.t.lead).toEqual({ id: 'colours', x: 4, z: 5 });
    for (const bad of [undefined, null, 7, 'x', [], { found: 3, dug: ['nope', 'colours', 'colours'], up: 'kite', leg: NaN, spots: { colours: { x: 1 } }, lead: { id: 'colours', x: 1, z: 2 }, off: {} }]) {
      const b = readTreasure(bad);
      expect(b.up).toBeNull();
      expect(b.lead).toBeNull();
      expect(b.spots).toEqual({});
    }
    expect(readTreasure({ dug: ['colours'] }).found).toEqual(['colours']);
    // All four quarters dug and no great map (a table that grew): it is in her hand.
    const q = MAPS.filter((m) => m.quarter).map((m) => m.id);
    expect(fresh({ found: q, dug: q }).t.up?.id).toBe(GREAT.id);
  });
});

describe('on any seed', () => {
  test.each(sized([[7, LANDING]], [[1, LANDING], [7, LANDING], [12, LANDING], [23, LANDING], [7, 1], [12, 3]]) as [number, Shape][])('seed %i, landing %i: each X is past the edge, clear of enemies, and hers to reach', (seed, landing) => {
    const g = generateEmpireWorld(seed, { landing }), size = g.plan.size, h = g.terrain.height;
    const v = createVoyage({
      plan: g.plan, height: h, material: g.terrain.material, atSea: [],
      field: { look: () => false, seen: () => true, clear: () => true, shore: () => [], glimpsed: () => [], addLight: () => {}, lights: () => [], reaches: () => [] } as never,
      rules: { boat: { repaired: true, seaworthy: true }, finds: () => ({ relit: [], done: [], found: [] }), found: () => {}, relight: () => null, litWater: () => [] } as never,
      wreck: layBeach(g.terrain, g.plan.landing, seed).wreck,
    } as never);
    const inside = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
    const home = { x: v.berth.x, z: v.berth.z }, been: P[] = [home];
    const shuns = landing === LANDING ? [...SLOTS.filter((w) => w.guarded).map((w) => ({ x: w.x, z: w.z, keep: w.across / 2 + 45 })), ...TOWERS.map((w) => ({ x: w.x, z: w.z, keep: 44 }))] : [];
    const seen = (x: number, z: number): boolean => been.some((p) => Math.hypot(p.x - x, p.z - z) < 20);
    const w: LayWorld = {
      seed, water: (x, z) => inside(x, z) && h[x + z * size] === 0, ground: (x, z) => (inside(x, z) ? h[x + z * size]! : 0),
      bare: (x, z) => !g.world.blocks.has(key(x, w.ground(x, z), z)), way: v.way, seen, home, her: home, to: null, pace: 3.9, shuns,
    };
    for (const m of MAPS) {
      const t0 = performance.now(), s = laySpot(w, m)!, ms = performance.now() - t0;
      expect(s, m.id).not.toBeNull();
      const way = w.way(w.her, s.lie)!;
      expect(way, `to ${m.id}`).not.toBeNull();
      if (process.env.SAY) console.log(`seed ${seed}/${landing} ${m.id}: from ${w.her.x.toFixed(0)},${w.her.z.toFixed(0)} X ${s.x},${s.z} ${s.land ? 'shore' : 'water'}, ${way.length} columns, straight ${Math.hypot(s.x - w.her.x, s.z - w.her.z).toFixed(0)}, dark ${way.filter((p) => !seen(p.x, p.z)).length}, enemy ${Math.min(...shuns.map((o) => Math.hypot(o.x - s.x, o.z - s.z) - o.keep)).toFixed(0)}, ${ms.toFixed(0)} ms`);
      expect(Math.hypot(s.x - s.lie.x, s.z - s.lie.z)).toBeLessThanOrEqual(TREASURE.dig);
      expect(seen(Math.floor(s.x), Math.floor(s.z)), `${m.id} explored`).toBe(false);
      for (const o of shuns) expect(Math.hypot(o.x - s.x, o.z - s.z), m.id).toBeGreaterThan(o.keep - 14);
      if (landing === LANDING) expect(way.length, m.id).toBeLessThan(LAY.secs[2] * w.pace * 1.1);
      // She sails there, and on from there the way she came.
      const from = w.her, d = Math.hypot(s.lie.x - from.x, s.lie.z - from.z) || 1;
      been.push(...way.filter((_, i) => i % 6 === 0), s.lie);
      w.her = s.lie;
      w.to = { x: (s.lie.x - from.x) / d, z: (s.lie.z - from.z) / d };
    }
  }, 60000);
});
