// A race's rules (Sea 44): the count, the gates, the place, the lee, the rocks; what it pays and keeps; old saves; the scenes.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import { headingOf, type Boat } from '@/empire/voyage/sailing';
import { courseOf, timeFor } from './courses';
import { raceTodos } from './dock.show';
import race1 from './race-1.scene';
import rules from './race.rules';
import races from './races.scene';
import { leeOf, RACE, startRace, type RaceRun } from './run';

beforeAll(async () => void (await loadContentRules()));
const NOW = 1_760_000_000_000;
const sea = { wind: () => ({ dirX: 1, dirZ: 0, strength: 0.6 }), solid: () => false, hulls: [] };
const empire = (raw?: Record<string, unknown>) => createEmpire(7, raw ?? null, NOW, foundRules());
const needle = courseOf('needle')!, rockfall = courseOf('rockfall')!;
const boat = (x: number, z: number, heading = 0, speed = 0): Boat & { long: number; beam: number } => ({ x, z, heading, speed, throttle: 1, long: 4.4, beam: 1.1 });
/** Carried along the line itself at this pace, a tick at a time. */
function carry(run: RaceRun, pace: number, till: (r: RaceRun) => boolean, off = 0): number {
  const l = run.course.line;
  let s = 0, struck = 0;
  for (let n = 0; n < 9000 && !run.over && !till(run); n++) {
    if (run.t >= 0) s += (pace * 0.05) / 3;
    const i = Math.min(l.length - 2, Math.floor(s)), u = Math.min(1, s - i), a = l[i]!, b = l[i + 1]!;
    struck += run.step(0.05, boat(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u + off, headingOf(b.x - a.x, b.z - a.z), pace), sea).struck.filter((q) => q === 'her').length;
  }
  return struck;
}

describe('a race', () => {
  test('waits out the count, then takes its gates in turn, lap by lap, to the finish; the first home is first', () => {
    const run = startRace({ ...needle, rivals: needle.rivals.slice(0, 1) });
    expect(run.pace).toBeLessThan(0.1);
    carry(run, 7, (r) => r.t > 0);
    expect(run.done).toBe(0);
    carry(startRace(needle), 7, () => false);
    const all = startRace({ ...needle, rivals: needle.rivals.slice(0, 1) });
    carry(all, 7, () => false);
    expect([all.over, all.done, all.place]).toEqual(['home', needle.way.flat().length, 1]);
  });
  test('a gate passed outside its buoys is not passed', () => {
    const run = startRace({ ...needle, rivals: [] });
    carry(run, 6, (r) => r.t > 12, 9);
    expect(run.done).toBe(0);
    expect(run.next!.gate).toBe(1);
  });
  test('sailed away from: called off', () => {
    const run = startRace(needle);
    for (let i = 0; i < 80 && !run.over; i++) run.step(0.05, boat(400, 400), sea);
    expect(run.over).toBe('off');
  });
  test('the lee: close behind a boat and on its line, never beside it, ahead of it or behind one lying still', () => {
    const o = boat(0, 0, 0, 4);
    expect(leeOf(boat(0, 5, 0, 4), o)).toBeGreaterThan(0.6);
    expect([leeOf(boat(3, 5, 0, 4), o), leeOf(boat(0, -5, 0, 4), o), leeOf(boat(0, 5, 90, 4), o), leeOf(boat(0, 5, 0, 4), { ...o, speed: 0 })]).toEqual([0, 0, 0, 0]);
  });
  test('a rock is told 1.5 seconds ahead or more, the same every time; it strikes who lies under it, and no other', () => {
    expect(RACE.told + RACE.falls).toBeGreaterThanOrEqual(1.5);
    const beats = (): number[] => {
      const run = startRace({ ...rockfall, rivals: [] }), out: number[] = [];
      let seen = 0;
      carry(run, 6, (r) => {
        for (; seen < r.rocks.length; seen++) out.push(Math.round(r.t * 20));
        return r.lap === 2;
      });
      return out;
    };
    expect(beats()).toEqual(beats());
    const f = rockfall.falls[0]!, run = startRace({ ...rockfall, rivals: [] });
    let hit = 0;
    carry(run, 6, (r) => r.rocks.length > 0);
    for (let i = 0; i < 80; i++) hit += run.step(0.05, boat(f.x, f.z), sea).struck.length;
    expect(hit).toBe(1);
    expect(run.pace).toBeLessThan(1);
  });
});

describe('what it pays and keeps', () => {
  test('first home once, each medal once, then 40 a win; a gold is a pennant', () => {
    const e = empire(), r = contentOf(e, rules)!, at = { x: 10, z: 10 }, had = e.gold, { prize, medal } = needle;
    expect(r.home('needle', timeFor(needle, 'bronze'), 3, at)).toMatchObject({ gold: medal.bronze, medal: 'bronze', fresh: true, best: true });
    expect(r.golds).toBe(0);
    expect(r.home('needle', timeFor(needle, 'gold') - 1, 1, at)).toMatchObject({ gold: prize + medal.silver + medal.gold, medal: 'gold', fresh: true });
    expect(r.golds).toBe(1);
    expect(r.home('needle', timeFor(needle, 'bronze'), 1, at)).toMatchObject({ gold: RACE.again, fresh: false, best: false });
    expect(Math.round(e.gold - had)).toBe(prize + medal.bronze + medal.silver + medal.gold + RACE.again);
    const saved = JSON.parse(JSON.stringify(e.snapshot())) as Record<string, unknown>;
    expect(contentOf(empire(saved), rules)!.of('needle')).toEqual({ best: Math.round((timeFor(needle, 'gold') - 1) * 10) / 10, medal: 'gold', won: 2 });
  });
  test('a save of the race off her Boatyard loads, and what she won there is kept through another save', () => {
    const saved = JSON.parse(JSON.stringify(empire().snapshot())) as { content?: Record<string, unknown> };
    saved.content = { ...saved.content, race: { yard: 'y', course: [{ x: 1, z: 1 }, { x: 2, z: 2 }, { x: 3, z: 3 }, { x: 4, z: 4 }], won: 4, best: 70 } };
    const e = empire(saved as never);
    expect(contentOf(e, rules)).toMatchObject({ seen: false, golds: 0, old: { won: 4, best: 70 } });
    expect(contentOf(empire(JSON.parse(JSON.stringify(e.snapshot()))), rules)!.old).toEqual({ won: 4, best: 70 });
    saved.content.race = { races: { needle: { best: 'x', medal: 'tin', won: -1 } }, seen: 1, won: 'x' };
    expect(contentOf(empire(saved as never), rules)!.of('needle')).toEqual({ best: null, medal: null, won: 0 });
  });
  test('the Mission: once a quick boat is afloat, till the dock is seen', () => {
    const at = (kind: string, state = 'idle', seen = false): number => raceTodos(seen, [{ kind, state }]).length;
    expect([at('cog'), at('sloop', 'building'), at('sloop'), at('catamaran'), at('sloop', 'idle', true)]).toEqual([0, 0, 1, 1, 0]);
  });
});

test.each([['races', races], ['race-1', race1]] as const)('ready=%s: her sloop by the racers’ dock', (_, scene) => {
  const r = readyScene(scene.from, 7, NOW, [], scene), e = empire(JSON.parse(JSON.stringify(r.boot.state.empire)));
  const v = r.boot.state.voyage as { craft: number; ships: Record<string, { x: number; z: number }> };
  expect(e.ships().find((s) => s.id === v.craft)?.kind).toBe('sloop');
  expect(Math.hypot(v.ships[v.craft]!.x - 612, v.ships[v.craft]!.z - 866)).toBeLessThan(1);
}, 120_000);
