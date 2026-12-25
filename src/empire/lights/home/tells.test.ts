import { describe, expect, test } from 'vitest';
import { inChapter4, orchardTown, town } from '../testing';

describe('a building of hers says what it makes (Home 31)', () => {
  const { e } = inChapter4(100);
  const t = town(orchardTown);
  test('a place that earns: its kind and its own rate', () => {
    const p = e.producers().find((x) => x.rate > 0)!;
    const [cell] = [...t.world.blocks.keys()].filter((c) => e.tells!(c, null, [c])?.kind === p.kind);
    expect(cell).toBeDefined();
    expect(e.tells!(cell!, null, [cell!])!.gold).toBeCloseTo(p.rate);
  });
  test('the homes together house everyone the town has room for', () => {
    let people = 0;
    t.shape.structures.forEach((s, id) => (people += e.tells!(s.cells[0]!, id, s.cells)?.people ?? 0));
    expect(people).toBe(e.homes);
  });
  test('nothing of hers: nothing said', () => {
    const c = [...t.world.blocks.keys()][0]!;
    expect(e.tells!(c + 400000, null, [])).toBeNull();
  });
});
