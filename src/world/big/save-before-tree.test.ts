// (World 20) Never lose a town: an Empire saved while the World Tree was still built of blocks opens with the living one in its place,
// no block of the old one left, and every piece of hers on that island where she put it.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, expect, test } from 'vitest';
import { bootLights, type Shelf } from '@/app/lights';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { onOwnMap } from '@/life/lights/wonders/kit';
import { makeWorldTree } from '@/life/lights/wonders/world-tree';
import { setBuildGate } from '@/world/world';
import { slotBox, slotOf } from './chart';
import { onlyRecipes, outerHash } from './relay';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

// (A real save, from before the Cathedral, the Colossus, the Great Lighthouse and the tree were made anew.)
const saved = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/before-cathedral-2.json.gz', import.meta.url))).toString());

test.each([['as it was', null], ['with only the tree old', { 'great-lighthouse': 2, 'world-tree': 1 }]] as const)('a save %s opens with the living tree, and hers on its island', async (_, was) => {
  const save = structuredClone(saved);
  setMapSize(save.size);
  if (was) save.state.outer = outerHash(7, was);
  expect(onlyRecipes(save.state.outer, 7)).toContain('world-tree');
  const [x0, z0] = slotBox(slotOf('world-tree')!), n = 80;
  const inside = (c: CellKey): boolean => keyX(c) >= x0 && keyX(c) < x0 + n && keyZ(c) >= z0 && keyZ(c) < z0 + n;
  // Her pieces: five in the place of old houses at its foot, and one up on a garden of the old tree, where the new one has leaves.
  const old = save.blocks.filter((b: number[]) => inside(b[0] as CellKey)), low = old.filter((b: number[]) => keyY(b[0] as CellKey) === 2).slice(0, 5), high = old.find((b: number[]) => keyY(b[0] as CellKey) === 30);
  expect(low.length).toBe(5);
  expect(high).toBeTruthy();
  const cells = new Set<CellKey>([...low, high].map((b) => b[0])), columns = new Set([...cells].map((c) => `${keyX(c)} ${keyZ(c)}`));
  save.blocks = save.blocks.filter((b: number[]) => !cells.has(b[0] as CellKey));
  const hers = [...cells].map((c) => [c, 'auto', 2, 0, save.nextSeq++, 0, 0]);
  save.blocks.push(...hers);
  const seen = new Uint8Array(save.size * save.size);
  for (const [from, k] of save.seen.runs) seen.fill(1, from, from + k);
  const rows = new Map<string, unknown>([['main', { ...save, seen: seen.slice() }]]);
  const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
  const boot = (await bootLights(new URLSearchParams('empire=1'), 1_800_000_000_000, async () => shelf))!;
  expect(boot.fresh).toBe(false);
  expect(boot.seen).toEqual(seen);
  for (const [c, kind, color, rot, seq] of hers) expect(boot.world.blocks.get(c as CellKey)).toMatchObject({ kind, color, rot, seq });
  // All else there is the new tree's, all of it but what would stand in a column of hers.
  const w = makeWorldTree(), want = onOwnMap(n, () => w.blocks.map(([c, b]) => [keyX(c), keyY(c), keyZ(c), b.kind] as const)).filter(([x, , z]) => !columns.has(`${x0 + x} ${z0 + z}`)).map(([x, y, z, kind]) => `${key(x0 + x, y, z0 + z)} ${kind}`).sort();
  const got = [...boot.world.blocks].filter(([c]) => inside(c as CellKey) && !columns.has(`${keyX(c as CellKey)} ${keyZ(c as CellKey)}`)).map(([c, b]) => `${c} ${b.kind}`).sort();
  expect(got).toEqual(want);
}, 60_000);
