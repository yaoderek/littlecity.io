// The bread chain's field (./bread.rules.ts): four Garden squares of hers for one Block, asked of `allows` and charged
// as the rules see them; taken up, given back; never the world's own gardens.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import type { Edit } from '@/core/world';
import { Stage } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { firstRoof } from '../scenes/second-block.scene';
import rules from './bread.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

/** A landing on seed 7 with Blocks to spend, and open ground a few columns from the first roof. */
function landing() {
  const st = new Stage(7);
  const [x, z] = firstRoof(st);
  st.grant({ setBlocks: 3 });
  st.tick(0.1);
  return { st, x: x + 3, z: z + 3 };
}

/** Her hand laying Garden on these columns: asked of the empire, laid as answered, shown to the rules. */
function lay(st: Stage, cols: readonly (readonly [number, number])[]): number {
  const edits: Edit[] = cols.map(([x, z]) => ({ type: 'placeFloor', cell: key(x, st.b.floorLevel(x, z), z), floor: 'garden' }));
  const a = st.e.allows(edits);
  if (!a.ok) return 0;
  for (const e of a.edits) st.b.edit(e);
  st.look();
  st.tick(0.5);
  return a.edits.length;
}

const FOUR = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
const four = (x: number, z: number): [number, number][] => FOUR.map(([dx, dz]) => [x + dx, z + dz]);

test('four Garden squares for one Block: taken up it comes back, kept in the save; with no Blocks left none is laid', () => {
  const { st, x, z } = landing();
  const b0 = st.e.blocks;
  lay(st, four(x, z));
  expect(st.e.blocks).toBe(b0 - 1);
  // Saved: her squares and their charge; a broken bag never throws.
  const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as { content: Record<string, unknown> };
  expect(snap.content.bread).toEqual({ mine: expect.any(Array), charged: 1, old: 0 });
  expect(rules.read({ mine: 'x', charged: -3 })).toEqual({ mine: [], charged: 0, old: 0 });
  expect(rules.read(undefined)).toEqual({ mine: [], charged: 0, old: 0 });
  for (const [cx, cz] of four(x, z)) st.b.eraseFloor(cx, cz);
  st.look();
  st.tick(0.5);
  expect(contentOf(st.e, rules)!.squares()).toBe(0);
  expect(st.e.blocks).toBe(b0);
  st.grant({ setBlocks: 0 });
  st.tick(0.1);
  expect(st.e.blocks).toBe(0);
  expect(st.e.allows([{ type: 'placeFloor', cell: key(x, st.b.floorLevel(x, z), z), floor: 'garden' }]).ok).toBe(false);
  // Laid by the world (a scene's, the towns in the mist): not hers, never charged.
  st.b.garden(x, z, x + 1, z + 1);
  st.look();
  st.tick(0.5);
  expect(st.e.blocks).toBe(0);
});
