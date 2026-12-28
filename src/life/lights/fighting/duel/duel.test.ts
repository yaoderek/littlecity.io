// One ship against one ship (order 05a): an armed foe's ring round her ship, its shots, her hull, sunk and home
// (order 12), the grapnels' two ways out, breaking off, a hunter that never crosses land, and saves mid-fight.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, strikeFoe, type FoeArms, type FoeClaim, type FoeHome, type FoeMoves } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { addLines } from '@/i18n';
import gunLines from '@/life/lights/sea/acts/gun.lines';
import gun from '@/life/lights/sea/acts/gun.rules';
import takeAct from '@/life/lights/sea/acts/take.act';
import type { ActWorld } from '@/life/lights/sea/acts';
import lines from './duel.lines';
import duel, { boxOfFoe, boxOfShip, DUEL, hullGap } from './duel.rules';
import { drawnHullOf as hullOf, HULL, turnFrom } from '@/empire/voyage/sailing';

addLines(lines.byLang);
addLines(gunLines.byLang);

const SEA = 200;
const HOME = { x: 100.5, z: 100.5 };
const SLOOP: FoeArms = { reach: 10, lay: 3, wait: 6, reload: 5 };

interface MarkBag {
  x: number;
  z: number;
  heading: number;
  taken: number;
  struck: boolean;
  won: boolean;
}

/** A test foe: one armed ship `mark-1` of 4 hits, saved in its own bag; beaten, it strikes its flag (a prize). */
function mark(o: { at: { x: number; z: number; heading: number }; armed?: FoeArms; boards?: boolean; moves?: FoeMoves; home?: FoeHome; speed?: number }) {
  let kept: Ctx | null = null;
  const rules = defineRules<MarkBag, MarkBag>({
    name: 'mark',
    read: (saved) => {
      const b = (saved ?? {}) as Partial<MarkBag>;
      return { x: b.x ?? o.at.x, z: b.z ?? o.at.z, heading: b.heading ?? o.at.heading, taken: b.taken ?? 0, struck: b.struck ?? false, won: b.won ?? false };
    },
    install({ ctx, bag }) {
      kept = ctx;
      const claim = (): FoeClaim[] =>
        bag.struck ? [] : [{ id: 'mark-1', x: bag.x, z: bag.z, heading: bag.heading, hits: 4, taken: bag.taken, afloat: true, armed: o.armed ?? SLOOP, boards: o.boards ?? false, moves: o.moves ?? 'hold', home: o.home ?? null, speed: o.speed ?? 0 }];
      ctx.claimFoes('mark', claim, () => {
        bag.taken++;
        if (bag.taken >= 4) bag.struck = true;
      }, {
        moved: (_id, x, z, heading) => Object.assign(bag, { x, z, heading }),
        whole: () => (bag.taken = 0),
        prizes: () => (bag.struck && !bag.won ? [{ id: 'mark-1', x: bag.x, z: bag.z, heading: bag.heading }] : []),
        taken: () => (bag.won = true),
      });
      return { api: bag };
    },
  });
  return { rules, ctx: () => kept! };
}

/** Open sea round her; `land` cells are not water. */
function sea(m: ReturnType<typeof mark>, o: { seed?: number; saved?: Record<string, unknown>; land?: (x: number, z: number) => boolean; gold?: number; blocks?: number } = {}) {
  const content = [duel, gun, m.rules];
  const base = createEmpire(o.seed ?? 1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(o.seed ?? 1, { ...base, chapter: 3, boatRepaired: true, gold: o.gold ?? 400, blocksIn: o.blocks ?? 30, content: { gun: { fitted: true } }, ...o.saved }, 0, content);
  e.setFire(20, 20);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(o.land?.(x, z) ?? false));
  const d = contentOf(e, duel)!, g = contentOf(e, gun)!;
  const foe = contentOf(e, m.rules)!;
  const her = { x: HOME.x, z: HOME.z, heading: 0, craft: { kind: 'first' as 'first' | 'galleon', ship: null as number | null } };
  let play = 0;
  e.tick(0, 0);
  /** Plays `seconds` in tenths; at the helm she is told each tick; `each` moves her first. */
  const run = (seconds: number, at = true, each?: (t: number) => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      play = Math.round((play + 0.1) * 10) / 10;
      each?.(play);
      if (at) g.her(her);
      e.tick(play * 1000, play);
    }
  };
  /** Every fall in a run (the duel keeps only the last few seconds'). */
  const tally = (seconds: number, each?: (t: number) => void): { shot: number; hit: number } => {
    let last = -1, shot = 0, hit = 0;
    run(seconds, true, (t) => {
      each?.(t);
      for (const f of d.falls) if (f.at > last) [shot, hit, last] = [shot + 1, hit + (f.hit ? 1 : 0), f.at];
    });
    for (const f of d.falls) if (f.at > last) [shot, hit] = [shot + 1, hit + (f.hit ? 1 : 0)];
    return { shot, hit };
  };
  const snap = (): { gold: number; blocksIn: number; lost: { blocks: number } } => e.snapshot() as never;
  return { e, d, g, foe, her, run, tally, snap, ctx: m.ctx, now: () => play };
}

/** A foe 8 columns off her side, its own side to her (her bow north; it lies east, its bow north). */
const BEAM = { x: HOME.x + 8, z: HOME.z, heading: 0 };

describe('one ship against one ship', () => {
  beforeAll(async () => {
    await loadContentRules();
  }, 60_000);

  test('a ship held steady in reach: the ring round her draws tight in 3 s, the ball hits as it lands, and four hits beat her in under 25 s', () => {
    const s = sea(mark({ at: BEAM }));
    s.run(0.1);
    expect(s.d.ring('mark-1')).toMatchObject({ x: HOME.x, z: HOME.z });
    expect(s.d.ring('mark-1')!.r).toBeGreaterThan(2.9);
    s.run(1.4);
    expect(s.d.ring('mark-1')!.r).toBeCloseTo((DUEL.wide + DUEL.tight) / 2, 5);
    s.run(1.5);
    expect(s.d.balls).toHaveLength(1);
    expect(s.d.balls[0]!.fired).toBeCloseTo(3, 5);
    expect(s.d.hull().hits).toBe(0);
    s.run(DUEL.flight);
    expect(s.d.hull().hits).toBe(1);
    expect(s.d.falls[0]).toMatchObject({ foe: 'mark-1', hit: true });
    let beaten = 0;
    s.run(22, true, (t) => {
      if (!beaten && s.d.hull().sunk) beaten = t;
    });
    expect(beaten).toBeGreaterThan(0);
    expect(beaten).toBeLessThan(25);
    // Gone down, carried home, and (no yard in this sea) the first boat laid at her pier again, whole.
    expect(s.d.hull()).toEqual({ hits: 0, of: 4, sunk: false });
    expect(s.d.told.map((x) => x.what)).toEqual(expect.arrayContaining(['sunk', 'first-back']));
    expect(lines.line('duel.sunk')).toBe('Your ship is sunk');
  });

  test('turning hard every 2 s she is hit by fewer than one ball in three (300 seeds); held steady, by every one', () => {
    let shot = 0, hit = 0, steadyShot = 0, steadyHit = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const s = sea(mark({ at: BEAM }), { seed });
      // Every 2 s, 40 degrees in half a second, back and forth.
      const turning = s.tally(13, (t) => {
        const k = Math.floor(t / 2), into = t - k * 2;
        const from = k % 2 ? 40 : 0, to = k % 2 ? 0 : 40;
        s.her.heading = into >= 0.5 ? to : from + ((to - from) * into) / 0.5;
      });
      shot += turning.shot;
      hit += turning.hit;
      if (seed % 10) continue;
      const steady = sea(mark({ at: BEAM }), { seed }).tally(13);
      steadyShot += steady.shot;
      steadyHit += steady.hit;
    }
    expect(shot).toBeGreaterThan(300);
    expect(hit / shot).toBeLessThan(1 / 3);
    expect(steadyHit).toBe(steadyShot);
    expect(steadyShot).toBeGreaterThan(30);
  });

  test('at 11 columns she fires and it cannot: never hit', () => {
    const s = sea(mark({ at: { x: HOME.x + 11, z: HOME.z, heading: 0 } }));
    s.run(60);
    expect(s.d.balls).toEqual([]);
    expect(s.d.falls).toEqual([]);
    expect(s.d.ring('mark-1')).toBeNull();
    expect(s.d.hull().hits).toBe(0);
    expect(s.g.state('mark-1')).toBe('fire');
  });

  test('grapnels thrown beam to beam with 1.2 columns of water or less between the hulls: she gets clear by opening the distance, or by a hit (it falls off for 10 s); else she is boarded', () => {
    const quiet: FoeArms = { reach: 10, lay: 60, wait: 600, reload: 5 };
    const near = { x: HOME.x + 2.1, z: HOME.z, heading: 0 };
    // Opening the distance.
    const a = sea(mark({ at: near, armed: quiet, boards: true }));
    a.run(0.1);
    expect(a.d.grapnels).toMatchObject({ foe: 'mark-1', left: DUEL.grapnels });
    expect(a.d.told.map((x) => x.what)).toEqual(['grapnels']);
    expect(lines.line('duel.grapnels')).toBe('Hooks! Turn away!');
    a.run(3, true, (t) => (a.her.x = HOME.x - (t > 2 ? 1 : 0)));
    expect(a.d.grapnels).toBeNull();
    expect(a.d.told.map((x) => x.what)).toEqual(['grapnels', 'clear']);
    a.run(10);
    expect(a.d.hull().hits).toBe(0);
    // A hit cuts them: no grapnels for 10 s, then again.
    const b = sea(mark({ at: near, armed: quiet, boards: true }));
    b.run(2.1);
    expect(b.g.state('mark-1')).toBe('fire');
    expect(b.g.fire('mark-1')).toBe(true);
    b.run(1.1);
    expect(b.foe.taken).toBe(1);
    expect(b.d.grapnels).toBeNull();
    expect(b.d.told.map((x) => x.what)).toEqual(['grapnels', 'cut']);
    b.run(9.7);
    expect(b.d.grapnels).toBeNull();
    b.run(0.3);
    expect(b.d.grapnels).not.toBeNull();
    // Still alongside at 6 s: boarded, sunk, a tenth of her gold gone (50 at most), as a raid's theft.
    const c = sea(mark({ at: near, armed: quiet, boards: true }), { gold: 300 });
    c.run(5.9);
    expect(c.d.hull().hits).toBe(0);
    c.run(0.3);
    expect(c.d.hull().sunk).toBe(true);
    expect(c.d.sinking).toMatchObject({ key: 'first', boarded: true });
    expect(c.snap().gold).toBe(270);
    expect(c.d.told.find((x) => x.what === 'boarded')).toMatchObject({ n: 30 });
    expect(lines.line('duel.boarded', { n: 30 })).toBe('They’re aboard! They took 30 gold.');
    const rich = sea(mark({ at: near, armed: quiet, boards: true }), { gold: 2000 });
    rich.run(6.2);
    expect(rich.snap().gold).toBe(1950);
  });

  test('sunk: she goes down in 3 s and is carried home; the first boat and its gun are lost, her gold and blocks kept; the foe turns away and fires no more', () => {
    const s = sea(mark({ at: { x: HOME.x + 7, z: HOME.z, heading: 0 }, moves: 'hunt', speed: 2, home: { x: HOME.x, z: HOME.z, r: 40 } }));
    s.ctx().yardList.push({ key: 'yard@1', at: 0 as never, slip: 8 });
    const before = s.snap();
    let shot = 0;
    for (let i = 0; i < 40 && !s.d.sinking; i++) shot += s.tally(1).shot;
    expect(s.d.sinking).toMatchObject({ key: 'first', kind: 'first', ship: null, boarded: false });
    expect(s.d.firstLost).toBe(true);
    expect(s.snap().gold).toBe(before.gold);
    expect(s.snap().blocksIn).toBe(before.blocksIn);
    expect(s.g.guns()).toBe(0);
    expect(s.d.craftPace({ kind: 'first', ship: null })).toBe(0);
    expect(s.d.craftPace({ kind: 'cog', ship: 2 })).toBe(1);
    // Going down: heeled, settled, under in DUEL.down seconds, then the fade; then home.
    s.run(DUEL.down / 2);
    expect(s.d.sunkShare()!.down).toBeGreaterThan(0.4);
    expect(s.d.came).toBeNull();
    s.run(DUEL.down / 2 + DUEL.dark + 0.2);
    expect(s.d.sinking).toBeNull();
    expect(s.d.came).toMatchObject({ laid: false });
    s.d.layHome();
    expect(s.d.came).toBeNull();
    // Gone for good: and with a yard and the gold for a ship she is pointed to it.
    expect((s.snap() as unknown as { content: { gun: { fitted: boolean } } }).content.gun.fitted).toBe(true); // (Home 32: hers again when she is given back)
    expect(s.d.firstLost).toBe(true);
    expect(s.d.next()).toBeNull();
    s.run(30, false);
    expect(s.d.balls).toEqual([]);
    expect(s.d.falls.filter((f) => f.at > s.now() - 29)).toEqual([]);
    expect(shot).toBeGreaterThanOrEqual(4);
    expect(Math.hypot(s.foe.x - HOME.x, s.foe.z - HOME.z)).toBeGreaterThan(19);
    expect(s.d.ring('mark-1')).toBeNull();
    // A save mid-sink and after: the same.
    const back = contentOf(createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [duel, gun, mark({ at: BEAM }).rules]), duel)!;
    expect(back.firstLost).toBe(true);
    expect(back.hull().sunk).toBe(true);
  });

  test('never stuck: with no ship and no yard, or a yard but not the gold for its cheapest ship, the first boat is laid at her berth again, free, her own gun on it', () => {
    const sinkHer = (o: { yard?: number; gold: number; ships?: unknown[] }) => {
      const s = sea(mark({ at: BEAM }), { gold: o.gold, saved: o.ships ? { ships: o.ships, nextShip: 9 } : {} });
      if (o.yard !== undefined) s.ctx().yardList.push({ key: 'yard@1', at: 0 as never, slip: o.yard });
      s.d.wounded({ kind: 'first', ship: null }, 4);
      s.run(DUEL.down + DUEL.dark + 0.3, false);
      return s;
    };
    const noYard = sinkHer({ gold: 5000 });
    expect(noYard.d.firstLost).toBe(false);
    expect(noYard.d.told.find((x) => x.what === 'first-back')).toMatchObject({ why: 'yard' });
    expect(noYard.d.next()).toBe('first');
    // (Sea 56: she is whole again. She was still told of as sunk, and her gun, always hers since Home 32, was silent.)
    expect(noYard.d.hull().sunk).toBe(false);
    expect(noYard.g.guns()).toBe(1);
    expect(lines.line('duel.first-back.yard')).toBe('No ship and no shipyard, so your first boat is back at the pier.');
    // A yard (Sea 24: its first tier, a skiff, 150) and 149 gold: poor. 150: she buys one.
    const poor = sinkHer({ yard: 1, gold: 149 });
    expect(poor.d.told.find((x) => x.what === 'first-back')).toMatchObject({ why: 'gold' });
    expect(lines.line('duel.first-back.gold')).toBe('Not enough gold for a ship, so your first boat is back at the pier.');
    const able = sinkHer({ yard: 1, gold: 150 });
    expect(able.d.firstLost).toBe(true);
    expect(able.d.next()).toBeNull();
    expect(lines.line('duel.to-yard')).toBe('Your ship is lost: buy a new one at the shipyard');
    // Another ship of hers lies at home: she takes its helm.
    const cog = { id: 3, kind: 'cog', state: 'idle', startedAt: 0, yard: 'yard@1', route: null };
    const two = sinkHer({ gold: 0, ships: [cog] });
    expect(two.d.firstLost).toBe(true);
    expect(two.d.next()).toBe(3);
  });

  test('nothing rides aboard to go down with her (Slice 03 cut the towns\' hold); a ship of her fleet goes down and leaves her ships (Fighting 17: once under)', () => {
    const s = sea(mark({ at: BEAM }), {
      saved: {
        content: { gun: { fitted: true }, '@neighbours': { hold: 'apples' } },
        ships: [{ id: 5, kind: 'cog', state: 'idle', startedAt: 0, yard: '', route: null }],
        nextShip: 6,
      },
    });
    s.d.wounded({ kind: 'cog', ship: 5 }, 4);
    expect(s.d.told.find((x) => x.what === 'fleet-sunk')).toMatchObject({ sunk: { key: 'cog-5', kind: 'cog' } });
    expect(s.d.goingShare('cog-5')).toBe(0);
    s.run(DUEL.down + 0.1, false);
    expect((s.snap() as unknown as { ships: unknown[] }).ships).toEqual([]);
    expect(s.d.sinkings).toHaveLength(1);
    expect(s.d.hull({ kind: 'cog', ship: 5 }).sunk).toBe(true);
    s.run(0.2);
    s.d.wounded({ kind: 'first', ship: null }, 4);
    s.run(DUEL.down + DUEL.dark + 0.3, false);
    s.d.layHome();
    expect(s.d.came).toBeNull();
  });

  test('old saves: her ship crippled (all its hits) loads whole at her berth; a cog loads whole; nothing throws', () => {
    const base = createEmpire(1, null, 0, [duel, gun]).snapshot() as Record<string, unknown>;
    const old = { ...base, boatRepaired: true, content: { gun: { fitted: true }, duel: { hits: { first: 4, 'cog-2': 4, 'galleon-3': 6 }, broke: {}, grapnels: null, shots: 7 } } };
    const d = contentOf(createEmpire(1, old, 0, [duel, gun]), duel)!;
    expect(d.hull()).toEqual({ hits: 0, of: 4, sunk: false });
    expect(d.hull({ kind: 'cog', ship: 2 })).toEqual({ hits: 0, of: 4, sunk: false });
    expect(d.hull({ kind: 'galleon', ship: 3 }).hits).toBe(6);
    expect(d.came).toMatchObject({ laid: false });
    expect(d.firstLost).toBe(false);
    // (Fighting 17) A ship with Hull upgrades keeps the hits past her kind's own over a load (a galleon at Hull 2 takes 14).
    const up = { ...base, boatRepaired: true, sea: { up: { '3': { hull: 2, guns: 0, sails: 0 } } }, content: { gun: { fitted: true }, duel: { hits: { 'galleon-3': 12 } } } };
    expect(contentOf(createEmpire(1, up, 0, [duel, gun]), duel)!.hull({ kind: 'galleon', ship: 3 })).toEqual({ hits: 12, of: 14, sunk: false });
    for (const junk of [null, 3, 'x', { sinking: 5, came: 'y', firstLost: 'no' }, { sinking: { key: 1 } }])
      expect(() => createEmpire(1, { ...base, content: { duel: junk } }, 0, [duel, gun]).tick(100, 1)).not.toThrow();
  });

  test('breaking off: 25 columns apart, or her outside its home water, the fight is over; its hits are kept 300 s of play, then it is whole', () => {
    const s = sea(mark({ at: BEAM, moves: 'hunt', speed: 2, home: { x: BEAM.x, z: BEAM.z, r: 30 } }));
    strikeFoe(s.ctx(), 'mark-1');
    strikeFoe(s.ctx(), 'mark-1');
    expect(s.foe.taken).toBe(2);
    s.her.x = BEAM.x - 26;
    s.run(30);
    expect(s.d.balls).toEqual([]);
    expect(s.d.falls).toEqual([]);
    expect(s.foe.x).toBeCloseTo(BEAM.x, 9);
    s.run(268);
    expect(s.foe.taken).toBe(2);
    s.run(3);
    expect(s.foe.taken).toBe(0);
    // Her outside its home water, 12 columns off: no fight.
    const t = sea(mark({ at: BEAM, home: { x: BEAM.x + 6, z: BEAM.z, r: 10 } }));
    t.run(20);
    expect(t.d.falls).toEqual([]);
    // And off the helm, no foe fires or moves.
    const u = sea(mark({ at: BEAM, moves: 'hunt', speed: 2 }));
    u.run(20, false);
    expect(u.d.falls).toEqual([]);
    expect(u.foe.x).toBe(BEAM.x);
  });

  test('a hunter closes to 2 columns inside its reach round an islet, never over land and never out of its home, then turns its side', () => {
    const islet = (x: number, z: number): boolean => x >= 106 && x < 112 && z >= 94 && z < 107;
    const s = sea(mark({ at: { x: 119.5, z: 100.5, heading: 90 }, moves: 'hunt', speed: 2.08, home: { x: 118, z: 100, r: 30 } }), { land: islet });
    let wet = true, inside = true, nearest = Infinity;
    const fight = s.tally(40, () => {
      if (islet(Math.floor(s.foe.x), Math.floor(s.foe.z))) wet = false;
      if (Math.hypot(s.foe.x - 118, s.foe.z - 100) > 30) inside = false;
      nearest = Math.min(nearest, Math.hypot(s.foe.x - HOME.x, s.foe.z - HOME.z));
    });
    expect(wet).toBe(true);
    expect(inside).toBe(true);
    expect(nearest).toBeLessThan(SLOOP.reach - DUEL.stand + 0.5);
    expect(nearest).toBeGreaterThan(SLOOP.reach - DUEL.stand - 0.5);
    expect(fight.shot).toBeGreaterThan(0);
    // A small home: it waits at its edge.
    const t = sea(mark({ at: { x: 125.5, z: 100.5, heading: 90 }, moves: 'hunt', speed: 2.08, home: { x: 125, z: 100, r: 4 } }), { land: islet });
    t.run(20);
    expect(Math.hypot(t.foe.x - 125, t.foe.z - 100)).toBeLessThanOrEqual(4);
  });

  test('a beaten sloop strikes her flag; laid alongside, the helm takes her: a new cog of hers, free, and its owner is told', () => {
    const s = sea(mark({ at: BEAM }), { gold: 400, blocks: 30 });
    s.run(0.1);
    const w = { empire: s.e, voyage: { boat: { ...s.her, speed: 0, throttle: 0 } } } as unknown as ActWorld;
    expect(takeAct.targets(w)).toEqual([]);
    for (let i = 0; i < 4; i++) strikeFoe(s.ctx(), 'mark-1');
    s.run(0.1);
    expect(s.e.foes()).toEqual([]);
    expect(s.d.prizes()).toEqual([{ id: 'mark-1', x: BEAM.x, z: BEAM.z, heading: 0 }]);
    expect(s.d.told.map((x) => x.what)).toContain('strikes');
    expect(lines.line('duel.strikes')).toBe('They give up! Sail alongside and take the ship.');
    // 8 columns off: offered only within 2.6, and not yet in reach.
    const [target] = takeAct.targets(w);
    expect(target).toMatchObject({ id: 'mark-1', reach: DUEL.board });
    expect(takeAct.word(w, target!)).toBe('Take her');
    expect(takeAct.can(w, target!)).toBe(false);
    expect(takeAct.do(w, target!)).toBe(false);
    // Alongside: 2 columns off her middle.
    s.her.x = BEAM.x - 2;
    s.run(0.1);
    const near = { empire: s.e, voyage: { boat: { ...s.her, speed: 0, throttle: 0 } } } as unknown as ActWorld;
    const before = s.e.snapshot() as { ships: Array<{ id: number; kind: string }>; nextShip: number; gold: number; blocksIn: number };
    expect(takeAct.can(near, target!)).toBe(true);
    expect(takeAct.do(near, target!)).toBe(true);
    const after = s.e.snapshot() as typeof before;
    expect(after.ships).toHaveLength(before.ships.length + 1);
    expect(after.ships.at(-1)).toMatchObject({ id: before.nextShip, kind: 'cog', state: 'idle' });
    expect(after.nextShip).toBe(before.nextShip + 1);
    expect([after.gold, after.blocksIn]).toEqual([before.gold, before.blocksIn]);
    expect(s.foe.won).toBe(true);
    expect(s.d.prizes()).toEqual([]);
    expect(s.d.told.at(-1)).toMatchObject({ what: 'taken' });
    expect(takeAct.do(near, target!)).toBe(false);
    // (Kept through a save: hers, and no prize again.)
    const back = createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [duel, gun, mark({ at: BEAM }).rules]);
    expect((back.snapshot() as typeof before).ships).toHaveLength(after.ships.length);
    expect(contentOf(back, duel)!.prizes()).toEqual([]);
  });

  test('sunk, she cannot take a prize; a cog of hers is fought and sunk the same', () => {
    const s = sea(mark({ at: BEAM }));
    s.run(25);
    expect(s.d.hull().sunk).toBe(true);
    for (let i = 0; i < 4; i++) strikeFoe(s.ctx(), 'mark-1');
    s.her.x = BEAM.x - 2;
    s.run(0.1);
    expect(s.d.prizes()).toHaveLength(1);
    expect(s.d.canTake('mark-1')).toBe(false);
    expect(s.d.take('mark-1')).toBeNull();
  });

  test('a boarder closes alongside once its ball has hit her; saves load mid-fight: her hits, its hits, the grapnels', () => {
    const s = sea(mark({ at: BEAM, moves: 'hunt', boards: true, speed: 2.08 }), { gold: 500 });
    s.run(4);
    expect(s.d.hull().hits).toBe(1);
    let thrown = 0, askew = Infinity;
    s.run(12, true, (t) => {
      if (!thrown && s.d.grapnels) [thrown, askew] = [t, Math.abs(turnFrom(s.her.heading, s.foe.heading))];
    });
    expect(thrown).toBeGreaterThan(0);
    // Square on when they go (05e): its hull within 15 degrees of parallel to hers, as she lies still.
    expect(Math.min(askew, 180 - askew)).toBeLessThanOrEqual(DUEL.square);
    expect(DUEL.square).toBe(15);
    strikeFoe(s.ctx(), 'mark-1');
    s.run(0.1);
    expect(s.d.grapnels).toBeNull();
    // (The strike cut them: the next throw comes after it falls off 10 s, stands off, fires and closes again.)
    for (let i = 0; i < 300 && !s.d.grapnels; i++) s.run(0.1);
    const g = s.d.grapnels;
    expect(g!.at - thrown).toBeGreaterThan(DUEL.off);
    expect(g).not.toBeNull();
    const saved = JSON.parse(JSON.stringify(s.e.snapshot()));
    const back = createEmpire(1, saved, 0, [duel, gun, mark({ at: BEAM, moves: 'hunt', boards: true, speed: 2.08 }).rules]);
    const d = contentOf(back, duel)!;
    expect(d.hull()).toEqual(s.d.hull());
    expect(back.foes()[0]!.taken).toBe(s.foe.taken);
    expect((saved.content.duel as { grapnels: unknown }).grapnels).toEqual({ foe: 'mark-1', at: g!.at });
    expect(duel.read(undefined)).toEqual({ hits: {}, broke: {}, grapnels: null, shots: 0, sinking: null, firstLost: false, came: null, going: [] });
    for (const bag of [null, 'duel', 7, [], { hits: { first: 'x', cog: -1 }, grapnels: { foe: 3 } }]) {
      expect(duel.read(bag)).toEqual({ hits: {}, broke: {}, grapnels: null, shots: 0, sinking: null, firstLost: false, came: null, going: [] });
      const base = createEmpire(1, null, 0, [duel]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { duel: bag } }, 0, [duel, gun]).tick(0, 0)).not.toThrow();
    }
  });
  test('a stern chase bears: her running dead away at full sail, a hunter that has chased 4 s with no bearing bears away and fires within 15 s of reaching its range', () => {
    const s = sea(mark({ at: { x: HOME.x, z: HOME.z + 14, heading: 0 }, moves: 'hunt', speed: 1.2 * 2.6, home: { x: HOME.x, z: HOME.z - 40, r: 90 } }));
    let inReach = 0, fired = 0;
    s.run(60, true, (t) => {
      s.her.z -= 2.6 * 0.1; // her bow north, full sail
      if (!inReach && Math.hypot(s.foe.x - s.her.x, s.foe.z - s.her.z) <= SLOOP.reach) inReach = t;
      if (!fired && s.d.balls.length) fired = t;
    });
    expect(inReach).toBeGreaterThan(0);
    expect(fired).toBeGreaterThan(inReach);
    expect(fired - inReach).toBeLessThan(15);
  });

  test('who a foe sees (06a): a ship of hers claimed afloat with nobody at a helm is fought by the same rule; unclaimed in harbour, nothing', () => {
    const s = sea(mark({ at: BEAM }));
    // Nobody at the helm, nothing claimed: it does nothing.
    s.run(8, false);
    expect(s.d.balls.length + s.d.falls.length).toBe(0);
    // A cog of hers lying where she would be, claimed (the fleet's: given an order): its ring, its shot, its hit.
    claimShips(s.ctx(), 'fleet', () => [{ craft: { kind: 'cog', ship: 5 }, x: HOME.x, z: HOME.z, heading: 0 }]);
    s.run(0.1, false);
    expect(s.d.ring('mark-1')).toMatchObject({ craft: 'cog-5', x: HOME.x, z: HOME.z });
    s.run(3 + DUEL.flight, false);
    expect(s.d.falls[0]).toMatchObject({ foe: 'mark-1', hit: true });
    expect(s.d.hull({ kind: 'cog', ship: 5 }).hits).toBe(1);
    expect(s.d.hull().hits).toBe(0);
    // Sunk, she is seen no more: the foe holds its water and fires no more.
    s.run(30, false);
    expect(s.d.hull({ kind: 'cog', ship: 5 }).sunk).toBe(true);
    s.run(2, false);
    let flying = 0;
    s.run(10, false, () => (flying += s.d.balls.length));
    expect(flying).toBe(0);
    expect(s.d.ring('mark-1')).toBeNull();
  });
});

describe('her hull by craft (order 05f)', () => {
  test("a galleon's rectangle is the galleon's as drawn (06c), a cog's the cog's; the first boat's, and one with no craft told, is HULL", () => {
    const at = { x: 50, z: 50, heading: 90 };
    const box = (kind?: string) => boxOfShip({ ...at, craft: kind ? { kind } : null });
    expect([box('galleon').long, box('galleon').beam]).toEqual([...hullOf('galleon')]);
    expect([box('cog').long, box('cog').beam]).toEqual([...hullOf('cog')]);
    expect([box('first').long, box('first').beam]).toEqual([...HULL]);
    expect([box().long, box().beam]).toEqual([...HULL]);
    expect([box('kraken').long, box('kraken').beam]).toEqual([...HULL]);
    expect(hullOf('galleon')[0]).toBeGreaterThan(HULL[0]);
    // A foe lying a column clear of the first boat's side is nearer a galleon's, by the half beams' difference.
    const foe = boxOfFoe({ x: 50, z: 50, heading: 90, r: 1, long: 4, beam: 1.2 }, 50, 50 + (HULL[1] + 1.2) / 2 + 1, 90);
    expect(hullGap(foe, box('first'))).toBeCloseTo(1, 6);
    expect(hullGap(foe, box('galleon'))).toBeCloseTo(1 - (hullOf('galleon')[1] - HULL[1]) / 2, 6);
  });
});

// (Fighting 26) A sloop in a fight with a ship lying still: it fired once and then lay where it was for good. Two ways:
// a shore on its short way round (one step the long way, the next step back, for ever), and her own hull, met at a slant
// too wide for grapnels as it came alongside.
describe('a foe in a fight never lies idle', () => {
  /** The longest it lay still with no ring, no ball and no grapnels on her (seconds), and whether it beat her in 90 s. */
  const idle = (o: { from: { x: number; z: number; heading: number }; her: number; land?: (x: number, z: number) => boolean }): { idle: number; beat: boolean } => {
    const m = mark({ at: o.from, boards: true, moves: 'hunt', speed: 3.12, home: { x: HOME.x, z: HOME.z, r: 24 } });
    const g = sea(m, { land: o.land });
    g.her.heading = o.her;
    let at = { x: o.from.x, z: o.from.z }, since = 0, worst = 0, fought = false, beat = false;
    g.run(90, true, (t) => {
      const f = g.foe;
      if (g.d.rings().length > 0) fought = true;
      if (g.d.told.some((x) => x.what === 'boarded' || x.what === 'sunk')) beat = true;
      if (beat) return;
      if (Math.hypot(f.x - at.x, f.z - at.z) > 0.5 || g.d.rings().length > 0 || g.d.balls.length > 0 || g.d.grapnels || !fought) [at, since] = [{ x: f.x, z: f.z }, t];
      worst = Math.max(worst, t - since);
    });
    return { idle: worst, beat };
  };

  test('with a shore on its short way round (seed 7, off her home bay)', () => {
    // (Its water from column 320 at row 354 to 324 at row 361, laid here with her at HOME.)
    const edge = [320, 320, 321, 321, 322, 322, 323, 324];
    const dx = 327.5 - HOME.x, dz = 348.5 - HOME.z;
    const land = (x: number, z: number): boolean => z + dz >= 354 && x + dx < (edge[z + dz - 354] ?? 325);
    const r = idle({ from: { x: 314.03 - dx, z: 352.32 - dz, heading: 270 }, her: 270, land });
    expect(r.idle).toBeLessThan(8);
    expect(r.beat).toBe(true);
  });

  test('from any side of her, however she lies: it never ends wedged against her hull', () => {
    // (Its bearing from her, her heading, how far off it began: twelve of the 28 in 576 that froze on open water.)
    const bad: string[] = [];
    for (const [b, her, off] of [[0, 90, 11], [30, 0, 16], [30, 60, 13], [45, 150, 16], [90, 0, 11], [105, 30, 11], [120, 90, 16], [150, 60, 8], [165, 60, 11], [195, 120, 11], [240, 150, 8], [330, 60, 13]] as const) {
      const a = (b * Math.PI) / 180;
      const r = idle({ from: { x: HOME.x + Math.sin(a) * off, z: HOME.z + Math.cos(a) * off, heading: (b + 90) % 360 }, her });
      if (r.idle >= 8 || !r.beat) bad.push(`from ${b}, she at ${her}, ${off} off: idle ${r.idle.toFixed(1)} s, beat her ${r.beat}`);
    }
    expect(bad).toEqual([]);
  });
});
