// (World 18) Never lose a town: an Empire saved while the Colossus was still built of blocks opens with what she had seen, and the
// new giant stands in the old one's place, no stone of the old one left. The save is ./save-before-cathedral.test.ts's own, a real
// one from before both, and the same marked as one of between the two.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, expect, test } from 'vitest';
import { bootLights, type Shelf } from '@/app/lights';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { makeColossus } from '@/life/lights/wonders/colossus';
import { onOwnMap } from '@/life/lights/wonders/kit';
import { setBuildGate } from '@/world/world';
import { slotBox, slotOf } from './chart';
import { onlyRecipes, outerHash } from './relay';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

const saved = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/before-cathedral-2.json.gz', import.meta.url))).toString());

test('a save from before the new Colossus is known as one with only that wonder changed', () => {
  expect(onlyRecipes(outerHash(7, { colossus: 1, 'great-lighthouse': 1 }), 7)).toEqual(['colossus', 'great-lighthouse']);
});

test.each([['before both', null], ['between the two', { colossus: 1, 'great-lighthouse': 1 }], ['before the drawn Great Lighthouse', { 'great-lighthouse': 1 }]] as const)('a save of %s opens with the new giant, all she had seen kept', async (_, was) => {
  const save = structuredClone(saved);
  if (was) save.state.outer = outerHash(7, was);
  const seen = new Uint8Array(save.size * save.size);
  for (const [from, n] of save.seen.runs) seen.fill(1, from, from + n);
  const rows = new Map<string, unknown>([['main', { ...save, seen: seen.slice() }]]);
  const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
  const boot = (await bootLights(new URLSearchParams('empire=1'), 1_800_000_000_000, async () => shelf))!;
  expect(boot.fresh).toBe(false);
  expect(boot.seen).toEqual(seen);
  const w = makeColossus(), [x0, z0] = slotBox(slotOf('colossus')!);
  // (She had won it in this save: its harbour's cannons are not stood again, ./relay.ts.)
  const want = onOwnMap(w.across, () => w.blocks.filter(([, b]) => b.kind !== 'cannon').map(([c, b]) => [keyX(c), keyY(c), keyZ(c), b.kind] as const)).map(([x, y, z, kind]) => `${key(x0 + x, y, z0 + z)} ${kind}`).sort();
  const got = [...boot.world.blocks].filter(([c]) => { const x = keyX(c as CellKey) - x0, z = keyZ(c as CellKey) - z0; return x >= 0 && z >= 0 && x < w.across && z < w.across; }).map(([c, b]) => `${c} ${b.kind}`).sort();
  expect(got).toEqual(want);
}, 60_000);
