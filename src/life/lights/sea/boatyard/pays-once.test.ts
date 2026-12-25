// The Boatyard takes its gold once, and builds one boat at a time for one price, its Blocks with it; its slip broken, it builds
// nothing and comes back with its Dock. (Kept from the scenes' test, Platform 34.)
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readyScene, type Stage } from '@/app/lights-ready';
import { layBoatyard } from '@/app/ready/boatyard-kit';
import { setMapSize } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { shipBlocks } from '@/empire/lights/sea/tuning';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import boatyard from './scenes/boatyard.scene';

beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

test('gold once for the yard, once for a boat and its Blocks; a broken slip is mended by its Dock', () => {
  let st!: Stage;
  readyScene(boatyard.from, 7, 1_760_000_000_000, [], { ...boatyard, make: (kit) => ((st = kit.st), kit.look) });
  st.grant({ setGold: SPECIAL.boatyard.price, setBlocks: 12 });
  st.look();
  const y = layBoatyard(st, st.fire.x, st.fire.z, 1)!;
  expect(st.e.blocks).toBe(12);
  st.grant({ gold: 5000, setBlocks: 12 + shipBlocks('sloop') });
  expect(st.e.buildShip(y.key, 'sloop')).toBe(true);
  const paid = st.e.gold;
  expect(st.e.blocks).toBe(12);
  expect(st.e.buildShip(y.key, 'sloop')).toBe(false);
  expect(st.e.gold).toBe(paid);
  for (let i = 0; i < 200 && st.e.ships().some((s) => s.state === 'building'); i++) st.tick(0.25);
  expect(st.e.ships().filter((s) => s.kind === 'sloop' && s.state === 'idle')).toHaveLength(1);
  const slip = y.pieces!.find((q) => q.kind === 'slip')!, end = slip.cols[slip.cols.length - 1]!;
  st.b.erase(end.x, 0, end.z);
  st.look();
  expect(st.e.buildShip(y.key, 'sloop')).toBe(false);
  st.b.block('dock', end.x, 0, end.z);
  st.look();
  expect(st.e.boatyards()[0]).toMatchObject({ slip: 1 });
}, 60_000);
