// A seeded hand at the helm (Fighting, order 05c): fights the wreckers' sloop in the rules alone, no page, so its
// numbers can be tuned by a test (./hand.test.ts). Her boat sails by Sea's own `stepBoat` on open water with no
// wind; she is told to the gun's act each tenth of a second as the helm tells it.
//
// Every hand sails the same way: her side to the sloop at two thirds sail, never turning harder than a gentle
// helm, edging off when it is near and in when it is far; grapnels on her, she runs. Her gun is aimed by her hand
// (order 10a, the gun's `fireAt`): whenever it is loaded and the sloop is in reach she fires, either where the sloop
// is now (`aim: 'now'`) or where it will be when the ball comes down (`'lead'`: its way over the last tick, carried
// for the ball's flight). They differ only in the dodge: when the foe's ring is closing and its shot
// is a second off, `dodge` says (seeded) whether she puts the helm hard over for 1.6 s.
//
// Test-only: nothing in the game imports it.

import { rand } from '@/core/rand';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf, stepBoat, turnFrom, type Boat } from '@/empire/voyage/sailing';
import gun, { flightOf } from '@/life/lights/sea/acts/gun.rules';
import sloop, { SLOOP, SLOOP_BEAM, SLOOP_LONG } from '@/life/lights/fighting/foes/sloop/sloop.rules';
import duel, { boxOfFoe, boxOfShip, hullGap } from './duel.rules';

export interface Fight {
  won: boolean;
  lost: boolean;
  seconds: number;
  given: number;
  taken: number;
  /** The sloop's shots, and those she spoiled (fired with its ring not tight after her hard turn). */
  shots: number;
  spoiled: number;
  /** Grapnels thrown on her, and the least water between the hulls while they held (columns). */
  grapnels: number;
  grappledGap: number;
  /** At each throw of the grapnels, how far (degrees) the sloop's hull lay off parallel to hers. */
  square: number[];
  /** The least water between the hulls in the whole fight. */
  leastGap: number;
  /** Boarded (crippled by the grapnels), her own shots, and the sloop's balls that hit her. */
  boarded: boolean;
  fired: number;
  struck: number;
}

const SEA = 400;
/** A shot fired with the foe's ring wider than this was spoiled (its tight ring is DUEL.tight, 0.5). */
export const SPOILED = 1.0;
const C = { x: 200.5, z: 200.5 };

/** Where her hand points: where the sloop is now, or where it will be when the ball lands. */
export type HandAim = 'now' | 'lead';

/** One fight: `dodge(shot)` says whether she turns hard at the foe's shot number `shot`. At most `limit` seconds. */
export function fight(seed: number, dodge: (shot: number) => boolean, limit = 300, aim: HandAim = 'lead'): Fight {
  const content = [duel, gun, sloop];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, gold: 400, content: { gun: { fitted: true } } }, 0, content);
  e.setFire(20, 20);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA);
  const d = contentOf(e, duel)!, g = contentOf(e, gun)!, sl = contentOf(e, sloop)!;
  // As the scene lays them: the sloop 14 columns off her bow, its bow back toward her (a little askew, by the seed).
  const h0 = rand(seed, 'hand', 'h') * 360;
  const boat: Boat = { x: C.x, z: C.z, heading: h0, speed: 0, throttle: 0 } as Boat;
  const [fx, fz] = directionOf(h0);
  const skew = (rand(seed, 'hand', 's') - 0.5) * 40;
  sl.lay('w', C.x + fx * 14, C.z + fz * 14, (h0 + 180 + skew + 360) % 360, { x: C.x + fx * 7, z: C.z + fz * 7, r: 60 });
  const id = 'sloop-w';
  const calm = { dirX: 1, dirZ: 0, strength: 0 };
  const solid = (): boolean => false;
  let t = 0, shots = 0, spoiled = 0, grapnels = 0, grappledGap = Infinity, leastGap = Infinity;
  let boarded = false, fired = 0, struck = 0;
  const square: number[] = [];
  let hardUntil = -1, hardSide = 1, decided = -1, lastFire = -1;
  let was = { x: NaN, z: NaN };
  const out = (): Fight => {
    const w = sl.ships.w!;
    return { won: w.struck, lost: d.hull().crippled, seconds: Math.round(t * 10) / 10, given: w.taken, taken: d.hull().hits, shots, spoiled, grapnels, grappledGap, square, leastGap, boarded, fired, struck };
  };
  e.tick(0, 0);
  while (t < limit) {
    t = Math.round((t + 0.1) * 10) / 10;
    const w = sl.ships.w!;
    if (w.struck || d.hull().crippled) break;
    const dist = Math.hypot(w.x - boat.x, w.z - boat.z);
    const b = headingOf(w.x - boat.x, w.z - boat.z);
    const ring = d.ring(id);
    // The dodge: the foe's ring closing, its shot a second off.
    if (ring && ring.closing && ring.in <= 1.0 && decided !== shots) {
      decided = shots;
      if (dodge(shots)) {
        hardUntil = t + 1.6;
        hardSide = rand(seed, 'hand', 'side', shots) < 0.5 ? 1 : -1;
      }
    }
    let steer: number, throttle = 0.66;
    if (t < hardUntil) {
      steer = hardSide;
      throttle = 1;
    } else if (d.grapnels) {
      // Run: her stern to it, full sail.
      steer = Math.max(-1, Math.min(1, -turnFrom(boat.heading, (b + 180) % 360) / 15));
      throttle = 1;
    } else {
      // Her side to it, edging off when it is near and in when it is far; a gentle helm only (never a hard turn).
      const a = (b + 90) % 360, c = (b + 270) % 360;
      let want = Math.abs(turnFrom(boat.heading, a)) <= Math.abs(turnFrom(boat.heading, c)) ? a : c;
      const edge = dist < 6 ? 25 : dist > 10 ? -25 : 0;
      want = (want + Math.sign(turnFrom(b, want)) * edge + 360) % 360;
      steer = Math.max(-0.4, Math.min(0.4, -turnFrom(boat.heading, want) / 30));
    }
    boat.throttle = throttle;
    stepBoat(boat, steer, calm, solid, 0.1);
    g.her({ x: boat.x, z: boat.z, heading: boat.heading, craft: { kind: 'first', ship: null } });
    // Her gun, by her hand: loaded and the sloop in reach, she fires where it is or where it will be.
    const vx = Number.isFinite(was.x) ? (w.x - was.x) / 0.1 : 0, vz = Number.isFinite(was.z) ? (w.z - was.z) / 0.1 : 0;
    was = { x: w.x, z: w.z };
    let px = w.x, pz = w.z;
    if (aim === 'lead')
      for (let k = 0; k < 4; k++) {
        const f = flightOf(Math.hypot(px - boat.x, pz - boat.z));
        [px, pz] = [w.x + vx * f, w.z + vz * f];
      }
    const a = g.aim({ x: px, z: pz });
    if (a && a.gun && a.loaded === 0 && Math.hypot(px - boat.x, pz - boat.z) <= g.reach() && t - lastFire > 0.5) {
      if (g.fireAt({ x: px, z: pz })) [lastFire, fired] = [t, fired + 1];
    }
    const r = d.ring(id)?.r ?? 0;
    e.tick(t * 1000, t);
    if (d.balls.some((x) => x.foe === id && Math.abs(x.fired - t) < 1e-6)) {
      shots++;
      if (r > SPOILED) spoiled++;
    }
    if (d.grapnels && d.grapnels.left >= 5.95) {
      grapnels++;
      const a = Math.abs(turnFrom(boat.heading, sl.ships.w!.heading));
      square.push(Math.min(a, 180 - a));
    }
    if (d.told.some((x) => x.what === 'boarded' && Math.abs(x.at - t) < 1e-6)) boarded = true;
    if (d.falls.some((x) => x.hit && Math.abs(x.at - t) < 0.05)) struck++;
    const now = sl.ships.w!;
    if (!now.struck) {
      const gap = hullGap(boxOfFoe({ x: now.x, z: now.z, heading: now.heading, r: SLOOP.r, long: SLOOP_LONG, beam: SLOOP_BEAM }), boxOfShip(boat));
      leastGap = Math.min(leastGap, gap);
      if (d.grapnels) grappledGap = Math.min(grappledGap, gap);
    }
  }
  return out();
}

/** Twenty seeded fights of one hand, summed. */
export function hand(dodge: (seed: number, shot: number) => boolean, seeds = 20, aim: HandAim = 'lead'): { fights: Fight[]; wins: number; seconds: number[]; given: number; taken: number; shots: number; spoiled: number } {
  const fights = Array.from({ length: seeds }, (_, i) => fight(i + 1, (shot) => dodge(i + 1, shot), 300, aim));
  const sum = (k: 'given' | 'taken' | 'shots' | 'spoiled'): number => fights.reduce((n, f) => n + f[k], 0);
  return { fights, wins: fights.filter((f) => f.won).length, seconds: fights.map((f) => f.seconds), given: sum('given'), taken: sum('taken'), shots: sum('shots'), spoiled: sum('spoiled') };
}
