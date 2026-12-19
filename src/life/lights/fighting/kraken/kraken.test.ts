// The kraken (orders 14, 18): dealt by the deck only to an armed ship, never on her first sail out, never near home
// and never twice within KRAKEN.rest; it rises round her (four arms alone, more with a fleet) with its head off her
// bow. Every part is a foe: its head at any time it is up (it ducks under at a hit), each arm along its footprint;
// arms are severed, which hurts its head; its head's health gone, it is driven off: its hoard floats, the first time
// her ship takes a level of Hull. Its attacks each read before they land and each dodged or stopped: a slam (the
// first falls short), a sweep, a grab (held, squeezed, shot loose), its ink (her aim hidden), a lunge. A lone first
// boat played well barely lives; lying still it sinks. Its health grows with her guns. Fleeing ends it with nothing;
// a broken bag never throws; its scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import scene from './kraken.scene';
import wonScene from './kraken-won.scene';
import headScene from './kraken-head.scene';
import grabScene from './kraken-grab.scene';
import fleetScene from './kraken-fleet.scene';
import { heldOf } from './held';
import kraken, { armId, armStands, footOf, headId, headUp, KRAKEN, type Arm, type KrakenNow } from './kraken.rules';
import { FULL } from '../../../../../tests/helpers/tier';

const HOME = { x: 300, z: 300 };

function sea(o: { seed?: number; saved?: Record<string, unknown>; gun?: boolean; sails?: number } = {}) {
  const seed = o.seed ?? 3;
  let ctx: Ctx | null = null;
  const spy = { ...kraken, install: (kit: Parameters<typeof kraken.install>[0]) => ((ctx = kit.ctx), kraken.install(kit)) } as typeof kraken;
  const content = [deck, duel, wreckage, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const bags: Record<string, unknown> = { kraken: { sails: o.sails ?? 2 } };
  if (o.gun !== false) bags.gun = { fitted: true, shots: 0 };
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, content: bags, ...o.saved }, 0, content);
  e.setWater(() => true);
  e.setLighthouses([]);
  const d = contentOf(e, deck)!;
  const k = contentOf(e, spy)!;
  const her: Her = { x: HOME.x + 80, z: HOME.z, heading: 0, kind: 'first', helm: true, home: HOME, docked: false, wind: { x: 1, z: 0 }, dark: () => 10 };
  let play = 0;
  /** Seconds of play and of the deck, together, at 10 a second; `move` her each step (the kraken's set on her too). */
  const run = (seconds: number, move?: (dt: number) => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      move?.(0.1);
      const set = d.effect.set;
      her.x += set.x * 0.1;
      her.z += set.z * 0.1;
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
      d.step(0.1, her);
    }
  };
  const sail = (speed: number) => (dt: number) => {
    const [fx, fz] = directionOf(her.heading);
    her.x += fx * speed * dt;
    her.z += fz * speed * dt;
  };
  const hits = (key = 'first'): number => ((e.snapshot() as { content: { duel?: { hits?: Record<string, number> } } }).content.duel?.hits?.[key] ?? 0);
  return { e, d, k, her, run, sail, hits, ctx: () => ctx!, play: () => play };
}
type Sea = ReturnType<typeof sea>;

/** Sail on until the deck deals the kraken (or `limit` seconds). */
function untilUp(s: Sea, limit = 900): boolean {
  for (let t = 0; t < limit && !s.k.now; t += 1) s.run(1, s.sail(2));
  return !!s.k.now;
}

/** Up and standing: every arm risen. */
function standing(s: Sea): KrakenNow {
  s.d.prepare('kraken');
  s.run(0.1);
  expect(s.k.now).not.toBeNull();
  s.run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
  return s.k.now as KrakenNow;
}

/** Runs till an arm is in `phase` (or `limit` seconds): that arm, or null. */
function untilArm(s: Sea, phase: Arm['phase'], limit = 30, move?: (dt: number) => void): Arm | null {
  for (let t = 0; t < limit; t += 0.1) {
    const a = s.k.now?.arms.find((x) => x.phase === phase);
    if (a) return a;
    s.run(0.1, move);
  }
  return null;
}

/** Severs every arm (its head takes KRAKEN.sever for each). */
function severAll(s: Sea): void {
  const k = s.k.now!;
  for (const a of k.arms) for (let i = 0; i < k.armOf && armStands(a); i++) strikeFoe(s.ctx(), armId(k.n, a.i));
}

describe('the kraken', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('dealt only to an armed ship, never on her first sail out, never near home, never twice within its rest', () => {
    expect(untilUp(sea({ gun: false }))).toBe(false);
    expect(untilUp(sea({ sails: 0 }))).toBe(false);
    const near = sea();
    near.her.x = HOME.x + 20;
    expect(near.k.may(near.her)).toBe(false);
    // (Sea 33) Far out in the dark, past any lamp's old reach: it may rise there too (far water is where it waits).
    const far = sea();
    far.her.dark = () => 200;
    expect(far.k.may(far.her)).toBe(true);
    const s = sea();
    expect(s.k.may(s.her)).toBe(true);
    expect(untilUp(s)).toBe(true);
    // Fled: over, nothing left; not again within its rest.
    s.run(30, s.sail(2.6));
    expect(s.k.now).toBeNull();
    expect(s.k.last).not.toBeNull();
    expect(s.k.may(s.her)).toBe(false);
    s.run(KRAKEN.rest + 1);
    expect(s.k.may(s.her)).toBe(true);
  });

  test('her sails are counted as her helm is taken: the first sail out never', () => {
    const s = sea({ sails: 0 });
    expect(s.k.may(s.her)).toBe(false);
    for (let i = 0; i < 2; i++) {
      s.her.helm = false;
      s.run(0.2);
      s.her.helm = true;
      s.run(0.2);
    }
    expect(s.k.may(s.her)).toBe(true);
  });

  test('it rises round her: four arms alone in a ring, its head off her bow; arms are foes once risen, its head once it surfaces', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = sea({ seed });
      s.d.prepare('kraken');
      s.run(0.1);
      const k = s.k.now!;
      expect(k.arms.length).toBe(KRAKEN.arms);
      for (const a of k.arms) {
        const d = Math.hypot(a.x - s.her.x, a.z - s.her.z);
        expect(d).toBeGreaterThanOrEqual(KRAKEN.ring[0] - 0.3);
        expect(d).toBeLessThanOrEqual(KRAKEN.ring[1] + 0.3);
      }
      const [fx, fz] = directionOf(s.her.heading);
      expect((k.head.x - s.her.x) * fx + (k.head.z - s.her.z) * fz).toBeCloseTo(KRAKEN.headOff, 3);
      // Nothing to fire at while the water churns.
      expect(foesOf(s.ctx()).filter((f) => f.owner === 'kraken')).toEqual([]);
      s.run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
      const ids = foesOf(s.ctx()).filter((f) => f.owner === 'kraken').map((f) => f.id);
      expect(ids.sort()).toEqual([...k.arms.map((a) => armId(k.n, a.i)), headId(k.n)].sort());
      // Its head the most health; a lone first boat's: KRAKEN.head and KRAKEN.arm.
      expect(k.head.of).toBe(KRAKEN.head);
      expect(k.armOf).toBe(KRAKEN.arm);
    }
  });

  test('an arm is hit anywhere along it: its claim is its footprint on the water, and lying across the water it reaches far', () => {
    const s = sea();
    const k = standing(s);
    const a = untilArm(s, 'lie', 20)!;
    expect(a).toBeTruthy();
    const f = foesOf(s.ctx()).find((x) => x.id === armId(k.n, a.i))!;
    const foot = footOf(a);
    expect(f.long).toBeCloseTo(foot.long, 5);
    expect(foot.long).toBeGreaterThan(2.5);
    // A point most of the way along it lies inside its claim's rectangle.
    const [hx, hz] = directionOf(f.heading!);
    const px = a.x + Math.sin(foot.dir) * foot.long * 0.85, pz = a.z + Math.cos(foot.dir) * foot.long * 0.85;
    const along = Math.abs((px - f.x) * hx + (pz - f.z) * hz), across = Math.abs((pz - f.z) * hx - (px - f.x) * hz);
    expect(along).toBeLessThanOrEqual(f.long! / 2 + 1e-6);
    expect(across).toBeLessThanOrEqual(f.beam! / 2 + 1e-6);
  });

  test('its attacks come in turn, each read first: a slam (the first falls short), a sweep, its ink, a grab, a lunge', () => {
    const s = sea();
    const k = standing(s);
    const seen: string[] = [];
    let warned = false;
    for (let t = 0; t < 40 && seen.length < 5; t += 0.1) {
      if (k.attack && seen[seen.length - 1] !== k.attack) seen.push(k.attack);
      // (A ship held is not struck by anything else: shot loose at once here, to see the rest.)
      const holder = k.arms.find((a) => a.phase === 'hold');
      if (holder) strikeFoe(s.ctx(), armId(k.n, holder.i));
      s.run(0.1);
      // The first, a warning: a miss, and no hit.
      if (seen.length === 1 && s.k.told.some((x) => x.what === 'miss')) warned = true;
    }
    expect(seen).toEqual(['slam', 'sweep', 'ink', 'grab', 'lunge']);
    expect(warned).toBe(true);
  });

  test('a slam: the first falls short of her; past it, one on her lying still hits her, and under way she is out from under it', () => {
    for (const away of [false, true]) {
      const s = sea();
      const k = standing(s);
      const warn = untilArm(s, 'rear', 10)!;
      expect(warn.aim!.short).toBe(true);
      s.run(KRAKEN.rear + KRAKEN.slam + 0.2);
      expect(s.hits()).toBe(0);
      // The next made a slam on her (its turn in the set order).
      k.attacks = 5;
      k.last = 'lunge';
      for (let t = 0; t < 20 && k.attack !== 'slam'; t += 0.1) s.run(0.1);
      const arm = k.arms.find((a) => a.phase === 'rear')!;
      expect(arm.aim!.short).toBeUndefined();
      if (away) {
        s.her.heading = (Math.atan2(-(s.her.x - arm.x), -(s.her.z - arm.z)) * 180) / Math.PI + 90;
        s.run(KRAKEN.rear + KRAKEN.slam + 0.2, s.sail(2.6));
        expect(s.hits()).toBe(0);
      } else {
        s.run(KRAKEN.rear + KRAKEN.slam + 0.2);
        expect(s.hits()).toBe(1);
      }
    }
  });

  test('a hit on an arm gathering a blow makes it flinch and drop it', () => {
    const s = sea();
    const k = standing(s);
    const arm = untilArm(s, 'rear', 10)!;
    expect(arm).toBeTruthy();
    expect(strikeFoe(s.ctx(), armId(k.n, arm.i))).toBe(true);
    expect(arm.phase).toBe('up');
    s.run(KRAKEN.rear + KRAKEN.slam + 0.2);
    expect(s.hits()).toBe(0);
  });

  test('a sweep hits her lying in its reach; sailing out of its reach as it coils, she is missed', () => {
    for (const run of [false, true]) {
      const s = sea();
      const k = standing(s);
      // Past the warning, the second attack is the sweep.
      const a = untilArm(s, 'coil', 20)!;
      expect(k.attack).toBe('sweep');
      const before = s.hits();
      if (run) {
        // Straight away from its foot, at her top speed.
        s.her.heading = (Math.atan2(-(s.her.x - a.x), -(s.her.z - a.z)) * 180) / Math.PI;
        s.run(KRAKEN.coil + KRAKEN.sweep + 0.2, s.sail(2.6));
        expect(s.hits()).toBe(before);
      } else {
        s.run(KRAKEN.coil + KRAKEN.sweep + 0.2);
        expect(s.hits()).toBe(before + 1);
      }
    }
  });

  test('its ink hides her aim a while', () => {
    const s = sea();
    standing(s);
    for (let t = 0; t < 30 && !s.k.inked; t += 0.1) s.run(0.1);
    expect(s.k.inked).toBe(true);
    expect(s.k.told.some((x) => x.what === 'ink')).toBe(true);
    s.run(KRAKEN.inked + 0.2);
    expect(s.k.inked).toBe(false);
  });

  test('a grab holds her: she barely moves, a squeeze hurts her now and then, and a hit on the arm shoots her loose', () => {
    const s = sea();
    const k = standing(s);
    k.attacks = 3; // (the grab's turn)
    const a = untilArm(s, 'hold', 30)!;
    expect(a).toBeTruthy();
    expect(a.holds!.helm).toBe(true);
    // Under full sail she barely moves while held: the kraken's set takes her way off her.
    const x0 = s.her.x, z0 = s.her.z;
    const before = s.hits();
    s.run(KRAKEN.firstSqueeze + KRAKEN.squeeze + 0.3, s.sail(2.6));
    expect(Math.hypot(s.her.x - x0, s.her.z - z0)).toBeLessThan(2.6 * 2);
    expect(s.hits()).toBe(before + 2);
    // Shot loose.
    expect(strikeFoe(s.ctx(), armId(k.n, a.i))).toBe(true);
    expect(a.phase).toBe('lift');
    expect(a.holds).toBeNull();
    const x1 = s.her.x;
    s.run(2, s.sail(2.6));
    expect(Math.abs(s.her.x - x1) + Math.abs(s.her.z - z0)).toBeGreaterThan(2.6 * 2 * 0.6);
  });

  test('a ship of her fleet held is dragged and turned helplessly (the fleet asks `heldOf`) and squeezed till it sinks if nobody helps', () => {
    const t = sea({ saved: { ships: [{ id: 4, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }] } });
    claimShips(t.ctx(), 'test', () => [{ craft: { kind: 'cog', ship: 4 }, x: t.her.x + 2.5, z: t.her.z, heading: 0 }]);
    t.k.prepareGrab();
    t.d.prepare('kraken');
    t.run(0.3);
    const held = t.k.now!.arms.find((a) => a.phase === 'hold')!;
    expect(held).toBeTruthy();
    expect(held.holds!.key).toBe('cog-4');
    expect(heldOf(t.ctx(), 'cog-4')).not.toBeNull();
    const cog = { kind: 'cog', ship: 4 };
    let most = 0;
    for (let i = 0; i < 10 * (KRAKEN.firstSqueeze + 1.5 + KRAKEN.squeeze * 4 + 0.5) && !contentOf(t.e, duel)!.hull(cog).sunk; i++) {
      t.run(0.1);
      most = Math.max(most, contentOf(t.e, duel)!.hull(cog).hits);
    }
    // Squeezed hit after hit, nobody helping: dragged under.
    expect(most).toBeGreaterThanOrEqual(3);
    expect(contentOf(t.e, duel)!.hull(cog).sunk).toBe(true);
    // Gone, it is let go.
    t.run(0.3);
    expect(heldOf(t.ctx(), 'cog-4')).toBeNull();
  });

  test('a lunge bites a ship lying in its lane; one that slips aside is missed', () => {
    for (const slip of [false, true]) {
      const s = sea();
      const k = standing(s);
      k.attacks = 4; // (the lunge's turn)
      for (let t = 0; t < 20 && k.head.phase !== 'gather'; t += 0.1) s.run(0.1);
      expect(k.head.phase).toBe('gather');
      const before = s.hits();
      if (slip) {
        // Square to its lane, at her top speed.
        const l = k.head.lane!;
        s.her.heading = (Math.atan2(-(l.z1 - l.z0), l.x1 - l.x0) * 180) / Math.PI;
        s.run(KRAKEN.gather + KRAKEN.lunge + 0.2, s.sail(2.6));
        expect(s.hits()).toBe(before);
      } else {
        s.run(KRAKEN.gather + KRAKEN.lunge + 0.2);
        expect(s.hits()).toBe(before + KRAKEN.bite);
      }
    }
  });

  test('its head is hit at any time it is up: it ducks under and comes up again; severing an arm hurts it too', () => {
    const s = sea();
    const k = standing(s);
    expect(strikeFoe(s.ctx(), headId(k.n))).toBe(true);
    expect(k.head.taken).toBe(1);
    expect(k.head.phase).toBe('duck');
    s.run(0.5);
    // Under: not to be hit.
    expect(headUp(k.head)).toBe(false);
    expect(strikeFoe(s.ctx(), headId(k.n))).toBe(false);
    s.run(KRAKEN.duck + KRAKEN.surface);
    expect(headUp(k.head)).toBe(true);
    // An arm severed: gone for good, its head hurt.
    const a = k.arms.find((x) => x.phase === 'up')!;
    for (let i = 0; i < k.armOf; i++) strikeFoe(s.ctx(), armId(k.n, a.i));
    expect(a.phase).toBe('beaten');
    expect(k.head.taken).toBe(1 + KRAKEN.sever);
    expect(s.k.told.some((x) => x.what === 'sever')).toBe(true);
  });

  test('with every arm severed its head rears up; its health gone it is driven off: its hoard floats, her ship takes the hide', () => {
    const s = sea();
    const k = standing(s);
    severAll(s);
    expect(k.arms.every((a) => a.phase === 'beaten')).toBe(true);
    s.run(KRAKEN.headRise + 0.3);
    expect(k.head.phase).toBe('up');
    const wr = contentOf(s.e, wreckage)!;
    expect(wr.afloat.length).toBe(0);
    // (A ball a time: two falling together count once.)
    expect(strikeFoe(s.ctx(), headId(k.n))).toBe(true);
    const was = k.head.taken;
    strikeFoe(s.ctx(), headId(k.n));
    expect(k.head.taken).toBe(was);
    for (let i = k.head.taken; i < k.head.of; i++) {
      s.run(KRAKEN.headGap + 0.1);
      expect(strikeFoe(s.ctx(), headId(k.n))).toBe(true);
    }
    expect(k.ending).toBe('won');
    expect(s.k.won).toBe(1);
    expect(wr.afloat.length).toBe(KRAKEN.firstHoard.pieces);
    for (const w of wr.afloat) {
      expect(w.gold).toBe(KRAKEN.firstHoard.gold);
      expect(w.blocks).toBe(KRAKEN.firstHoard.blocks);
    }
    const snap = s.e.snapshot() as { sea: { up: Record<string, { hull: number }> } };
    expect(snap.sea.up.first?.hull).toBe(1);
    expect(s.k.told.some((t) => t.what === 'hide' && t.n === 1)).toBe(true);
    s.run(KRAKEN.headSink + 0.3);
    expect(s.k.now).toBeNull();
    expect(s.d.now).toBeNull();
  });

  test('its head driven off with arms still standing: they go under too', () => {
    const s = sea();
    const k = standing(s);
    for (let i = 0; i < KRAKEN.head; i++) {
      s.run(0.5);
      for (let t = 0; t < 10 && !headUp(k.head); t += 0.1) s.run(0.1);
      strikeFoe(s.ctx(), headId(k.n));
    }
    expect(k.ending).toBe('won');
    s.run(KRAKEN.headSink + KRAKEN.dive + 0.5);
    expect(s.k.now).toBeNull();
  });

  test('the second kraken driven off leaves a smaller hoard and no hide', () => {
    const u = sea({ saved: { content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 3, won: 1, met: 1, last: -1000 } } } });
    const k = standing(u);
    severAll(u);
    u.run(KRAKEN.headRise + 0.3);
    for (let i = k.head.taken; i < k.head.of; i++) {
      u.run(KRAKEN.headGap + 0.1);
      strikeFoe(u.ctx(), headId(k.n));
    }
    expect(u.k.won).toBe(2);
    expect(contentOf(u.e, wreckage)!.afloat.length).toBe(KRAKEN.hoard.pieces);
    expect(u.k.told.some((x) => x.what === 'hide')).toBe(false);
  });

  test('its health grows with her guns: a galleon of hers alongside makes its head far tougher', () => {
    const s = sea();
    claimShips(s.ctx(), 'test', () => [{ craft: { kind: 'galleon', ship: 7 }, x: s.her.x - 3, z: s.her.z + 3, heading: 0 }]);
    const k = standing(s);
    expect(k.arms.length).toBe(KRAKEN.arms + 1);
    expect(k.head.of).toBeGreaterThan(KRAKEN.head + 4);
    expect(k.armOf).toBeGreaterThan(KRAKEN.arm);
  });

  test('a lone first boat played well (dodging what it reads, shooting a grabbing arm loose, else its head) barely lives; lying still she sinks', () => {
    const results: { won: boolean; hits: number; seconds: number }[] = [];
    for (const good of [true, false]) {
      for (const seed of [3, 5, 8]) {
        const s = sea({ seed });
        standing(s);
        let loaded = 0, shots = 0, took = 0;
        const t0 = s.play();
        const hull = (): { hits: number; sunk: boolean } => contentOf(s.e, duel)!.hull({ kind: 'first', ship: null });
        for (let i = 0; i < 1800 && s.k.now && !s.k.now.ending && !hull().sunk; i++) {
          took = hull().hits;
          const k = s.k.now as KrakenNow;
          let move: ((dt: number) => void) | undefined;
          if (good) {
            // Dodge: away from whatever gathers at her (an arm rearing, coiling or reaching out; its head sinking low).
            const threat = k.arms.find((a) => (a.phase === 'rear' || a.phase === 'reach' || a.phase === 'coil') && (a.aim ? Math.hypot(a.aim.x - s.her.x, a.aim.z - s.her.z) < 2.5 : Math.hypot(a.x - s.her.x, a.z - s.her.z) < KRAKEN.sweepReach + 0.5));
            if (threat) {
              s.her.heading = (Math.atan2(-(s.her.x - threat.x), -(s.her.z - threat.z)) * 180) / Math.PI + (threat.phase === 'coil' ? 0 : 90);
              move = s.sail(2.6);
            } else if (k.head.phase === 'gather' && k.head.lane) {
              const l = k.head.lane;
              s.her.heading = (Math.atan2(-(l.z1 - l.z0), l.x1 - l.x0) * 180) / Math.PI;
              move = s.sail(2.6);
            }
          }
          // Her gun: every 7 s; aimed well, two balls in three hit (a held arm first, else its head when up, else an arm).
          if (s.play() >= loaded && !s.k.inked) {
            const holder = k.arms.find((a) => a.phase === 'hold');
            const target = holder ? armId(k.n, holder.i) : headUp(k.head) ? headId(k.n) : null;
            if (target) {
              loaded = s.play() + 7;
              if (shots++ % 3 !== 2) strikeFoe(s.ctx(), target);
            }
          }
          s.run(0.1, move);
        }
        results.push({ won: s.k.won > 0, hits: hull().sunk ? 4 : Math.max(took, hull().hits), seconds: Math.round(s.play() - t0) });
      }
    }
    const good = results.slice(0, 3), still = results.slice(3);
    // (For the order's Result: the fights as played.)
    if (process.env.KRAKEN_SIM) console.info(JSON.stringify(results));
    // Played well: driven off, hurt but afloat (no more than three hits of her four), in a minute or two.
    for (const r of good) {
      expect(r.won).toBe(true);
      expect(r.hits).toBeLessThan(4);
      expect(r.seconds).toBeGreaterThan(40);
    }
    expect(good.some((r) => r.hits >= 1)).toBe(true);
    // Lying still and only shooting: she sinks (or barely lives) in most.
    expect(still.filter((r) => r.hits >= 3).length).toBeGreaterThanOrEqual(2);
  });

  test('fleeing far enough ends it with nothing left', () => {
    const s = sea();
    standing(s);
    s.run(40, s.sail(2.8));
    expect(s.k.now).toBeNull();
    expect(s.k.won).toBe(0);
    expect(contentOf(s.e, wreckage)!.afloat.length).toBe(0);
  });

  test('a broken or missing bag never throws', () => {
    expect(kraken.read(undefined)).toEqual({ sails: 0, met: 0, won: 0, last: null });
    expect(kraken.read({ sails: 'x', met: -3, won: NaN, last: 'y', prep: 'no' })).toEqual({ sails: 0, met: 0, won: 0, last: null });
    for (const bag of [null, 'kraken', 7, [], { sails: {}, last: Infinity }]) {
      const base = createEmpire(1, null, 0, [deck, duel, wreckage, kraken]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { kraken: bag } }, 0, [deck, duel, wreckage, kraken])).not.toThrow();
    }
  });

  test.runIf(FULL)('its scenes open as the shell opens them: her armed ship at sea, the kraken dealt at once at the helm', () => {
    for (const sc of [scene, wonScene, headScene, grabScene, fleetScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
      expect(lying).toBeTruthy();
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { deck: { prepared: { name: string } }; kraken?: { prep?: string }; gun?: { fitted: boolean } } };
      expect(saved.content.deck.prepared.name).toBe('kraken');
      if (sc === scene || sc === wonScene || sc === headScene) expect(saved.content.gun?.fitted).toBe(true);
      if (sc === wonScene) expect(saved.content.kraken?.prep).toBe('won');
      if (sc === headScene) expect(saved.content.kraken?.prep).toBe('head');
      if (sc === grabScene) expect(saved.content.kraken?.prep).toBe('grab');
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
    }
  });
});
