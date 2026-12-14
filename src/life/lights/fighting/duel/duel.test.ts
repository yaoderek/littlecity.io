// One ship against one ship (order 05a): an armed foe's ring round her ship, its shots, her hull, crippled and
// mended, the grapnels' two ways out, breaking off, a hunter that never crosses land, and saves mid-fight.
import { beforeAll, describe, expect, test } from 'vitest';
import { Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { claimShips, strikeFoe, type FoeArms, type FoeClaim, type FoeHome, type FoeMoves } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Lying } from '@/empire/lights/fighting/pier';
import type { Ctx } from '@/empire/lights/shared/context';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import { addLines } from '@/i18n';
import gunLines from '@/life/lights/sea/acts/gun.lines';
import gun from '@/life/lights/sea/acts/gun.rules';
import gunAct from '@/life/lights/sea/acts/gun.act';
import takeAct from '@/life/lights/sea/acts/take.act';
import type { ActWorld } from '@/life/lights/sea/acts';
import lines from './duel.lines';
import duel, { boxOfFoe, boxOfShip, DUEL, hullGap } from './duel.rules';
import { drawnHullOf as hullOf, HULL, turnFrom } from '@/empire/voyage/sailing';

addLines(lines.byLang);
addLines(gunLines.byLang);

const SEA = 200;
const HOME = { x: 100.5, z: 100.5 };
/** Her own berth, as the game lays it (seed 7's world): asked, never held here, for Sea moves it. */
let berth = { x: NaN, z: NaN };
/** She lies at her berth, or `off` columns east of it; `o`: at the helm, under way. */
const lies = (off = 0, o: Partial<Lying> = {}): Lying => ({ x: berth.x + off, z: berth.z, helm: false, berth, ...o });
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
    berth = homePier(new Stage(7), 7);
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
      if (!beaten && s.d.hull().crippled) beaten = t;
    });
    expect(beaten).toBeGreaterThan(0);
    expect(beaten).toBeLessThan(25);
    expect(s.d.hull()).toEqual({ hits: 4, of: 4, crippled: true });
    expect(s.d.told.map((x) => x.what)).toContain('crippled');
    expect(lines.line('duel.crippled')).toBe('No sail, no gun: home to be mended.');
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
    expect(lines.line('duel.grapnels')).toBe('Grapnels! Turn away.');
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
    b.run(1);
    expect(b.foe.taken).toBe(1);
    expect(b.d.grapnels).toBeNull();
    expect(b.d.told.map((x) => x.what)).toEqual(['grapnels', 'cut']);
    b.run(9.8);
    expect(b.d.grapnels).toBeNull();
    b.run(0.3);
    expect(b.d.grapnels).not.toBeNull();
    // Still alongside at 6 s: boarded, crippled, a tenth of her gold gone (50 at most), as a raid's theft.
    const c = sea(mark({ at: near, armed: quiet, boards: true }), { gold: 300 });
    c.run(5.9);
    expect(c.d.hull().hits).toBe(0);
    c.run(0.3);
    expect(c.d.hull().crippled).toBe(true);
    expect(c.snap().gold).toBe(270);
    expect(c.d.told.find((x) => x.what === 'boarded')).toMatchObject({ n: 30 });
    expect(lines.line('duel.boarded', { n: 30 })).toBe('They are aboard: 30 gold gone.');
    const rich = sea(mark({ at: near, armed: quiet, boards: true }), { gold: 2000 });
    rich.run(6.2);
    expect(rich.snap().gold).toBe(1950);
  });

  test('crippled: no gun, a third of her pace, her kit, gold and blocks kept; the foe turns away and fires no more', () => {
    const s = sea(mark({ at: { x: HOME.x + 7, z: HOME.z, heading: 0 }, moves: 'hunt', speed: 2, home: { x: HOME.x, z: HOME.z, r: 40 } }));
    const before = { kit: { ...s.e.kit }, ...s.snap() };
    const fight = s.tally(40);
    expect(s.d.hull().crippled).toBe(true);
    expect(s.e.kit).toEqual(before.kit);
    expect(s.snap().gold).toBe(before.gold);
    expect(s.snap().blocksIn).toBe(before.blocksIn);
    expect(s.snap().lost.blocks).toBe(before.lost.blocks);
    expect(s.g.guns()).toBe(0);
    expect(s.d.craftPace({ kind: 'first', ship: null })).toBeCloseTo(1 / 3, 9);
    expect(s.ctx().craftPace!({ kind: 'first', ship: null })).toBeCloseTo(1 / 3, 9);
    expect(s.d.craftPace({ kind: 'cog', ship: 2 })).toBe(1);
    s.run(30);
    expect(s.d.balls).toEqual([]);
    expect(s.d.falls.filter((f) => f.at > s.now() - 29)).toEqual([]);
    expect(fight.hit).toBeGreaterThanOrEqual(4);
    expect(Math.hypot(s.foe.x - HOME.x, s.foe.z - HOME.z)).toBeGreaterThan(19);
    expect(s.d.ring('mark-1')).toBeNull();
  });

  test('mended tied up at her own pier (the helm left, still, within a hull of her berth, never 4 columns off it): 2 blocks crippled (a galleon 6), free short of it; never at the helm', () => {
    const s = sea(mark({ at: BEAM }), { blocks: 30 });
    s.run(25);
    expect(s.d.hull().crippled).toBe(true);
    expect(s.g.state('mark-1')).toBe('none');
    const w = { empire: s.e, voyage: { boat: { ...s.her, speed: 0, throttle: 0 } } } as unknown as ActWorld;
    expect(gunAct.word(w, { id: 'mark-1', x: 0, z: 0, reach: 12 })).toBe('No gun');
    expect(s.d.mendPrice()).toBe(2);
    expect(lines.line('duel.mend', { n: 2 })).toBe('Mend her · 2 blocks');
    expect(s.d.unmended(undefined, lies())).toBe('helm');
    expect(s.d.mendHull(undefined, lies())).toBe(false);
    s.run(1, false);
    const lost = s.snap().lost.blocks;
    // Only at her own pier: never 4 columns off it, under way, or where nobody said.
    for (const l of [lies(4), lies(0, { moving: true }), lies(1.1, { moving: true }), undefined]) {
      expect(s.d.unmended(undefined, l)).toBe('away');
      expect(s.d.mendHull(undefined, l)).toBe(false);
    }
    expect(s.d.unmended(undefined, lies(0, { helm: true }))).toBe('helm');
    expect(s.snap().lost.blocks).toBe(lost);
    // (05g) Left still against the pier's corner, short of her berth (the game left her 1.1 off it after a lost
    // fight): she lies at her pier.
    for (const l of [lies(1.1), lies(-2.9), { ...lies(), z: berth.z + 1.5 }]) expect(s.d.unmended(undefined, l)).toBeNull();
    expect(s.d.unmended(undefined, lies())).toBeNull();
    expect(s.d.mendHull(undefined, lies())).toBe(true);
    expect(s.snap().lost.blocks).toBe(lost + 2);
    expect(s.d.hull()).toEqual({ hits: 0, of: 4, crippled: false });
    s.run(0.1);
    expect(s.g.state('mark-1')).not.toBe('none');
    expect(s.d.unmended(undefined, lies())).toBe('whole');
    expect(s.d.mendHull(undefined, lies())).toBe(false);
    // Short of the last hit: free.
    s.d.wounded({ kind: 'first', ship: null }, 2);
    s.run(1, false);
    expect(s.d.mendPrice()).toBe(0);
    expect(s.d.mendHull(undefined, lies(4))).toBe(false);
    expect(s.d.mendHull(undefined, lies())).toBe(true);
    expect(s.snap().lost.blocks).toBe(lost + 2);
    // A galleon takes 10 and costs 6; with too few blocks, not mended.
    const galleon = { kind: 'galleon', ship: 4 };
    s.d.wounded(galleon, 9);
    expect(s.d.hull(galleon)).toEqual({ hits: 9, of: 10, crippled: false });
    s.d.wounded(galleon, 5);
    expect(s.d.hull(galleon).crippled).toBe(true);
    expect(s.d.mendPrice(galleon)).toBe(6);
    const poor = sea(mark({ at: BEAM }), { blocks: 0 });
    poor.d.wounded({ kind: 'first', ship: null }, 4);
    poor.run(1, false);
    expect(poor.d.unmended(undefined, lies())).toBe('blocks');
    expect(poor.d.mendHull(undefined, lies())).toBe(false);
  });

  test('breaking off: 20 columns apart, or her outside its home water, the fight is over; its hits are kept 300 s of play, then it is whole', () => {
    const s = sea(mark({ at: BEAM, moves: 'hunt', speed: 2, home: { x: BEAM.x, z: BEAM.z, r: 30 } }));
    strikeFoe(s.ctx(), 'mark-1');
    strikeFoe(s.ctx(), 'mark-1');
    expect(s.foe.taken).toBe(2);
    s.her.x = BEAM.x - 21;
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
    expect(lines.line('duel.strikes')).toBe('She strikes her flag.');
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

  test('crippled, she cannot take a prize', () => {
    const s = sea(mark({ at: BEAM }));
    s.run(25);
    expect(s.d.hull().crippled).toBe(true);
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
    expect(duel.read(undefined)).toEqual({ hits: {}, broke: {}, grapnels: null, shots: 0 });
    for (const bag of [null, 'duel', 7, [], { hits: { first: 'x', cog: -1 }, grapnels: { foe: 3 } }]) {
      expect(duel.read(bag)).toEqual({ hits: {}, broke: {}, grapnels: null, shots: 0 });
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
    // Crippled, she is seen no more: the foe holds its water and fires no more.
    s.run(30, false);
    expect(s.d.hull({ kind: 'cog', ship: 5 }).crippled).toBe(true);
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
