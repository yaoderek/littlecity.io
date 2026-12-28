// The Red Sails' raiders (Fighting 16), through createEmpire as the game runs it (the fleet's test sea, ../../fleet/fleet.sea.ts):
// two brigs, armed foes the duel fires for and the pair moves itself, faster than her early ships and weaker than the
// Grey Court's; a pair sees her, closes and takes its stations off her quarters; hurt, a brig runs, patches and comes
// back; hurt more, it loses its mainmast, limps to its cove, mends and rejoins; damage is saved; both sunk, the pair is
// beaten (wreckage, its prize chest, the canvas taught once, the mission done); a lookout's call; a broken bag never
// throws; the chart's pairs are laid on the Empire's chart only, the near lanes' once she has a shipyard; its scenes
// open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { foesOf, strikeFoe, tellHer } from '@/empire/lights/fighting/foes';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';
import duel from '../../duel/duel.rules';
import { fleetSea } from '../../fleet/fleet.sea';
import wreckage from '../../wreckage/wreckage.rules';
import { NAVY } from '../grey-navy/grey-navy.rules';
import pairs, { BRIG, callPair, isRedPair, mastLost, PAIRS } from './red-pair.rules';
import { barOf } from './red-pair.show';
import pairScene from './red-pair.scene';
import loneScene from './red-pair-lone.scene';
import { FULL } from '../../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

const DT = 0.2;
const FIRST = { kind: 'first' as const, ship: null };

/** A sea with a pair east of her, its cove far to the north-east. */
function sea(o: { ships?: { id: number; kind: string }[]; saved?: Record<string, unknown>; taken?: number[] } = {}) {
  const w = fleetSea({ ships: o.ships ?? [], seed: 3, more: [pairs, wreckage], dt: DT, saved: { content: { gun: { fitted: true } }, ...o.saved } });
  const rp = contentOf(w.e, pairs)!;
  rp.lay('p', {
    route: [{ x: 140.5, z: 100.5 }, { x: 170.5, z: 100.5 }],
    cove: { x: 185.5, z: 20.5 },
    water: { x: 120, z: 100, r: 75 },
    brigs: [
      { x: 140.5, z: 100.5, heading: 90, taken: o.taken?.[0] },
      { x: 146.5, z: 94.5, heading: 90, taken: o.taken?.[1] },
    ],
  });
  const her = { x: 60.5, z: 100.5, heading: 270, craft: FIRST };
  const ctx = w.ctx();
  const run = (s: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(s / DT); i++) {
      each?.();
      tellHer(ctx, her);
      w.run(DT);
    }
  };
  return { w, rp, her, ctx, run, d: contentOf(w.e, duel)! };
}

const strike = (ctx: Parameters<typeof strikeFoe>[0], id: string, k: number): void => {
  for (let i = 0; i < k; i++) strikeFoe(ctx, `red-pair-${id}`);
};

describe('the Red Sails’ raiders', () => {
  test('two brigs, armed foes it moves itself: faster than her early ships, weaker than a Grey Court frigate, sized as drawn', () => {
    const s = sea();
    const foes = foesOf(s.ctx).filter((f) => isRedPair(f.id));
    expect(foes.map((f) => f.id).sort()).toEqual(['red-pair-p-0', 'red-pair-p-1']);
    // (The health bar knows them by the same names: her target and her last hit pick the right ship.)
    expect(barOf(s.rp.inSight(140, 100))!.ships!.map((x) => x.id).sort()).toEqual(foes.map((f) => f.id).sort());
    for (const f of foes) {
      expect(f.moves).toBe('drift');
      expect(f.armed!.volley).toBeGreaterThanOrEqual(2);
      expect(f.hits).toBeLessThan(NAVY.kinds.frigate.hits);
      expect(f.armed!.volley!).toBeLessThan(NAVY.kinds.frigate.arms.volley);
      expect(f.long! > 4 && f.beam! > 1).toBe(true);
    }
    for (const k of ['first', 'cog', 'galleon', 'frigate'] as const) expect(BRIG.speed).toBeGreaterThan(CRAFT[k].top);
    expect(BRIG.speed).toBeGreaterThan(NAVY.kinds.frigate.speed);
  });

  test('it sees her, closes and rakes her stern: its stations lie off her quarters, abaft her beam, its broadside falls on her', () => {
    const s = sea();
    s.run(1);
    expect(s.rp.pairs.p!.fight).toBe(false);
    // She sails in east until it sees her, then on north, steadily.
    s.run(30, () => {
      if (!s.rp.pairs.p!.fight) s.her.x += 2.6 * DT;
    });
    expect(s.rp.pairs.p!.fight).toBe(true);
    expect(s.rp.mission()?.pair).toBe('p');
    s.her.heading = 0;
    const offs: number[] = [];
    const falls = new Set<object>();
    s.run(30, () => {
      for (const f of s.d.falls) falls.add(f);
      const [fx, fz] = directionOf(s.her.heading);
      s.her.x += fx * 1.6 * DT;
      s.her.z += fz * 1.6 * DT;
      for (const b of s.rp.brigs()) offs.push(Math.abs(turnFrom(s.her.heading, headingOf(b.x - s.her.x, b.z - s.her.z))));
    });
    // The last ten seconds: both abaft her beam, near her stern.
    const late = offs.slice(-100);
    expect(late.filter((o) => o > 100).length / late.length).toBeGreaterThan(0.7);
    const byFoe = new Map<string, number>();
    for (const f of falls as Set<{ foe: string }>) byFoe.set(f.foe, (byFoe.get(f.foe) ?? 0) + 1);
    expect(Math.max(0, ...byFoe.values())).toBeGreaterThanOrEqual(BRIG.arms.volley);
  }, 60_000);

  test('hurt, a brig runs from her, patches its hull as it goes, and comes back', () => {
    const s = sea();
    s.her.x = 116.5;
    s.run(1);
    expect(s.rp.pairs.p!.fight).toBe(true);
    strike(s.ctx, 'p-0', Math.ceil(BRIG.hits * (1 - PAIRS.run)));
    s.run(0.4);
    const b = s.rp.brig('p-0')!;
    expect(b.mode).toBe('run');
    expect(s.rp.told.some((t) => t.what === 'runs' && t.brig === 'p-0')).toBe(true);
    const taken = b.taken, far0 = Math.hypot(b.x - s.her.x, b.z - s.her.z);
    s.run(8);
    expect(Math.hypot(s.rp.brig('p-0')!.x - s.her.x, s.rp.brig('p-0')!.z - s.her.z)).toBeGreaterThan(far0 + 8);
    s.run(PAIRS.runFor);
    expect(s.rp.brig('p-0')!.mode).toBe('hunt');
    expect(s.rp.brig('p-0')!.taken).toBe(taken - PAIRS.patch);
  }, 60_000);

  test('hurt more, it loses its mainmast, limps to its cove, mends there and sails back to its mate; damage is saved', () => {
    const s = sea({ taken: [Math.ceil(BRIG.hits * (1 - PAIRS.home)) - 1, 0] });
    expect(mastLost(s.rp.brig('p-0')!.taken)).toBe(false);
    strike(s.ctx, 'p-0', 1);
    s.run(0.4);
    const b = s.rp.brig('p-0')!;
    expect(b.mast).toBe(true);
    expect(b.mode).toBe('home');
    const snap = JSON.parse(JSON.stringify(s.w.e.snapshot())) as Record<string, unknown>;
    const again = fleetSea({ ships: [], seed: 3, more: [pairs], saved: snap });
    expect(contentOf(again.e, pairs)!.brig('p-0')!.taken).toBe(b.taken);
    s.her.x = 2;
    s.run(120);
    expect(['mend', 'rejoin', 'hunt']).toContain(s.rp.brig('p-0')!.mode);
    s.run(PAIRS.mend * BRIG.hits + 90);
    expect(s.rp.brig('p-0')!.taken).toBe(0);
    expect(s.rp.brig('p-0')!.mode).toBe('hunt');
  }, 60_000);

  test('both sunk, the pair is beaten: wreckage, its prize chest, the canvas taught once, the mission done', () => {
    const s = sea({ ships: [{ id: 1, kind: 'cog' }] });
    s.w.f.lay(1, 112.5, 100.5, 270);
    s.her.x = 116.5;
    s.run(0.6);
    expect(s.rp.mission()).toMatchObject({ pair: 'p', afloat: 2, of: 2 });
    const before = contentOf(s.w.e, wreckage)!.afloat.length;
    strike(s.ctx, 'p-0', BRIG.hits);
    s.run(0.2);
    expect(s.rp.brig('p-0')!.sunk).toBe(true);
    expect(foesOf(s.ctx).some((f) => f.id === 'red-pair-p-0')).toBe(false);
    expect(contentOf(s.w.e, wreckage)!.afloat.length - before).toBe(BRIG.wreck.pieces);
    expect(s.rp.mission()).toMatchObject({ afloat: 1, of: 2 });
    expect(s.rp.told.some((t) => t.what === 'canvas')).toBe(false);
    strike(s.ctx, 'p-1', BRIG.hits);
    s.run(0.2);
    expect(contentOf(s.w.e, wreckage)!.afloat.length - before).toBe(BRIG.wreck.pieces * 2 + 1);
    expect(s.rp.told.some((t) => t.what === 'beaten')).toBe(true);
    expect(s.rp.told.find((t) => t.what === 'canvas')?.n).toBeGreaterThanOrEqual(1);
    const up = (s.w.e.snapshot() as { sea?: { up?: Record<string, { sails: number }> } }).sea?.up ?? {};
    expect(Object.values(up).some((l) => l.sails >= PAIRS.canvas)).toBe(true);
    expect(s.rp.mission()).toBeNull();
    expect(s.rp.pairs.p!.beaten).not.toBeNull();
  });

  test('a lookout calls the nearest pair free to come: it sails there off its route; one too far is not called', () => {
    const s = sea();
    expect(callPair(s.ctx, 120.5, 40.5)).toBe(true);
    expect(s.rp.pairs.p!.called).toMatchObject({ x: 120.5, z: 40.5 });
    s.her.x = 2;
    const was = s.rp.brig('p-0')!;
    s.run(8);
    const now = s.rp.brig('p-0')!;
    expect(Math.hypot(now.x - 120.5, now.z - 40.5)).toBeLessThan(Math.hypot(was.x - 120.5, was.z - 40.5) - 8);
    const t = sea();
    expect(callPair(t.ctx, 140 + PAIRS.callReach + 20, 100)).toBe(false);
  });

  test('a broken bag reads as nothing; the chart’s pairs are laid on the Empire’s chart only, the near lanes’ once she has a yard', () => {
    for (const junk of [null, 3, 'x', { pairs: 5, brigs: { a: { pair: 9 } } }, { pairs: { p: { route: [] } } }]) {
      const w = fleetSea({ ships: [], more: [pairs], saved: { content: { 'red-pair': junk } } });
      const rp = contentOf(w.e, pairs)!;
      expect(rp.brigs()).toEqual([]);
      w.run(1);
      expect(rp.laid).toEqual([]);
    }
    // A sea as wide as the chart: the chart's pairs but the near lanes' (no shipyard here).
    const w = fleetSea({ ships: [], more: [pairs] });
    w.e.setWater((x, z) => x >= 0 && z >= 0 && x < 1024 && z < 1024);
    w.run(0.5);
    const rp = contentOf(w.e, pairs)!;
    expect([...rp.laid].sort()).toEqual(PAIRS.pairs.filter((p) => !p.yard).map((p) => p.id).sort());
    expect(rp.brigs()).toHaveLength(2 * PAIRS.pairs.filter((p) => !p.yard).length);
  });

  test('(Home 41) her home water is left alone till she has sunk something smaller or has a frigate; the first coming is told before it', () => {
    // (Her landing's fire lies at 20, 20: x 60 is home water, x 185 is further out.)
    const pair = (x: number) => ({
      laid: PAIRS.pairs.map((p) => p.id),
      pairs: { west: { route: [{ x, z: 60 }, { x, z: 150 }], cove: { x: 190, z: 190 }, water: { x: 100, z: 100, r: 200 }, leg: 0, called: null, beaten: null } },
      brigs: { 'west-0': { pair: 'west', slot: 0, x, z: 100, heading: 90, taken: 0, sunk: false, mode: 'hunt' }, 'west-1': { pair: 'west', slot: 1, x, z: 108, heading: 90, taken: 0, sunk: false, mode: 'hunt' } },
    });
    const at = (x: number, ships: { id: number; kind: string }[], more: Record<string, unknown> = {}) => {
      const w = fleetSea({ ships, seed: 3, more: [pairs, wreckage], dt: DT, saved: { content: { gun: { fitted: true }, 'red-pair': { ...pair(x + 24), ...more } } } });
      const rp = contentOf(w.e, pairs)!, fights: number[] = [];
      let said = -1;
      for (let t = 0; t < 40; t += DT) {
        tellHer(w.ctx(), { x, z: 100.5, heading: 270, craft: FIRST });
        w.run(DT);
        if (said < 0 && rp.told.some((q) => q.what === 'coming')) said = t;
        if (rp.pairs.west!.fight) fights.push(t);
      }
      return { said, first: fights[0] ?? -1, rp, w };
    };
    const home = at(60.5, []);
    expect([home.said, home.first]).toEqual([-1, -1]);
    expect(callPair(home.w.ctx(), 60, 100)).toBe(false);
    for (const o of [at(170.5, []), at(60.5, [{ id: 1, kind: 'frigate' }]), at(60.5, [], { bold: true })]) {
      expect(o.said).toBeGreaterThanOrEqual(0);
      expect(o.first - o.said).toBeGreaterThanOrEqual(PAIRS.heed - 1);
    }
  });

  test.runIf(FULL)('its scenes open as the shell opens them: at her helm in the West Shallows’ channel, the pair laid ahead', () => {
    for (const sc of [pairScene, loneScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      expect(r.look).toMatchObject({ on: 'boat' });
      const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, { brigs?: Record<string, { pair: string; x: number; z: number }> }> };
      const brigs = Object.values(saved.content['red-pair']?.brigs ?? {}).filter((b) => b.pair === 'west');
      expect(brigs).toHaveLength(2);
      for (const b of brigs) expect(Math.hypot(b.x - r.look.x, b.z - r.look.z), sc.id).toBeLessThan(PAIRS.sight + 14);
      let took = 0;
      r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
      expect(took).toBe(1);
    }
  }, 240_000);
});
