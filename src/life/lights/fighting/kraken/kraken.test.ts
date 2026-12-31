// The kraken (orders 14, 18, 23): dealt by the deck only to an armed ship, never on her first sail out, never in home
// waters, only against a fleet strong enough and never twice within the rest its strength gives; it rises round her (four arms alone, more with a fleet) with its head off her
// bow. Every part is a foe: its head at any time it is up (it ducks under at a hit), each arm along its footprint;
// arms are severed, which hurts its head; its head's health gone, it is driven off: its hoard floats, the first time
// her ship takes a level of Hull. Its attacks each read before they land and each dodged or stopped: a slam (the
// first falls short), a sweep, a grab (held, squeezed, shot loose), its ink (her aim hidden), a lunge. A lone first
// boat played well barely lives; lying still it sinks. Its health grows with her guns. Fleeing ends it with nothing;
// a broken bag never throws; its scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import scene from './kraken.scene';
import wonScene from './kraken-won.scene';
import headScene from './kraken-head.scene';
import turnScene from './kraken-turn.scene';
import grabScene from './kraken-grab.scene';
import fleetScene from './kraken-fleet.scene';
import { heldOf } from './held';
import kraken, { armId, armStands, footOf, headId, headUp, KRAKEN, type Arm, type KrakenNow } from './kraken.rules';
import { FAIR, fleetStrength, inBay, restFor, safeWater, shipsOwned } from './fair';
import { dropGear, GEAR, readGear, SPEAR, spearsOn, takeSpear } from '@/empire/lights/sea/gear';
import shopRules from '../../sea/shop/shop.rules';
import { FULL } from '../../../../../tests/helpers/tier';

const HOME = { x: 300, z: 300 };

/** (Fighting 23) A cog of hers in the yard: with her first boat, strength 3, the least that draws a kraken. */
const A_COG = { id: 9, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null };

function sea(o: { seed?: number; saved?: Record<string, unknown>; gun?: boolean; sails?: number; since?: number | null; ships?: unknown[] } = {}) {
  const seed = o.seed ?? 3;
  let ctx: Ctx | null = null;
  const spy = { ...kraken, install: (kit: Parameters<typeof kraken.install>[0]) => ((ctx = kit.ctx), kraken.install(kit)) } as typeof kraken;
  const content = [deck, duel, wreckage, spy];
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  // (Her fleet strong enough for a while already: the first kraken's rest long past.)
  const bags: Record<string, unknown> = { kraken: { sails: o.sails ?? 2, since: o.since === undefined ? -10000 : o.since } };
  if (o.gun !== false) bags.gun = { fitted: true, shots: 0 };
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, ships: o.ships ?? [A_COG], content: bags, ...o.saved }, 0, content);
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

/** Severs every arm that stands (its head takes `severs` for each). */
function severStanding(s: Sea): void {
  const k = s.k.now!;
  for (const a of k.arms) for (let i = 0; i < k.armOf && armStands(a); i++) strikeFoe(s.ctx(), armId(k.n, a.i));
}
/** Severs every arm it has: its first ones, then, its turn past, the ones it kept. */
function severAll(s: Sea): void {
  severStanding(s);
  const k = s.k.now!;
  for (let t = 0; t < 30 && k.arms.some((a) => a.phase !== 'gone' && a.phase !== 'beaten'); t += 0.1) {
    s.run(0.1);
    severStanding(s);
  }
}

describe('the kraken', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('dealt only to an armed ship, never on her first sail out, never in home waters, never twice within its rest', () => {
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
    s.run(restFor(3) + 1);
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
      const first = k.arms.filter((a) => !a.fresh);
      expect(first.length).toBe(KRAKEN.arms);
      expect(k.arms.length - first.length).toBe(KRAKEN.alone.fresh); // (kept for its turn)
      for (const a of first) {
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
      expect(ids.sort()).toEqual([...first.map((a) => armId(k.n, a.i)), headId(k.n)].sort());
      // Its head the most health; a lone first boat's: KRAKEN.alone.
      expect(k.head.of).toBe(KRAKEN.alone.head);
      expect(k.armOf).toBe(KRAKEN.alone.arm);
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
    for (let t = 0; t < 70 && seen.length < 5; t += 0.1) {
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
    expect(k.head.taken).toBe(1 + k.severs);
    expect(s.k.told.some((x) => x.what === 'sever')).toBe(true);
  });

  test('with every arm severed its head rears up; its health gone it is driven off: its hoard floats, her ship takes the hide', () => {
    const s = sea();
    const k = standing(s);
    severAll(s);
    expect(k.angry).not.toBeNull(); // (its turn is past)
    s.run(KRAKEN.beaten + KRAKEN.headRise + 0.3);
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
      for (let t = 0; t < 10 && !headUp(k.head); t += 0.1) s.run(0.1);
      expect(strikeFoe(s.ctx(), headId(k.n))).toBe(true);
    }
    expect(k.ending).toBe('won');
    expect(s.k.won).toBe(1);
    expect(wr.afloat.length).toBe(KRAKEN.firstHoard.pieces);
    for (const w of wr.afloat) {
      expect(KRAKEN.firstHoard.gold).toContain(w.gold);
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
    for (let i = 0; i < 40 && !k.ending; i++) {
      s.run(0.5);
      for (let t = 0; t < 10 && !headUp(k.head); t += 0.1) s.run(0.1);
      strikeFoe(s.ctx(), headId(k.n));
    }
    expect(k.ending).toBe('won');
    s.run(KRAKEN.headSink + KRAKEN.dying + 0.5);
    expect(s.k.now).toBeNull();
  });

  test('the second kraken driven off leaves a smaller hoard and no hide', () => {
    const u = sea({ saved: { content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 3, won: 1, met: 1, last: -1000 } } } });
    const k = standing(u);
    severAll(u);
    u.run(KRAKEN.beaten + KRAKEN.headRise + 0.3);
    for (let i = k.head.taken; i < k.head.of; i++) {
      u.run(KRAKEN.headGap + 0.1);
      for (let t = 0; t < 10 && !headUp(k.head); t += 0.1) u.run(0.1);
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
    expect(k.arms.filter((a) => !a.fresh).length).toBe(KRAKEN.arms + 1);
    expect(k.arms.filter((a) => a.fresh).length).toBe(KRAKEN.fresh);
    expect(k.head.of).toBeGreaterThan(KRAKEN.head + 4);
    expect(k.armOf).toBeGreaterThan(KRAKEN.arm);
  });

  test('its turn: half beaten, all of it goes under and circles her, then it bursts up with fresh arms, angry: its slams come in twos', () => {
    const s = sea();
    const k = standing(s);
    expect(k.arms.filter((a) => a.fresh).every((a) => a.phase === 'wait')).toBe(true);
    for (const a of k.arms.filter((x) => !x.fresh).slice(0, 2)) for (let i = 0; i < k.armOf; i++) strikeFoe(s.ctx(), armId(k.n, a.i));
    s.run(0.2);
    expect(k.turning).not.toBeNull();
    expect(s.k.told.some((x) => x.what === 'half')).toBe(true);
    // Under, all of it: nothing to hit, nothing falls on her, and its head goes round her.
    s.run(KRAKEN.dive + 0.4);
    expect(foesOf(s.ctx()).filter((f) => f.owner === 'kraken')).toEqual([]);
    const h0 = s.hits(), a0 = Math.atan2(k.head.x - s.her.x, k.head.z - s.her.z);
    s.run(1);
    expect(Math.abs(Math.atan2(k.head.x - s.her.x, k.head.z - s.her.z) - a0)).toBeGreaterThan(0.5);
    expect(Math.hypot(k.head.x - s.her.x, k.head.z - s.her.z)).toBeGreaterThan(3);
    for (let t = 0; t < KRAKEN.turnFor && k.turning !== null; t += 0.1) s.run(0.1);
    expect(k.turning).toBeNull();
    expect(k.angry).not.toBeNull();
    expect(s.hits()).toBe(h0);
    s.run(KRAKEN.burst + KRAKEN.rise);
    expect(k.arms.every((a) => !a.fresh || a.phase !== 'wait')).toBe(true);
    // Up over her bow, where she sees it.
    const [fx, fz] = directionOf(s.her.heading);
    expect((k.head.x - s.her.x) * fx + (k.head.z - s.her.z) * fz).toBeGreaterThan(0);
    // A slam, then its echo, led to where she is going.
    [k.attacks, k.last] = [5, 'lunge'];
    let slams = 0;
    const seen = new Set<Arm>();
    for (let t = 0; t < 20 && slams < 2; t += 0.1) {
      s.run(0.1);
      for (const a of k.arms) if (a.phase === 'slam' && !seen.has(a)) { seen.add(a); slams++; }
    }
    expect(slams).toBe(2);
  });

  test('fleeing far enough ends it with nothing left', () => {
    const s = sea();
    standing(s);
    s.run(40, s.sail(2.8));
    expect(s.k.now).toBeNull();
    expect(s.k.won).toBe(0);
    expect(contentOf(s.e, wreckage)!.afloat.length).toBe(0);
  });

  test('she slips into a strait too narrow for it: it does not stay under unseen for good, it gives up', () => {
    const s = sea();
    standing(s);
    const x0 = Math.floor(s.her.x), z0 = s.her.z;
    s.e.setWater((x, z) => z > z0 - 3 || Math.floor(x) === x0 || Math.floor(x) === x0 + 1);
    s.run(8.5, s.sail(2.4));
    s.run(30);
    expect(s.k.now).toBeNull();
    expect(s.k.won).toBe(0);
    // Nor does one rise while she lies there.
    s.run(1200);
    expect(s.k.now).toBeNull();
    expect(s.k.met).toBe(1);
  });

  test('a broken or missing bag never throws', () => {
    const none = { sails: 0, met: 0, won: 0, last: null, since: null, warned: false, spearTold: false };
    expect(kraken.read(undefined)).toEqual(none);
    expect(kraken.read({ sails: 'x', met: -3, won: NaN, last: 'y', prep: 'no', since: 'z', warned: 1 })).toEqual(none);
    for (const bag of [null, 'kraken', 7, [], { sails: {}, last: Infinity }]) {
      const base = createEmpire(1, null, 0, [deck, duel, wreckage, kraken]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { kraken: bag } }, 0, [deck, duel, wreckage, kraken])).not.toThrow();
    }
  });

  test.runIf(FULL)('its scenes open as the shell opens them: her armed ship at sea, the kraken dealt at once at the helm', () => {
    for (const sc of [scene, wonScene, headScene, grabScene, fleetScene, turnScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
      expect(lying).toBeTruthy();
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { deck: { prepared: { name: string } }; kraken?: { prep?: string }; gun?: { fitted: boolean } } };
      expect(saved.content.deck.prepared.name).toBe('kraken');
      if (sc === turnScene) expect(saved.content.kraken?.prep).toBe('turn');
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

// ── (Fighting 23) krakens fair: home waters safe, its rest by her fleet's strength, the kraken spear ──

/** A bay as World 12's: its middle at (300, 300), its mouth opening west (−x), 17 half wide, 12 half deep. */
const BAY = { x: 300, z: 300, across: 17, deep: 12, out: { x: -1, z: 0 } };
const ship = (id: number, kind: string) => ({ id, kind, state: 'idle', startedAt: 0, yard: 'y', route: null });
const bagsOf = (e: { snapshot(): unknown }): Record<string, unknown> => (e.snapshot() as { content: Record<string, unknown> }).content;

describe('krakens fair (Fighting 23)', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test("her fleet's strength: each ship by its kind, one more for every two upgrade levels", () => {
    expect(fleetStrength([{ kind: 'first' }])).toBe(1);
    expect(fleetStrength([{ kind: 'first' }, { kind: 'skiff' }])).toBe(2);
    expect(fleetStrength([{ kind: 'first' }, { kind: 'cog' }])).toBe(3);
    expect(fleetStrength([{ kind: 'pathfinder' }, { kind: 'frigate' }, { kind: 'galleon' }])).toBe(9);
    expect(fleetStrength([{ kind: 'first', levels: { hull: 1, guns: 0, sails: 0 } }, { kind: 'skiff', levels: { hull: 0, guns: 1, sails: 1 } }])).toBe(3);
    // From the save: the first boat once mended, every launched ship (one building does not count), their levels.
    const s = { boatRepaired: true, ships: [ship(1, 'cog'), { ...ship(2, 'galleon'), state: 'building' }], sea: { up: { first: { hull: 2, guns: 1, sails: 1 } } } };
    expect(fleetStrength(shipsOwned(s))).toBe(1 + 2 + 2);
    expect(fleetStrength(shipsOwned({ boatRepaired: false, ships: [] }))).toBe(0);
  });

  test('the rest between krakens: none below strength 3, about 15 minutes at 3, down smoothly to about 5 at 12; wild water shortens it gently, never below 2', () => {
    expect(restFor(0)).toBe(Infinity);
    expect(restFor(1)).toBe(Infinity);
    expect(restFor(2)).toBe(Infinity);
    expect(restFor(3)).toBeCloseTo(FAIR.slow, 6);
    expect(FAIR.slow).toBe(900);
    expect(restFor(12)).toBeCloseTo(300, 6);
    expect(restFor(30)).toBeCloseTo(300, 6);
    for (let n = 3; n < 12; n++) {
      expect(restFor(n + 1)).toBeLessThan(restFor(n));
      // (Smoothly: no step more than a fifth of the one before.)
      expect(restFor(n) - restFor(n + 1)).toBeLessThan(restFor(n) * 0.2);
    }
    expect(restFor(3, 'deep')).toBeCloseTo(900 * 0.7, 6);
    expect(restFor(3, 'rough')).toBeCloseTo(900 * 0.6, 6);
    expect(restFor(3, 'storm')).toBeCloseTo(450, 6);
    expect(restFor(12, 'storm')).toBeCloseTo(150, 6);
    for (let n = 3; n < 40; n++) for (const w of ['deep', 'rough', 'storm'] as const) expect(restFor(n, w)).toBeGreaterThanOrEqual(FAIR.floor);
    // The kraken's rules read her strength from the save.
    const lone = sea({ ships: [] });
    expect(lone.k.strength).toBe(1);
    expect(lone.k.rest).toBe(Infinity);
    expect(lone.k.may(lone.her)).toBe(false);
    expect(untilUp(lone, 1200)).toBe(false);
    const two = sea({ ships: [ship(9, 'skiff')] });
    expect(two.k.strength).toBe(2);
    expect(untilUp(two, 1200)).toBe(false);
    const big = sea({ ships: [ship(1, 'frigate'), ship(2, 'galleon'), ship(3, 'galleon')] });
    expect(big.k.strength).toBe(12);
    expect(big.k.rest).toBeCloseTo(300, 6);
  });

  test("the first kraken waits its rest from when her fleet first grew strong enough", () => {
    const s = sea({ since: null });
    expect(s.k.may(s.her)).toBe(true); // (not told yet: the deck has not stepped)
    s.run(0.2);
    expect(s.k.may(s.her)).toBe(false);
    s.run(restFor(3) - 30, s.sail(0));
    expect(s.k.now).toBeNull();
    s.run(40);
    expect(s.k.may(s.her)).toBe(true);
  });

  test('no kraken in home waters: the bay and past its mouth, round her shipyards; open sea beyond', () => {
    // The bay's water and FAIR.mouth columns past its mouth are home; beyond, the open sea.
    expect(inBay(BAY, 300.5, 300.5)).toBe(true);
    expect(inBay(BAY, 300.5 - 12 - FAIR.mouth + 0.5, 300.5)).toBe(true);
    expect(inBay(BAY, 300.5 - 12 - FAIR.mouth - 1, 300.5)).toBe(false);
    expect(inBay(BAY, 300.5, 300.5 + 17 + FAIR.side + 1)).toBe(false);
    expect(inBay(BAY, 300.5 + 12 + FAIR.back + 1, 300.5)).toBe(false);
    expect(safeWater(400, 400, { x: 300, z: 300 }, BAY, [{ x: 405, z: 400 }])).toBe(true);
    expect(safeWater(400, 400, { x: 300, z: 300 }, null, [])).toBe(false);
    expect(safeWater(330, 300, { x: 300, z: 300 }, null, [])).toBe(true); // (no bay: FAIR.away round her berth)
    for (const x of [300, 290, 280, 278]) {
      const s = sea();
      s.her.bay = BAY;
      s.her.x = x;
      s.her.z = 300;
      expect(s.k.safe(x, 300)).toBe(false); // (not told her yet)
      s.run(0.1);
      expect(s.k.safe(x, 300)).toBe(true);
      expect(s.k.may(s.her)).toBe(false);
      expect(untilUp({ ...s, sail: () => () => undefined }, 1200)).toBe(false);
    }
    // Out past the line it may rise; and none of it rises inside the line.
    const o = sea();
    o.her.bay = BAY;
    o.her.x = 300.5 - 12 - FAIR.mouth - 6;
    o.her.z = 300;
    o.her.heading = 0;
    o.run(0.1);
    expect(o.k.may(o.her)).toBe(true);
    o.d.prepare('kraken');
    o.run(0.1);
    const k = o.k.now!;
    expect(k).not.toBeNull();
    for (const a of k.arms) expect(inBay(BAY, a.x, a.z)).toBe(false);
    expect(inBay(BAY, k.head.x, k.head.z)).toBe(false);
  });

  test("a kraken chasing her gives up at the line: its arms sink, its head turns away and goes under, 'It won't follow you'", () => {
    const s = sea();
    s.her.bay = BAY;
    s.her.x = 300.5 - 12 - FAIR.mouth - 4;
    s.her.z = 300;
    s.her.heading = 270; // (toward the bay: +x)
    const k = standing(s);
    expect(k.ending).toBeNull();
    const yaw0 = k.head.yaw;
    // She sails in over the line.
    for (let t = 0; t < 6 && !k.ending; t += 0.1) s.run(0.1, s.sail(2.5));
    expect(k.ending).toBe('fled');
    expect(k.shore).toBe(true);
    expect(s.k.told.some((x) => x.what === 'shore')).toBe(true);
    expect(k.head.phase).toBe('away');
    for (const a of k.arms) expect(['dive', 'gone']).toContain(a.phase);
    // Nothing more lands on her, nothing is left; its head has turned from her before it goes.
    const h0 = s.hits();
    s.run(KRAKEN.turn - 0.2);
    expect(Math.abs(Math.cos(k.head.yaw - yaw0))).toBeLessThan(0.95);
    s.run(KRAKEN.dive + 1);
    expect(s.k.now).toBeNull();
    expect(s.hits()).toBe(h0);
    expect(contentOf(s.e, wreckage)!.afloat.length).toBe(0);
    expect(s.k.won).toBe(0);
    // ("Safe waters" is not said over it.)
    expect(s.k.told.some((x) => x.what === 'safe')).toBe(false);
  });

  test("at the helm: 'Open sea' leaving home waters once a sail, 'Safe waters' coming back once; the fleet's warning once ever", () => {
    const s = sea();
    s.her.bay = BAY;
    s.her.x = 300;
    s.her.z = 300;
    s.her.heading = 90; // (out through the mouth: −x)
    // (Its told things are kept KRAKEN.kept seconds: gathered here as they come.)
    const seen = new Set<object>();
    const run = s.run;
    s.run = (t, move) => {
      for (let i = 0; i < Math.round(t * 10); i++) {
        run(0.1, move);
        for (const x of s.k.told) seen.add(x);
      }
    };
    s.run(0.2);
    const count = (w: string): number => [...seen].filter((x) => (x as { what: string }).what === w).length;
    s.run(14, s.sail(2.5));
    expect(count('open')).toBe(1);
    expect(count('fleet')).toBe(1);
    s.her.heading = 270;
    s.run(6, s.sail(2.5));
    expect(count('safe')).toBe(1);
    s.her.heading = 90;
    s.run(6, s.sail(2.5));
    expect(count('open')).toBe(1); // (once a sail)
    // A new sail: told again; the fleet's warning never again.
    s.her.heading = 270;
    s.run(6, s.sail(2.5));
    s.her.helm = false;
    s.run(0.2);
    s.her.helm = true;
    s.run(0.2);
    s.her.heading = 90;
    s.run(6, s.sail(2.5));
    expect(count('open')).toBe(2);
    expect(count('fleet')).toBe(1);
    // A lone first boat (never hunted) is never warned.
    const lone = sea({ ships: [] });
    lone.run(2);
    expect(lone.k.told.some((x) => x.what === 'fleet')).toBe(false);
  });

  test('a spear thrown is used up and the kraken is driven off at once: every arm sinks, its head sinks, its hoard floats', () => {
    const s = sea({ saved: { content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 3, since: -10000 }, shop: { open: ['spear'], store: {}, on: {}, spears: { first: 2 } } } } });
    s.d.prepare('kraken');
    s.run(0.1);
    // No spear told: she carries two.
    expect(s.k.told.some((x) => x.what === 'nospear')).toBe(false);
    expect(s.k.canSpear).toBe(false); // (the water still churns)
    s.run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
    const k = s.k.now!;
    expect(s.k.spears).toBe(2);
    expect(s.k.canSpear).toBe(true);
    expect(s.k.throwSpear()).toBe(true);
    expect(s.k.spears).toBe(1);
    expect(spearsOn(bagsOf(s.e).shop, 'first')).toBe(1);
    expect(k.spear).not.toBeNull();
    expect(s.k.throwSpear()).toBe(false); // (one in the air at a time)
    s.run(KRAKEN.spear.fly + KRAKEN.spear.per * 14 + 0.2);
    expect(k.speared).toBe(true);
    expect(k.ending).toBe('won');
    expect(k.head.phase).toBe('sink');
    for (const a of k.arms) expect(['dive', 'gone']).toContain(a.phase);
    expect(s.k.won).toBe(1);
    expect(s.k.told.some((x) => x.what === 'speared')).toBe(true);
    expect(contentOf(s.e, wreckage)!.afloat.length).toBe(KRAKEN.firstHoard.pieces);
    expect(s.k.told.some((x) => x.what === 'hide')).toBe(true);
    // Its end is sooner than a head shot down.
    s.run(KRAKEN.headSink * KRAKEN.spear.end + 0.3);
    expect(s.k.now).toBeNull();
    expect(s.k.spears).toBe(1);
    expect(s.k.canSpear).toBe(false); // (no kraken)
  });

  test('carrying spears she is never told to buy one, though on the helm’s first frame her ship is not known yet', () => {
    const s = sea({ ships: [{ ...A_COG, id: 9 }], saved: { content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 3, since: -10000 }, shop: { open: ['spear'], store: {}, on: {}, spears: { 9: 2 } } } } });
    s.her.kind = 'cog';
    s.d.prepare('kraken');
    s.run(0.1); // (dealt: nobody has said which cog)
    expect(s.k.now).not.toBeNull();
    s.run(5, () => tellHer(s.ctx(), { x: s.her.x, z: s.her.z, heading: s.her.heading, craft: { kind: 'cog', ship: 9 } }));
    expect(s.k.spears).toBe(2);
    expect(s.k.told.some((x) => x.what === 'nospear')).toBe(false);
  });

  test('with no spear aboard she cannot throw; the first kraken tells her of the spear, once', () => {
    const s = sea();
    const k = standing(s);
    expect(s.k.spears).toBe(0);
    expect(s.k.canSpear).toBe(false);
    expect(s.k.throwSpear()).toBe(false);
    expect(k.spear).toBeNull();
    expect(s.k.told.filter((x) => x.what === 'nospear').length).toBe(1);
    expect((bagsOf(s.e).kraken as { spearTold: boolean }).spearTold).toBe(true);
  });

  test('a save with no spears loads with none; a broken spear count reads as none', () => {
    expect(readGear({ open: ['net'], store: {}, on: { first: ['net'] } }).spears).toEqual({});
    expect(readGear({ spears: { first: 'x', 2: -1, junk: 3, 5: 2.7, 6: 40 } }).spears).toEqual({ 5: 2, 6: SPEAR.most });
    expect(spearsOn(undefined, 'first')).toBe(0);
    expect(takeSpear({}, 'first')).toBe(false);
  });
});

describe('the kraken spear in the Shop (Fighting 23)', () => {
  function game(saved: Record<string, unknown> = {}) {
    const base = createEmpire(1, null, 0, [shopRules]).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 6, boatRepaired: true, gold: 2_000, ships: [ship(1, 'cog')], ...saved }, 0, [shopRules]);
    return { e, s: contentOf(e, shopRules)! };
  }

  test('unlocked once for a few hundred gold, then bought cheaply a piece at a time; carried aboard as a count, in no slot, three at most', () => {
    const { e, s } = game();
    expect(GEAR.spear.unlock).toBeGreaterThanOrEqual(200);
    expect(GEAR.spear.unlock).toBeLessThanOrEqual(500);
    expect(GEAR.spear.price * 3).toBeLessThanOrEqual(GEAR.spear.unlock);
    expect(s.buy('spear', 1).why).toBe('locked');
    const g0 = e.gold;
    expect(s.unlock('spear')).toBeNull();
    expect(e.gold).toBe(g0 - GEAR.spear.unlock);
    // Bought from her card: aboard her at once, in no slot.
    expect(s.buy('net', 1).why).toBe('locked');
    for (let i = 0; i < SPEAR.most; i++) expect(s.buy('spear', 1)).toEqual({ why: null, fitted: true });
    expect(s.spears(1)).toBe(SPEAR.most);
    expect(s.on(1)).toEqual([]);
    expect(e.gold).toBe(g0 - GEAR.spear.unlock - GEAR.spear.price * SPEAR.most);
    // Her rack full: kept in store; a store's spear goes aboard another ship.
    expect(s.buy('spear', 1)).toEqual({ why: null, fitted: false });
    expect(s.stock('spear')).toBe(1);
    expect(s.fit('spear', 1)).toBe('full');
    expect(s.fit('spear', 'first')).toBeNull();
    expect(s.spears('first')).toBe(1);
    expect(s.stock('spear')).toBe(0);
    // Slots untouched: a cog's two still take two pieces.
    s.unlock('net');
    s.unlock('pumps');
    expect(s.buy('net', 1).fitted).toBe(true);
    expect(s.buy('pumps', 1).fitted).toBe(true);
    // Saved and loaded.
    const again = createEmpire(1, e.snapshot() as Record<string, unknown>, 0, [shopRules]);
    expect(contentOf(again, shopRules)!.spears(1)).toBe(SPEAR.most);
  });

  test("a ship that sinks takes her spears down with her; one no longer hers loses them", () => {
    const { e, s } = game();
    s.unlock('spear');
    s.buy('spear', 1);
    const bag = bagsOf(e).shop;
    dropGear(bag, '1');
    expect(spearsOn(bag, '1')).toBe(0);
    const g = game({ ships: [], content: { shop: { open: ['spear'], store: {}, on: {}, spears: { 1: 2, first: 1 } } } });
    g.e.tick(1000, 1);
    g.e.tick(4000, 4);
    expect(g.s.spears(1)).toBe(0);
    expect(g.s.spears('first')).toBe(1);
  });
});
