// (World 17) Never lose a town: ./fixtures/before-ridges.json.gz is a real save lights/main's code wrote before the
// mountains had ridges (./fixtures/make-before-ridges-save.mjs): a town high on Greycrown, one at its foot, one on Strand
// Fell, ground she cut and raised there, two ships lying off. It opens on the very land it was made with: every column,
// piece, ship, place and light as that code opened it (a hash of each part, taken by that code). A new Empire has the
// ridges, on the same coasts.
import '@/life/lights/towns/grow';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { afterAll, describe, expect, test } from 'vitest';
import { bootLights, runLights, type Shelf } from '@/app/lights';
import { resolveShape } from '@/resolve/index';
import { keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { inNear } from './chart';
import { LANDING } from './empire-world';
import { geography } from './geography/geography';
import { outerHash } from './relay';
import { toRecord, type EmpireRecord } from './save';

afterAll(() => {
  setMapSize(48);
  setBuildGate(null);
});

type Saved = {
  rec: Omit<EmpireRecord, 'seen'> & { seen: { runs: [number, number][] }; state: { landing: number; outer: number; voyage: { ships: unknown }; empire: { baseSeq: number } } };
  opened: Record<'height' | 'material' | 'shelf' | 'blocks' | 'floors' | 'edges' | 'land' | 'seen' | 'state' | 'plan', string>;
};
const { rec, opened } = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/before-ridges.json.gz', import.meta.url))).toString()) as Saved;
const seen = new Uint8Array(rec.size * rec.size);
for (const [from, n] of rec.seen.runs) seen.fill(1, from, from + n);
const sha = (x: string | Uint8Array): string => createHash('sha1').update(x).digest('hex');
const shelfOf = (r: unknown): Shelf & { rows: Map<string, unknown> } => {
  const rows = new Map<string, unknown>(r ? [['main', r]] : []);
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (q) => (rows.set(q.id, structuredClone(q)), true) };
};
const NOW = 1_900_000_000_000;

describe('an Empire saved before the mountains had ridges', () => {
  test('opens on its own land, all of it as it was, and is saved so again', async () => {
    const shelf = shelfOf({ ...structuredClone(rec), seen: seen.slice() });
    let boot = (await bootLights(new URLSearchParams('empire=1'), NOW, async () => shelf))!;
    const hers = rec.blocks.filter((b) => b[4] >= rec.state.empire.baseSeq);
    const at = (c: number): number => keyX(c as CellKey) + keyZ(c as CellKey) * rec.size;
    expect(hers).toHaveLength(92);
    // Most of her pieces abroad stand high on a mountain whose ground is another in a new Empire.
    const now = geography(5);
    expect(hers.filter(([c]) => !inNear(keyX(c as CellKey), keyZ(c as CellKey)) && now.height[at(c)] !== keyY(c as CellKey)).length).toBeGreaterThan(20);
    for (let again = 0; again < 2; again++) {
      expect(boot.fresh).toBe(false);
      expect(boot.say).toEqual([]);
      expect(boot.state.landing).toBe(7);
      for (const [c, kind, color, rot, seq] of hers) {
        expect(boot.world.blocks.get(c as CellKey)).toMatchObject({ kind, color, rot, seq });
        expect(boot.terrain.height[at(c)]).toBe(keyY(c as CellKey));
      }
      const b = boot;
      const parts = {
        height: sha(b.terrain.height), material: sha(b.terrain.material), shelf: sha(b.terrain.shelf!),
        blocks: sha(JSON.stringify([...b.world.blocks])), floors: sha(JSON.stringify([...b.world.floors])), edges: sha(JSON.stringify([...b.world.edges])),
        land: sha(JSON.stringify([...b.world.terrainEdits!])), seen: sha(b.seen), plan: sha(JSON.stringify(b.plan)),
      };
      const { state, ...rest } = opened;
      expect(parts).toEqual(rest);
      expect((b.state.voyage as { ships: unknown }).ships).toEqual(rec.state.voyage.ships);
      if (again) break;
      expect(sha(JSON.stringify(b.state))).toBe(state);
      // Saved as the game saves it, and opened once more.
      const run = runLights(b, b.world, resolveShape(b.world, b.terrain), () => {}, () => NOW + 1000);
      run.flush();
      await new Promise((r) => setTimeout(r, 30));
      run.dispose();
      // (What she sees from where she stands may be more than was saved: the rest is compared.)
      const kept = shelf.rows.get('main') as EmpireRecord;
      expect(kept.v).toBe(1);
      for (let i = 0; i < seen.length; i++) if (seen[i] && !kept.seen[i]) throw new Error(`what she had seen at ${i} is lost`);
      kept.seen = seen.slice();
      boot = (await bootLights(new URLSearchParams('empire=1'), NOW + 2000, async () => shelf))!;
    }
  }, 60_000);

  test('a new Empire is begun on the ridges, on a landing no older build takes for its own', async () => {
    const shelf = shelfOf(null);
    const b = (await bootLights(new URLSearchParams('empire=1&seed=7'), NOW, async () => shelf))!;
    expect(b.fresh).toBe(true);
    expect(b.state).toMatchObject({ landing: LANDING, outer: outerHash(LANDING) });
    expect(LANDING).toBe(8);
    expect(outerHash(8)).not.toBe(outerHash(7));
    expect(outerHash(7)).toBe(rec.state.outer);
    expect(toRecord('main', b.world, b.plan.size, b.seen, b.state, NOW).v).toBe(2);
    expect(toRecord('main', b.world, b.plan.size, b.seen, { landing: 7 }, NOW).v).toBe(1);
  }, 60_000);

  test('the two lands share every coast, river and depth of water, to the column', () => {
    const old = geography(4), now = geography(5);
    expect(sha(now.shelf)).toBe(sha(old.shelf));
    for (let k = 0; k < old.height.length; k++) {
      if (!old.height[k] !== !now.height[k]) throw new Error(`the coast moved at ${k}`);
      if (!old.height[k] && old.material[k] !== now.material[k]) throw new Error(`the water changed at ${k}`);
    }
  }, 60_000);
});
