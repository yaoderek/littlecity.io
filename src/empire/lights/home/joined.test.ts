// (Home 30) The more is built onto one, the more it is: works of a kind set side by side are one works, a level up; a dock
// pays by its size; and what is held beside one says what the two would be.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, setMapSize, type CellKey } from '@/core/grid';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { Stage } from '@/app/lights-ready';
import { lotFor, layWorks } from '@/app/ready/works-lots';
import { pier } from '@/life/lights/home/scenes/market-post.scene';
import { blocksAt, joinedWorks, levelOfSize } from './works';
import { FULL } from '../../../../tests/helpers/tier';

describe('the sums', () => {
  test('how many side by side make each level, and how many more the next wants', () => {
    expect([1, 2, 3, 4, 5, 9].map((n) => levelOfSize('sawpit', n))).toEqual([
      { level: 1, more: 1 }, { level: 2, more: 3 }, { level: 2, more: 2 }, { level: 2, more: 1 }, { level: 3, more: null }, { level: 3, more: null },
    ]);
    expect(levelOfSize('factory', 2)).toEqual({ level: 2, more: null });
    expect([4, 8, 16].map((n) => levelOfSize('pier', n).level)).toEqual([1, 2, 3]);
  });
  test('only the same kind, side by side, never corner to corner', () => {
    const at = (kind: 'sawpit' | 'quarry', x: number, z: number) => ({ key: `${kind}${x}`, kind, cells: [key(x, 1, z), key(x, 1, z + 1)] });
    const list = [at('sawpit', 5, 5), at('sawpit', 9, 9), at('sawpit', 6, 5), at('quarry', 7, 5), at('sawpit', 4, 7)];
    expect(joinedWorks(list).map((g) => g.map((p) => p.key))).toEqual([['sawpit5', 'sawpit6']]);
  });
});

describe('in a town', () => {
  let st: Stage;
  const make = async (): Promise<Stage> => {
    const { town } = await import('@/app/lights-ready');
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 9000, blocks: 300 });
    while (st.feedFire());
    st.look();
    return st;
  };
  beforeAll(async () => {
    await loadContentRules();
    st = await make();
  }, 90_000);
  afterAll(() => {
    setBuildGate(null);
    setMapSize(48);
  });
  test.runIf(FULL)('a second brickworks against the first makes one of level 2, said before it is set down; apart they are two', () => {
    const lot = lotFor(st, 'brickworks', st.fire.x, st.fire.z)!;
    const first = layWorks(st, lot), one = st.e.producers().find((p) => p.key === first)!.work!;
    // A square beside it, on the same ground: the rules only read the squares.
    const cells = [lot.house, ...lot.yard], near = cells.map((c) => key(keyX(c) + 1, keyY(c), keyZ(c)));
    const says = st.e.joins!('brickworks', near)!;
    expect(says).toMatchObject({ kind: 'brickworks', level: 2, more: 0 });
    expect(says.blocks).toBeGreaterThanOrEqual(blocksAt('brickworks', 2, one.good));
    expect(st.e.joins!('brickworks', [key(3, 1, 3)])).toBeNull();
    expect(st.e.joins!('sawpit', near)).toBeNull();
    // Laid there: the nearest place that touches it.
    let second: string | null = null;
    for (let r = 1; r <= 3 && !second; r++)
      for (const c of cells) for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
        if (second) break;
        const s = lotFor(st, 'brickworks', keyX(c) + dx, keyZ(c) + dz, { reach: 1 });
        if (s && st.e.joins!('brickworks', [s.house, ...s.yard])) second = layWorks(st, s);
      }
    expect(second).not.toBeNull();
    const ps = st.e.producers(), a = ps.find((p) => p.key === first)!.work!, b = ps.find((p) => p.key === second)!.work!;
    const [head, rest] = a.of ? [b, a] : [a, b];
    expect(head.level).toBe(2);
    expect(head.blocks).toBeGreaterThanOrEqual(says.blocks);
    expect(rest).toMatchObject({ blocks: 0, level: 2, next: null });
  });
  test('a dock pays by its size', () => {
    pier(st);
    const p = st.e.producers().find((q) => q.kind === 'pier')!;
    const c = Number(p.key.split('@')[1]) as CellKey, near = [key(keyX(c) + 1, 0, keyZ(c))];
    const held = st.e.joins!('dock', near, 16)!;
    expect(held).toMatchObject({ kind: 'pier', level: 3, more: 0 });
    expect(held.gold).toBeGreaterThan(p.rate);
    expect(st.e.joins!('dock', near, 1)!.more).toBeGreaterThan(0);
  });
});
