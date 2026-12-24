// (Fighting 28) The kraken as a fight: played by a hand that only sails (W, S, A, D), sees a sign a moment after it is drawn,
// and shoots what stands. Every blow can be got out from under by plain sailing; a fit fleet needs two to three minutes;
// half way it goes under and comes up angry with its last two arms; after a lunge that missed it lies spent.
import { appendFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import kraken, { armId, armStands, headId, headUp, KRAKEN, signOf, type KrakenNow } from './kraken.rules';

const HOME = { x: 300, z: 300 };
const LEVELS = { hull: 2, guns: 1, sails: 1 };
type Kind = 'first' | 'cog' | 'frigate' | 'galleon' | 'pathfinder';
/** Her hand's reload, balls that hit of ten, by her kind (../../sea/acts/gun.rules.ts; the frigate's crews are quicker). */
const RELOAD: Record<Kind, number> = { first: 7, cog: 7, pathfinder: 7, frigate: 4.2, galleon: 7 };
const VOLLEY: Record<Kind, number> = { first: 1, cog: 1, pathfinder: 1, frigate: 4, galleon: 6 };
const TOP: Record<Kind, number> = { first: 2.6, cog: 2.6, pathfinder: 3, frigate: 2.8, galleon: 2.3 };

interface Told { won: boolean; sunk: boolean; seconds: number; hits: number; of: number; turnAt: number | null; blows: number; signs: number }

/** One fight: her ship `kinds[0]` at the helm, the rest of her fleet with her; `aim` of ten balls hit; `sails`: she dodges. */
function fight(seed: number, kinds: readonly Kind[], o: { aim?: number; sails?: boolean; late?: number; headOnly?: boolean } = {}): Told {
  const aim = o.aim ?? 7, late = o.late ?? 0.45;
  let ctx: Ctx | null = null;
  const spy = { ...kraken, install: (kit: Parameters<typeof kraken.install>[0]) => ((ctx = kit.ctx), kraken.install(kit)) } as typeof kraken;
  const content = [deck, duel, wreckage, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = kinds.map((kind, i) => ({ id: i + 1, kind, state: 'idle', startedAt: 0, yard: 'y', route: null })).filter((s) => s.kind !== 'first');
  const up = Object.fromEntries(kinds.map((k, i) => [k === 'first' ? 'first' : `${i + 1}`, kinds.length > 1 ? LEVELS : { hull: 1, guns: 0, sails: 0 }]));
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships: ships.length ? ships : [{ id: 9, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }], sea: { ...(base.sea as object), up }, content: { kraken: { sails: 2, since: -10000 }, gun: { fitted: true, shots: 0 } } }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const c = ctx as unknown as Ctx;
  const d = contentOf(e, deck)!, k = contentOf(e, spy)!, du = contentOf(e, duel)!;
  const her: Her = { x: HOME.x + 100, z: HOME.z, heading: 0, kind: kinds[0]!, helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
  const craft = kinds[0] === 'first' ? { kind: 'first', ship: null } : { kind: kinds[0]!, ship: 1 };
  tellHer(c, { craft, x: her.x, z: her.z, heading: 0 } as never);
  const others = kinds.slice(1).map((kind, i) => ({ craft: { kind, ship: i + 2 }, dx: i % 2 ? 4 : -4, dz: 4 + 2 * i }));
  if (others.length) claimShips(c, 'test', () => others.map((q) => ({ craft: q.craft, x: her.x + q.dx, z: her.z + q.dz, heading: her.heading })) as never);
  let play = 0, speed = 0, blows = 0, turnAt: number | null = null, signs = 0, was = '';
  const top = TOP[kinds[0]!];
  let act: readonly [number, number] = [1, 0], think = 0;
  const next = kinds.map((_, i) => 1 + i * 0.7);
  const dice = (() => { let q = seed * 7919 + 13; return () => ((q = (q * 1103515245 + 12345) % 2147483648) / 2147483648); })();
  const move = (p: { x: number; z: number; h: number; v: number }, a: readonly [number, number], dt: number): void => {
    p.v += Math.max(-3 * dt, Math.min(3 * dt, a[0] * (a[0] < 0 ? 0.3 : 1) * top - p.v));
    p.h -= a[1] * 45 * (0.45 + 0.55 * Math.min(1, Math.abs(p.v) / top)) * dt;
    const [fx, fz] = directionOf(p.h);
    p.x += fx * p.v * dt;
    p.z += fz * p.v * dt;
  };
  /** How deep (columns) a place lies in the signs drawn now, when they fall. Seen only `late` seconds after they begin. */
  const danger = (n: KrakenNow, at: (t: number) => { x: number; z: number }): number => {
    let bad = 0;
    const sign = signOf(n), z = n.size;
    for (const a of n.arms) {
      if (a.phase === 'rear' && a.aim && a.pt > late) {
        const p = at(KRAKEN.rear * sign + KRAKEN.slam - a.pt), dir = Math.atan2(a.aim.x - a.x, a.aim.z - a.z), fx = Math.sin(dir), fz = Math.cos(dir);
        const on = Math.max(0, Math.min(KRAKEN.long * z, (p.x - a.x) * fx + (p.z - a.z) * fz));
        bad += Math.max(0, KRAKEN.blow * Math.sqrt(z) + 0.35 - Math.hypot(p.x - a.x - fx * on, p.z - a.z - fz * on));
      } else if (a.phase === 'coil' && a.sweep && a.pt > late) {
        for (const q of [0.2, 0.4, 0.6]) { const p = at(KRAKEN.coil * sign + q - a.pt); bad += Math.max(0, KRAKEN.sweepReach * z + 0.75 - Math.hypot(p.x - a.x, p.z - a.z)) / 3; }
      } else if (a.phase === 'reach' && a.aim && a.pt > late) {
        const p = at(KRAKEN.reachOut * sign + KRAKEN.lash - a.pt);
        bad += 1.5 * Math.max(0, KRAKEN.grabR + 0.35 - Math.hypot(p.x - a.aim.x, p.z - a.aim.z));
      }
    }
    const l = n.head.lane;
    if (n.head.phase === 'gather' && l && n.head.pt > late) {
      const p = at(KRAKEN.gather * sign + KRAKEN.lunge * 0.7 - n.head.pt), dx = l.x1 - l.x0, dz = l.z1 - l.z0, dl = Math.hypot(dx, dz) || 1;
      const on = Math.max(0, Math.min(dl, ((p.x - l.x0) * dx + (p.z - l.z0) * dz) / dl));
      bad += 1.5 * Math.max(0, KRAKEN.lane * z + 0.75 - Math.hypot(p.x - l.x0 - (dx / dl) * on, p.z - l.z0 - (dz / dl) * on));
    }
    return bad;
  };
  d.prepare('kraken');
  const hull = () => du.hull(craft as never);
  let took = 0;
  const seen = new WeakSet<object>();
  let t0 = 0;
  for (let i = 0; i < 6000; i++) {
    const n = k.now as KrakenNow | null;
    if (n && !t0) t0 = play;
    if (t0 && (!n || n.ending)) break;
    if (hull().sunk) break;
    took = Math.max(took, hull().hits);
    if (n) {
      if (n.angry !== null && turnAt === null) turnAt = play - t0;
      if (n.attack && n.attack !== was) signs++;
      was = n.attack ?? '';
      for (const q of k.told) if (!seen.has(q)) { seen.add(q); if (q.what === 'blow' || q.what === 'bite' || q.what === 'grab') blows++; }
      if (o.sails !== false && (think -= 0.1) <= 0) {
        // What she would do: of every way of sailing (W, S or neither; A, D or neither), the one least in the signs; else on.
        think = 0.2;
        let best = Infinity;
        for (const a of [act, [1, 0], [1, 1], [1, -1], [0, 0], [-1, 0], [0, 1], [0, -1], [-1, 1], [-1, -1]] as const) {
          const bad = danger(n, (t) => { const p = { x: her.x, z: her.z, h: her.heading, v: speed }; for (let q = 0; q < t; q += 0.1) move(p, a, 0.1); return p; }) + (a === act ? 0 : 0.02);
          if (bad < best - 1e-9) [best, act] = [bad, a];
        }
        if (best < 0.03) act = [1, 1]; // (Nothing falls on her: round it she sails.)
      }
      kinds.forEach((kind, i) => {
        if (play < next[i]!) return;
        const mine = i === 0;
        if (mine && k.inked) return;
        const holder = n.arms.find((a) => a.phase === 'hold'), up2 = n.arms.filter((a) => armStands(a) && a.phase !== 'sweep').sort((a, b) => b.taken - a.taken || Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z))[0];
        const target = holder ? armId(n.n, holder.i) : headUp(n.head) && (o.headOnly || n.head.phase === 'after' || n.head.phase === 'burst' || !up2 || i % 2 === 1) ? headId(n.n) : up2 && !o.headOnly ? armId(n.n, up2.i) : null;
        if (!target) return;
        next[i] = play + (mine ? RELOAD[kind] : kind === 'frigate' ? 2.2 : 3.6) * (0.95 + 0.2 * dice());
        for (let q = 0; q < VOLLEY[kind]; q++) if (dice() * 10 < (mine ? aim : 5)) strikeFoe(c, target);
      });
    }
    const p = { x: her.x, z: her.z, h: her.heading, v: speed };
    if (o.sails !== false) move(p, act, 0.1);
    speed = p.v;
    const set = d.effect.set;
    her.x = p.x + set.x * 0.1;
    her.z = p.z + set.z * 0.1;
    her.heading = p.h;
    play = Math.round((play + 0.1) * 10) / 10;
    tellHer(c, { craft, x: her.x, z: her.z, heading: her.heading } as never);
    e.tick(play * 1000, play);
    d.step(0.1, her);
  }
  return { won: k.won > 0, sunk: hull().sunk, seconds: Math.round(play - t0), hits: hull().sunk ? hull().of : Math.max(took, hull().hits), of: hull().of, turnAt: turnAt === null ? null : Math.round(turnAt), blows, signs };
}

const say = (...x: string[]): void => appendFileSync(process.env.KRAKEN_SIM!, `${x.join(' ')}\n`);
const FLEETS: readonly (readonly Kind[])[] = [['first'], ['cog', 'first'], ['frigate', 'cog'], ['galleon', 'frigate', 'cog']];

describe('the kraken as a fight', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  const seeds = process.env.KRAKEN_SIM ? [3, 5, 8, 13, 21] : [3, 8, 21];
  const run = (f: readonly Kind[], o: Parameters<typeof fight>[2] = {}): ReturnType<typeof fight>[] => {
    const all = seeds.map((s) => fight(s, f, o));
    if (process.env.KRAKEN_SIM) say(f.join('+'), JSON.stringify(o), JSON.stringify(all.map((r) => `${r.won ? 'won' : r.sunk ? 'SUNK' : 'fled'} ${r.seconds}s turn ${r.turnAt} hull -${r.hits}/${r.of} struck ${r.blows}/${r.signs}`)));
    return all;
  };
  test.each(FLEETS.slice(1).map((f) => [f.join(', '), f] as const))('a fit fleet (%s): two to three minutes or so, a turn about half way, won and still afloat', (_, f) => {
    for (const r of run(f)) {
      expect(r.won).toBe(true);
      expect(r.seconds).toBeGreaterThanOrEqual(110);
      expect(r.seconds).toBeLessThanOrEqual(220);
      expect(r.turnAt! / r.seconds).toBeGreaterThan(0.3);
      expect(r.turnAt! / r.seconds).toBeLessThan(0.75);
      // (Sailed plainly, most of its blows miss; some land.)
      expect(r.blows / r.signs).toBeLessThan(0.5);
      expect(r.hits).toBeGreaterThan(0);
    }
  });
  test('her first boat alone may win it, sailed well', () => {
    const all = run(['first']);
    expect(all.filter((r) => r.won).length).toBeGreaterThanOrEqual(2);
    for (const r of all) expect(r.seconds).toBeLessThanOrEqual(240);
  });
  test('lying still, she is sunk', () => {
    for (const r of run(['cog', 'first'], { sails: false })) expect(r.sunk).toBe(true);
  });
});
