// (Sea 24) The tiered shipyard's prepared scenes, opened as the shell opens them: the first yard of four Docks, the
// guide's "Grow your shipyard", a yard of four tiers, and an upgrade that waits for a bigger yard.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { findPieceYards, growOf } from '@/empire/lights/sea/yard';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import dockNeedsYard from './dock-needs-yard.scene';
import yardGrow from './yard-grow.scene';
import yardGrown from './yard-grown.scene';
import yardLadder from './yard-ladder.scene';
import yardSmall from './yard-small.scene';

const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

const open = (scene: typeof yardSmall, seed = 7) => {
  const r = readyScene(scene.from, seed, NOW, [], scene);
  return { r, e: createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW) };
};
/** The yards in the scene's world as the rules find them, each with its tier and its next part. */
const yards = (r: ReturnType<typeof readyScene>) => {
  const h = (r.boot.terrain as { height: Uint8Array }).height;
  const water = (x: number, z: number) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0;
  return findPieceYards(r.boot.world, water).map((y) => ({ tier: y.tier, next: growOf(y, water, (x, z) => h[x + z * EMPIRE_SIZE] ?? 0)?.part ?? null }));
};
const docks = (r: ReturnType<typeof readyScene>) => [...r.boot.world.blocks.values()].filter((b) => b.kind === 'dock').length;

describe('(Sea 24) the tiered shipyard’s scenes', () => {
  test('yard-small: a slip of four Docks, its card open on the skiff; the small house next', { timeout: 120_000 }, () => {
    const { r, e } = open(yardSmall);
    // (Her pier's three and the slip's four.)
    expect(docks(r)).toBeGreaterThanOrEqual(7);
    expect(yards(r)).toEqual([{ tier: 1, next: 'shed' }]);
    expect(r.up).toBeTypeOf('function');
    expect(r.look.zoom).toBeGreaterThan(0);
    // (The rules' yards come back with the first look of the page: the scene's own look found it.)
    const st = r.boot.state.empire as { ships?: unknown[] };
    expect(st.ships ?? []).toEqual([]);
    expect(e.gold).toBeGreaterThanOrEqual(590);
  });

  test('yard-grown: a yard of four tiers', { timeout: 120_000 }, () => {
    const { r } = open(yardGrown);
    expect(docks(r)).toBeGreaterThanOrEqual(3 + 12 + 8);
    expect(yards(r)).toEqual([{ tier: 4, next: 'loft' }]);
    expect([...r.boot.world.blocks.values()].filter((b) => b.kind === 'house').length).toBeGreaterThanOrEqual(4);
  });

  test('yard-grow: a skiff of hers out, the guide past the helm', { timeout: 120_000 }, () => {
    const { r, e } = open(yardGrow);
    expect(e.ships().map((s) => s.kind)).toEqual(['skiff']);
    expect(yards(r)).toEqual([{ tier: 1, next: 'shed' }]);
    const taught = (r.boot.state.guide as { taught: string[] }).taught;
    expect(taught).toContain('fleet-helm');
    expect(taught).not.toContain('yard-grow');
  });

  test('(Sea 28) yard-ladder: a yard of two tiers kept in the save, a skiff of hers, the slip of six next', { timeout: 120_000 }, () => {
    const { r, e } = open(yardLadder);
    expect(yards(r)).toEqual([{ tier: 2, next: 'long' }]);
    expect(e.ships().map((s) => s.kind)).toEqual(['skiff']);
    const kept = (r.boot.state.empire as { sea?: { yards?: { key: string }[] } }).sea?.yards ?? [];
    expect(kept.map((k) => k.key)).toEqual([e.ships()[0]!.yard]);
  });

  test('(Sea 28) yard-small and yard-ladder open on seed 12 too', { timeout: 120_000 }, () => {
    expect(yards(open(yardSmall, 12).r).map((y) => y.tier)).toEqual([1]);
    expect(yards(open(yardLadder, 12).r).map((y) => y.tier)).toEqual([2]);
  });

  test('dock-needs-yard: her hull at level 1, its next level waits for a yard', { timeout: 120_000 }, () => {
    const { e } = open(dockNeedsYard);
    expect(e.upgrades!('first')).toEqual({ hull: 1, guns: 0, sails: 0 });
    expect(e.upgrade!('first', 'hull')).toBe('yard');
    expect(e.upgrade!('first', 'guns')).toBeNull();
  });
});
