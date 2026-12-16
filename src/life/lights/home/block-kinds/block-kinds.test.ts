// The block kinds on the bar (./block-kinds.rules.ts): House and Dock from the start, the rest as the Almanac shows
// buildings made of them; a kind she set down stays; kept with the save; an old empire keeps its whole bar.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { firstRoof } from '../scenes/second-block.scene';
import rules, { GATED } from './block-kinds.rules';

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
  const y = st.b.onTerrain(x, z) - 1;
  const set = (kind: 'house' | 'tower' | 'dock', dx: number, dy: number, dz: number): void => {
    st.b.block(kind, x + dx, y + dy, z + dz, { color: 2 });
    st.look();
    st.tick(1);
  };
  return { st, set };
}

describe('the block kinds on the bar', () => {
  test('a new empire: House, Dock and Tree; nothing the Almanac has not shown', () => {
    const { st } = landing(7);
    const k = contentOf(st.e, rules)!;
    for (const kind of ['house', 'dock', 'tree', 'erase', 'stall']) expect(k.shows(kind)).toBe(true);
    for (const kind of GATED) expect(k.shows(kind)).toBe(false);
    expect(k.kinds()).toEqual([]);
  });

  test('the kinds a building in "To try next" is made of come once, the Build drawer\'s first', () => {
    const { st } = landing(7);
    const k = contentOf(st.e, rules)!;
    expect(k.unlock(['house', 'plaza', 'marble', 'marble'])).toEqual(['marble', 'plaza']);
    expect(k.unlock(['marble', 'plaza', 'path'])).toEqual(['path']);
    expect(k.shows('marble')).toBe(true);
    expect(k.shows('pillar')).toBe(false);
    expect(k.kinds()).toEqual(['marble', 'plaza', 'path']);
  });

  test('a kind she set down herself stays on the bar', () => {
    const { st, set } = landing(7);
    set('tower', 1, 0, 0);
    expect(contentOf(st.e, rules)!.shows('tower')).toBe(true);
  });

  test('saved and loaded: what came stays; a broken bag never throws', () => {
    const { st } = landing(7);
    contentOf(st.e, rules)!.unlock(['stairs']);
    const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown>;
    const again = createEmpire(7, snap, 0, [rules]);
    expect(contentOf(again, rules)!.kinds()).toEqual(['stairs']);
    for (const bad of [null, 7, 'x', [], { kinds: 'pillar' }, { kinds: [3, 'nope', 'arch'] }]) {
      const e = createEmpire(7, { ...snap, content: { ...(snap.content as object), 'block-kinds': bad } }, 0, [rules]);
      expect(() => contentOf(e, rules)!.shows('arch')).not.toThrow();
    }
    const odd = createEmpire(7, { ...snap, content: { ...(snap.content as object), 'block-kinds': { kinds: [3, 'nope', 'arch'] } } }, 0, [rules]);
    expect(contentOf(odd, rules)!.kinds()).toEqual(['arch']);
  });

  test('an empire saved before this existed keeps its whole bar', () => {
    const { st } = landing(7);
    const snap = JSON.parse(JSON.stringify(st.e.snapshot())) as Record<string, unknown> & { content?: Record<string, unknown> };
    delete snap.content?.['block-kinds'];
    expect(Number(snap.played)).toBeGreaterThan(0);
    const e = createEmpire(7, snap, 0, [rules]);
    for (const kind of GATED) expect(contentOf(e, rules)!.shows(kind)).toBe(true);
  });
});
