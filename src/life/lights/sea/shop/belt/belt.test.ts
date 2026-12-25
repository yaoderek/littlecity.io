// Her belt at the helm (Sea 43): what each thing from the Shop does when it is used, and the two that work by themselves.
import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { claimShips, goneOf, shipsSeen } from '@/empire/lights/fighting/foes';
import { USED, type GearId } from '@/empire/lights/sea/gear';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { stepBoat, type Boat, type HullBox } from '@/empire/voyage/sailing';
import duel, { hullLeft, hurtShip } from '../../../fighting/duel/duel.rules';
import { gunSea, HER } from '../../../fighting/guns/sea';
import shop from '../shop.rules';
import belt, { BELT } from './belt.rules';

function sea(on: GearId[], bag: Record<string, unknown> = {}) {
  let ctx!: Ctx;
  const hers = defineRules({
    name: 'hers-test',
    read: () => ({}),
    install(o) {
      ctx = o.ctx;
      claimShips(ctx, 'hers-test', () => [{ craft: { kind: 'cog', ship: 2 }, x: HER.x + 5, z: HER.z, heading: 0 }]);
      return {};
    },
  });
  const ship = (id: number, kind: string) => ({ id, kind, state: 'idle', startedAt: 0, yard: 'y', route: null });
  const s = gunSea({
    craft: { kind: 'galleon', ship: 1 }, more: [duel, hers, shop, belt],
    saved: { ships: [ship(1, 'galleon'), ship(2, 'cog')], nextShip: 3, content: { shop: { open: on, on: { 1: on } }, belt: bag } },
  });
  s.put({ x: HER.x, z: HER.z - 60 });
  s.run(0.3);
  /** She sails on at `v` columns a second, bow to −z. */
  const sail = (v: number, seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      s.her.z -= v / 10;
      s.run(0.1);
    }
  };
  return { ...s, ctx, b: contentOf(s.e, belt)!, sail };
}
const seen = (ctx: Ctx): string[] => shipsSeen(ctx).map((o) => o.key);

describe('her belt', () => {
  test('a number for each thing used, by its slot; the ones that work by themselves have none', () => {
    const s = sea(['oars', 'kitesail', 'ram', 'smoke']);
    expect(s.b.items().map((i) => [i.id, i.n])).toEqual([['kitesail', 1], ['smoke', 2]]);
    expect(s.b.use('mines')).toBe('none');
  });

  test('the kite sail: quicker for its seconds, then not again until it is ready', () => {
    const s = sea(['kitesail']);
    expect(s.b.pace).toBe(1);
    expect(s.b.use('kitesail')).toBe('ok');
    expect(s.b.pace).toBe(BELT.kitePace);
    expect(s.b.use('kitesail')).toBe('wait');
    s.run(BELT.kite + 0.2);
    expect(s.b.pace).toBe(1);
    s.run(USED.kitesail! - BELT.kite);
    expect(s.b.use('kitesail')).toBe('ok');
  });

  test('the anchor: she loses way and swings hard, a moment', () => {
    const s = sea(['anchor']);
    s.b.use('anchor');
    expect([s.b.pace, s.b.turn]).toEqual([BELT.drag, BELT.swing]);
    s.run(BELT.anchor + 0.2);
    expect([s.b.pace, s.b.turn]).toEqual([1, 1]);
  });

  test('smoke: no enemy sees her while it lasts; a shot of hers gives her away', () => {
    const s = sea(['smoke']);
    expect(seen(s.ctx)).toContain('galleon-1');
    s.b.use('smoke');
    expect(seen(s.ctx)).not.toContain('galleon-1');
    s.put({ x: HER.x, z: HER.z - 6 });
    expect(s.g.fireAt({ x: HER.x, z: HER.z - 6 })).toBe(true);
    s.run(0.2);
    expect(seen(s.ctx)).toContain('galleon-1');
  });

  test('a mine lies armed astern: an enemy that touches it takes its hits, once', () => {
    const s = sea(['mines']);
    s.b.use('mines');
    const m = s.b.mines[0]!;
    expect(m.z).toBeGreaterThan(HER.z);
    s.run(1);
    expect(s.target.taken).toBe(0);
    s.put({ x: m.x, z: m.z });
    s.run(0.2);
    expect(s.target.taken).toBe(BELT.mineHits);
    expect(s.b.mines).toHaveLength(0);
  });

  test('the raft: enemies see it and none of her ships near it; balls on it break it up, and none of hers is lost', () => {
    const s = sea(['decoy']);
    s.b.use('decoy');
    s.run(0.2);
    expect(s.b.raft).not.toBeNull();
    expect(seen(s.ctx)).toEqual(['cog-9000001']);
    s.run(3);
    expect(s.b.raft).not.toBeNull();
    for (let i = 0; i < BELT.decoyHits; i++) {
      hurtShip(s.ctx, { kind: 'cog', ship: 9_000_001 }, 1);
      s.run(0.1);
    }
    expect(s.b.raft).toBeNull();
    s.run(0.1);
    expect(seen(s.ctx).sort()).toEqual(['cog-2', 'galleon-1']);
    expect(s.e.ships()).toHaveLength(2);
  });

  test('the grapnel: only on a beaten ship near her; it is hauled in, sunk, and its gold is hers', () => {
    const s = sea(['grapnel']);
    s.target.hits = 80;
    s.put({ x: HER.x + 6, z: HER.z });
    expect(s.b.use('grapnel')).toBe('no');
    s.target.taken = Math.ceil(80 * (1 - BELT.weak));
    const gold = s.e.gold;
    expect(s.b.use('grapnel')).toBe('ok');
    s.run(BELT.haul + 0.3);
    expect(s.target.taken).toBe(80);
    expect(s.e.gold - gold).toBeGreaterThanOrEqual(PAY.boarded.least + 80 * PAY.boarded.hit);
    expect(s.b.grapple).toBeNull();
  });

  test('the bell: lying still over a ship that sank, its gold comes up once; saved until then', () => {
    const s = sea(['bell']);
    expect(s.b.use('bell')).toBe('no');
    s.put({ x: HER.x + 2, z: HER.z });
    s.target.taken = s.target.hits;
    s.run(0.2);
    const bag = (s.e.snapshot() as { content: { belt: { below: { gold: number }[] } } }).content.belt;
    expect(bag.below).toHaveLength(1);
    const again = sea(['bell'], JSON.parse(JSON.stringify(bag))), gold = again.e.gold;
    expect(again.b.use('bell')).toBe('ok');
    again.run(BELT.dives + 0.3);
    expect(again.e.gold - gold).toBeGreaterThanOrEqual(bag.below[0]!.gold);
    expect(again.b.below).toHaveLength(0);
  });

  test('the ram: only run bow on with way on her', () => {
    const s = sea(['ram']);
    s.put({ x: HER.x, z: HER.z - 8 });
    s.sail(1, 9);
    expect(s.target.taken).toBe(0);
    const q = sea(['ram']);
    q.put({ x: HER.x, z: HER.z - 12 });
    q.sail(3, 4);
    expect(q.target.taken).toBe(BELT.ramHits);
  });

  test('the figurehead: the hit that would sink her leaves her half whole, once', () => {
    const s = sea(['maiden']), her = { kind: 'galleon', ship: 1 } as const, of = hullLeft(s.ctx, her)!.of;
    hurtShip(s.ctx, her, of + 5);
    const left = hullLeft(s.ctx, her)!;
    expect(left.of - left.hits).toBe(Math.ceil(of / 2));
    s.run(0.2);
    expect(s.b.told.some((t) => t.what === 'saved')).toBe(true);
    hurtShip(s.ctx, her, of + 5);
    expect(goneOf(s.ctx, her)).toBe(true);
  });

  test('a broken bag reads as a new one', () => {
    const s = sea(['bell'], { below: [{ x: 'a' }, null, 4], saved: { bob: 3, 1: 'x' } } as never);
    expect(s.b.below).toEqual([]);
  });
});

describe('what a fitting does to how she sails (the voyage’s own step)', () => {
  const run = (o: Partial<Boat>, seconds: number, hulls: HullBox[] = []) => {
    const boat: Boat = { x: 0, z: 0, heading: 0, speed: 0, throttle: 1, ...o };
    let hit = 0;
    for (let i = 0; i < seconds * 30; i++) {
      stepBoat(boat, 0, { dirX: 0, dirZ: -1, strength: 0.5 }, () => false, 1 / 30, { hulls, hull: [4, 1.4] });
      if (!hit && hulls.length && Math.abs(boat.z) > 5.5) hit = boat.speed;
    }
    return { boat, hit };
  };
  const across: HullBox = { x: 0, z: -9, heading: 90, long: 5, beam: 1.6 };

  test('a ram: she keeps her way to the hull ahead, and still never lies in it', () => {
    const plain = run({}, 8, [across]), ram = run({ ram: true }, 8, [across]);
    expect(ram.hit).toBeGreaterThan(BELT.ramPace);
    expect(plain.hit).toBeLessThan(ram.hit);
    expect(ram.boat.z).toBeGreaterThan(-9 + 1.6 / 2 + 2 - 0.05);
  });

  test('oars: she backs far quicker', () => {
    expect(run({ oars: true, throttle: -1 }, 4).boat.speed).toBeLessThan(run({ throttle: -1 }, 4).boat.speed * 1.5);
  });
});
