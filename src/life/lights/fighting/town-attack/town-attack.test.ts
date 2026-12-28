// The attacks from the sea (Fighting 30): when one comes, that it is told in time, what it may break, how it is closed.
import { describe, expect, test } from 'vitest';
import { hyp } from '@/core/hyp';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { tellHulls } from '@/empire/lights/fighting/hulls';
import { RAID, SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { drawnHullOf, hullGap, type Afloat } from '@/empire/voyage/sailing';
import { boxOfFoe } from '../duel/duel.rules';
import { GUARDS, SIZES, townBySea, type TownRig } from './harness';
import { CHASE, ROB, wallsBetween } from './thieves';
import { colOf } from './town';
import townAttack, { ATTACK, hullAgainst, musterOf, type AttackKind } from './town-attack.rules';

const middle = (guard: keyof typeof GUARDS = 'weak', seed = 1, bag: Record<string, unknown> = { n: 4, siege: 2 }): TownRig => townBySea({ ...SIZES.middle, ...GUARDS[guard].middle }, seed, [], { 'town-attack': bag });
/** Her raids so far, the next due in `s` seconds. */
const due = (t: TownRig, count: number, s = 1): void => {
  t.ctx.s.played = 5000;
  Object.assign(t.ctx.s.raid, { count, nextAt: 5000 + s });
  // (A cog of hers in harbour: with none to fight them only small raids come.)
  if (!t.ctx.s.ships.length) t.ctx.s.ships.push({ id: 50, kind: 'cog', state: 'idle', startedAt: 0, yard: '', route: null });
};

describe('when they come', () => {
  test('never before her first raid; then they do, and a first gun brings none sooner', () => {
    const t = middle('weak', 1, { n: 0 });
    due(t, 0);
    t.run(3);
    expect(t.api.now).toBeNull();
    for (const guard of ['none', 'strong'] as const) {
      const v = middle(guard, 1, { n: 0 });
      due(v, 1, 40);
      v.e.holdRaids('helm', true);
      v.run(38);
      expect(v.api.now).toBeNull();
      v.run(5);
      expect(v.api.now?.kind).toBe('shelling');
      expect(v.e.raiding).toBe(v.api.now!.id);
    }
  });

  test('none in the first 20 minutes after she first sails, nor in a boss fight; the clock stands still while she is idle', () => {
    const t = middle();
    due(t, 0, 30);
    t.ctx.s.sea.sailed = true;
    t.run(2);
    expect(t.e.raidDue!).toBeGreaterThan(RAID.sailing - 5);
    // (A save raided already sailed long ago.)
    const u = middle();
    due(u, 3, 30);
    u.ctx.s.sea.sailed = true;
    u.run(2);
    expect(u.e.raidDue!).toBeLessThan(31);
    // A kraken hit and still up, her ship by it.
    const k = middle();
    due(k, 3, 1);
    k.ctx.claimFoes('kraken', () => [{ id: 'kraken-1', x: 100, z: 100, hits: 30, taken: 2, afloat: true }], () => {});
    const at = (): boolean => (tellHer(k.ctx, { x: 104, z: 100, heading: 0, craft: { kind: 'cog', ship: 1 } }), false);
    k.run(120, at);
    expect(k.api.now).toBeNull();
    k.run(RAID.rest + 5);
    expect(k.api.now).not.toBeNull();
    // Nobody at the game for an hour: as far off as it was, and no nearer than a moment after she is back.
    const i = middle();
    due(i, 3, 600);
    for (let s = 0; s < 3600; s += 0.5) {
      i.ctx.s.played += 0.5;
      i.ctx.raidTick();
    }
    expect(i.e.raidDue!).toBeGreaterThan(600 - RAID.touchedWithin - 5);
  });

  test('at a helm off her harbour one still comes, seen long before it is in reach; never in a fight, over a card, or with the view on another island', () => {
    for (const why of ['fight', 'card', 'scene', 'away']) {
      const t = middle();
      due(t, 3);
      t.e.holdRaids(why, true);
      t.run(20);
      expect(t.api.now, why).toBeNull();
    }
    const t = middle();
    due(t, 3);
    t.e.holdRaids('helm', true);
    t.run(3);
    const a = t.api.now!;
    expect(a.lead).toBeGreaterThanOrEqual(ATTACK.lead.shelling.away);
    t.run(ATTACK.lead.shelling.away - 5);
    expect(a.ships.every((s) => s.mode === 'waits')).toBe(true);
    // Home again: they come in soon.
    const u = middle();
    due(u, 3);
    u.e.holdRaids('helm', true);
    u.run(3);
    u.e.holdRaids('helm', false);
    u.run(ATTACK.lead.shelling.home + ATTACK.watch + 1);
    expect(u.api.now!.ships.every((s) => s.mode !== 'waits')).toBe(true);
  });

  test('with her fleet away none sets out and the clock goes slower; home, she has a rest first and is told once; one on its way turns back, and comes again', () => {
    const t = middle();
    due(t, 3, 600);
    const at = (x: number) => (): boolean => (tellHer(t.ctx, { x, z: 300, heading: 0, craft: { kind: 'cog', ship: 50 } }), false);
    t.run(300, at(150));
    expect(t.e.raidDue!).toBeCloseTo(600 - 300 * RAID.awayPace, -1);
    // Come due out there, it waits.
    t.run(1800, at(150));
    expect([t.api.now, t.e.raidDue]).toEqual([null, 0]);
    t.run(2, at(290));
    expect(t.e.raidDue!).toBeGreaterThan(RAID.rest - 4);
    expect(t.api.rest).toBeCloseTo(RAID.rest, 0);
    t.run(RAID.rest, at(290));
    expect(t.api.now).not.toBeNull();
    const n = t.ctx.s.raid.count, gold = t.ctx.s.gold;
    t.run(60, at(150));
    expect(t.api.now).toBeNull();
    expect([t.api.last!.back, t.ctx.s.gold, t.ctx.s.raid.count]).toEqual([true, gold, n - 1]);
    t.run(RAID.again - 5, at(290));
    expect(t.api.now).toBeNull();
    t.run(10, at(290));
    expect(t.ctx.s.raid.count).toBe(n);
  });

  test('one never home for long is raided all the same, later; her first boat left lying at sea holds none off', () => {
    const t = middle();
    due(t, 3, 20);
    const at = (x: number) => (): boolean => (tellHer(t.ctx, { x, z: 300, heading: 0, craft: { kind: 'first', ship: null } }), t.api.now !== null);
    let trips = 0;
    for (; trips < 9 && !t.api.now; trips++) {
      t.run(600, at(150));
      expect(t.api.now).toBeNull();
      t.run(100, at(290));
    }
    expect(trips).toBeGreaterThan(1);
    expect(trips).toBeLessThan(5);
    const u = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }, 1, [], { 'town-attack': { n: 4, siege: 2 }, gun: { fitted: true } });
    due(u, 3, 20);
    u.ctx.s.ships = [];
    u.run(30, () => (tellHer(u.ctx, { x: 150, z: 300, heading: 0, craft: { kind: 'first', ship: null } }), false));
    u.run(RAID.rest + 60, () => u.api.now !== null);
    expect(u.api.now).not.toBeNull();
  });

  test('with no ship that fights one ship comes: from the sea for her guns to meet, a longship if she has none', () => {
    const t = middle();
    due(t, 8);
    t.ctx.s.ships = [];
    t.e.sky('night', 0.5);
    t.run(3);
    expect(t.api.now!.ships.map((s) => s.kind)).toEqual(['sloop']);
    const u = middle('none'), came: number[] = [];
    due(u, 8);
    u.ctx.s.ships = [];
    u.e.on('raid', (p) => came.push(p.ships));
    u.run(3);
    expect([u.api.now, came]).toEqual([null, [1]]);
  });

  test('by night it is the black sloops; a siege only for a great town, never two near each other; one at a time, minutes apart', () => {
    const t = middle();
    due(t, 3);
    t.e.sky('night', 0.5);
    t.run(3);
    expect(t.api.now?.kind).toBe('night');
    const id = t.e.raiding;
    t.run(ATTACK.most, () => t.api.now === null);
    expect(t.e.raiding).toBeNull();
    expect(id).not.toBeNull();
    const wait = t.e.raidDue!;
    expect(wait).toBeGreaterThan(RAID.every - RAID.spread - 200);
    expect(wait).toBeLessThan(RAID.every + RAID.spread + 1);
    const g = townBySea({ ...SIZES.great, ...GUARDS.fair.great }, 2, [], { 'town-attack': { n: 5, siege: 0 } });
    due(g, 8);
    g.e.holdRaids('helm', true);
    g.run(3);
    expect(g.api.now?.kind).toBe('siege');
    const again = townBySea({ ...SIZES.great, ...GUARDS.fair.great }, 2, [], { 'town-attack': { n: 5, siege: 4 } });
    due(again, 8);
    again.e.holdRaids('helm', true);
    again.run(3);
    expect(again.api.now?.kind).toBe('shelling');
  });

  test('they grow with her town and her fleet', () => {
    const n = (kind: AttackKind, o: Parameters<typeof musterOf>[1]): number => musterOf(kind, o).flat().length;
    for (const kind of ['shelling', 'night', 'siege'] as const) expect(n(kind, { n: 60, guns: 10, fleet: 12, had: 5 })).toBeGreaterThan(n(kind, { n: 10, guns: 1, fleet: 0, had: 5 }));
    expect(n('shelling', { n: 10, guns: 1, fleet: 0, had: 0 })).toBe(1);
    expect(hullAgainst('great', SHIP_WAR.guns.galleon)).toBeGreaterThan(hullAgainst('great', 0));
  });
});

describe('what it does', () => {
  test('never more than its share of her buildings, nor half of what she earns; the raid is closed with what broke and what was taken', () => {
    for (const kind of ['shelling', 'night', 'siege'] as const) {
      const t = middle('weak', 3);
      const ended: { burnt: number; gold: number }[] = [];
      t.e.on('raidEnded', (p) => ended.push(p));
      expect(t.api.come(kind, 5)).toBe(true);
      t.run(ATTACK.most + 30, () => t.api.now === null);
      const a = t.api.last!;
      expect(a.broken.length).toBeLessThanOrEqual(ATTACK.broken.most[kind]);
      expect(ended).toEqual([expect.objectContaining({ burnt: a.broken.length, gold: a.loot?.gold ?? 0 })]);
    }
  });

  test('her ball and her fleet hit them as any foe, a hit one leaves the town be; most of them sunk, the rest go', () => {
    const t = middle('weak', 4);
    t.api.come('shelling', 1);
    t.run(ATTACK.most, () => t.api.now!.ships.some((s) => s.mode === 'fires'));
    const s = t.api.now!.ships.find((q) => q.mode === 'fires')!;
    expect(foesOf(t.ctx).filter((f) => f.owner === 'town-attack').length).toBe(t.api.now!.ships.length);
    // (She is at the helm off her town.)
    const at = (): boolean => (tellHer(t.ctx, { x: 285, z: 330, heading: 0, craft: { kind: 'cog', ship: 1 } }), false);
    t.run(0.3, at);
    strikeFoe(t.ctx, s.id);
    const left = s.shots;
    t.run(ATTACK.turned - 1, at);
    expect(s.shots).toBe(left);
    for (const q of t.api.now!.ships.slice(0, 3)) for (let i = 0; i < q.hits; i++) strikeFoe(t.ctx, q.id);
    t.run(20);
    expect(t.api.last?.over).toBe('beaten');
    expect(t.api.last?.sunk).toBeGreaterThanOrEqual(3);
  });

  test('her moored ships help and do not end it: one hit in a while tells, and the town is still fired on', () => {
    const t = middle('weak', 4);
    t.api.come('shelling', 1);
    t.run(ATTACK.most, () => t.api.now!.ships.some((s) => s.mode === 'fires'));
    const s = t.api.now!.ships.find((q) => q.mode === 'fires')!, taken = s.taken;
    for (let i = 0; i < 5; i++) strikeFoe(t.ctx, s.id);
    expect(s.taken).toBe(taken + 1);
    expect(s.turned).toBe(0);
    t.run(ATTACK.moored + 0.2);
    const was = s.taken;
    strikeFoe(t.ctx, s.id);
    expect(s.taken).toBe(was + 1);
  });

  test('there is always a place for her to come home to, clear of them', () => {
    for (const kind of ['shelling', 'night', 'siege'] as const) {
      const t = middle('weak', 6);
      t.api.come(kind, 1);
      for (let k = 0; k < 12 && t.api.now; k++) {
        const h = t.api.haven;
        expect(h, `${kind} at ${k * 5} s`).not.toBeNull();
        for (const s of t.api.now.ships) if (s.mode !== 'sunk') expect(hyp(s.x - h!.x, s.z - h!.z)).toBeGreaterThan(3);
        t.run(5);
      }
      expect(t.api.now ? true : t.api.haven).toBe(t.api.now ? true : null);
    }
  });

  test('a wall takes the balls meant for what is behind it', () => {
    const bare = townBySea({ ...SIZES.middle }, 5), walled = townBySea({ ...SIZES.middle, wall: true }, 5);
    for (const t of [bare, walled]) {
      t.api.come('shelling', 1);
      t.run(ATTACK.most, () => t.api.now === null);
    }
    expect(walled.api.last!.spared).toBeGreaterThan(5);
    expect(walled.api.last!.broken.length).toBeLessThan(bare.api.last!.broken.length);
  });

  test('its ships stay on the water and never lie in each other', () => {
    const t = middle('weak', 6);
    t.api.come('siege', 1);
    t.run(200, () => {
      const up = t.api.now?.ships.filter((s) => s.mode !== 'sunk') ?? [];
      for (const s of up) expect(s.x).toBeLessThan(300);
      for (const p of up) for (const q of up) if (p !== q && p.mode === 'fires' && q.mode === 'fires') expect(hyp(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.5);
      return t.api.now === null;
    });
  });
});

describe('her gold', () => {
  const robbed = (seed = 1, kind: AttackKind = 'shelling', gold = 4000): TownRig => {
    const t = middle('none', seed);
    t.ctx.s.gold = gold;
    expect(t.api.come(kind, 1, { rob: ROB.after[kind] })).toBe(true);
    t.run(ATTACK.most, () => !t.api.now || !!t.api.now.loot);
    return t;
  };

  test('a boat goes ashore for it: a share gone as the chest is aboard, the raid closed with the sum, that ship runs and the rest turn away', () => {
    const t = middle('none');
    t.ctx.s.gold = 4000;
    const ended: { gold: number }[] = [];
    t.e.on('raidEnded', (p) => ended.push(p));
    t.api.come('shelling', 1, { rob: 5 });
    const phases = new Set<string>();
    t.run(ATTACK.most, () => (t.api.now?.boat && phases.add(t.api.now.boat.phase), !!t.api.now?.loot));
    expect([...phases]).toEqual(['out', 'ashore', 'back', 'gone']);
    expect(t.api.now!.loot!.gold).toBe(1000);
    expect(t.ctx.s.gold).toBe(3000);
    expect(ended).toEqual([expect.objectContaining({ gold: 1000 })]);
    expect(t.e.raiding).toBeNull();
    expect(t.api.now!.ships.filter((s) => s.mode === 'runs')).toHaveLength(1);
    expect(t.api.now!.ships.every((s) => s.mode === 'runs' || s.mode === 'leaves' || s.mode === 'sunk')).toBe(true);
  });

  test('sunk, all of it is hers again; left alone it gets away after a minute and a half at least, slower than a cog', () => {
    const t = robbed(), id = t.api.now!.loot!.ship!, was = { ...t.api.now!.ships.find((s) => s.id === id)! };
    t.run(20);
    const s = t.api.now!.ships.find((q) => q.id === id)!;
    expect(hyp(s.x - was.x, s.z - was.z) / 20).toBeLessThan(2.2 * 0.8);
    expect(hyp(s.x - was.x, s.z - was.z)).toBeGreaterThan(15);
    for (let i = 0; i < s.hits + 1; i++) {
      strikeFoe(t.ctx, id);
      t.run(ATTACK.moored + 0.1);
    }
    expect(t.ctx.s.gold).toBeGreaterThanOrEqual(4000);
    t.run(CHASE.after + 1);
    expect(t.api.last!.loot!.end).toBe('won');
    expect(t.api.now).toBeNull();
    const u = robbed(2), gold = u.ctx.s.gold;
    const s0 = u.run(400, () => !!u.api.now?.loot?.end);
    expect(s0).toBeGreaterThanOrEqual(90);
    expect(s0).toBeLessThanOrEqual(CHASE.most + 1);
    u.run(CHASE.after + 1);
    expect(u.api.last!.over).toBe('over');
    expect(u.ctx.s.gold).toBe(gold);
  });

  test('its ship sunk with the boat ashore, nothing is taken; her Walls hold them up', () => {
    const t = middle('none');
    t.ctx.s.gold = 4000;
    t.api.come('shelling', 1, { rob: 3 });
    t.run(ATTACK.most, () => t.api.now?.boat?.phase === 'ashore');
    const id = t.api.now!.boat!.ship, s = t.api.now!.ships.find((q) => q.id === id)!;
    tellHer(t.ctx, { x: 285, z: 330, heading: 0, craft: { kind: 'cog', ship: 1 } });
    t.run(0.1);
    while (s.mode !== 'sunk') strikeFoe(t.ctx, id);
    expect(t.api.now!.boat!.phase).toBe('gone');
    expect(t.ctx.s.gold).toBeGreaterThanOrEqual(4000);
    // (A Wall in their way counts; one they can go round does not.)
    const wall = new Map([[colOf(10, 5), 1]]);
    expect([wallsBetween(wall, { x: 8, z: 5.5 }, { x: 14, z: 5.5 }), wallsBetween(wall, { x: 8, z: 9.5 }, { x: 14, z: 9.5 })]).toEqual([1, 0]);
  });

  test('a landing that got off with gold runs the same way; sunk on the beach it is hers at once; a first raid is gentle and has no chase', () => {
    const t = middle('none');
    t.ctx.s.gold = 4000;
    t.ctx.raidBegun(9);
    expect(t.e.raidOver(9, { repelled: false, burnt: 1, stolen: true })?.stolen).toBe(1000);
    expect(t.api.now?.kind).toBe('chase');
    t.run(5);
    t.api.putOff({ x: 290, z: 300, heading: 270 });
    expect(t.api.now!.ships[0]).toMatchObject({ kind: 'longship', mode: 'runs' });
    const u = middle('none');
    u.ctx.s.gold = 4000;
    u.ctx.raidBegun(9);
    u.e.raidOver(9, { repelled: false, burnt: 0, stolen: true });
    u.api.sunkAshore();
    expect(u.ctx.s.gold).toBe(4000);
    // (Never told where it is: it is put on the water by itself.)
    const v = middle('none');
    v.ctx.raidBegun(9);
    v.e.raidOver(9, { repelled: false, burnt: 0, stolen: true });
    v.run(CHASE.putOff + 1);
    expect(v.api.now!.ships).toHaveLength(1);
    const w = middle('none');
    w.ctx.s.gold = 4000;
    w.ctx.s.raid.under = { id: 1, startedAt: 0, first: true };
    w.e.raidOver(1, { repelled: false, burnt: 1, stolen: true });
    expect(w.ctx.s.gold).toBe(4000 - RAID.firstStealMax);
    expect(w.api.now).toBeNull();
  });

  test('a save made in a chase goes on with it, and loses nothing', () => {
    const t = robbed();
    t.run(30);
    const at = t.api.now!.loot!;
    const snap = JSON.parse(JSON.stringify(t.e.snapshot())) as { content: Record<string, unknown> };
    const u = townBySea({ ...SIZES.middle }, 1, [], snap.content);
    u.ctx.s.gold = 3000;
    u.run(2);
    const l = u.api.now!.loot!;
    expect(l.gold).toBe(at.gold);
    expect(hyp(l.x - at.x, l.z - at.z)).toBeLessThan(8);
    expect(l.t).toBeGreaterThan(29);
    // No town, no sea to put it on: her gold is given back.
    const v = townBySea({ ...SIZES.middle }, 1, [], snap.content);
    v.ctx.s.gold = 3000;
    v.ctx.homeTownsAt = [];
    v.run(65);
    expect(v.ctx.s.gold).toBe(4000);
  });

  test('there is a place for her to come home to in a chase: near them, on her town’s side', () => {
    const t = robbed();
    t.run(40);
    const h = t.api.haven!, l = t.api.now!.loot!;
    expect(hyp(h.x - l.x, h.z - l.z)).toBeLessThan(CHASE.haven + 8);
    expect(hyp(h.x - l.x, h.z - l.z)).toBeGreaterThan(9);
  });

  test('how safe it is: by what stands', () => {
    const is = (g: keyof typeof GUARDS): string => {
      const t = middle(g);
      t.ctx.s.raid.count = 2;
      return t.api.safety()!.is;
    };
    expect([is('none'), is('strong')]).toEqual(['none', 'good']);
    expect(['fair', 'good']).toContain(is('fair'));
    expect(middle('fair').api.safety()).toBeNull();
  });
});

describe('fair', () => {
  test('her first mend after one is free when she can pay for none; the next has its price', () => {
    const t = middle('weak', 3);
    t.api.come('shelling', 1);
    t.run(ATTACK.most, () => t.api.now === null);
    t.ctx.s.gold = 0;
    t.ctx.blocksLeft = () => 0;
    expect(t.e.mendPrice(12)).toEqual({ blocks: 0, gold: 0 });
    expect(t.e.payMend(12, 'blocks')).toBe(true);
    expect(t.e.mendPrice(12).gold).toBeGreaterThan(0);
    expect(t.e.payMend(12, 'blocks')).toBe(false);
    // One who can pay, pays.
    const u = middle('weak', 3);
    u.api.come('shelling', 1);
    u.run(ATTACK.most, () => u.api.now === null);
    expect(u.e.mendPrice(12).gold).toBeGreaterThan(0);
  });

  test('a save made in one is closed with nothing lost, and old saves load', () => {
    const t = middle('weak', 3);
    t.api.come('siege', 5);
    t.run(20);
    const snap = JSON.parse(JSON.stringify(t.e.snapshot())) as Record<string, unknown>;
    const u = townBySea({ ...SIZES.middle }, 3, [], snap.content as Record<string, unknown>);
    u.ctx.s.raid.under = (snap.raid as { under: never }).under;
    u.run(1);
    expect(u.e.raiding).toBeNull();
    expect(u.api.now).toBeNull();
    expect(u.e.raidDue).toBeGreaterThan(RAID.afterCalledOff - 5);
    for (const bad of [undefined, null, 3, 'x', { n: 'a', siege: null, armed: 'b', next: 'boo', loot: 'gone' }]) expect(townAttack.read(bad)).toEqual({ n: 0, siege: -99, next: null, loot: null });
  });
});

test('no ship of theirs sails through another: past ships of hers lying off and a trader crossing, and through no mate', { timeout: 60_000 }, () => {
  const [long, beam] = drawnHullOf('cog');
  for (const kind of ['shelling', 'night', 'siege'] as const) {
    const t = middle('weak', 2);
    const at = (what: string, x: number, z: number, heading: number): Afloat => ({ what, x, z, heading, long, beam });
    const hulls = [at('ship:1', 284, 296, 0), at('ship:2', 280, 304, 90), at('ship:3', 274, 299, 40), at('trader', 268, 270, 180)];
    tellHulls(t.ctx, () => hulls);
    expect(t.api.come(kind, 1)).toBe(true);
    let deepest = 0, where = '';
    for (let i = 0; i < 1500 && t.api.now; i++) {
      const foes = foesOf(t.ctx).filter((f) => f.afloat).map((f) => ({ what: f.id, ...boxOfFoe(f) }));
      const trader = hulls[3]!;
      if (trader.z < 330 && foes.every((f) => hullGap({ ...trader, z: trader.z + 0.11 }, f) > 0.3)) trader.z += 0.11;
      t.run(0.1);
      const now = foesOf(t.ctx).filter((f) => f.afloat).map((f) => ({ what: f.id, ...boxOfFoe(f) }));
      now.forEach((f, k) => {
        for (const h of [...now.slice(k + 1), ...hulls]) {
          const g = hullGap(f, h);
          if (-g > deepest) [deepest, where] = [-g, `${kind}: ${f.what} in ${h.what} at ${(i / 10).toFixed(1)} s`];
        }
      });
    }
    expect(deepest, where).toBeLessThan(0.001);
  }
});

test('(Home 41) her first raid is told some minutes before it, and never comes sooner than that', () => {
  const t = townBySea({ ...SIZES.middle, ...GUARDS.weak.middle }), s = t.ctx.s;
  s.raid.count = 0;
  s.raid.nextAt = s.played + 40;
  t.run(2, () => t.api.sails !== null);
  expect(t.api.sails!.left).toBeGreaterThan(170);
  expect(s.raid.nextAt! - s.played).toBeGreaterThan(170);
});
