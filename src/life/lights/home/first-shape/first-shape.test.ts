// The first shape's rules (./first-shape.rules.ts) on the prepared landing (the second-block scene's stage):
// one roof is nothing; a second Block beside it or on top is a Discovery once and pays Blocks; an old town
// opens with nothing new.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { firstRoof } from '../scenes/second-block.scene';
import rules, { PAY, SHAPE_ENTRY } from './first-shape.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

function landing(seed: number) {
  const st = new Stage(seed);
  const [x, z] = firstRoof(st);
  const told: { entry: string; blocks: number; gold: number }[] = [];
  const listen = (): void => void st.e.on('discovered', (d) => told.push({ entry: d.entry, blocks: d.blocks, gold: d.gold }));
  listen();
  const y = st.b.onTerrain(x, z) - 1;
  const set = (dx: number, dy: number, dz: number): void => {
    st.b.block('house', x + dx, y + dy, z + dz, { color: 2 });
    st.look();
    st.tick(1);
  };
  return { st, told, set };
}

test('the first shape: a Block beside the first roof pays Blocks once, is kept in the save, and an old town opens with nothing new', () => {
  const { st, told, set } = landing(7);
  const bare = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown> & { content?: Record<string, unknown> };
  expect(contentOf(st.e, rules)!.found()).toEqual([]);
  const before = st.e.blocks;
  set(1, 0, 0);
  expect(told.filter((d) => d.entry === SHAPE_ENTRY.beside)).toEqual([{ entry: SHAPE_ENTRY.beside, blocks: PAY.first, gold: 0 }]);
  // (The Block set down is spent, and the Discovery pays.)
  expect(st.e.blocks).toBe(before - 1 + PAY.first);
  set(2, 0, 0);
  expect(told.filter((d) => d.entry === SHAPE_ENTRY.beside)).toHaveLength(1);

  // Saved and loaded: found stays found; a broken bag never throws.
  const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown>;
  expect(contentOf(createEmpire(7, snap, 0, [rules]), rules)!.found()).toEqual(['beside']);
  for (const bad of [null, 7, 'x', [], { beside: 'yes', top: 3 }]) {
    const e = createEmpire(7, { ...structuredClone(snap), content: { 'first-shape': bad } }, 0, [rules]);
    expect(() => contentOf(e, rules)!.found()).not.toThrow();
  }

  // A town saved before this existed: both marked found, nothing paid.
  delete bare.content?.['first-shape'];
  expect(Number(bare.played)).toBeGreaterThan(0);
  expect(contentOf(createEmpire(7, bare, 0, [rules]), rules)!.found()).toEqual(['beside', 'top']);
});
