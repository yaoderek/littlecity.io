// The sea fight's sums and its play: the gun that bears, reload, hits to sink, the fleet's simple tactics, a
// whole fight played by a helmsman who sails and shoots well (won in two to four minutes) and by one who does
// not (lost).

import { describe, expect, test } from 'vitest';
import { headingOf } from '@/empire/voyage/sailing';
import { bearing, boardOf, engageHeading, leadPoint, SeaFight, stationOf, steerFor, velocity, within, type FightSetup } from './fight';
import { HULL_HITS, RELOAD, SEA, STATION } from './tuning';

const WIND = { dirX: 1, dirZ: 0, strength: 0.4 };
/** Open sea, 200 columns square. */
const open = (x: number, z: number): boolean => x < 2 || z < 2 || x > 198 || z > 198;

function fleet(n = 3, squads = 2, seed = 7): SeaFight {
  const ours: FightSetup['ours'][number][] = [];
  for (let i = 0; i < n; i++) ours.push({ id: i + 1, kind: 'cog', x: 100, z: 150 + i * 6, heading: 0, squads: i > 0 && i <= squads ? 1 : 0 });
  return new SeaFight({ solid: open, seed, ours });
}

describe('the guns', () => {
  test('a point to her right is to starboard; ahead, a broadside does not bear but a cog’s swivel gun does wider', () => {
    const h = { x: 50, z: 50, heading: 0 }; // bow toward −z
    expect(boardOf(h, 60, 50)).toBe('starboard');
    expect(boardOf(h, 40, 50)).toBe('port');
    expect(bearing({ ...h, kind: 'galleon' }, 60, 50)).toEqual({ board: 'starboard' });
    expect(bearing({ ...h, kind: 'galleon' }, 50, 40)).toEqual({ why: 'bears-not' });
    expect(bearing({ ...h, kind: 'galleon' }, 53, 44)).toEqual({ why: 'bears-not' }); // 63° off the beam: past the arc
    expect(bearing({ ...h, kind: 'cog' }, 53, 44)).toEqual({ board: 'starboard' }); // the swivel reaches round
    expect(bearing({ ...h, kind: 'cog' }, 80, 50)).toEqual({ why: 'too-far' });
    expect(bearing({ ...h, kind: 'longship' }, 60, 50)).toEqual({ why: 'no-guns' });
  });

  test('a short reload: the gun fires, is loading, and fires again once loaded', () => {
    const f = fleet(1, 0);
    expect(f.fire(1, 110, 150, true)).toBe('fired');
    expect(f.fire(1, 90, 150, true)).toBe('loading'); // a cog's one gun serves both sides
    for (let t = 0; t < RELOAD.cog + 0.05; t += 0.05) f.step(0.05, WIND, { steer: 0, throttle: 0 });
    expect(f.fire(1, 90, 150, true)).toBe('fired');
  });

  test('three hits sink a longship; she settles and her crew swim', () => {
    const f = fleet(1, 0);
    f.sortie(2, { x: 112, z: 150 }, { x: 100, z: 150 }); // (one out, one waiting: she is never alone, so never strikes)
    const them = f.hulls.find((h) => h.side === 'theirs')!;
    them.boat.heading = 0;
    const sinking: number[] = [];
    for (let shot = 0; shot < HULL_HITS.longship; shot++) {
      expect(f.fire(1, them.boat.x, them.boat.z, true)).toBe('fired');
      for (let t = 0; t < RELOAD.cog + 0.05; t += 0.05) {
        f.step(0.05, WIND, { steer: 0, throttle: 0 });
        them.boat.x = 112; // (held where she is: the test's own)
        them.boat.z = 150;
        them.boat.speed = 0;
        for (const e of f.events) if (e.type === 'sinking') sinking.push(e.crew);
        f.events = [];
      }
    }
    expect(them.hits).toBe(3);
    expect(sinking).toEqual([5]);
    expect(['sinking', 'sunk']).toContain(them.state);
  });

  test('hurt and alone, a longship strikes her colours; E alongside takes her as a prize', () => {
    const f = fleet(1, 0);
    f.sortie(1, { x: 104, z: 150 }, { x: 100, z: 150 });
    const them = f.hulls.find((h) => h.side === 'theirs')!;
    them.hits = 2;
    f.step(0.05, WIND, { steer: 0, throttle: 0 });
    expect(them.state).toBe('struck');
    expect(f.prizeInReach()).toBe(them);
    expect(f.takePrize(them.id)).toBe(true);
    expect(f.result).toMatchObject({ won: true, theirsLost: 1, prizes: 1 });
  });

  test('a ball within her hull is a hit; beside it, a miss', () => {
    const h = { x: 0, z: 0, heading: 90, kind: 'longship' as const }; // bow toward −x
    expect(within(h, -1.8, 0)).toBe(true);
    expect(within(h, 0, 0.8)).toBe(true);
    expect(within(h, 0, 1.4)).toBe(false);
  });

  test('the lead: where she will be when the ball comes down', () => {
    const p = leadPoint({ x: 0, z: 0 }, { x: 14, z: 0, vx: 0, vz: 2 });
    expect(p.t).toBeGreaterThan(1.3);
    expect(p.z).toBeCloseTo(2 * p.t, 5);
  });
});

describe('the fleet’s simple tactics', () => {
  test('she puts her enemy abeam, closing when far and opening when near', () => {
    const me = { x: 0, z: 0, heading: 0 };
    const on = (d: number) => engageHeading(me, { x: 0, z: -d }); // straight ahead of her
    const toward = headingOf(0, -1); // 0
    const off = (h: number) => Math.abs(((((h - toward) % 360) + 540) % 360) - 180);
    expect(off(on(10))).toBe(90); // at her range: square abeam
    expect(off(on(20))).toBeLessThan(90); // far: turned in
    expect(off(on(4))).toBeGreaterThan(90); // near: turned away
  });

  test('station astern: on the flagship’s track, a ship’s length or so apart', () => {
    const trail = Array.from({ length: 20 }, (_, i) => ({ x: i, z: 0 })); // she sailed toward +x
    expect(stationOf(trail, 0, 6)).toEqual({ x: 19, z: 0 });
    expect(stationOf(trail, 1, 6)).toEqual({ x: 13, z: 0 });
    expect(stationOf(trail, 2, 6)).toEqual({ x: 7, z: 0 });
  });

  test('the line follows the flagship on her course and keeps its order', () => {
    const f = fleet(3, 2);
    f.course = [{ x: 100, z: 60 }];
    for (let t = 0; t < 30; t += 0.05) f.step(0.05, WIND, null);
    const [a, b, c] = f.hulls;
    expect(a!.boat.z).toBeLessThan(80);
    expect(b!.boat.z).toBeGreaterThan(a!.boat.z);
    expect(c!.boat.z).toBeGreaterThan(b!.boat.z);
    expect(Math.hypot(b!.boat.x - a!.boat.x, b!.boat.z - a!.boat.z)).toBeLessThan(STATION.spacing * 2);
  });
});

/**
 * A whole fight: three cogs (squads aboard the second and third), their four longships out of the harbour 30
 * columns off. `good`: the player keeps them abeam at gun range and fires where each will be; else the player
 * sails straight at them and fires at where they are.
 */
function play(good: boolean, seed: number, theirs = 4): { won: boolean; seconds: number; oursLost: number; theirsLost: number; overs: number } {
  const f = fleet(3, 2, seed);
  f.sortie(theirs, { x: 100, z: 110 }, { x: 100, z: 150 });
  let overs = 0;
  // A good hand, not a perfect one: the point clicked is off where she will be by about a column and a half.
  let a = seed * 9973 + 1;
  const r = (): number => ((a = (a * 16807) % 2147483647) / 2147483647);
  let wait = 0;
  let t = 0;
  for (; t < 600 && !f.result; t += 1 / 30) {
    const flag = f.flagship!;
    const them = f.fighting('theirs');
    let near = them[0] ?? null;
    for (const o of them) if (Math.hypot(o.boat.x - flag.boat.x, o.boat.z - flag.boat.z) < Math.hypot(near!.boat.x - flag.boat.x, near!.boat.z - flag.boat.z)) near = o;
    let helm = { steer: 0, throttle: 1 };
    if (near) {
      if (good) {
        helm = { steer: steerFor(flag.boat, engageHeading(flag.boat, near.boat, 8, 12)), throttle: 1 };
        const [vx, vz] = velocity(near.boat);
        const p = leadPoint(flag.boat, { x: near.boat.x, z: near.boat.z, vx, vz });
        wait -= 1 / 30;
        if (wait <= 0) {
          const e = 2 * Math.sqrt(-2 * Math.log(r() + 1e-9)), th = r() * Math.PI * 2;
          if (f.fire(flag.id, p.x + Math.cos(th) * e, p.z + Math.sin(th) * e, true) === 'fired') wait = 4.5; // aiming takes a moment
        }
      } else {
        helm = { steer: steerFor(flag.boat, headingOf(near.boat.x - flag.boat.x, near.boat.z - flag.boat.z)), throttle: 1 };
        f.fire(flag.id, near.boat.x, near.boat.z, true);
      }
    }
    f.step(1 / 30, WIND, helm);
    for (const e of f.events) if (e.type === 'over') overs++;
    f.events = [];
  }
  const res = f.result!;
  return { won: res.won, seconds: t, oursLost: res.oursLost.length, theirsLost: res.theirsLost, overs };
}

describe('a whole sea fight', () => {
  test('sailed and shot well: won with the fleet the rules say is enough, none of ours lost; over once', () => {
    const runs = [3, 7, 11].map((s) => play(true, s));
    for (const r of runs) {
      expect(r.won).toBe(true);
      expect(r.oursLost).toBe(0);
      expect(r.overs).toBe(1);
      // (A bot's hand: a player's first fights run longer, two to four minutes.)
      expect(r.seconds).toBeGreaterThan(40);
      expect(r.seconds).toBeLessThan(240);
    }
  });

  test('sailed badly (straight at them, firing where they are): lost', () => {
    const runs = [3, 7, 11].map((s) => play(false, s));
    expect(runs.filter((r) => !r.won).length).toBeGreaterThanOrEqual(2);
    for (const r of runs) expect(r.oursLost).toBeGreaterThanOrEqual(1);
    for (const r of runs) expect(r.overs).toBe(1);
  });
});

test('a longship kept out of touch gives up and rows home: the fight ends, won, and she is not counted lost', () => {
  const f = fleet(1, 0);
  f.home = { x: 100, z: 20 };
  f.sortie(1, { x: 100, z: 60 }, { x: 100, z: 150 });
  const them = f.hulls.find((h) => h.side === 'theirs')!;
  const seen: string[] = [];
  for (let t = 0; t < SEA.giveUp + 2 && !f.result; t += 0.05) {
    f.step(0.05, WIND, { steer: 0, throttle: 0 });
    if (them.state === 'fighting') [them.boat.x, them.boat.z, them.boat.speed] = [100, 60, 0]; // (held far off: the test's own)
    for (const e of f.events) seen.push(e.type);
    f.events = [];
  }
  expect(them.state).toBe('fled');
  expect(seen.filter((e) => e === 'fled').length).toBe(1);
  expect(f.result).toMatchObject({ won: true, theirsLost: 0, oursLost: [] });
  // She makes for home, and lies there.
  for (let t = 0; t < 60; t += 0.05) f.step(0.05, WIND, { steer: 0, throttle: 0 });
  expect(Math.hypot(them.boat.x - 100, them.boat.z - 20)).toBeLessThan(8);
});

test.runIf(process.env.SWEEP)('sweep', () => {
  for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) console.log('good', s, JSON.stringify(play(true, s)));
  for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) console.log('bad', s, JSON.stringify(play(false, s)));
});
