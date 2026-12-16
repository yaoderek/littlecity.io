// The kraken (order 14): dealt by the deck only to an armed ship, never on her first sail out, never near home and
// never twice within KRAKEN.rest; it rises round her (four arms alone, more with a fleet) with its head off her bow;
// an arm rears over where she is going and slams down: a hit on her hull as a ball's (the duel's), spoiled by
// turning away or a hit on the rearing arm; two hits beat an arm, then the head rears up and three drive it under;
// its hoard floats there (the pickup), and the first time her ship takes a level of Hull; fleeing ends it with
// nothing; a broken bag never throws; its two scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf } from '@/empire/voyage/sailing';
import deck, { type Her } from '../../sea/met/deck/deck.rules';
import duel from '../duel/duel.rules';
import wreckage from '../wreckage/wreckage.rules';
import scene from './kraken.scene';
import wonScene from './kraken-won.scene';
import headScene from './kraken-head.scene';
import kraken, { armId, headId, KRAKEN } from './kraken.rules';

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
  /** Seconds of play and of the deck, together, at 10 a second; `move` her each step. */
  const run = (seconds: number, move?: (dt: number) => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      move?.(0.1);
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
  const hits = (): number => ((e.snapshot() as { content: { duel?: { hits?: Record<string, number> } } }).content.duel?.hits?.first ?? 0);
  return { e, d, k, her, run, sail, hits, ctx: () => ctx!, play: () => play };
}

/** Sail on until the deck deals the kraken (or `limit` seconds). */
function untilUp(s: ReturnType<typeof sea>, limit = 900): boolean {
  for (let t = 0; t < limit && !s.k.now; t += 1) s.run(1, s.sail(2));
  return !!s.k.now;
}

/** Up and standing: every arm risen. */
function standing(s: ReturnType<typeof sea>): void {
  s.d.prepare('kraken');
  s.run(0.1);
  expect(s.k.now).not.toBeNull();
  s.run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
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
    // Near the end of her lamp's reach (the heavy sea past it): never.
    const edge = sea();
    edge.her.dark = () => 40;
    expect(edge.k.may(edge.her)).toBe(false);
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

  test('it rises round her: four arms alone in a ring, its head off her bow; arms are foes once risen, its head not while it lurks', () => {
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
      // Not a foe while the water churns.
      expect(foesOf(s.ctx()).filter((f) => f.owner === 'kraken')).toEqual([]);
      s.run(KRAKEN.churn + KRAKEN.stagger * 6 + KRAKEN.rise + 0.2);
      const ids = foesOf(s.ctx()).filter((f) => f.owner === 'kraken').map((f) => f.id);
      expect(ids.sort()).toEqual(k.arms.map((a) => armId(k.n, a.i)).sort());
      expect(ids).not.toContain(headId(k.n));
    }
  });

  test('an arm rears over where she lies and slams down: the first falls short of her, the next is a hit on her hull; turning away spoils it', () => {
    const s = sea();
    standing(s);
    // The first blow: a warning, short of her.
    s.run(KRAKEN.first + KRAKEN.rear + KRAKEN.slam + 0.5);
    expect(s.hits()).toBe(0);
    expect(s.k.told.some((t) => t.what === 'miss')).toBe(true);
    // Lying still: the next falls on her.
    s.run(KRAKEN.every);
    expect(s.hits()).toBe(1);
    expect(s.k.told.some((t) => t.what === 'blow')).toBe(true);
    // (The one after falls short again.)
    s.run(KRAKEN.every);
    expect(s.hits()).toBe(1);
    // The next aimed at her: she runs off square to the arm as it rears: it falls on water.
    for (let t = 0; t < 10 && !s.k.now!.arms.some((a) => a.phase === 'rear'); t += 0.1) s.run(0.1);
    const arm = s.k.now!.arms.find((a) => a.phase === 'rear')!;
    expect(arm).toBeTruthy();
    s.her.heading = (Math.atan2(-(s.her.x - arm.aim!.x), -(s.her.z - arm.aim!.z)) * 180) / Math.PI + 90;
    s.run(KRAKEN.rear + KRAKEN.slam + 0.2, s.sail(2.6));
    expect(s.hits()).toBe(1);
    expect(s.k.told.filter((t) => t.what === 'miss').length).toBeGreaterThanOrEqual(2);
  });

  test('a hit on the rearing arm makes it flinch and drop the blow', () => {
    const s = sea();
    standing(s);
    const k = s.k.now!;
    for (let t = 0; t < 10 && !k.arms.some((a) => a.phase === 'rear'); t += 0.1) s.run(0.1);
    const arm = k.arms.find((a) => a.phase === 'rear')!;
    const before = s.hits();
    expect(arm).toBeTruthy();
    expect(strikeFoe(s.ctx(), armId(k.n, arm.i))).toBe(true);
    expect(arm.phase).toBe('up');
    s.run(KRAKEN.rear + KRAKEN.slam + 0.2);
    expect(s.hits()).toBe(before);
  });

  test('two hits beat an arm; with every arm beaten its head rears up, and three hits drive it under: its hoard floats, her ship takes the hide', () => {
    const s = sea();
    standing(s);
    const k = s.k.now!;
    for (const a of k.arms) {
      expect(strikeFoe(s.ctx(), armId(k.n, a.i))).toBe(true);
      expect(strikeFoe(s.ctx(), armId(k.n, a.i))).toBe(true);
      expect(a.phase).toBe('beaten');
    }
    expect(strikeFoe(s.ctx(), headId(k.n))).toBe(false);
    s.run(KRAKEN.headRise + 0.3);
    expect(k.head.phase).toBe('up');
    const wr = contentOf(s.e, wreckage)!;
    expect(wr.afloat.length).toBe(0);
    for (let i = 0; i < KRAKEN.headHits; i++) expect(strikeFoe(s.ctx(), headId(k.n))).toBe(true);
    expect(k.ending).toBe('won');
    expect(s.k.won).toBe(1);
    expect(wr.afloat.length).toBe(KRAKEN.firstHoard.pieces);
    for (const w of wr.afloat) {
      expect(w.gold).toBe(KRAKEN.firstHoard.gold);
      expect(w.blocks).toBe(KRAKEN.firstHoard.blocks);
      expect(Math.hypot(w.x - k.head.x, w.z - k.head.z)).toBeLessThanOrEqual(KRAKEN.spread + 0.01);
    }
    const snap = s.e.snapshot() as { sea: { up: Record<string, { hull: number }> } };
    expect(snap.sea.up.first?.hull).toBe(1);
    expect(s.k.told.some((t) => t.what === 'hide' && t.n === 1)).toBe(true);
    // Its head goes under, and it is over.
    s.run(KRAKEN.headSink + 0.3);
    expect(s.k.now).toBeNull();
    expect(s.d.now).toBeNull();
  });

  test('the second kraken driven off leaves a smaller hoard and no hide', () => {
    const u = sea({ saved: { content: { gun: { fitted: true, shots: 0 }, kraken: { sails: 3, won: 1, met: 1, last: -1000 } } } });
    standing(u);
    const k = u.k.now!;
    for (const a of k.arms) for (let i = 0; i < KRAKEN.armHits; i++) strikeFoe(u.ctx(), armId(k.n, a.i));
    u.run(KRAKEN.headRise + 0.3);
    for (let i = 0; i < KRAKEN.headHits; i++) strikeFoe(u.ctx(), headId(k.n));
    expect(u.k.won).toBe(2);
    expect(contentOf(u.e, wreckage)!.afloat.length).toBe(KRAKEN.hoard.pieces);
    expect(u.k.told.some((x) => x.what === 'hide')).toBe(false);
  });

  test('an arm left behind dives and rises again round her: she cannot stand off and shoot', () => {
    const s = sea();
    standing(s);
    s.run(6, s.sail(2.4));
    const k = s.k.now!;
    expect(k).not.toBeNull();
    const near = k.arms.filter((a) => Math.hypot(a.x - s.her.x, a.z - s.her.z) <= KRAKEN.leash + 1);
    expect(near.length).toBeGreaterThan(0);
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

  test('its scenes open as the shell opens them: her armed ship at sea, the kraken dealt at once at the helm', () => {
    for (const sc of [scene, wonScene, headScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
      expect(lying).toBeTruthy();
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: { deck: { prepared: { name: string } }; kraken?: { prep?: string }; gun: { fitted: boolean } } };
      expect(saved.content.deck.prepared.name).toBe('kraken');
      expect(saved.content.gun.fitted).toBe(true);
      if (sc === wonScene) expect(saved.content.kraken?.prep).toBe('won');
      if (sc === headScene) expect(saved.content.kraken?.prep).toBe('head');
      // Far enough from home for a kraken.
      expect(Math.hypot(lying.x - r.look.x, lying.z - r.look.z)).toBeLessThan(12);
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
    }
  });
});
