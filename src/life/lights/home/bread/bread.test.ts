// The bread chain's field (./bread.rules.ts): four Garden squares of hers for one Block, asked of `allows` and charged
// as the rules see them; taken up, given back; never the world's own gardens. And the chain's other price: the
// Windmill in Blocks.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import type { Edit } from '@/core/world';
import { Stage } from '@/app/lights-ready';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { IN_BLOCKS } from '@/empire/lights/home/tuning';
import { setBuildGate } from '@/world/world';
import { firstRoof } from '../scenes/second-block.scene';
import rules, { FIELD, fieldBlocks } from './bread.rules';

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

describe('the field: four Garden squares for one Block', () => {
  test('one patch of four is one Block; the fifth square is the next Block', () => {
    const { st, x, z } = landing();
    const b0 = st.e.blocks;
    expect(lay(st, four(x, z))).toBe(4);
    expect(contentOf(st.e, rules)!.squares()).toBe(4);
    expect(st.e.blocks).toBe(b0 - 1);
    expect(contentOf(st.e, rules)!.costOf(1)).toBe(1);
    expect(lay(st, [[x + 2, z]])).toBe(1);
    expect(st.e.blocks).toBe(b0 - 2);
    expect(contentOf(st.e, rules)!.costOf(3)).toBe(0);
    expect(fieldBlocks(FIELD.squares * 3)).toBe(3);
  });

  test('with no Blocks left, no new patch is laid', () => {
    const { st, x, z } = landing();
    st.grant({ setBlocks: 0 });
    st.tick(0.1);
    expect(st.e.blocks).toBe(0);
    const a = st.e.allows([{ type: 'placeFloor', cell: key(x, st.b.floorLevel(x, z), z), floor: 'garden' }]);
    expect(a.ok).toBe(false);
  });

  test('taken up, its Block comes back; the world’s own gardens never cost', () => {
    const { st, x, z } = landing();
    const b0 = st.e.blocks;
    lay(st, four(x, z));
    expect(st.e.blocks).toBe(b0 - 1);
    for (const [cx, cz] of four(x, z)) st.b.eraseFloor(cx, cz);
    st.look();
    st.tick(0.5);
    expect(contentOf(st.e, rules)!.squares()).toBe(0);
    expect(st.e.blocks).toBe(b0);
    // Laid by the world (a scene's, the towns in the mist): not hers.
    st.b.garden(x, z, x + 1, z + 1);
    st.look();
    st.tick(0.5);
    expect(st.e.blocks).toBe(b0);
  });

  test('saved and loaded: her squares and their charge are kept; a broken bag never throws', () => {
    const { st, x, z } = landing();
    lay(st, four(x, z));
    const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as { content: Record<string, unknown> };
    expect(snap.content.bread).toEqual({ mine: expect.any(Array), charged: 1 });
    expect(rules.read({ mine: 'x', charged: -3 })).toEqual({ mine: [], charged: 0 });
    expect(rules.read(undefined)).toEqual({ mine: [], charged: 0 });
  });
});

describe('the Windmill', () => {
  test('costs Blocks, never gold', () => {
    const { st } = landing();
    expect(st.e.priceInBlocks('windmill')).toBe(IN_BLOCKS.windmill);
    expect(st.e.priceInBlocks('stall')).toBe(1);
    st.grant({ setBlocks: 5 });
    st.tick(0.1);
    expect(st.e.buySpecial('windmill')).toBe(true);
    expect(st.e.blocks).toBe(5 - IN_BLOCKS.windmill!);
  });
});
