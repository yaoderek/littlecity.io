// The Red Sails in the nation slot (Neighbours 06), through createEmpire with her entry and the harbour kind
// installed, and the nations' life on the real world (seed 7): what her entry says (today's numbers), the warning
// a town gives of her and her smudge on the map, her notice (the fact, once), her fort and her watcher's sail on
// the map after it, and a save from before the slot, with and without `noticed`, loading as it left.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import { STANDING } from '@/empire/lights/tuning';
import type { LifeStage } from '@/life/api';
import { allRaiders } from '@/life/lights/fighting/raiders';
import longship from '@/life/lights/fighting/foes/longship/longship.rules';
import { voiceKey } from '@/empire/lights/neighbours/voices';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import { NATION_PIECES } from '@/parts/lights/nations';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { FORT_SHARE, NOTICE_REACH } from '@/world/big/nations';
import { allNations, entryOf } from '../entries';
import { FIRST_LOOK, NOTICE_CHAPTER, startNations, WATCH_FAR, WATCH_NEAR } from '../start';
import redSails from './red-sails.rules';

afterAll(() => setMapSize(48));

const w = generateEmpireWorld(7);
const plan = w.plan;
const rs = plan.nations[0]!;
const size = plan.size;
const CONTENT = [harbour, redSails];
const TOWN = { id: 'hale', name: 'Hale', x: 120, z: 90, landmass: 2, seed: 77, makes: 'wool' as const, wants: 'apples' as const };
/** The player's light: clear round the landing's fire. */
const LIGHT = 30;

/** An empire on seed 7 in `chapter` with her entry (or none), `extra` laid over its save, and the nations' life on it. */
function opened(chapter: number, extra: Record<string, unknown> = {}, content: readonly typeof redSails[] | typeof CONTENT = CONTENT) {
  const base = createEmpire(7, null, 0, content).snapshot() as Record<string, unknown>;
  const e: Empire = createEmpire(7, { ...base, chapter, gold: 0, baseSeq: 1, ...extra }, 0, content);
  e.setTowns([TOWN]);
  const bytes = new Uint8Array(size * size);
  const f = plan.landing.fire;
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x - f.x, z - f.z) <= LIGHT) bytes[x + z * size] = 2;
  const mask = { bytes, version: 0, size };
  const n = startNations({
    stage: {} as LifeStage, plan, height: w.terrain.height, empire: e,
    mask: () => mask,
    seen: (x, z) => bytes[x + z * size]! > 0,
    raids: () => null,
    treasury: () => null,
    centre: () => ({ x: f.x, z: f.z }),
    colour: () => 0,
  });
  /** Explores a disc of columns. */
  const explore = (x: number, z: number, r: number): void => {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) <= r) bytes[x + dx + (z + dz) * size] = Math.max(1, bytes[x + dx + (z + dz) * size]!);
    mask.version++;
  };
  /** Explores just inside her notice reach, on the side toward the player. */
  const nearHer = (): void => {
    const a = Math.atan2(plan.landing.z - rs.waters.z, plan.landing.x - rs.waters.x);
    const d = rs.waters.r + NOTICE_REACH - 3;
    explore(Math.round(rs.waters.x + Math.cos(a) * d), Math.round(rs.waters.z + Math.sin(a) * d), 2);
  };
  return { e, n, explore, nearHer, nb: neighboursOf(e), api: () => contentOf(e, redSails)! };
}

describe('her entry', () => {
  test('is found by file name and says today’s numbers', () => {
    expect(allNations().map((r) => r.nation.id)).toEqual(['red-sails']);
    const def = entryOf('red-sails')!;
    expect(def).toBe(redSails.nation);
    expect(redSails.name).toBe('nation-red-sails');
    expect(def.notices).toEqual({ chapter: NOTICE_CHAPTER, reach: NOTICE_REACH });
    expect(def.home.share).toEqual(FORT_SHARE);
    for (const p of def.home.parts) expect(NATION_PIECES[p]).toBeTypeOf('function');
    // What she sends is Fighting's, by name: her raider and the foe her ships fight as.
    expect(allRaiders().some((r) => r.name === def.sends.raider && r.kind.nation === 'red-sails')).toBe(true);
    expect(longship.name).toBe(def.sends.foe);
    expect(def.falls).toEqual({ by: 'war', lighthouse: 6 });
    expect(def.tribute).toBeNull();
  });
});

describe('heard of first', () => {
  test('a friendly or neutral town warns of her (the kind’s key); a wary one does not; once noticed, none does', () => {
    const { e, nb } = opened(6);
    const keys = () => nb.hailWords('hale').map((x) => x.key);
    expect(keys()).toContain(voiceKey('Hale', 'redSails'));
    const snap = e.snapshot() as { towns: Record<string, { standing: number }> };
    snap.towns.hale!.standing = STANDING.neutral - 1;
    expect(opened(6, snap).nb.hailWords('hale').map((x) => x.key)).not.toContain(voiceKey('Hale', 'redSails'));
    snap.towns.hale!.standing = STANDING.friendly;
    expect(opened(6, snap).nb.hailWords('hale').map((x) => x.key)).toContain(voiceKey('Hale', 'redSails'));
    e.notice('red-sails');
    expect(keys()).not.toContain(voiceKey('Hale', 'redSails'));
  });

  test('her smudge is on the map once a town has warned of her, until she is seen or notices', () => {
    const { n, nb, api, nearHer } = opened(6);
    n.frame(0.1);
    expect(api().heard()).toBe(false);
    expect(n.marks().smudges).toEqual([]);
    nb.hail('hale');
    n.frame(0.1);
    expect(api().heard()).toBe(true);
    expect(n.marks().smudges).toEqual([{ id: 'red-sails', x: rs.waters.x, z: rs.waters.z }]);
    const key = n.marksKey;
    nearHer();
    n.frame(FIRST_LOOK + 0.1);
    expect(api().heard()).toBe(false);
    expect(n.marks().smudges).toEqual([]);
    expect(n.marksKey).not.toBe(key);
  });
});

describe('noticed', () => {
  test('the fact: from chapter 6, within 40 of her waters; once; her watcher sails to the edge of the light and lies there', () => {
    const early = opened(5);
    early.nearHer();
    early.n.frame(FIRST_LOOK + 0.1);
    expect(early.e.nations()[0]!.noticed).toBe(false);

    const { e, n, nearHer, api } = opened(6);
    n.frame(FIRST_LOOK + 0.1);
    expect(e.nations()[0]!.noticed).toBe(false);
    expect(api().watching()).toBe(false);
    expect(n.marks().forts).toEqual([]);
    nearHer();
    n.frame(0.6);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect(n.show.moment.has('red-sails')).toBe(true);
    expect(api().watching()).toBe(true);
    // Her fort on the map now (the states read again next frame), though unexplored, and one sail out from her harbour.
    n.frame(0.05);
    expect(n.marks().forts).toEqual([{ id: 'red-sails', x: rs.x, z: rs.z, name: 'The Red Sails’ fort', beaten: false }]);
    expect(n.show.fleets.length).toBe(1);
    const f = n.show.fleets[0]!;
    expect(f.watch).toBe(true);
    expect(f.voyage.ships).toBe(1);
    for (let i = 0; i < 4000 && !f.voyage.arrived; i++) n.frame(0.1);
    expect(f.voyage.arrived).toBe(true);
    const end = f.voyage.ship(0);
    const d = Math.hypot(end.x - plan.landing.fire.x, end.z - plan.landing.fire.z);
    expect(d).toBeLessThanOrEqual(Math.max(LIGHT, WATCH_NEAR) + 2);
    expect(d).toBeLessThanOrEqual(WATCH_FAR);
    expect(w.terrain.height[Math.floor(end.x) + Math.floor(end.z) * size]).toBe(0);
    expect(n.marks().sails.length).toBe(1);
    // Lying to, she stays.
    for (let i = 0; i < 100; i++) n.frame(0.1);
    expect(n.show.fleets).toEqual([f]);
  });

  test('without her entry: noticed as before, no watcher, no smudge', () => {
    const { e, n, nearHer } = opened(6, {}, []);
    n.frame(0.1);
    expect(n.marks().smudges).toEqual([]);
    nearHer();
    n.frame(FIRST_LOOK + 0.1);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect(n.show.fleets).toEqual([]);
  });
});

describe('an old save', () => {
  const old = (nations: Record<string, unknown>) => {
    const base = createEmpire(7, null, 0, []).snapshot() as Record<string, unknown>;
    // As saved before the slot: no bag of hers, the nation's state as the rules kept it.
    const content = { ...(base.content as Record<string, unknown>) };
    delete content['nation-red-sails'];
    return { ...base, content, nations, forts: [{ id: 'red-sails', x: rs.x, z: rs.z }] };
  };

  test('with `noticed` loads as it left: noticed, her first assault when it was due, her watcher already lying off the light', () => {
    const saved = old({ 'red-sails': { noticed: true, nextAt: 1234, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: false } });
    const { e, n, api } = opened(6, saved);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect((e.snapshot() as { nations: Record<string, { nextAt: number }> }).nations['red-sails']!.nextAt).toBe(1234);
    expect(api().watching()).toBe(true);
    n.frame(0.1);
    expect(n.show.fleets.length).toBe(1);
    expect(n.show.fleets[0]!.voyage.arrived).toBe(true);
    expect(n.show.moment.has('red-sails')).toBe(false);
    // Not noticed again, and no moment, however long it is open.
    for (let i = 0; i < 40; i++) n.frame(0.5);
    expect(n.show.moment.has('red-sails')).toBe(false);
  });

  test('without `noticed` loads unnoticed; after her first assault, no watcher', () => {
    const { e, api } = opened(6, old({}));
    expect(e.nations()[0]!.noticed).toBe(false);
    expect(api().unseen()).toBe(true);
    const after = opened(6, old({ 'red-sails': { noticed: true, nextAt: 0, count: 1, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: false } }));
    expect(after.api().watching()).toBe(false);
    after.n.frame(0.1);
    expect(after.n.show.fleets).toEqual([]);
  });
});
