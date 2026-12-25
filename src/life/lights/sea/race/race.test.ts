// A race's rules (Sea 44): the count, the gates, the place, the lee, the rocks; what it pays and keeps; old saves; the scenes.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import { headingOf, type Boat } from '@/empire/voyage/sailing';
import { courseOf, timeFor } from './courses';
import { raceTodos } from './dock.show';
import race1 from './race-1.scene';
import rules from './race.rules';
import races from './races.scene';
import duel from '../../fighting/duel/duel.rules';
import { startMaw, tellOf } from './maw';
import { AGAIN, PRIZES } from './prizes';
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

describe('Running Fire', () => {
  const fire = courseOf('fire')!, open = (): boolean => false;
  /** The race begun, the peace of its first seconds over. */
  const begun = (): RaceRun => {
    const run = startRace(fire);
    for (let i = 0; i < (RACE.count + RACE.peace) * 20 + 2; i++) run.step(0.05, boat(712, 881, 90), sea);
    return run;
  };
  test('two of the four are armed, hold their fire at first, and need to see her: a rock between is cover', () => {
    const run = startRace(fire), armed = run.rivals.filter((s) => s.rival.gun);
    expect([run.rivals.length, armed.length]).toEqual([4, 2]);
    expect(run.aims(armed[0]!, boat(712, 881), open)).toBe(false);
    const on = begun(), s = on.rivals.find((q) => q.rival.gun)!, her = { x: s.boat.x + 10, z: s.boat.z };
    expect(on.aims(s, her, open)).toBe(true);
    expect(on.aims(s, her, (x) => Math.floor(x) === Math.floor(s.boat.x + 5))).toBe(false);
    expect(on.aims(on.rivals.find((q) => !q.rival.gun)!, her, open)).toBe(false);
  });
  test('a ball slows a rival, the last sinks her: out of the race, behind for good, no hull left to keep off', () => {
    const run = begun(), s = run.rivals[0]!, had = run.place;
    expect(Array.from({ length: fire.guns! }, () => run.shoot(s))).toEqual(['hit', 'hit', 'sunk']);
    expect(run.shoot(s)).toBe(null);
    run.step(0.05, boat(712, 881, 90), sea);
    expect(run.place).toBe(had - 1);
    for (let i = 0; i < 400; i++) run.step(0.05, boat(712, 881, 90), sea);
    expect(s.time).toBe(null);
    expect(startRace(needle).shoot(startRace(needle).rivals[0]!)).toBe(null);
  });
  test('while a race is on nothing sinks her; after it her hull may be lost as ever', () => {
    const e = empire(), d = contentOf(e, duel)!, r = contentOf(e, rules)!, first = { kind: 'first', ship: null }, of = d.hull(first).of;
    let told = '';
    r.arm({ foes: () => [{ id: 'race-oda', x: 5, z: 5, hits: 3, taken: 0, afloat: true, moves: 'drift' }], struck: (id) => void (told = id) });
    expect(e.foes!().some((f) => f.id === 'race-oda')).toBe(true);
    d.wounded(first, of + 3);
    expect(d.hull(first)).toMatchObject({ hits: of - 1, sunk: false });
    expect(told).toBe('');
    r.mend(first, of - 1);
    expect(d.hull(first).hits).toBe(0);
    r.arm(null);
    expect(e.foes!().some((f) => f.id === 'race-oda')).toBe(false);
    d.wounded(first, of);
    expect(d.hull(first).sunk).toBe(true);
  });
});

test('while a race is on only its rivals lay their guns at her', () => {
  const e = createEmpire(7, null, NOW, [...foundRules(), defineRules<object, object>({
    name: 'zz-tower', read: () => ({}),
    install({ ctx }) {
      const at = { hits: 3, taken: 0, afloat: true, armed: { reach: 15, lay: 1, wait: 2, reload: 2 } };
      ctx.claimFoes('zz-tower', () => [{ id: 'zz-tower-1', x: 508, z: 500, ...at }], () => {});
      her = (): void => tellHer(ctx, { x: 500, z: 500, heading: 0, craft: { kind: 'first', ship: null } });
      return { api: {} };
    },
  })]), d = contentOf(e, duel)!, r = contentOf(e, rules)!;
  const wait = (): string[] => {
    for (let i = 1; i <= 20; i++) {
      her();
      clockAt += 0.1;
      e.tick(clockAt * 1000, clockAt);
    }
    return d.rings().map((q) => q.foe);
  };
  expect(wait()).toEqual(['zz-tower-1']);
  r.arm({ foes: () => [{ id: 'race-oda', x: 492, z: 500, hits: 3, taken: 0, afloat: true, moves: 'drift', armed: { reach: 15, lay: 1, wait: 2, reload: 2 } }], struck: () => {} });
  expect(wait()).toEqual(['race-oda']);
  r.arm(null);
  expect(wait()).toEqual(['zz-tower-1']);
});
let her = (): void => {}, clockAt = 0;

describe('The Maw', () => {
  const maw = courseOf('maw')!;
  test('every arm is told 1.5 seconds ahead or more; its beats are the same every race', () => {
    for (const l of maw.maw!.limbs) for (const b of l.blows) expect(tellOf(b, b.on >= maw.maw!.angry)).toBeGreaterThanOrEqual(1.5);
    const beats = (): string[] => {
      const run = startRace({ ...maw, rivals: [] }), out: string[] = [], was = run.maw!.now.arms.map((a) => a.phase as string);
      carry(run, 5, (r) => {
        r.maw!.now.arms.forEach((a, i) => {
          if (a.phase !== was[i]) out.push(`${Math.round(r.t * 20)} ${i} ${(was[i] = a.phase)}`);
        });
        return false;
      });
      return out;
    };
    const one = beats();
    expect(one).toEqual(beats());
    const blows = maw.maw!.limbs.flatMap((l) => l.blows);
    expect(one.filter((q) => / (slam|sweep)$/.test(q)).length).toBe(blows.length);
    expect(one.some((q) => q.endsWith('4 lie')) && one.some((q) => q.endsWith('5 lie'))).toBe(true);
  });
  test('an arm strikes who lies under it, slows her, and lies there as a hull; its feet stand on open water', () => {
    const run = startMaw(maw.maw!), l = maw.maw!.limbs[0]!, b = l.blows[0]! as { on: number; to: { x: number; z: number } };
    let hit = 0, lay = 0;
    for (let i = 0; i < 200; i++) {
      hit += run.step(0.05, b.on, b.to, [b.to, { x: b.to.x, z: b.to.z + 8 }]).filter((n) => n === 0).length;
      lay = Math.max(lay, run.hulls().length);
    }
    expect([hit, lay]).toEqual([1, 2]);
  });
});

describe('what it pays and keeps', () => {
  test('first home once, each medal once, then 40 a win; a gold is a pennant', () => {
    const e = empire(), r = contentOf(e, rules)!, at = { x: 10, z: 10 }, had = e.gold, medal = PRIZES.needle, prize = medal.win;
    expect(r.home('needle', timeFor(needle, 'bronze'), 3, at)).toMatchObject({ gold: medal.bronze, medal: 'bronze', fresh: true, best: true });
    expect(r.golds).toBe(0);
    expect(r.home('needle', timeFor(needle, 'gold') - 1, 1, at)).toMatchObject({ gold: prize + medal.silver + medal.gold, medal: 'gold', fresh: true });
    expect(r.golds).toBe(1);
    expect(r.home('needle', timeFor(needle, 'bronze'), 1, at)).toMatchObject({ gold: AGAIN, fresh: false, best: false });
    expect(Math.round(e.gold - had)).toBe(prize + medal.bronze + medal.silver + medal.gold + AGAIN);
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
