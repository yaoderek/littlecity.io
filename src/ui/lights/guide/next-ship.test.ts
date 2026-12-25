// (Home 33) The next goal's line: the ship after the best she has, and what is missing for her.
import { beforeAll, expect, test } from 'vitest';
import { loadContentLines } from '@/i18n/content';
import type { Empire } from '../api';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import { NEXT_ID, nextStops, todoDone } from './todo';
import { factsAt } from './steps';
import { nextShip, nextShipText, type NextKind } from './next-ship';

beforeAll(async () => void (await loadContentLines()));

const at = (o: { gold?: number; blocks?: number; ships?: string[]; tier?: number; offered?: NextKind[] }): Pick<Empire, 'gold' | 'blocks' | 'ships' | 'yards'> =>
  ({
    gold: o.gold ?? 0,
    blocks: o.blocks ?? 0,
    ships: () => (o.ships ?? ['skiff']).map((kind, id) => ({ id, kind })),
    yards: () => (o.tier === 0 ? [] : [{ tier: o.tier ?? 2, offers: (o.offered ?? ['cog', 'frigate', 'galleon']).map((kind) => ({ kind, price: SHIPS[kind].price, blocks: shipBlocks(kind) })) }]),
  }) as unknown as Pick<Empire, 'gold' | 'blocks' | 'ships' | 'yards'>;
const line = (name: string, o: Parameters<typeof at>[0]): string => nextShipText(name, nextShip(at(o))!);

test('a cog after the first boat: the gold and the Blocks missing, each only while it is', () => {
  expect(line('Cog', { gold: 360, blocks: 19 })).toBe('Cog: 240 more gold, 6 more Blocks');
  expect(line('Cog', { gold: 360, blocks: 40 })).toBe('Cog: 240 more gold');
  expect(line('Cog', { gold: 900, blocks: 40 })).toBe('Cog: ready to build');
});
test('the ladder: a frigate, a galleon, an ironclad, then none; a yard too small and the Iron City are said', () => {
  expect(nextShip(at({ ships: ['skiff', 'cog'] }))).toMatchObject({ kind: 'frigate', needs: 'yard' });
  expect(nextShip(at({ ships: ['cog', 'frigate'], tier: 5 }))).toMatchObject({ kind: 'galleon', needs: null });
  expect(nextShip(at({ ships: ['galleon'], tier: 5 }))).toMatchObject({ kind: 'ironclad', needs: 'iron-city', gold: SHIPS.ironclad.price });
  expect(nextShip(at({ ships: ['galleon'], tier: 6, offered: ['ironclad'] }))).toMatchObject({ kind: 'ironclad', needs: null });
  expect(nextShip(at({ ships: ['ironclad'], tier: 6 }))).toBeNull();
  // No yard, or no ship yet: the guide's own steps lead.
  expect(nextShip(at({ tier: 0 }))).toBeNull();
  expect(nextShip(at({ ships: [] }))).toBeNull();
});
test('in Missions it is one line of its own, ticked once she is hers', () => {
  const n = nextShip(at({ gold: 360, blocks: 19 }))!;
  const f = factsAt({ next: { ...n, name: 'Cog' } });
  expect(nextStops(f).map((s) => [s.id, typeof s.text === 'function' ? s.text(f) : s.text])).toEqual([[`${NEXT_ID}cog`, 'Cog: 240 more gold, 6 more Blocks']]);
  expect(todoDone(f, `${NEXT_ID}cog`)).toBe(false);
  expect(todoDone(factsAt({ next: { ...nextShip(at({ ships: ['cog'] }))!, name: 'Frigate' } }), `${NEXT_ID}cog`)).toBe(true);
});
