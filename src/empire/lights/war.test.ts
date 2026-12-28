// Stage 5a, chapter 6's first half: bridges, an ally, warships, the Red Sails (design 10, 11, 12). (Slice 03: the
// squads, the barracks' training and the landing are gone; an old save's squads are read and dropped.)

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire, type EmpireEvents } from '../lights-api';
import { play, town, TOWNS } from './testing';
import { ASSAULT, BRIDGE, FORT_REACH, FORTS, JOIN, RAID } from './tuning';
import { seaFight } from './fighting/war';

const FORT = { id: 'red-sails' as const, x: 200, z: 60 };

/** An empire reopened in chapter 6 with `gold`, seeing `build` (its pieces the player's); settled. */
function chapter6(gold: number, build: (b: TownBuilder) => void, extra: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 6, gold, baseSeq: 1, raid: { nextAt: null, count: 1, nextId: 2, under: null, owed: false, answered: true }, ...extra }, 0);
  e.setNations([FORT]);
  e.setTowns(TOWNS);
  const t = town(build);
  return { e, t };
}
/** Plays with the player's hands on the game. */
function touched(e: Empire, seconds: number, from: { play: number; now: number }) {
  let t = from;
  for (let i = 0; i < seconds; i += 5) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  return t;
}

describe('bridges', () => {
  test('Path over water: free to six squares in a span, 40 gold each beyond; taken when seen, given back when taken up', () => {
    const { e } = chapter6(1000, () => {});
    e.setWater((_x, z) => z === 20);
    const span = (n: number) => town((b) => b.path(10, 20, 9 + n, 20));
    const short = span(6);
    e.see(short.world, short.shape, short.dressing, null);
    const gold = e.gold; // (a discovery may have paid)
    expect(e.goal.done).toBe(1); // a bridge built
    const long = span(9);
    e.see(long.world, long.shape, long.dressing, null);
    expect(e.gold).toBe(gold - 3 * BRIDGE.gold);
    e.see(short.world, short.shape, short.dressing, null);
    expect(e.gold).toBe(gold);
  });

  test('allows refuses a span the gold cannot pay for', () => {
    const { e } = chapter6(10, () => {});
    e.setWater((_x, z) => z === 20);
    const t = town(() => {});
    e.see(t.world, t.shape, t.dressing, null);
    const edits = Array.from({ length: 8 }, (_, i) => ({ type: 'placeFloor' as const, cell: key(10 + i, 2, 20), floor: 'path' as const }));
    expect(e.bridgePrice(edits)).toBe(2 * BRIDGE.gold);
    expect(e.allows(edits)).toEqual({ ok: false, why: 'gold' });
  });
});

/** A town with a barracks (the Pieces owner's building: here a house given the role by hand). */
describe('the Red Sails', () => {
  test('noticed: the first assault due five minutes on; an idle game is never attacked', () => {
    const { e, t } = chapter6(500, (b) => b.house(6, 6, { w: 4, d: 2 }));
    e.see(t.world, t.shape, t.dressing, null);
    const assaults: EmpireEvents['assault'][] = [];
    e.on('assault', (p) => assaults.push(p));
    expect(e.assaultDue).toBeNull();
    expect(e.notice('red-sails')).toBe(true);
    expect(e.assaultDue).toBe(ASSAULT.first);
    const at = play(e, 3600);
    expect(assaults).toEqual([]);
    touched(e, 10, at);
    expect(assaults.length).toBe(1);
    expect(assaults[0]!.ships).toBeGreaterThanOrEqual(ASSAULT.shipsMin);
    expect(assaults[0]!.ships).toBeLessThanOrEqual(ASSAULT.shipsMax);
  });

  test('an assault under way plays out; its loss is taken once; beaten off, their fort is weakened for thirty minutes', () => {
    const { e, t } = chapter6(1000, (b) => b.house(6, 6, { w: 4, d: 2 }));
    e.see(t.world, t.shape, t.dressing, null);
    const assaults: EmpireEvents['assault'][] = [];
    e.on('assault', (p) => assaults.push(p));
    e.notice('red-sails');
    let at = touched(e, ASSAULT.first + 10, { play: 0, now: 0 });
    at = play(e, 120, at); // walked away mid-assault
    const id = assaults[0]!.id;
    const gold = e.gold;
    const loss = e.assaultOver(id, { repelled: true, burnt: 0, stolen: true })!;
    expect(loss.stolen).toBeGreaterThan(0);
    expect(e.assaultOver(id, { repelled: true, burnt: 0, stolen: true })).toBeNull();
    expect(e.gold).toBe(gold - loss.stolen);
    const n = e.nations()[0]!;
    expect(n).toMatchObject({ strength: FORTS['red-sails'].ships - ASSAULT.weakenShips, garrison: FORTS['red-sails'].garrison - ASSAULT.weakenGarrison });
    expect(n.weakenedFor).toBeGreaterThan(ASSAULT.weakenFor - 5);
    expect(e.assaultDue).toBeGreaterThanOrEqual(ASSAULT.every - 1);
    play(e, ASSAULT.weakenFor + 1, at);
    expect(e.nations()[0]!.strength).toBe(FORTS['red-sails'].ships);
    expect(RAID.touchedWithin).toBe(120);
  });

  test('"a few cogs with cannon" take their fort once an assault has been beaten off (weakened); a galleon wins the sea alone', () => {
    const weak = { ships: FORTS['red-sails'].ships - ASSAULT.weakenShips };
    expect(seaFight([1, 1, 1], 1, weak.ships).won).toBe(true);
    expect(seaFight([1, 1, 1], 1, FORTS['red-sails'].ships).won).toBe(false); // at full strength: beat an assault first
    expect(seaFight([1, 1], 1, weak.ships).won).toBe(false);
    expect(seaFight([12], 12, FORTS['red-sails'].ships)).toMatchObject({ won: true, oursLost: 0 });
  });
});

describe('the expedition', () => {
  const cog = (id: number) => ({ id, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null });

  function ready(gold = 0, extra: Record<string, unknown> = {}) {
    const { e, t } = chapter6(gold, (b) => b.house(6, 6, { w: 4, d: 2 }), {
      ships: [cog(1), cog(2), cog(3)],
      ...extra,
      nations: { 'red-sails': { noticed: true, nextAt: 99999, count: 1, under: null, weakUntil: 99999, lost: 0, rebuiltAt: 0, beaten: false } },
      ...extra,
    });
    e.see(t.world, t.shape, t.dressing, null);
    e.setFlagship(1);
    e.setFleet(2, true);
    e.setFleet(3, true);
    return e;
  }

  test('sails, fights, wins and relights their beacon: a great light of reach 60; their attacks stop; chapter 6 counts it', () => {
    const e = ready();
    const log: string[] = [];
    let light: unknown = null;
    e.on('fleetSailed', (p) => log.push(`sailed ${p.ships.length}`));
    e.on('battle', (p) => log.push(`battle ${p.ships}`));
    e.on('beaten', (p) => {
      log.push(`beaten ${p.light.reach}`);
      light = p.light;
    });
    expect(e.sendFleet('red-sails')).toBe(true);
    const theirs = e.battleBegun('red-sails');
    const fight = seaFight([1, 1, 1], 1, theirs);
    expect(fight.won).toBe(true);
    expect(e.battleOver('red-sails', { theirsLost: fight.theirsLost, oursLost: fight.oursLost ? [3] : [], won: fight.won })).toBe(true);
    expect(light).toEqual({ id: 'fort:red-sails', x: FORT.x, z: FORT.z, great: true, reach: FORT_REACH });
    const weak = { ships: FORTS['red-sails'].ships - ASSAULT.weakenShips };
    expect(log).toEqual(['sailed 3', `battle ${weak.ships}`, `beaten ${FORT_REACH}`]);
    expect(e.expedition()).toBeNull();
    expect(e.nations()[0]!.beaten).toBe(true);
    expect(e.assaultDue).toBeNull();
    expect(e.lights()).toContainEqual(light);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.lights()).toContainEqual(light);
  });

  test('a lost expedition costs the ships sent and nothing else; never stuck', () => {
    const e = ready(777);
    const blocks = e.blocks;
    e.sendFleet('red-sails');
    e.battleBegun('red-sails');
    e.battleOver('red-sails', { theirsLost: 1, oursLost: [1, 2, 3], won: false });
    expect(e.ships()).toEqual([]);
    expect(e.gold).toBe(777);
    expect(e.blocks).toBe(blocks);
    expect(e.nations()[0]!.beaten).toBe(false);
    expect(e.nations()[0]!.strength).toBe(FORTS['red-sails'].ships - ASSAULT.weakenShips - 1);
  });

  test('an old save (Slice 03): its squads, its next squad and an expedition at the landing are read and dropped; the fight goes on at sea', () => {
    const squad = (id: number, ship: number) => ({ id, barracks: 'b', town: 'landing', state: 'ashore', ship, startedAt: 0 });
    const e = ready(0, { squads: [squad(1, 1), squad(2, 2)], nextSquad: 3, expedition: { nation: 'red-sails', ships: [1, 2, 3], squads: [1, 2], phase: 'landing' } });
    const snap = e.snapshot() as Record<string, unknown>;
    expect(snap.squads).toBeUndefined();
    expect(snap.nextSquad).toBeUndefined();
    expect(e.expedition()).toMatchObject({ nation: 'red-sails', phase: 'battle' });
    expect(e.expedition()).not.toHaveProperty('squads');
    expect(e.battleOver('red-sails', { theirsLost: 4, oursLost: [], won: true })).toBe(true);
    expect(e.nations()[0]!.beaten).toBe(true);
    expect(e.ships().length).toBe(3);
  });
});

describe('an ally', () => {
  test('a friendly town may be asked to join for her price (Neighbours 02): event joined, the gold paid', () => {
    const { e, t } = chapter6(0, (b) => b.house(6, 6, { w: 4, d: 2 }), { towns: { hale: { met: true, standing: 49, giftDay: 0, given: 0 } } });
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.towns()[0]!.canJoin).toBe(false);
    expect(e.askToJoin('hale')).toBe(false);
    const back = createEmpire(1, { ...(e.snapshot() as object), gold: JOIN.prices[0], towns: { hale: { met: true, standing: 50, giftDay: 0, given: 0 } } }, 0);
    back.setTowns(TOWNS);
    play(back, 1);
    const joined: string[] = [];
    back.on('joined', (p) => joined.push(p.town));
    expect(back.towns()[0]!.canJoin).toBe(true);
    const gold = back.gold;
    expect(back.askToJoin('hale')).toBe(true);
    expect(back.gold).toBe(gold - JOIN.prices[0]);
    expect(joined).toEqual(['hale']);
    expect(back.towns()[0]!.joined).toBe(true);
    expect(back.askToJoin('hale')).toBe(false);
  });
});
