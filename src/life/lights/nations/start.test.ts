// The nations put together for the shell (./start.ts), with the real rules on a real world (seed 7): noticed only
// from chapter 6 and only near their waters, once; an assault sails from their harbour to the raid's hand-over and
// its end reaches the rules once; the map's fort only once explored.
import '@/life/lights/towns/grow';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire, type Empire } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import type { AssaultHooks, LightsRaids, RaidEvent } from '@/life/lights/raid/raid.system';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { NOTICE_REACH } from '@/world/big/nations';
import { play } from '@/empire/lights/testing';
import { assaultWay, FIRST_LOOK, HAND_OVER, startNations } from './start';

afterAll(() => setMapSize(48));

const w = generateEmpireWorld(7);
const plan = w.plan;
const rs = plan.nations[0]!;
const size = plan.size;

function opened(chapter: number) {
  const base = createEmpire(7, null, 0).snapshot() as Record<string, unknown>;
  const e: Empire = createEmpire(7, { ...base, chapter, gold: 0, baseSeq: 1 }, 0);
  const bytes = new Uint8Array(size * size);
  const mask = { bytes, version: 0, size };
  const handed: { e: RaidEvent; hooks: AssaultHooks }[] = [];
  const raids = { play() {}, assault: (ev: RaidEvent, hooks: AssaultHooks) => handed.push({ e: ev, hooks }), under: [], reports: [] } as unknown as LightsRaids;
  const stage = {} as LifeStage;
  const n = startNations({
    stage, plan, height: w.terrain.height, empire: e,
    mask: () => mask,
    seen: (x, z) => bytes[x + z * size]! > 0,
    raids: () => raids,
    treasury: () => null,
    centre: () => ({ x: plan.landing.fire.x, z: plan.landing.fire.z }),
    colour: () => 0,
  });
  /** Explores a disc of columns. */
  const explore = (x: number, z: number, r: number): void => {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) <= r) bytes[x + dx + (z + dz) * size] = 1;
    mask.version++;
  };
  return { e, n, explore, handed, mask };
}

describe('the Red Sails notice the player', () => {
  test('the forts go to the rules at once', () => {
    const { e } = opened(6);
    expect(e.nations().map((x) => x.id)).toEqual(['red-sails']);
  });

  test('far off: not noticed; within reach of their waters in chapter 6: noticed once, the moment plays', () => {
    const { e, n, explore } = opened(6);
    explore(plan.landing.fire.x, plan.landing.fire.z, 10);
    n.frame(FIRST_LOOK + 0.1);
    expect(e.nations()[0]!.noticed).toBe(false);
    // An explored swath just inside the notice reach of their waters' edge.
    const a = Math.atan2(plan.landing.z - rs.waters.z, plan.landing.x - rs.waters.x);
    const d = rs.waters.r + NOTICE_REACH - 3;
    explore(Math.round(rs.waters.x + Math.cos(a) * d), Math.round(rs.waters.z + Math.sin(a) * d), 2);
    n.frame(0.6);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect(n.show.moment.has('red-sails')).toBe(true);
    // It plays once: seen nearer again, nothing new.
    for (let i = 0; i < 30; i++) n.frame(0.5);
    expect(n.show.moment.has('red-sails')).toBe(false);
    explore(rs.x, rs.z, 4);
    n.frame(0.6);
    expect(n.show.moment.has('red-sails')).toBe(false);
  });

  test('before chapter 6 they do not notice, however near', () => {
    const { e, n, explore } = opened(5);
    explore(rs.x, rs.z, 6);
    n.frame(FIRST_LOOK + 0.1);
    expect(e.nations()[0]!.noticed).toBe(false);
  });

  test('a game opened already near them: noticed only once the page has been open a while', () => {
    const { e, n, explore } = opened(6);
    explore(rs.x, rs.z, 6);
    n.frame(FIRST_LOOK - 1);
    expect(e.nations()[0]!.noticed).toBe(false);
    n.frame(1.1);
    expect(e.nations()[0]!.noticed).toBe(true);
    expect(n.show.moment.has('red-sails')).toBe(true);
  });

  test('the fort is on the map once its ground is explored, with its name', () => {
    const { n, explore } = opened(6);
    n.frame(0.1);
    expect(n.marks().forts).toEqual([]);
    explore(rs.x, rs.z, 3);
    n.frame(0.1);
    expect(n.marks().forts).toEqual([{ id: 'red-sails', x: rs.x, z: rs.z, name: 'The Red Sails’ fort', beaten: false }]);
  });
});

describe('an assault', () => {
  test('a way from their harbour’s mouth over open water to within the hand-over of the town', () => {
    const p = assaultWay(w.terrain.height, size, rs.mouth, plan.landing.fire)!;
    expect(p).not.toBeNull();
    const end = p.way.at(p.way.length);
    expect(Math.hypot(end.x - plan.landing.fire.x, end.z - plan.landing.fire.z)).toBeLessThanOrEqual(HAND_OVER + 1.5);
    for (let s = 0; s < p.way.length; s += 0.5) {
      const q = p.way.at(s);
      expect(w.terrain.height[Math.floor(q.x) + Math.floor(q.z) * size]).toBe(0);
    }
  });

  test('sets out from their harbour on the rules’ word, sails all the way, is handed to the raid, and its end reaches the rules once', () => {
    const { e, n, handed } = opened(6);
    expect(e.notice('red-sails')).toBe(true);
    // Played with the player's hands on it until the first assault sets out.
    let at = { play: 0, now: 0 };
    for (let i = 0; i < 400 && n.show.fleets.length === 0; i++) {
      e.touched(at.play);
      at = play(e, 5, at);
    }
    expect(n.show.fleets.length).toBe(1);
    const f = n.show.fleets[0]!;
    expect(f.voyage.ships).toBeGreaterThanOrEqual(3);
    // From their berths: the first casts off at once, the others after her.
    expect(f.from.length).toBe(f.voyage.ships);
    for (const b of f.from) expect(b).toBeLessThan(rs.berths.length);
    // On the map from the moment the first casts off.
    n.frame(0.1);
    n.frame(1);
    expect(n.marks().sails.length).toBe(1);
    // Sailed on to the hand-over: handed to the raid once, from well inside its plan box round the town.
    for (let i = 0; i < 6000 && handed.length === 0; i++) n.frame(0.1);
    expect(handed.length).toBe(1);
    const h = handed[0]!;
    expect(h.e.ships).toBe(f.voyage.ships);
    expect(Math.hypot(h.e.from.x - plan.landing.fire.x, h.e.from.z - plan.landing.fire.z)).toBeLessThanOrEqual(HAND_OVER + 2);
    // The raid takes each ship as it comes under way there; its end is the rules' once.
    for (let k = 0; k < f.voyage.ships; k++) h.hooks.made?.(k);
    expect(n.marks().sails).toEqual([]);
    h.hooks.over({ repelled: true, burnt: 0, stolen: false });
    expect(e.nations()[0]!.weakenedFor).toBeGreaterThan(0);
    expect(n.show.fleets).toEqual([]);
  });

  test('when the raid finds nowhere to land, they sail home to their harbour', () => {
    const { e, n, handed } = opened(6);
    e.notice('red-sails');
    let at = { play: 0, now: 0 };
    for (let i = 0; i < 400 && n.show.fleets.length === 0; i++) {
      e.touched(at.play);
      at = play(e, 5, at);
    }
    for (let i = 0; i < 6000 && handed.length === 0; i++) n.frame(0.1);
    handed[0]!.hooks.over({ repelled: false, burnt: 0, stolen: false });
    expect(n.show.fleets.length).toBe(1);
    expect(n.show.fleets[0]!.voyage.home).toBe(true);
    for (let i = 0; i < 6000 && n.show.fleets.length > 0; i++) n.frame(0.1);
    expect(n.show.fleets).toEqual([]);
  });
});
