// The last battle on the walled city (Fighting 55): what fell stays fallen, in any save; his ships find their way to her and are never
// too many; an outpost does its work while its blocks stand; and the light waits for the generator and the flagship, no more.
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import { domeParts, meetsDome, raiseDome } from '../blast/shield';
import { BIG } from '../foes/squadrons/plan';
import { breaches } from './breach';
import { BERTHS, GENERATOR, onChart, SHIELD, sideAt, waterOf, WATERS } from './city';
import { NEEDS } from './lanes';
import lastBattle, { FLAGSHIP, TIDE } from './last-battle.rules';
import { lastSea } from './last-battle.sea';
import { litAlong, MIRRORS } from './last-field';
import { gunsOfWorks } from './late-fleet';

const was = SIZE_X;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));
afterEach(() => raiseDome(null));
const HOLE = [98, 22] as const, IN = [99, 33] as const, SOUTH = [95, 60] as const;

describe('the last battle', () => {
  test('an older save keeps the guns, the ships and the victory it had', () => {
    for (const junk of [undefined, 4, { act: 9, broken: 3, waves: -2 }]) expect(lastBattle.read(junk)).toEqual({ v: 2, broken: [] });
    const old = lastBattle.read({ act: 1, broken: ['tower-3-0', 'harbour-great', 'gate-home', 'mirror-1', 'generator'], hurt: {}, waves: 1, wards: 0 });
    expect(old.won).toBeUndefined();
    expect(old.broken).toEqual(['tower-3-0', 'harbour-great', ...[0, 1, 2, 3, 4].map((i) => `wave-0-${i}`)]);
    expect(lastBattle.read(JSON.parse(JSON.stringify(old)))).toEqual(old);
    expect(lastBattle.read({ act: 4, broken: ['gate-home'], waves: 3, wards: 2 }).won).toBe(true);
    expect(lastBattle.read({ broken: gunsOfWorks(Array.from({ length: 21 }, (_, i) => `keep-${i}`)) }).won).toBe(true);
  });

  test('a hole anywhere is a way in, for her and for them; before it there is none', () => {
    const s = lastSea(['ironclad'], [98, 6], IN);
    s.run(0.3);
    expect(s.b.now(s.boat).word).toBe('wall');
    for (const w of WATERS) for (const b of BERTHS[w]) {
      expect(s.b.lanes.roomAt(b.x, b.z), b.id).toBeGreaterThan(1.5);
      expect(s.b.lanes.reaches(b), b.id).toBe(false);
    }
    s.hole(...HOLE);
    s.run(3);
    expect(s.b.now(s.boat).word).toBe('through');
    const mark = s.b.now(s.boat).mark!, h = onChart({ x: HOLE[0], z: HOLE[1] });
    expect(Math.hypot(mark.x - h.x, mark.z - h.z)).toBeLessThan(7);
    for (const w of WATERS) if (w !== 'guard') for (const b of BERTHS[w]) expect(s.b.lanes.toHer(b, BIG.has(b.kind) ? 'great' : 'small'), b.id).not.toBe('shut');
    expect(s.b.lanes.reaches(BERTHS.guard[0]!)).toBe(false);
    expect(NEEDS.small).toBeLessThan(NEEDS.great);
  });

  test('a stretch of wall down to its foot is a way in, however narrow: the foot goes too', () => {
    for (const [at, hole, bows] of [[[27, 4], [34, 33], [44, 38]], [[98, 6], [90, 22], [92, 34]], [[70, 100], [73, 99], [85, 100]]] as const) {
      const s = lastSea(['ironclad'], at, bows), h = onChart({ x: hole[0], z: hole[1] }), low: CellKey[] = [];
      expect(breaches(s.c.world!)).toEqual([]);
      for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, z) <= 3.2) for (let y = 2; y < 20; y++) low.push(key(Math.floor(h.x) + x, y, Math.floor(h.z) + z));
      s.ruin(low);
      const left = breaches(s.c.world!);
      expect(left.length, String(hole)).toBeGreaterThan(0);
      s.ruin(left);
      expect(breaches(s.c.world!)).toEqual([]);
      s.run(3);
      expect(s.b.now(s.boat).word, String(hole)).toBe('through');
      const mark = s.b.now(s.boat).mark!;
      expect(Math.hypot(mark.x - h.x, mark.z - h.z), String(hole)).toBeLessThan(9);
    }
  });

  test('close under a wall that stands there is no way in through it', () => {
    for (let z = 92; z <= 130; z += 2) for (let x = 64; x <= 80; x += 2) {
      const at = onChart({ x, z });
      if (sideAt(at.x, at.z) !== 1) continue;
      const s = lastSea(['ironclad'], [x, z], [90, z]);
      s.run(0.3);
      if (s.b.lanes.roomAt(s.boat.x, s.boat.z) >= 1) expect(s.b.lanes.reaches(BERTHS.guard[0]!), `${x},${z}`).toBe(false);
    }
  }, 30_000);

  test('within the inner wall the water leads all the way round the hill, for her largest ship: from any hole in it to the generator', () => {
    const s = lastSea(['ironclad'], [80, 112], [80, 130]);
    s.run(0.3);
    for (const [x, z] of [[152, 128], [124, 148], [100, 137], [79, 104]] as const) expect(s.b.lanes.toHer(onChart({ x, z }), 'great'), `${x},${z}`).not.toBe('shut');
  });

  test('inside, they come from more than one water and reach her, never too many; one sunk is gone from the save', () => {
    const s = lastSea(['ironclad'], IN, SOUTH), from = new Set<string>(), near = new Set<string>();
    s.hole(...HOLE);
    let most = 0;
    s.run(150, () => {
      const up = s.war.now?.ships.filter((p) => p.phase !== 'sunk' && p.phase !== 'run') ?? [];
      most = Math.max(most, up.length);
      for (const p of up) {
        if (!p.berth) continue;
        from.add(waterOf(p.berth));
        if (Math.hypot(p.x - s.boat.x, p.z - s.boat.z) > 24) continue;
        near.add(waterOf(p.berth));
        // (Whatever comes at her is sunk there.)
        for (let i = 0; i < 12; i++) strikeFoe(s.c, p.id);
      }
      const h = s.du.hull(s.craft as never);
      if (h.hits > h.of * 0.5) (s.e.snapshot() as unknown as { hulls?: unknown }).hulls = {};
    });
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThanOrEqual(TIDE.most + 1);
    expect([...from].filter((w) => w !== 'foundry' && w !== 'wave').length).toBeGreaterThan(2);
    expect(near.size).toBeGreaterThan(1);
    const gone = s.saved().broken.filter((q) => q.startsWith('harbour-'));
    expect(gone.length).toBeGreaterThan(0);
    const t = lastSea(['ironclad'], [98, 6], IN, s.saved());
    t.run(0.3);
    expect(t.war.asleep.some((p) => gone.includes(p.berth!))).toBe(false);
  });

  test('the light lies on open water and not behind what stands; a mirror down stays dark, the prison’s ships are hers', () => {
    const s = lastSea(['ironclad'], IN, SOUTH), m = MIRRORS[0]!;
    // (A wall fourteen columns off, half as high as the lens: dark for as far again.)
    const wall = (x: number, z: number): number => (Math.abs(Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z) - 14) < 1 ? 7 : 0), lit = litAlong(m, 0, wall);
    expect(lit.length).toBe(2);
    expect(lit[0]![1]).toBeLessThan(15);
    expect(lit[1]![0]).toBeGreaterThan(26);
    s.run(1);
    expect(s.b.field.beam?.lens.id).toBe('mirror-1');
    expect(s.b.field.sky().length).toBe(3);
    s.raze('mirror-1');
    s.ruin(s.wg.standing().filter((g) => /-(prison|flak)-/.test(g.wonder)).map((g) => g.cell));
    const lay = { ...s.b.field.freed[0]! };
    s.run(6);
    expect(['mirror-1', 'prison-1', 'flak-2'].map((id) => s.b.broken(id))).toEqual([true, true, true]);
    expect(s.b.field.sky()).toEqual([]);
    expect(Math.hypot(s.b.field.freed[0]!.x - lay.x, s.b.field.freed[0]!.z - lay.z)).toBeGreaterThan(3);
  });

  test('the shield stops what flies in till the generator is rubble; then the flagship, and the light is hers', () => {
    const s = lastSea(['ironclad'], [152, 128], [143, 98]);
    s.run(0.3);
    expect(s.b.shield).toBe(true);
    const out = { ...onChart({ x: 200, z: 137 }), y: 2 }, core = { x: GENERATOR.x, y: 4, z: GENERATOR.z };
    expect(domeParts(out, core)).toBe(true);
    expect(domeParts({ x: s.boat.x, y: 1, z: s.boat.z }, core)).toBe(false);
    const hit = meetsDome((u) => [out.x + (core.x - out.x) * u, 3, out.z + (core.z - out.z) * u])!;
    expect(Math.hypot(hit.x - SHIELD.x, hit.z - SHIELD.z)).toBeCloseTo(SHIELD.r, -1);
    expect(s.b.now(s.boat).word).toBe('shield');
    expect(foesOf(s.c).some((f) => f.id === 'last-city-generator')).toBe(true);
    s.raze('generator');
    s.run(0.2);
    expect([s.b.shield, s.b.now(s.boat).word, s.e.relightBlock(GREAT.id)]).toEqual([false, 'flagship', 'held']);
    s.run(6, undefined, () => !!s.war.now?.ships.some((p) => p.berth === FLAGSHIP));
    const id = s.war.now!.ships.find((p) => p.berth === FLAGSHIP)!.id;
    for (let i = 0; i < 900 && !s.b.won; i++) {
      strikeFoe(s.c, id);
      if (i % 50 === 49) s.run(0.1);
    }
    expect(s.b.won).toBe(true);
    expect(s.e.relightBlock(GREAT.id)).toBeNull();
    const t = lastSea(['ironclad'], [98, 6], IN, s.saved());
    t.run(0.3);
    expect([t.b.won, t.war.asleep.length]).toEqual([true, 0]);
  });
});
