// (Home 33) The next goal's line: the ship after the best she has, and what is missing for her.
import { beforeAll, expect, test } from 'vitest';
import { loadContentLines } from '@/i18n/content';
import type { Empire } from '../api';
import { shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import { NEXT_ID, nextStops, todoDone } from './todo';
import { factsAt } from './steps';
import { LADDER, nextShip, nextShipText, type NextKind } from './next-ship';

beforeAll(async () => void (await loadContentLines()));

type Seen = Pick<Empire, 'gold' | 'blocks' | 'ships' | 'yards'>;
const at = (o: { gold?: number; blocks?: number; ships?: string[]; yard?: boolean; unlocked?: NextKind[] }): Seen =>
  ({
    gold: o.gold ?? 0,
    blocks: o.blocks ?? 0,
    ships: () => (o.ships ?? ['skiff']).map((kind, id) => ({ id, kind })),
    yards: () => (o.yard === false ? [] : [{ offers: LADDER.map((kind) => ({ kind, unlock: o.unlocked?.includes(kind) ? 0 : SHIPS[kind].unlock, price: SHIPS[kind].build, blocks: shipBlocks(kind) })) }]),
  }) as unknown as Seen;
const line = (name: string, o: Parameters<typeof at>[0]): string => nextShipText(name, nextShip(at(o))!);

test('a cog after the first boat: the gold and the Blocks missing, each only while it is', () => {
  expect(line('Cog', { gold: 360, blocks: 19 })).toBe('Cog: 240 more gold, 6 more Blocks');
  expect(line('Cog', { gold: 360, blocks: 40 })).toBe('Cog: 240 more gold');
  expect(line('Cog', { gold: 900, blocks: 40 })).toBe('Cog: ready to build');
});
test('the ladder: a frigate to unlock, then to build; a galleon, an ironclad, then none', () => {
  expect(line('Frigate', { ships: ['skiff', 'cog'], gold: SHIPS.frigate.unlock - 900 })).toBe('Frigate: 900 more gold to unlock');
  expect(line('Frigate', { ships: ['cog'], gold: SHIPS.frigate.unlock })).toBe('Frigate: ready to unlock');
  expect(line('Frigate', { ships: ['cog'], unlocked: ['frigate'], gold: SHIPS.frigate.build, blocks: shipBlocks('frigate') - 5 })).toBe('Frigate: 5 more Blocks');
  expect(nextShip(at({ ships: ['cog', 'frigate'] }))?.kind).toBe('galleon');
  expect(nextShip(at({ ships: ['galleon'] }))?.kind).toBe('ironclad');
  expect(nextShip(at({ ships: ['ironclad'] }))).toBeNull();
  // No yard, or no ship yet: the guide's own steps lead.
  expect(nextShip(at({ yard: false }))).toBeNull();
  expect(nextShip(at({ ships: [] }))).toBeNull();
});
test('in Missions it is one line of its own, ticked once she is hers', () => {
  const n = nextShip(at({ gold: 360, blocks: 19 }))!;
  const f = factsAt({ next: { ...n, name: 'Cog' } });
  expect(nextStops(f).map((s) => [s.id, typeof s.text === 'function' ? s.text(f) : s.text])).toEqual([[`${NEXT_ID}cog`, 'Cog: 240 more gold, 6 more Blocks']]);
  expect(todoDone(f, `${NEXT_ID}cog`)).toBe(false);
  expect(todoDone(factsAt({ next: { ...nextShip(at({ ships: ['cog'] }))!, name: 'Frigate' } }), `${NEXT_ID}cog`)).toBe(true);
  // (Home 41) Her cog sunk, the cog is next again: the frigate's line leaves unticked.
  expect(todoDone(f, `${NEXT_ID}frigate`)).toBe(false);
});
