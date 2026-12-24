// The attacks from the sea (Fighting 30): when one comes, that it is told in time, what it may break, how it is closed.
import { describe, expect, test } from 'vitest';
import { hyp } from '@/core/hyp';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { tellHulls } from '@/empire/lights/fighting/hulls';
import { RAID, SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { drawnHullOf, hullGap, type Afloat } from '@/empire/voyage/sailing';
import { boxOfFoe } from '../duel/duel.rules';
import { GUARDS, SIZES, townBySea, type TownRig } from './harness';
import townAttack, { ATTACK, hullAgainst, musterOf, type AttackKind } from './town-attack.rules';

const middle = (guard: keyof typeof GUARDS = 'weak', seed = 1, bag: Record<string, unknown> = { n: 4, siege: 2, armed: 0 }): TownRig => townBySea({ ...SIZES.middle, ...GUARDS[guard].middle }, seed, [], { 'town-attack': bag });
/** Her raids so far, the next due in `s` seconds. */
const due = (t: TownRig, count: number, s = 1): void => {
  t.ctx.s.played = 5000;
  Object.assign(t.ctx.s.raid, { count, nextAt: 5000 + s });
};

describe('when they come', () => {
  test('never before her first raid, nor soon after her first gun; then they do', () => {
    const t = middle('weak', 1, { n: 0, armed: null });
    due(t, 0);
    t.run(3);
    expect(t.api.now).toBeNull();
    // Her first raid behind her, her Cannon just seen: not yet.
    const u = middle('weak', 1, { n: 0, armed: 4900 });
    due(u, 1);
    u.e.holdRaids('helm', true);
    u.run(3);
    expect(u.api.now).toBeNull();
    const v = middle('weak', 1, { n: 0, armed: 5000 - ATTACK.armedFor - 1 });
    due(v, 1);
    v.e.holdRaids('helm', true);
    v.run(3);
    expect(v.api.now?.kind).toBe('shelling');
    expect(v.e.raiding).toBe(v.api.now!.id);
  });

  test('at sea an attack still comes, seen long before it is in reach; never in a fight, over a card, or left alone', () => {
    for (const why of ['fight', 'card', 'scene']) {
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
    expect(wait).toBeGreaterThan(ATTACK.every[0] - 5);
    expect(wait).toBeLessThan(RAID.every);
    const g = townBySea({ ...SIZES.great, ...GUARDS.fair.great }, 2, [], { 'town-attack': { n: 5, armed: 0, siege: 0 } });
    due(g, 8);
    g.e.holdRaids('helm', true);
    g.run(3);
    expect(g.api.now?.kind).toBe('siege');
    const again = townBySea({ ...SIZES.great, ...GUARDS.fair.great }, 2, [], { 'town-attack': { n: 5, armed: 0, siege: 4 } });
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
  test('never more than its share of her buildings, nor half of what she earns; nothing taken; the raid is closed with what broke', () => {
    for (const kind of ['shelling', 'night', 'siege'] as const) {
      const t = middle('weak', 3), gold = t.ctx.s.gold;
      const ended: { burnt: number; gold: number }[] = [];
      t.e.on('raidEnded', (p) => ended.push(p));
      expect(t.api.come(kind, 5)).toBe(true);
      t.run(ATTACK.most + 30, () => t.api.now === null);
      const a = t.api.last!;
      expect(a.broken.length).toBeGreaterThan(0);
      expect(a.broken.length).toBeLessThanOrEqual(ATTACK.broken.most[kind]);
      expect(ended).toEqual([expect.objectContaining({ burnt: a.broken.length, gold: 0 })]);
      expect(t.ctx.s.gold).toBeGreaterThanOrEqual(gold);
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
    for (const bad of [undefined, null, 3, 'x', { n: 'a', siege: null, armed: 'b', next: 'boo' }]) expect(townAttack.read(bad)).toEqual({ n: 0, siege: -99, armed: null, next: null });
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
