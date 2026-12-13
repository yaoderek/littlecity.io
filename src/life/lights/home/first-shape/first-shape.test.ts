// The first shape's rules (./first-shape.rules.ts) on the prepared landing (the second-block scene's stage):
// one roof is nothing; a second Block beside it or on top is a Discovery once and pays Blocks; an old town
// opens with nothing new.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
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

describe('the first shape', () => {
  test('one roof is no Discovery; a Block beside it is the Long house, once, and pays Blocks', () => {
    const { st, told, set } = landing(7);
    expect(told).toEqual([]);
    expect(contentOf(st.e, rules)!.found()).toEqual([]);
    const before = st.e.blocks;
    set(1, 0, 0);
    expect(told.filter((d) => d.entry === SHAPE_ENTRY.beside)).toEqual([{ entry: SHAPE_ENTRY.beside, blocks: PAY.first, gold: 0 }]);
    // (The Block set down is spent, and the Discovery pays.)
    expect(st.e.blocks).toBe(before - 1 + PAY.first);
    set(2, 0, 0);
    expect(told.filter((d) => d.entry === SHAPE_ENTRY.beside)).toHaveLength(1);
    expect(contentOf(st.e, rules)!.found()).toEqual(['beside']);
  });

  test('a Block on top is the Tall house; the other shape later pays the smaller prize', () => {
    const { st, told, set } = landing(3);
    set(0, 1, 0);
    expect(told.filter((d) => d.entry.startsWith('first-shape.'))).toEqual([{ entry: SHAPE_ENTRY.top, blocks: PAY.first, gold: 0 }]);
    set(0, 0, 1);
    expect(told.filter((d) => d.entry.startsWith('first-shape.')).at(-1)).toEqual({ entry: SHAPE_ENTRY.beside, blocks: PAY.next, gold: 0 });
    expect(contentOf(st.e, rules)!.found()).toEqual(['beside', 'top']);
  });

  test('saved and loaded: found stays found; a broken bag never throws', () => {
    const { st, set } = landing(7);
    set(1, 0, 0);
    const snap = st.e.snapshot() as Record<string, unknown>;
    const again = createEmpire(7, JSON.parse(JSON.stringify(snap)), 0, [rules]);
    expect(contentOf(again, rules)!.found()).toEqual(['beside']);
    for (const bad of [null, 7, 'x', [], { beside: 'yes', top: 3 }]) {
      const e = createEmpire(7, { ...JSON.parse(JSON.stringify(snap)), content: { 'first-shape': bad } }, 0, [rules]);
      expect(() => contentOf(e, rules)!.found()).not.toThrow();
    }
  });

  test('a town saved before this existed opens with both marked found and nothing paid', () => {
    const { st } = landing(7);
    const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown> & { content?: Record<string, unknown> };
    delete snap.content?.['first-shape'];
    expect(Number(snap.played)).toBeGreaterThan(0);
    const e = createEmpire(7, snap, 0, [rules]);
    expect(contentOf(e, rules)!.found()).toEqual(['beside', 'top']);
  });
});
