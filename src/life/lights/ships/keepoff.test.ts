// (Sea 18) Craft that sail by themselves give way, in the rules alone: her ships on their routes (./ply.ts) and the
// trader's cog (../towns/trader.ts), each kept by src/empire/voyage/keepoff.ts, never lie in another hull and always
// arrive, at most 20 s later than with the water to themselves.
import { describe, expect, test } from 'vitest';
import { rand } from '@/core/rand';
import { Keeper, laneOf, type Lane } from '@/empire/voyage/keepoff';
import { HULL, hullOf, overlapOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { SeaRoute, TraderBoat } from '../towns/trader';
import { Ply } from './ply';

const DT = 1 / 30;

/** A craft sailing by herself: her model, her way, her keeper; `arrived`: seconds when she first lay at its far end. */
interface Mover {
  what: string;
  long: number;
  beam: number;
  keeper: Keeper;
  step(dt: number, hulls: readonly HullBox[]): void;
  arrived: number | null;
  /** Seconds before she casts off. */
  wait: number;
}

const boxOf = (m: { keeper: Keeper; long: number; beam: number }): HullBox => ({ x: m.keeper.x, z: m.keeper.z, heading: m.keeper.heading, long: m.long, beam: m.beam });

/** One of her cogs out along a route (the fleet's way: OFF short of each end). */
function plying(what: string, pts: { x: number; z: number }[], wait: number, solid: Solid | null = null): Mover {
  const route = new SeaRoute(pts);
  const len = route.length;
  const [long, beam] = hullOf('cog');
  const ply = new Ply(len);
  const out = laneOf(route), back = laneOf(route, 0, true);
  const m: Mover = {
    what, long, beam, wait, arrived: null,
    keeper: new Keeper(long, beam, out, 0),
    step(dt, hulls) {
      if (m.wait > 0) return void (m.wait -= dt);
      ply.step(dt, true);
      const want = ply.p * len;
      const lane: Lane = ply.state === 'back' || ply.state === 'home' ? back : out;
      const k = m.keeper.step(lane, len, want, dt, hulls, solid, 1.6);
      if (k.held && !ply.lying) {
        ply.p = k.s / len;
        ply.speed *= 0.5;
      }
    },
  };
  return m;
}

/** The trader's cog coming in from her berth to the player's pier (a call: the rules have her here). */
function trading(pts: { x: number; z: number }[], solid: Solid): Mover {
  const route = new SeaRoute(pts);
  const len = route.length - 1.6;
  const [long, beam] = hullOf('cog');
  const boat = new TraderBoat(len);
  const lane = laneOf(route);
  // Lying at home when the game opened (else the rules having her here would lay her at the pier at once).
  boat.step(0, { due: null, here: false, route: false });
  const m: Mover = {
    what: 'trader', long: long * 0.8, beam: beam * 0.8, wait: 0, arrived: null,
    keeper: new Keeper(long * 0.8, beam * 0.8, lane, 0),
    step(dt, hulls) {
      boat.step(dt, { due: null, here: true, route: false });
      const k = m.keeper.step(lane, len, boat.p * len, dt, hulls, solid, 1.6);
      if (k.held && boat.state === 'out') {
        boat.p = k.s / len;
        boat.speed *= 0.5;
      }
    },
  };
  return m;
}

/** Runs them all, each in turn seeing the others where they are now; checks no two ever overlap. */
function sail(movers: Mover[], still: HullBox[], seconds: number, ends: Map<Mover, number>, blind = false): { worst: number } {
  let worst = 0;
  for (let t = 0; t < seconds; t += DT) {
    for (const m of movers) {
      const others = [...still, ...movers.filter((o) => o !== m).map(boxOf)];
      m.step(DT, blind ? [] : others);
      if (m.arrived === null && m.keeper.s >= ends.get(m)! - 0.05) m.arrived = t;
    }
    const all = [...still, ...movers.map(boxOf)];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) worst = Math.max(worst, overlapOf(all[i]!, all[j]!));
    if (movers.every((m) => m.arrived !== null)) break;
  }
  return { worst };
}

const ends = (movers: Mover[], lens: number[]) => new Map(movers.map((m, i) => [m, lens[i]!]));

describe('craft that sail by themselves give way', () => {
  test('two of her ships on crossing routes: on ten seeds none lies in the other, and both arrive at most 20 s late', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const j = (k: string) => (rand(seed, 'cross', k) - 0.5) * 4;
      const a = [{ x: 20, z: 50 + j('a') }, { x: 50, z: 50 }, { x: 80, z: 50 + j('b') }];
      const b = [{ x: 50 + j('c'), z: 20 }, { x: 50, z: 50 }, { x: 50 + j('d'), z: 80 }];
      const lag = rand(seed, 'cross', 'lag') * 1;
      const alone = (pts: typeof a, w: number) => {
        const m = plying('x', pts, w);
        sail([m], [], 120, ends([m], [new SeaRoute(pts).length]));
        return m.arrived!;
      };
      const ta = alone(a, 0), tb = alone(b, lag);
      // Sailing blind, they would meet: the case is a real one.
      const ba = plying('x', a, 0), bb = plying('x', b, lag);
      expect(sail([ba, bb], [], 160, ends([ba, bb], [new SeaRoute(a).length, new SeaRoute(b).length]), true).worst, `seed ${seed}`).toBeGreaterThan(0);
      const ma = plying('ship:1', a, 0), mb = plying('ship:2', b, lag);
      const r = sail([ma, mb], [], 160, ends([ma, mb], [new SeaRoute(a).length, new SeaRoute(b).length]));
      expect(r.worst, `seed ${seed}`).toBe(0);
      expect(ma.arrived, `seed ${seed}`).not.toBeNull();
      expect(mb.arrived, `seed ${seed}`).not.toBeNull();
      expect(ma.arrived! - ta, `seed ${seed}`).toBeLessThanOrEqual(20);
      expect(mb.arrived! - tb, `seed ${seed}`).toBeLessThanOrEqual(20);
    }
  });

  test('a ship whose route runs through her lying still sails round her: ten seeds', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const pts = [{ x: 20, z: 50 }, { x: 50, z: 50 + (rand(seed, 'still', 'bend') - 0.5) * 6 }, { x: 80, z: 50 }];
      const route = new SeaRoute(pts);
      const mid = route.at(route.length * (0.4 + rand(seed, 'still', 'at') * 0.2));
      const her: HullBox = { x: mid.x, z: mid.z, heading: rand(seed, 'still', 'h') * 360, long: HULL[0], beam: HULL[1] };
      const alone = plying('x', pts, 0);
      sail([alone], [], 120, ends([alone], [route.length]));
      const blind = plying('x', pts, 0);
      expect(sail([blind], [her], 160, ends([blind], [route.length]), true).worst, `seed ${seed}`).toBeGreaterThan(0);
      const m = plying('ship:1', pts, 0);
      const r = sail([m], [her], 160, ends([m], [route.length]));
      expect(r.worst, `seed ${seed}`).toBe(0);
      expect(m.arrived, `seed ${seed}`).not.toBeNull();
      expect(m.arrived! - alone.arrived!, `seed ${seed}`).toBeLessThanOrEqual(20);
    }
  });

  test('a berth is still a berth: a ship of hers casts off from the quay between ships berthed side by side, and comes in again', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const pts = [{ x: 20, z: 50 }, { x: 50, z: 50 }, { x: 80, z: 50 + (rand(seed, 'berth', 'bend') - 0.5) * 8 }];
      const route = new SeaRoute(pts);
      const [cl, cb] = hullOf('cog');
      const gap = 0.1 + rand(seed, 'berth', 'gap') * 0.4;
      // Berthed beside her at the quay end, and beside her berth at their pier: parallel, a narrow strip between.
      const beside = (s: number, side: number): HullBox => {
        const p = route.at(s);
        return { x: p.x + side * (cb + gap) * Math.cos(p.yaw), z: p.z - side * (cb + gap) * Math.sin(p.yaw), heading: (p.yaw * 180) / Math.PI + 180, long: cl, beam: cb };
      };
      const still = [beside(0, 1), beside(0, -1), beside(route.length, 1)];
      const alone = plying('x', pts, 0);
      sail([alone], [], 120, ends([alone], [route.length]));
      const m = plying('ship:1', pts, 0);
      const r = sail([m], still, 160, ends([m], [route.length]));
      expect(r.worst, `seed ${seed}`).toBe(0);
      expect(m.arrived, `seed ${seed}`).not.toBeNull();
      expect(m.arrived! - alone.arrived!, `seed ${seed}`).toBeLessThanOrEqual(20);
    }
  });

  test("the trader's cog comes in to a pier with a hull lying across her road: ten seeds", () => {
    // The player's shore runs north and south at x = 100; her pier's end is at x = 99.
    const solid: Solid = (x) => x >= 100;
    for (let seed = 1; seed <= 10; seed++) {
      const pts: { x: number; z: number }[] = [];
      const z0 = 50 + (rand(seed, 'trade', 'z') - 0.5) * 8;
      for (let x = 40; x <= 99; x += 1) pts.push({ x, z: z0 + (50 - z0) * ((x - 40) / 59) });
      const route = new SeaRoute(pts);
      const at = route.at(route.length - 10 - rand(seed, 'trade', 'at') * 15);
      const [gl, gb] = hullOf(rand(seed, 'trade', 'kind') < 0.5 ? 'galleon' : 'cog');
      // Across her road, give or take 20 degrees.
      const across: HullBox = { x: at.x, z: at.z, heading: (at.yaw * 180) / Math.PI + 90 + (rand(seed, 'trade', 'h') - 0.5) * 40, long: gl, beam: gb };
      const alone = trading(pts, solid);
      sail([alone], [], 120, ends([alone], [route.length - 1.6]));
      const blind = trading(pts, solid);
      expect(sail([blind], [across], 160, ends([blind], [route.length - 1.6]), true).worst, `seed ${seed}`).toBeGreaterThan(0);
      const m = trading(pts, solid);
      const r = sail([m], [across], 160, ends([m], [route.length - 1.6]));
      expect(r.worst, `seed ${seed}`).toBe(0);
      expect(m.arrived, `seed ${seed}`).not.toBeNull();
      expect(m.arrived! - alone.arrived!, `seed ${seed}`).toBeLessThanOrEqual(20);
    }
  });
});
