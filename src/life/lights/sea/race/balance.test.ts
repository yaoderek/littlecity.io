// Nothing of hers is best at everything (Sea 43): every ship and boat sailed round one course of open water by the same helmsman, her
// neighbours fought gun for gun, and the Shop's things for sailing sailed with and without. The Result's table is these numbers
// (`BALANCE=file npx vitest run <this>` writes them out).
import { writeFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { reloadOf, SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { BOAT_KINDS, boatOf } from '@/empire/lights/sea/boats';
import { GEAR_FX, SLOTS, USED, type GearId, type GearKind } from '@/empire/lights/sea/gear';
import { CRAFT, SHIPS, type CraftKind } from '@/empire/lights/sea/tuning';
import { headingOf, hullOf, stepBoat, turnFrom, type Boat } from '@/empire/voyage/sailing';
import { hullOf as hitsOf } from '@/life/lights/fighting/duel/duel.rules';
import LONG from '@/life/lights/fighting/guns/long-gun/long-gun.rules';
import { BELT } from '../shop/belt/belt.rules';
import { layCourse, openBy } from './course';

/** Columns from a buoy that round it; the paces the round is timed at too, as shares of a sloop's own. */
const PASS = 5, PACES = [0.62, 0.8, 0.94] as const;
/** The helmsman: what it steers and how much way it asks for, making for (x, z). */
function steerFor(b: Boat, to: { x: number; z: number }): { steer: number; throttle: number } {
  const off = turnFrom(b.heading, headingOf(to.x - b.x, to.z - b.z));
  return { steer: -Math.max(-1, Math.min(1, off / 16)), throttle: Math.abs(off) > 75 ? 0.5 : 1 };
}

const sea = (): boolean => false, course = layCourse({ x: 0, z: 0 }, openBy(sea))!;
const KINDS = ['skiff', 'cog', 'pathfinder', 'frigate', 'galleon', 'ironclad', ...BOAT_KINDS] as const;
type Kind = (typeof KINDS)[number];

/** Seconds round the course: in the wind's mean over four quarters, by this ship with these things on her. */
function round(kind: Kind, o: { shallow?: boolean; on?: readonly GearId[]; pace?: number } = {}): number {
  const on = (id: GearId): boolean => !!o.on?.includes(id), d = boatOf(kind);
  let sum = 0;
  for (const [dirX, dirZ] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    const a = course[0]!, b0 = course[1]!;
    const b: Boat = { x: a.x, z: a.z, heading: headingOf(b0.x - a.x, b0.z - a.z), speed: 0, throttle: 1, oars: on('oars') };
    let t = 0, n = 0, kite = -99, drag = -99;
    for (; n < course.length && t < 400; t += 0.05) {
      const to = course[(n + 1) % course.length]!, h = steerFor(b, to), off = Math.abs(turnFrom(b.heading, headingOf(to.x - b.x, to.z - b.z)));
      b.throttle = h.throttle;
      if (on('kitesail') && off < 12 && t - kite >= USED.kitesail! && Math.hypot(to.x - b.x, to.z - b.z) > 12) kite = t;
      if (on('anchor') && off > 70 && t - drag >= USED.anchor!) drag = t;
      const flying = t - kite < BELT.kite, swung = t - drag < BELT.anchor;
      b.pace = (o.shallow ? (d?.shallows ?? 1) : 1) * (on('copper') ? GEAR_FX.copper : 1) * (on('topsails') ? GEAR_FX.topsails.pace : 1) * (on('plating') ? GEAR_FX.plating.pace : 1) * (flying ? BELT.kitePace : 1) * (swung ? BELT.drag : 1);
      b.turn = (on('rudder') ? GEAR_FX.rudder : 1) * (on('topsails') ? GEAR_FX.topsails.turn : 1) * (swung ? BELT.swing : 1);
      stepBoat(b, h.steer, { dirX, dirZ, strength: 0.6 }, sea, 0.05, { top: CRAFT[kind].top * (o.pace ?? 1), turn: CRAFT[kind].turn, hull: hullOf(kind as CraftKind), momentum: true, engine: d?.engine });
      if (Math.hypot(to.x - b.x, to.z - b.z) <= PASS) n++;
    }
    sum += t;
  }
  return sum / 4;
}

/** Seconds a frigate takes to come right about, lying still. */
function about(oars: boolean): number {
  const b: Boat = { x: 0, z: 0, heading: 0, speed: 0, throttle: 0, oars };
  let t = 0, turned = 0;
  for (; turned < 180 && t < 120; t += 0.05) {
    const was = b.heading;
    stepBoat(b, 1, { dirX: 1, dirZ: 0, strength: 0.6 }, sea, 0.05, { top: CRAFT.frigate.top, turn: CRAFT.frigate.turn, hull: hullOf('frigate') });
    turned += Math.abs(turnFrom(was, b.heading));
  }
  return t;
}

/** Hits a second from one side of her, every ball striking. */
const fires = (kind: Kind): number => {
  const guns = SHIP_WAR.guns[kind];
  return (guns >= 2 ? guns / 2 : guns) / reloadOf(kind, LONG.handReload!);
};
/** Side by side, gun for gun: who sinks the other, and with what share of her hull left (null: neither can). */
function fight(a: Kind, b: Kind): { wins: Kind; left: number; seconds: number } | null {
  const ta = fires(a) ? hitsOf(b) / fires(a) : Infinity, tb = fires(b) ? hitsOf(a) / fires(b) : Infinity;
  if (ta === tb) return null;
  return ta < tb ? { wins: a, left: 1 - ta / tb, seconds: ta } : { wins: b, left: 1 - tb / ta, seconds: tb };
}

const deep = Object.fromEntries(KINDS.map((k) => [k, round(k)])) as Record<Kind, number>;
/** What each is better at, in numbers (more is better), and what no number says. */
const worth = (k: Kind): Record<string, number> => {
  const d = boatOf(k);
  return { race: -deep[k], turn: CRAFT[k].turn, hits: hitsOf(k), fires: fires(k), slots: SLOTS[k as GearKind], price: -SHIPS[k].price, sees: d?.sees ?? 1, shallows: d?.shallows ?? 1, engine: d?.engine ? 1 : 0, nets: d?.nets ?? 1, harpoon: d?.harpoon ? 1 : 0, mends: d?.mends ? 1 : 0, wreckage: d?.wreckage ?? 1, trades: SHIPS[k].trades ? 1 : 0, own: ['fireship', 'submersible', 'towboat', 'salvager', 'ironclad'].includes(k) ? KINDS.indexOf(k) + 1 : 0 };
};

describe('no boat is best at everything', () => {
  test('of any two, each is better at something', () => {
    const beaten: string[] = [];
    for (const a of KINDS) for (const b of KINDS) {
      if (a === b) continue;
      const wa = worth(a), wb = worth(b);
      if (Object.keys(wa).every((k) => (k === 'own' ? wb[k] === 0 : wa[k]! >= wb[k]!))) beaten.push(`${b} by ${a}`);
    }
    expect(beaten).toEqual([]);
  });
  test('the sloop is the quickest round the buoys on the deep, the catamaran over shallows; and neither has a gun', () => {
    const order = [...KINDS].sort((a, b) => deep[a] - deep[b]);
    expect(order[0]).toBe('sloop');
    expect(round('catamaran', { shallow: true })).toBeLessThan(deep.sloop);
    expect(fires('sloop') + fires('catamaran')).toBe(0);
  });
});

test('every boat that may enter a race is quicker than a slow sloop; only the racing boats keep up with a good one', () => {
  const [first, , third] = PACES.map((pace) => round('sloop', { pace }));
  for (const k of ['skiff', 'sloop', 'catamaran', 'whaler', 'steamer', 'pathfinder'] as const) expect(deep[k], k).toBeLessThan(first!);
  expect(KINDS.filter((k) => deep[k] < third!)).toEqual(['sloop', 'catamaran']);
});

test('the things for sailing each make her quicker round, none by more than a third', () => {
  for (const id of ['copper', 'topsails', 'rudder', 'kitesail', 'anchor'] as const) {
    const share = round('frigate', { on: [id] }) / deep.frigate;
    expect(share, id).toBeLessThan(1);
    expect(share, id).toBeGreaterThan(0.66);
  }
  // Oars are no racer's: they turn her where she lies.
  expect(round('frigate', { on: ['oars'] })).toBeGreaterThan(deep.frigate * 0.98);
  expect(about(true)).toBeLessThan(about(false) * 0.8);
});

if (process.env.BALANCE) test('written out', () => {
  const line = (k: Kind): string => [k, SHIPS[k].price, deep[k].toFixed(1), CRAFT[k].top, CRAFT[k].turn, hitsOf(k), SHIP_WAR.guns[k], fires(k).toFixed(2), SLOTS[k as GearKind]].join(' | ');
  const pairs = KINDS.flatMap((a, i) => KINDS.slice(i + 1).map((b) => ({ a, b, f: fight(a, b) }))).filter((p) => p.f).map((p) => `${p.a} v ${p.b}: ${p.f!.wins} in ${p.f!.seconds.toFixed(0)} s, ${Math.round(p.f!.left * 100)}% left`);
  const gear = (['frigate', 'galleon', 'sloop', 'cog'] as const).map((k) => `${k} ${deep[k].toFixed(1)}: ` + (['copper', 'topsails', 'rudder', 'oars', 'kitesail', 'anchor', 'plating'] as const).map((id) => `${id} ${round(k, { on: [id] }).toFixed(1)}`).join(', '));
  writeFileSync(process.env.BALANCE!, [...KINDS.map(line), `catamaran shallow ${round('catamaran', { shallow: true }).toFixed(1)}`, `frigate about, lying: ${about(false).toFixed(1)} s, with oars ${about(true).toFixed(1)} s`, `heron ${PACES.map((pace) => round('sloop', { pace }).toFixed(1)).join(' ')}`, ...pairs, ...gear].join('\n'));
});
