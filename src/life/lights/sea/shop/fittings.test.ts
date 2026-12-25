// (Fighting 23 §5) The fittings at work, one number each, read where it already is: copper, topsails and plating in
// her pace (the duel's `craftPace`), the rudder and topsails in her turn (the helm's step), plating in her hull's hits,
// the pumps mending her at sea out of a fight, swivel guns in her reload, the spyglass in the chart's reach, the big
// hold in her nets' fish and her trade route's gold; and the Shop sells them on its ladder, cheap ones first.
import { PAY } from '@/empire/lights/sea/pay';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import { chartShare, GEAR, GEAR_FX, hullShare, paceShare, pumpsEvery, reloadShare, turnShare, type GearId } from '@/empire/lights/sea/gear';
import { stepBoat, type Boat } from '@/empire/voyage/sailing';
import { SHIP_ROUTE } from '@/empire/lights/tuning';
import { TOWNS, town } from '@/empire/lights/testing';
import gun, { GUN } from '../acts/gun.rules';
import duel from '../../fighting/duel/duel.rules';
import fishing, { FISHING } from '../fishing/fishing.rules';
import { chartMarks, CHART } from '../chart/chart';
import { gearNotes } from '@/ui/lights/dock';
import shop from './shop.rules';
import fittingsScene, { FITTED } from './fittings.scene';
import { readyScene } from '@/app/lights-ready';
import { FULL } from '../../../../../tests/helpers/tier';

const HER = { x: 100, z: 100, heading: 0, craft: { kind: 'first' as const, ship: null } };
const FIRST = { kind: 'first' as const, ship: null };

/** Her first boat at the helm with `gear` fitted (and `hits` on her), with the gun's, the duel's and the Shop's rules. */
function sea(gear: GearId[], hits = 0, foe = false) {
  const target = { x: HER.x + 8, z: HER.z, taken: 0 };
  const foes = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      if (foe) ctx.claimFoes('target', () => [{ id: 'target-1', x: target.x, z: target.z, hits: 99, taken: target.taken, afloat: true, heading: 0 }], () => void target.taken++);
      return {};
    },
  });
  const all = [gun, duel, fishing, shop, foes];
  const base = createEmpire(3, null, 0, all).snapshot() as Record<string, unknown>;
  const e = createEmpire(3, { ...base, chapter: 3, boatRepaired: true, gold: 0, content: { gun: { fitted: true, shots: 0 }, shop: { open: gear, on: { first: gear } }, duel: { hits: hits ? { first: hits } : {} } } }, 0, all);
  e.setWater(() => true);
  const g = contentOf(e, gun)!;
  let play = 0;
  const run = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      g.her(HER);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
  };
  g.her(HER);
  e.tick(0, 0);
  return { e, g, d: contentOf(e, duel)!, target, run };
}

describe('the fittings (Fighting 23 §5)', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  it('each is one plain number, read from what she has fitted', () => {
    const on = (ids: GearId[]) => ({ on: { first: ids } });
    expect(paceShare(on([]), 'first')).toBe(1);
    expect(paceShare(on(['copper']), 'first')).toBeCloseTo(1.15, 9);
    expect(paceShare(on(['topsails']), 'first')).toBeCloseTo(1.25, 9);
    expect(paceShare(on(['plating']), 'first')).toBeCloseTo(0.9, 9);
    expect(turnShare(on(['rudder']), 'first')).toBeCloseTo(1.35, 9);
    expect(turnShare(on(['topsails']), 'first')).toBeCloseTo(0.9, 9);
    expect(hullShare(on(['plating']), 'first', 10)).toBe(14);
    expect(hullShare(on([]), 'first', 10)).toBe(10);
    expect(reloadShare(on(['swivel']), 'first')).toBeCloseTo(0.7, 9);
    expect(chartShare(on(['spyglass']), 'first')).toBe(2);
    expect(pumpsEvery(on(['pumps']), 'first')).toBe(20);
    expect(pumpsEvery(on([]), 'first')).toBeNull();
    expect(pumpsEvery(on(['pumps']), '7')).toBeNull(); // (another ship's)
  });

  it('copper, topsails and plating: her pace (the duel’s craftPace, at the helm and following)', () => {
    expect(sea([]).d.craftPace(FIRST)).toBeCloseTo(1, 9);
    expect(sea(['copper']).d.craftPace(FIRST)).toBeCloseTo(GEAR_FX.copper, 9);
    expect(sea(['topsails']).d.craftPace(FIRST)).toBeCloseTo(GEAR_FX.topsails.pace, 9);
    expect(sea(['plating']).d.craftPace(FIRST)).toBeCloseTo(GEAR_FX.plating.pace, 9);
  });

  it('iron plating: 40% more hits to her hull', () => {
    const bare = sea([]).d.hull(FIRST).of;
    expect(sea(['plating']).d.hull(FIRST).of).toBe(Math.round(bare * GEAR_FX.plating.hull));
  });

  it('a big rudder turns her quicker at the helm, topsails slower', () => {
    const turned = (share: number): number => {
      const b: Boat = { x: 50, z: 50, heading: 0, speed: 2, throttle: 1, turn: share };
      for (let i = 0; i < 5; i++) stepBoat(b, 1, { dirX: 0, dirZ: 1, strength: 0.5 }, () => false, 0.1);
      return Math.abs(((b.heading + 540) % 360) - 180);
    };
    const plain = turned(1);
    expect(plain).toBeGreaterThan(5);
    expect(turned(GEAR_FX.rudder)).toBeGreaterThan(plain * 1.25);
    expect(turned(GEAR_FX.topsails.turn)).toBeLessThan(plain * 0.95);
  });

  it('pumps: at sea, out of a fight, a hit mended every 20 s; never while a hit comes', () => {
    const s = sea(['pumps'], 2);
    s.run(GEAR_FX.pumps - 1);
    expect(s.d.hull(FIRST).hits).toBe(2);
    s.run(1.5);
    expect(s.d.hull(FIRST).hits).toBe(1);
    s.run(GEAR_FX.pumps);
    expect(s.d.hull(FIRST).hits).toBe(0);
    // Without pumps nothing mends at sea.
    const n = sea([], 2);
    n.run(GEAR_FX.pumps * 2 + 1);
    expect(n.d.hull(FIRST).hits).toBe(2);
  });

  it('swivel guns: her reload 30% shorter', () => {
    const loadedAfter = (gear: GearId[]): number => {
      const s = sea(gear, 0, true);
      expect(s.g.fireAt({ x: s.target.x, z: s.target.z })).toBe(true);
      return s.g.aim({ x: s.target.x, z: s.target.z })?.loaded ?? 0;
    };
    const plain = loadedAfter([]);
    expect(plain).toBeGreaterThan(GUN.reload * 0.5);
    expect(loadedAfter(['swivel'])).toBeCloseTo(plain * GEAR_FX.swivel, 1);
  });

  it('a spyglass: her chart reaches twice as far (a town 70 columns off is on it)', () => {
    const map = [{ x: 170, z: 100, art: 'town' as const }] as unknown as Parameters<typeof chartMarks>[0];
    expect(chartMarks(map, [], 100, 100, CHART.reach)).toEqual([]);
    expect(chartMarks(map, [], 100, 100, CHART.reach * GEAR_FX.spyglass).length).toBe(1);
  });

  it('a big hold: half as much again from the fish she nets', () => {
    const plain = sea([]), held = sea(['hold']);
    const g0 = plain.e.gold, g1 = held.e.gold;
    const fp = contentOf(plain.e, fishing)!, fh = contentOf(held.e, fishing)!;
    expect(fp.haul('a', 100, 100, 'cod')).toBe(PAY.fish.cod[0]);
    expect(fh.haul('a', 100, 100, 'cod')).toBe(Math.round(PAY.fish.cod[0] * GEAR_FX.hold));
    plain.run(0.1);
    held.run(0.1);
    expect(held.e.gold - g1).toBeGreaterThan(plain.e.gold - g0);
  });

  it('a big hold: half as much again from her trade route', () => {
    const rate = (gear: GearId[]): number => {
      const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
      const ship = { id: 1, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null };
      const e = createEmpire(1, { ...base, chapter: 5, baseSeq: 1, ships: [ship], towns: { hale: { met: true, standing: 50, giftDay: 0, given: 0 } }, content: { shop: { open: gear, on: { 1: gear } } } }, 0);
      e.setTowns(TOWNS);
      const t = town((b) => b.house(10, 10, { w: 2, d: 2 }));
      e.see(t.world, t.shape, t.dressing, null);
      expect(e.sendTrader(1, 'hale')).toBe(true);
      return e.producers().find((p) => p.key === 'ship@1')!.rate;
    };
    // (Home 18: a route pays by its length, never less than it did.)
    const plain = rate([]);
    expect(plain).toBeGreaterThanOrEqual(SHIP_ROUTE.rate);
    expect(rate(['hold'])).toBeCloseTo(plain * GEAR_FX.hold, 1);
  });

  it('the Shop: on the same ladder, three cheap fittings to be had early; each changes a bar on her card', () => {
    const early = (['copper', 'rudder', 'pumps'] as const).reduce((n, id) => n + GEAR[id].unlock + GEAR[id].price, 0);
    expect(early).toBeLessThanOrEqual(GEAR.long.unlock + GEAR.long.price); // (about 5 minutes of the first half hour's gold)
    for (const id of ['copper', 'rudder', 'pumps', 'spyglass', 'plating', 'hold', 'topsails', 'swivel'] as const) expect(GEAR[id].price).toBeLessThan(GEAR[id].unlock);
    expect(gearNotes(['copper'], 'sails')?.text).toBe('+15%');
    expect(gearNotes(['rudder'], 'sails')?.text).toBe('↻ +35%');
    expect(gearNotes(['plating'], 'hull')?.text).toBe('+40%');
    expect(gearNotes(['swivel'], 'guns')?.text).toBe('↺ +30%');
    expect(gearNotes(['spyglass'], 'lamp')?.text).toBe('◎ ×2');
    expect(gearNotes([], 'sails')).toBeNull();
  });

  it.runIf(FULL)('its scene opens as the shell opens it: a bare frigate, one with three fittings, a galleon with four', () => {
    const r = readyScene(fittingsScene.from, 7, 1_700_000_000_000, [], fittingsScene);
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: { id: number; kind: string }[]; content: { shop: { on: Record<string, string[]> } } };
    const ids = saved.ships.map((x) => x.id);
    expect(saved.ships.map((x) => x.kind)).toEqual(['frigate', 'frigate', 'galleon']);
    FITTED.forEach((list, i) => expect(saved.content.shop.on[String(ids[i])] ?? []).toEqual([...list]));
  });

  it('a slot chosen on her card: the item goes in it, from her store or bought; what was there goes back to the store', () => {
    const ship = (id: number, kind: string) => ({ id, kind, state: 'idle', startedAt: 0, yard: 'y', route: null });
    const base = createEmpire(1, null, 0, [shop]).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 6, boatRepaired: true, gold: 1000, ships: [ship(1, 'cog')], content: { shop: { open: ['copper', 'rudder', 'plating'], store: { rudder: 1 }, on: { 1: ['copper'] } } } }, 0, [shop]);
    const sh = contentOf(e, shop)!;
    // An empty slot: bought and fitted at once.
    expect(sh.put('plating', 1, null)).toEqual({ why: null, bought: true });
    expect(e.gold).toBe(1000 - GEAR.plating.price);
    expect(sh.on(1)).toEqual(['copper', 'plating']);
    // A full slot changed: the rudder from her store in place of the copper, which goes to the store.
    expect(sh.put('rudder', 1, 'copper')).toEqual({ why: null, bought: false });
    expect(sh.on(1)).toEqual(['plating', 'rudder']);
    expect(sh.stock('copper')).toBe(1);
    expect(sh.stock('rudder')).toBe(0);
    // Not unlocked, or not the gold: nothing changes.
    expect(sh.put('swivel', 1, 'rudder').why).toBe('locked');
    const poor = createEmpire(1, { ...base, chapter: 6, boatRepaired: true, gold: 5, ships: [ship(1, 'cog')], content: { shop: { open: ['copper', 'plating'], on: { 1: ['copper'] } } } }, 0, [shop]);
    const ps = contentOf(poor, shop)!;
    expect(ps.put('plating', 1, 'copper').why).toBe('gold');
    expect(ps.on(1)).toEqual(['copper']);
  });
});
