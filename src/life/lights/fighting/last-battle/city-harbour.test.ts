// The walled city's corner (Fighting 54): one fleet of the wall's comes out, and the ships in its harbour lie asleep till she is in or strikes one.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { foesOf, strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { placeOf } from '../../wonders/great-lighthouse.plan';
import { WALLED } from '../../wonders/walled-city/plan';
import warships from '../foes/squadrons/squadrons.rules';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import { BERTHS } from './city-harbour';
import lastBattle from './last-battle.rules';
import { lastBox } from './last-guns';
import { lastSea } from './last-battle.sea';

const was = SIZE_X;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));
const inBasin = { x: BERTHS[1]!.x + 5, z: BERTHS[1]!.z };

describe.skipIf(!WALLED)('the walled city’s corner', () => {
  test('a fleet comes out at her, one and no more; the harbour sleeps on', () => {
    const s = lastSea(['ironclad'], undefined, placeOf({ bearing: 232, r: 130 })), war = contentOf(s.e, warships)!;
    s.run(0.2);
    expect(war.asleep.map((p) => p.berth)).toEqual(BERTHS.map((b) => b.id));
    expect(s.run(40, undefined, () => !!war.now?.roused)).toBe(true);
    expect(war.now!.ships.some((p) => p.berth)).toBe(false);
    for (let i = 0; i < 2000 && war.now!.ending !== 'won'; i++) for (const p of war.now!.ships) if (p.phase !== 'sunk') strikeFoe(s.c, p.id);
    s.run(45);
    expect([s.b.waves, war.now, war.asleep.length]).toEqual([1, null, BERTHS.length]);
  });

  test('one struck wakes them all, beside the fleet that is out; one sunk is gone from the save', () => {
    const s = lastSea(['ironclad'], undefined, placeOf({ bearing: 232, r: 130 })), war = contentOf(s.e, warships)!;
    s.run(40, undefined, () => !!war.now?.roused);
    const id = war.asleep[0]!.id, at = { x: war.asleep[0]!.x, z: war.asleep[0]!.z };
    strikeFoe(s.c, id);
    expect(war.asleep.length).toBe(0);
    const p = war.now!.ships.find((q) => q.id === id)!;
    expect([p.phase, p.taken, p.x, p.z]).toEqual(['fight', 1, at.x, at.z]);
    for (let i = 0; i < 900 && p.phase !== 'sunk'; i++) strikeFoe(s.c, id);
    s.run(0.2);
    const bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as { content: Record<string, unknown> }).content['last-battle'])));
    const t = lastSea(['ironclad'], bag, placeOf({ bearing: 232, r: 130 }));
    t.run(0.2);
    expect(contentOf(t.e, warships)!.asleep.map((q) => q.berth)).toEqual(BERTHS.slice(1).map((b) => b.id));
  });

  test('its light is held while a gun of its inner wall’s towers stands, and free in the save once the last is gone', () => {
    const at = placeOf({ bearing: 232, r: 130 }), s = lastSea(['ironclad'], undefined, at), b = contentOf(s.e, lastBattle)!;
    s.run(0.2);
    const shoot = (n: number): void => {
      const blocks = new Map(s.c.world!.blocks);
      for (const g of contentOf(s.e, wonderGuns)!.standing().filter((q) => q.wonder.startsWith(lastBox('keep-'))).slice(0, n)) blocks.delete(g.cell);
      s.c.world = { ...s.c.world!, blocks };
      s.run(0.2);
    };
    shoot(b.posts().of - 1);
    expect([b.won, b.posts().n, b.marks(at).length]).toEqual([false, b.posts().of - 1, 1]);
    shoot(1);
    expect(b.won).toBe(true);
    const bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as { content: Record<string, unknown> }).content['last-battle'])));
    expect(contentOf(lastSea(['ironclad'], bag, at).e, lastBattle)!.won).toBe(true);
  });

  test('she is in the harbour: they cast off by themselves, and each finds water to sail', () => {
    const s = lastSea(['frigate'], undefined, inBasin), war = contentOf(s.e, warships)!;
    expect(s.run(8, undefined, () => !!war.now?.roused)).toBe(true);
    const from = new Map(war.now!.ships.map((p) => [p.id, { x: p.x, z: p.z }]));
    expect(war.now!.ships.length).toBe(BERTHS.length);
    for (const b of BERTHS) expect(from.get(war.now!.ships.find((p) => p.berth === b.id)!.id)!.x).toBeCloseTo(b.x, 0);
    const went = new Map<string, number>();
    s.run(20, () => { for (const p of war.now?.ships ?? []) went.set(p.id, Math.max(went.get(p.id) ?? 0, Math.hypot(p.x - from.get(p.id)!.x, p.z - from.get(p.id)!.z))); });
    for (const [id, d] of went) expect(d, id).toBeGreaterThan(1.5);
    expect(foesOf(s.c).some((f) => f.id.startsWith('last-field') || f.id.startsWith('last-shield') || f.id.startsWith('last-battle'))).toBe(false);
  });
});
