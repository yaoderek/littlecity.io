import { describe, expect, test } from 'vitest';
import { Quadtree, tileKey } from './quadtree';
import { TILE, TileCache } from './tile-cache';

const setup = () => {
  const q = new Quadtree([4, 2, 0], 16, 16);
  const c = new TileCache(q.total, (k) => q.index(k), q.keys);
  return { q, c };
};

describe('the tile cache', () => {
  test('states: absent, queued, ready, stale (still drawn), dropped', () => {
    const { c } = setup();
    const k = tileKey(2, 1, 1);
    expect(c.stateOf(k)).toBe(TILE.absent);
    c.queue(k);
    expect(c.stateOf(k)).toBe(TILE.queued);
    expect(c.ready(k)).toBe(false);
    c.set(k, 1000, 42, 1.41);
    expect(c.ready(k)).toBe(true);
    expect(c.held).toBe(1000);
    c.stale(k);
    expect(c.ready(k)).toBe(true);
    expect(c.isStale(k)).toBe(true);
    c.set(k, 600, 43, 1.41);
    expect(c.isStale(k)).toBe(false);
    expect(c.held).toBe(600);
    c.drop(k);
    expect(c.held).toBe(0);
    expect(c.stateOf(k)).toBe(TILE.absent);
  });

  test('LRU: the least recently drawn go first, down to the budget', () => {
    const { c } = setup();
    const ks = [tileKey(0, 0, 0), tileKey(0, 1, 0), tileKey(0, 2, 0), tileKey(0, 3, 0)];
    ks.forEach((k, i) => {
      c.set(k, 100, 1, 0);
      c.touch(k, 10 + i);
    });
    const gone: number[] = [];
    c.evict(250, 20, (k) => gone.push(k));
    expect(gone).toEqual([ks[0], ks[1]]);
    expect(c.held).toBe(200);
  });

  test('never evicts a tile drawn this frame, a pinned stand-in, or one kept (the root)', () => {
    const { c } = setup();
    const root = tileKey(4, 0, 0), page = tileKey(2, 0, 0), drawnNow = tileKey(0, 0, 0), old = tileKey(0, 5, 5);
    for (const k of [root, page, drawnNow, old]) c.set(k, 100, 1, 0);
    c.touch(root, 1);
    c.touch(page, 1);
    c.touch(old, 2);
    c.touch(drawnNow, 9);
    c.pin(page, 9);
    const gone: number[] = [];
    c.evict(0, 9, (k) => gone.push(k), (k) => k === root);
    expect(gone).toEqual([old]);
    expect(c.ready(root) && c.ready(page) && c.ready(drawnNow)).toBe(true);
  });
});
