// The treasure maps' rules, and that every X, every map adrift and every route can be reached by her first boat on any seed.
import '@/life/lights/towns/grow';
import { appendFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { hullFits, headingOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import { generateEmpireWorld, LANDING, type Shape } from '@/world/big/empire-world';
import { TOWERS } from '@/world/big/towers';
import { layBeach } from '@/life/lights/beach';
import { laySpot, layLead, type LayWorld } from './lay';
import { FIRST } from '@/empire/lights/sea/items';
import gifts from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import { GREAT, KEEPSAKES, mapOf, MAPS, QUARTERS, type P } from './maps';
import { clearOf, drawnLine, follow, plot } from './route';
import treasure, { readTreasure, TREASURE } from './treasure.rules';
import { sized } from '../../../../../tests/helpers/tier';

afterAll(() => setMapSize(48));

const fresh = (saved: Record<string, unknown> = {}) => {
  const base = createEmpire(1, null, 0, [treasure]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, content: { treasure: saved } }, 0, [treasure]);
  return { e, t: contentOf(e, treasure)! };
};
const at = (x: number, z: number) => ({ x, z, land: false, lie: { x, z }, by: [{ x: x - 10, z }] });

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
      t.pass(1);
      t.pass(0);
      expect(t.leg).toBe(1);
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
    const upTo = MAPS.findIndex((m) => m.lies?.how === 'captain');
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

/** X's within a lookout's sight: the towers are drawn on the map. */
const WATCHED = ['ghost', 'goldhead', 'kite'];

function seaAt(seed: number, landing: Shape) {
  const g = generateEmpireWorld(seed, { landing });
  const size = g.plan.size, h = g.terrain.height;
  const v = createVoyage({
    plan: g.plan, height: h, material: g.terrain.material, atSea: [],
    field: { look: () => false, seen: () => true, clear: () => true, shore: () => [], glimpsed: () => [], addLight: () => {}, lights: () => [], reaches: () => [] } as never,
    rules: { boat: { repaired: true, seaworthy: true }, finds: () => ({ relit: [], done: [], found: [] }), found: () => {}, relight: () => null, litWater: () => [] } as never,
    wreck: layBeach(g.terrain, g.plan.landing, seed).wreck,
  } as never);
  const w: LayWorld = {
    seed,
    water: (x, z) => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size] === 0,
    ground: (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? h[x + z * size]! : 0),
    bare: (x, z) => !g.world.blocks.has(key(x, w.ground(x, z), z)),
    way: v.way,
    home: { x: v.berth.x, z: v.berth.z },
    town: g.plan.towns[0]?.berth ?? null,
  };
  return { w, v };
}

describe('on any seed', () => {
  test.each(sized([[7, LANDING], [12, LANDING]], [[1, LANDING], [7, LANDING], [12, LANDING], [23, LANDING], [7, 1], [12, 3]]) as [number, Shape][])('seed %i, landing %i: every map, X and route is hers to reach', (seed, landing) => {
    const { w, v } = seaAt(seed, landing);
    const said: string[] = [];
    let from: P = w.home;
    for (const m of MAPS) {
      const t0 = performance.now();
      const lead = m.lies ? layLead(w, m) : from;
      const t1 = performance.now();
      expect(lead, `${m.id}'s map`).not.toBeNull();
      expect(w.way(w.home, lead!), `to ${m.id}'s map`).not.toBeNull();
      const s = laySpot(w, m, lead!)!;
      const t2 = performance.now();
      expect(s, m.id).not.toBeNull();
      const r = plot(v.way, lead!, s.by, s.lie, null, clearOf(w.water))!;
      const t3 = performance.now();
      expect(r, `${m.id}'s route`).not.toBeNull();
      // Her first boat's hull fits all along it, and she can lie at the X with it in reach.
      for (let i = 4; i + 5 < r.pts.length; i++) {
        const p = r.pts[i]!, q = r.pts[i + 1]!;
        expect(hullFits(v.solid, p.x, p.z, headingOf(q.x - p.x, q.z - p.z)), `${m.id} ${i} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(true);
      }
      expect(Math.hypot(s.x - s.lie.x, s.z - s.lie.z)).toBeLessThanOrEqual(TREASURE.dig);
      // Quiet water where a place is kept, and wherever the drawing shows no guard.
      if (!WATCHED.includes(m.id)) expect(Math.min(...TOWERS.map((o) => Math.hypot(o.x - s.x, o.z - s.z))), `${m.id} watched`).toBeGreaterThan(44);
      // (Sea 46: nothing of it in her home harbour.)
      if (landing === LANDING) expect(Math.min(...[lead!, s].map((p) => Math.hypot(p.x - w.home.x, p.z - w.home.z))), `${m.id} by home`).toBeGreaterThan(60);
      said.push(`${m.id}: map ${Math.round(lead!.x)},${Math.round(lead!.z)}  X ${Math.round(s.x)},${Math.round(s.z)} ${s.land ? 'shore' : 'water'} by ${s.by.map((p) => `${Math.round(p.x)},${Math.round(p.z)}`).join(' ')}  ${Math.round(r.pts.length * 1.3)} columns  ms ${(t1 - t0).toFixed(0)}/${(t2 - t1).toFixed(0)}/${(t3 - t2).toFixed(0)}`);
      from = s.lie;
    }
    if (process.env.SAY) appendFileSync(process.env.SAY, `seed ${seed} landing ${landing}, home ${w.home.x.toFixed(0)},${w.home.z.toFixed(0)}\n` + said.join('\n') + '\n\n');
  }, 60000);
});

describe('the drawn line', () => {
  const straight = Array.from({ length: 60 }, (_, i) => ({ x: i + 0.5, z: 0.5 }));
  test('smooth, evenly set out, and close to the way', () => {
    const l = drawnLine(straight);
    for (let i = 1; i < l.length; i++) expect(Math.hypot(l[i]!.x - l[i - 1]!.x, l[i]!.z - l[i - 1]!.z)).toBeLessThan(1.6);
    for (const p of l) expect(Math.abs(p.z - 0.5)).toBeLessThan(0.4);
  });
  test('it goes on with her, never back, and says how far off it she is', () => {
    const way = (a: P, b: P): P[] => Array.from({ length: 41 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 40, z: a.z + ((b.z - a.z) * i) / 40 }));
    const r = plot(way, { x: 0, z: 0 }, [{ x: 40, z: 0 }], { x: 40, z: 40 })!;
    expect(follow(r, 13, 5)).toBeCloseTo(5, 0);
    const was = r.at;
    expect(was).toBeGreaterThan(7);
    follow(r, 2, 0);
    expect(r.at).toBe(was);
    // Drawn again from where she strayed, only her own first stretch is asked for.
    let asked = 0;
    const again = plot((a, b) => (asked++, way(a, b)), { x: 13, z: 20 }, [{ x: 40, z: 0 }], { x: 40, z: 40 }, r)!;
    expect(asked).toBe(1);
    expect(Math.hypot(again.pts.at(-1)!.x - 40, again.pts.at(-1)!.z - 40)).toBeLessThan(1.6);
    expect(again.by.length).toBe(1);
  });
});

test('every map of the table is itself by its id', () => {
  for (const m of MAPS) expect(mapOf(m.id)).toBe(m);
  expect(mapOf('none')).toBeNull();
});
