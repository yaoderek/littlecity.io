// (Home 37) One shipyard, a kind of ship unlocked once and then built. Old saves: a yard of any size and an older town's
// boathouse both build every ship, a build under way goes on, whatever she has (or lost) is unlocked, and no gold is taken.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readyScene, type Stage } from '@/app/lights-ready';
import { layBoatyard } from '@/app/ready/boatyard-kit';
import type { SceneKit } from '@/app/ready/scene';
import { setMapSize } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { BOAT_KINDS } from '@/empire/lights/sea/boats';
import { SHIP_LIST, shipBlocks, SHIPS } from '@/empire/lights/sea/tuning';
import scene from './shipyard-shop.scene';
import { ironCityHers } from './her-ironclad.scene';
import { buildTier } from './tiers';
import { tellSea } from '../../sea/scenes';
import { sized } from '../../../../../tests/helpers/tier';

beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

type Save = { gold: number; nextShip: number; ships: object[]; sea: { unlocked?: string[] }; lost: { blocks: number } };
const stage = (): SceneKit => {
  let kit!: SceneKit;
  readyScene(scene.from, 7, 1_760_000_000_000, [], { ...scene, make: (k) => ((kit = k), k.look) });
  tellSea(kit.st);
  return kit;
};
/** The save as a town from before this order has it: no word of what is unlocked, and these ships of hers. */
const older = (st: Stage, kinds: readonly string[], yard: string, building: string | null = null): void => {
  const s = JSON.parse(JSON.stringify(st.e.snapshot())) as Save;
  delete s.sea.unlocked;
  s.ships = [...kinds.map((kind, i) => ({ id: i + 1, kind, state: 'idle', startedAt: 0, yard, route: null })), ...(building ? [{ id: 90, kind: building, state: 'building', startedAt: st.clock - 1000, yard, route: null }] : [])];
  s.nextShip = 91;
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  tellSea(st);
  st.look();
  st.tick(0.25);
};
const locked = (st: Stage, i = 0): string[] => st.e.yards()[i]!.offers.filter((x) => x.unlock > 0).map((x) => x.kind);
const mine = (kinds: readonly string[]): string[] => SHIP_LIST.filter((k) => SHIPS[k].unlock > 0 && !kinds.includes(k));

test.each(sized([1, 6], [1, 2, 3, 4, 5, 6]))('a yard of size %i from an old save: her ships stay and are unlocked, and any ship can be built there', (tier) => {
  const kit = stage(), { st } = kit;
  if (tier === 6) ironCityHers(kit);
  st.grant({ setGold: 9000, setBlocks: 500 });
  if (!buildTier(st, tier) && !(tier < 3 && buildTier(st, tier, 2))) throw new Error(`no room for a yard of size ${tier}`);
  st.grant({ setGold: 100_000, setBlocks: 2000 });
  tellSea(st);
  st.look();
  const had = ['skiff', 'frigate', 'galleon'], key = st.e.yards()[0]!.key;
  older(st, had, key);
  expect(st.e.yards()[0]!.slip).toBe(tier);
  expect(st.e.gold).toBeGreaterThanOrEqual(100_000);
  expect(st.e.ships().map((x) => x.kind)).toEqual(had);
  expect(locked(st)).toEqual(mine(had));
  // Unlocked once with gold alone; each ship of it for its own gold and Blocks; one on the slip at a time.
  st.grant({ setGold: 100_000, setBlocks: 2000 });
  tellSea(st);
  st.look();
  expect(st.e.buildShip(key, 'ironclad')).toBe(false);
  expect(st.e.unlockShip('ironclad')).toBe(true);
  expect([st.e.gold, st.e.blocks]).toEqual([100_000 - SHIPS.ironclad.unlock, 2000]);
  expect(st.e.unlockShip('ironclad')).toBe(false);
  expect(st.e.buildShip(key, 'ironclad')).toBe(true);
  expect(st.e.buildShip(key, 'skiff')).toBe(false);
  expect([st.e.gold, st.e.blocks]).toEqual([100_000 - SHIPS.ironclad.price, 2000 - shipBlocks('ironclad')]);
}, 120_000);

test('an older town’s boathouse is a small shipyard: its build goes on, its boats are hers and unlocked; its broken slip builds nothing', () => {
  const { st } = stage();
  const y = layBoatyard(st, st.fire.x, st.fire.z, 1)!;
  st.grant({ setGold: 5000, setBlocks: 300 });
  older(st, [...BOAT_KINDS].slice(0, 8), y.key, 'submersible');
  const at = st.e.yards().findIndex((x) => x.key === y.key);
  expect(st.e.ships()).toHaveLength(9);
  expect(st.e.yards()[at]!.building).toBe(90);
  // (All light boats but the last two of the list are hers, and the one on the slip.)
  expect(locked(st, at)).toEqual(mine([...BOAT_KINDS.slice(0, 8), 'submersible']));
  for (let i = 0; i < 4 * 200 && st.e.yards()[at]!.building !== null; i++) st.tick(0.25);
  expect(st.e.ships().find((x) => x.id === 90)?.state).toBe('idle');
  st.grant({ setGold: 5000, setBlocks: 300 });
  tellSea(st);
  st.look();
  expect(st.e.unlockShip('frigate')).toBe(true);
  const slip = y.pieces!.find((q) => q.kind === 'slip')!, end = slip.cols[slip.cols.length - 1]!;
  st.b.erase(end.x, 0, end.z);
  st.look();
  expect(st.e.buildShip(y.key, 'frigate')).toBe(false);
  st.b.block('dock', end.x, 0, end.z);
  st.look();
  expect(st.e.buildShip(y.key, 'frigate')).toBe(true);
  // Kept through a save, and past the loss of every ship she has.
  const s = JSON.parse(JSON.stringify(st.e.snapshot())) as Save;
  s.ships = [];
  st.e = st.fresh(s as unknown as Record<string, unknown>);
  tellSea(st);
  st.look();
  expect(locked(st, at)).toEqual(mine([...BOAT_KINDS.slice(0, 8), 'submersible', 'frigate']));
}, 120_000);
