// What F does at the helm of the Boatyard's working boats (Sea 43): the tug's tow, the barge's crane, the fire ship, the dive; and
// what a smack's nets and an engine change.
import { MENDS } from '../../fighting/mends/mends.rules';
import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { claimShips, shipsSeen } from '@/empire/lights/fighting/foes';
import type { ShipKind } from '@/empire/lights-api';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { stepBoat, type Boat } from '@/empire/voyage/sailing';
import duel, { hullLeft, hurtShip } from '../../fighting/duel/duel.rules';
import fleet from '../../fighting/fleet/fleet.rules';
import { gunSea, HER } from '../../fighting/guns/sea';
import fishing from '../fishing/fishing.rules';
import burn, { BURN } from './fireship/burn.rules';
import raise, { RAISE } from './salvager/raise.rules';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { specialOf } from './special';
import dive, { DIVE } from './submersible/dive.rules';
import tow, { TOW } from './towboat/tow.rules';

/** Her boat (id 1) at the helm, a cog (id 2) of hers lying `off` columns to one side. */
function sea(kind: ShipKind, off = 6) {
  let ctx!: Ctx;
  const cog = { x: HER.x + off, z: HER.z, heading: 0 };
  const hers = defineRules({
    name: 'hers-test',
    read: () => ({}),
    install(o) {
      ctx = o.ctx;
      claimShips(ctx, 'hers-test', () => [{ craft: { kind: 'cog', ship: 2 }, ...cog }]);
      return {};
    },
  });
  const ship = (id: number, k: ShipKind) => ({ id, kind: k, state: 'idle', startedAt: 0, yard: 'y', route: null });
  const s = gunSea({ craft: { kind, ship: 1 }, more: [duel, hers, tow, raise, burn, dive], saved: { ships: [ship(1, kind), ship(2, 'cog')], nextShip: 3 } });
  s.put({ x: HER.x, z: HER.z - 60 });
  s.run(0.3);
  return { ...s, ctx, cog, kinds: () => s.e.ships().map((x) => x.kind) };
}
const COG = { kind: 'cog', ship: 2 } as const;

describe('the tug', () => {
  test('F takes a ship near her on the rope: no foe sees it, its hits are mended, F lets it go', () => {
    const s = sea('towboat'), t = contentOf(s.e, tow)!;
    hurtShip(s.ctx, COG, 3);
    const before = hullLeft(s.ctx, COG)!.hits;
    expect(specialOf(s.e, 'towboat', s.her)?.name).toBe('tow');
    expect(t.toggle()).toBe(true);
    expect(shipsSeen(s.ctx).map((o) => o.key)).toEqual(['towboat-1']);
    s.run((MENDS.port / hullLeft(s.ctx, COG)!.of) * 2 + 0.5);
    expect(hullLeft(s.ctx, COG)!.hits).toBe(before - 2);
    expect(specialOf(s.e, 'towboat', s.her)?.name).toBe('loose');
    expect(t.toggle()).toBe(true);
    expect(shipsSeen(s.ctx)).toHaveLength(2);
  });
  test('nothing to take past her reach; the rope parts when they are too far apart', () => {
    expect(specialOf(sea('towboat', TOW.reach + 2).e, 'towboat', HER)).toBeNull();
    const s = sea('towboat'), t = contentOf(s.e, tow)!;
    t.toggle();
    s.cog.x = HER.x + TOW.parts + 2;
    s.run(0.2);
    expect(t.on).toBeNull();
  });
});

describe('the salvage barge', () => {
  test('a ship of hers that sank lies below; the crane brings her up half whole, once', () => {
    const s = sea('salvager'), r = contentOf(s.e, raise)!;
    r.lay({ id: 9, kind: 'frigate', x: HER.x, z: HER.z - 3, heading: 0, yard: 'y', levels: null, gear: [] });
    s.run(0.5);
    const price = r.price(9), gold = (n: number) => s.ctx.s.gold = n;
    expect(price).toBe(Math.round(SHIPS.frigate.build / 2));
    gold(price - 1);
    expect(r.begin(9)).toBe(false);
    expect(s.ctx.s.gold).toBe(price - 1);
    gold(price + 10);
    expect(specialOf(s.e, 'salvager', s.her)).toMatchObject({ name: 'lift', can: true, price });
    expect(r.begin(9)).toBe(true);
    expect(s.ctx.s.gold).toBeLessThan(11);
    // The game closed in the middle: the gold is given back.
    const mid = (s.e.snapshot() as { content: { raise: { paid: number } } }).content.raise;
    expect(raise.read(JSON.parse(JSON.stringify(mid))).paid).toBe(price);
    s.run(RAISE.takes + 0.3);
    expect(s.kinds()).toContain('frigate');
    expect(r.lost).toEqual([]);
    const left = hullLeft(s.ctx, { kind: 'frigate', ship: 9 })!;
    expect(left.hits).toBe(Math.floor(left.of * RAISE.share));
    expect(r.begin(9)).toBe(false);
  });
  test('too far off, she cannot; the bag saves and a broken one reads as new', () => {
    const s = sea('salvager'), r = contentOf(s.e, raise)!, l = { id: 9, kind: 'cog' as const, x: HER.x + RAISE.reach + 1, z: HER.z, heading: 0, yard: 'y', levels: null, gear: ['net'] };
    r.lay(l);
    s.run(0.3);
    expect(r.may(9)).toBe('far');
    const saved = (s.e.snapshot() as { content: Record<string, unknown> }).content.raise;
    expect(raise.read(JSON.parse(JSON.stringify(saved)))).toEqual({ lost: [l] });
    expect(raise.read({ lost: [{ id: 'x' }, 3, null] })).toEqual({ lost: [] });
    expect(raise.read('x')).toEqual({ lost: [] });
  });
});

describe('the fire ship', () => {
  test('lit only with an enemy near; she blows up on its hull, takes half its hits, and is gone', () => {
    const s = sea('fireship', 30), b = contentOf(s.e, burn)!;
    expect(b.can).toBe(false);
    s.put({ x: HER.x, z: HER.z - 20 });
    s.run(0.2);
    expect(specialOf(s.e, 'fireship', s.her)?.name).toBe('light');
    expect(b.light()).toBe(true);
    s.run(1);
    expect(s.target.taken).toBe(0);
    s.her.z = s.target.z + 1;
    s.run(0.2);
    expect(s.target.taken).toBeGreaterThanOrEqual(Math.ceil(99 * BURN.hurt));
    expect(b.blazes[0]!.foes).toEqual(['target-1']);
    s.run(8);
    expect(s.kinds()).toEqual(['cog']);
  });
  test('her fuse runs out wherever she is', () => {
    const s = sea('fireship', 30), b = contentOf(s.e, burn)!;
    s.put({ x: HER.x, z: HER.z - 20 });
    s.run(0.2);
    b.light();
    s.run(BURN.fuse + 0.3);
    expect(b.blazes).toHaveLength(1);
    expect(s.target.taken).toBe(0);
  });
});

describe('the submersible', () => {
  test('down she is seen by nobody and leaves a charge beneath an enemy; out of air, she comes up', () => {
    const s = sea('submersible'), d = contentOf(s.e, dive)!;
    expect(d.toggle()).toBe(true);
    expect(shipsSeen(s.ctx).map((o) => o.key)).toEqual(['cog-2']);
    s.put({ x: HER.x, z: HER.z });
    s.run(DIVE.fuse + 0.4);
    expect(s.target.taken).toBe(DIVE.hits);
    s.put({ x: HER.x, z: HER.z - 60 });
    s.run(DIVE.air);
    expect(d.down).toBe(false);
    expect(shipsSeen(s.ctx)).toHaveLength(2);
    s.run(DIVE.air / DIVE.fills + 1);
    expect(d.air).toBe(1);
  });
});

test('a smack’s nets bring up two and a half times the gold', () => {
  const s = gunSea({ more: [fishing] }), f = contentOf(s.e, fishing)!;
  expect(f.haul('a', 1, 1, 'cod', 2.5)).toBe(Math.round(PAY.fish.cod[0] * 2.5));
});

test('an engine has her way on at once, goes astern nearly as fast, and asks no wind', () => {
  const run = (engine: boolean, throttle: number, wind: number, steps = 20): number => {
    const b: Boat = { x: 500, z: 500, heading: 0, speed: 0, throttle };
    for (let i = 0; i < steps; i++) stepBoat(b, 0, { dirX: 0, dirZ: wind, strength: 1 }, () => false, 0.05, { top: 2.9, engine });
    return b.speed;
  };
  expect(run(true, 1, 1)).toBeGreaterThan(2.7);
  expect(run(true, 1, 1)).toBeCloseTo(run(true, 1, -1), 6);
  // (Half a second in, against the wind and before it.)
  expect(run(true, 1, -1, 10)).toBeGreaterThan(run(false, 1, 1, 10) * 1.2);
  expect(run(true, -1, 1)).toBeLessThan(run(false, -1, 1) * 2.5);
  expect(run(true, -1, 1)).toBeLessThan(-2);
});

test('the ironclad and the boats left at sea are where she left them when the town is opened again', () => {
  const at = { x: 40, z: 41, heading: 90 };
  const bag = fleet.read({ out: { 'ironclad-3': at, 'sloop-4': at, 'submersible-5': at, 'cog-6': at, 'nonsense-7': at } });
  expect(Object.keys(bag.out).sort()).toEqual(['cog-6', 'ironclad-3', 'sloop-4', 'submersible-5']);
});
