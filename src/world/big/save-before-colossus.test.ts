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
import { generateEmpireWorld } from './empire-world';
import { onlyRecipes, outerHash } from './relay';
import { wonderVersion } from './wonders';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

const saved = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/before-cathedral-2.json.gz', import.meta.url))).toString());

test('a save from before the new Colossus is known as one with only that wonder changed', () => {
  expect(onlyRecipes(outerHash(7, { colossus: 1, 'great-lighthouse': 1, 'world-tree': 1 }), 7)).toEqual(['colossus', 'great-lighthouse', 'world-tree']);
  // Every version of the last ring a preview kept: only its own water is laid anew.
  for (let v = 2; v < wonderVersion('great-lighthouse'); v++) expect(onlyRecipes(outerHash(7, { 'great-lighthouse': v }), 7)).toEqual(['great-lighthouse']);
});

// (Lighthouses 11) The Great Lighthouse's water is laid anew for its drawn tower: what a player built on that island stays.
test('pieces of hers on the Great Lighthouse\'s island stay where she put them', async () => {
  const save = structuredClone(saved);
  setMapSize(save.size);
  const at = slotOf('great-lighthouse')!, [x0, z0, x1, z1] = slotBox(at);
  const { terrain } = generateEmpireWorld(save.seed, { landing: 7 });
  const column = (x: number, z: number): number => x + z * save.size;
  const taken = new Set(save.blocks.map((b: number[]) => column(keyX(b[0] as CellKey), keyZ(b[0] as CellKey))));
  const bare: [number, number][] = [];
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (terrain.height[column(x, z)]! > 0 && !taken.has(column(x, z))) bare.push([x, z]);
  // Six on bare ground all over it, and one in its very middle, where its tower stands.
  const spots = [...[0, 0.2, 0.4, 0.6, 0.8, 0.99].map((k) => bare[Math.floor(k * bare.length)]!), [at.x, at.z] as [number, number]];
  save.blocks = save.blocks.filter((b: number[]) => !(keyX(b[0] as CellKey) === at.x && keyZ(b[0] as CellKey) === at.z));
  const hers = spots.map(([x, z]) => [key(x, terrain.height[column(x, z)]!, z), 'auto', 2, 0, save.nextSeq++, 0, 0]);
  // (World 24) Two on islands that the last ring has taken the place of, as they stood: one where its wall runs, one in its field.
  const gone = [[at.x - 95, at.z, 2], [at.x - 75, at.z, 4]] as const;
  save.ground = [...(save.ground ?? []), ...gone.map(([x, z, h]) => [column(x, z), h, 2])];
  save.blocks = save.blocks.filter((b: number[]) => !gone.some(([x, z]) => keyX(b[0] as CellKey) === x && keyZ(b[0] as CellKey) === z));
  for (const [x, z, h] of gone) hers.push([key(x, h, z), 'auto', 2, 0, save.nextSeq++, 0, 0]);
  save.blocks.push(...hers);
  save.state.outer = outerHash(7, { 'great-lighthouse': 1, 'world-tree': 1 });
  const seen = new Uint8Array(save.size * save.size);
  for (const [from, n] of save.seen.runs) seen.fill(1, from, from + n);
  const rows = new Map<string, unknown>([['main', { ...save, seen }]]);
  const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
  const boot = (await bootLights(new URLSearchParams('empire=1'), 1_800_000_000_000, async () => shelf))!;
  expect(boot.fresh).toBe(false);
  for (const [c, kind, color, rot, seq] of hers) {
    expect(boot.world.blocks.get(c as CellKey)).toMatchObject({ kind, color, rot, seq });
    const i = column(keyX(c as CellKey), keyZ(c as CellKey));
    expect(boot.terrain.height[i]).toBe(keyY(c as CellKey));
  }
}, 60_000);

// (World 27) v211 had the walled city's corner alone: a save of it opens with the whole city, and what she had shot of the corner is down.
// (Or with other places new as well, as the six ports are: another number.)
test.each([['the hill\'s shore', (): number => outerHash(7, { 'great-lighthouse': 7 })], ['only the city', (): number => outerHash(7, { 'great-lighthouse': 6 })], ['more', (): number => 12345]] as const)('what she had shot of the walled city in v211 stays shot, and in v220, %s changed since', async (_, outer) => {
  const save = structuredClone(saved);
  setMapSize(save.size);
  const { world } = generateEmpireWorld(save.seed, { landing: 7 }), [x0, z0] = slotBox(slotOf('great-lighthouse')!);
  const shot = [0, 1, 2].map((y) => key(x0 + 66, y, z0 + 22));
  save.blocks = save.blocks.filter((b: number[]) => !shot.includes(b[0] as CellKey));
  for (const c of shot) save.blocks.push([c, world.blocks.get(c)!.kind, world.blocks.get(c)!.color, 0, world.blocks.get(c)!.seq, 0, 7]);
  // (The wall over the hole stands.)
  for (const y of [3, 4, 5]) save.blocks.push([key(x0 + 66, y, z0 + 22), 'marble', 0, 0, world.blocks.get(key(x0 + 66, y, z0 + 22))!.seq, 0, 0]);
  // (World 29: a column shot down to its third level, where something else stood then: the wall there now is down to the same.)
  const cut = [3, 4, 5].map((y) => key(x0 + 67, y, z0 + 22));
  save.blocks = save.blocks.filter((b: number[]) => !cut.includes(b[0] as CellKey));
  save.blocks.push([cut[0], 'house', 0, 0, world.blocks.get(cut[0]!)!.seq, 0, 7]);
  save.state.outer = outer();
  const seen = new Uint8Array(save.size * save.size);
  const rows = new Map<string, unknown>([['main', { ...save, seen }]]);
  const shelf: Shelf = { get: async (id) => structuredClone(rows.get(id) ?? null), put: async (r) => (rows.set(r.id, structuredClone(r)), true) };
  const boot = (await bootLights(new URLSearchParams('empire=1'), 1_800_000_000_000, async () => shelf))!;
  for (const c of shot) expect(boot.world.blocks.get(c)).toMatchObject({ kind: 'marble', ruin: 7 });
  expect(boot.world.blocks.get(key(x0 + 66, 5, z0 + 22))?.ruin ?? 0).toBe(0);
  for (const c of cut) expect(boot.world.blocks.get(c)).toMatchObject({ kind: 'marble', ruin: 7 });
  expect(boot.world.blocks.get(key(x0 + 67, 2, z0 + 22))?.ruin ?? 0).toBe(0);
}, 60_000);

test.each([['before both', null], ['between the two', { colossus: 1, 'great-lighthouse': 1, 'world-tree': 1 }]] as const)('a save of %s opens with the new giant, all she had seen kept', async (_, was) => {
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
