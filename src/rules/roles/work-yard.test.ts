// The sawpit and the quarry (R-K01, R-K02; Empire only): what makes each, what does not, that an Empire's world
// needs no piece placed for them (no Flag), and that Free build, on its 48 island, never has either with the
// same blocks.

import { describe, expect, test } from 'vitest';
import { MAP_DEFAULT } from '@/core/grid';
import type { World } from '@/core/world';
import { findProducers } from '@/empire/lights/gold';
import { resolveTown } from '@/resolve/index';
import type { ShapePlan } from '@/resolve/plan';
import { TerrainBuilder, TownBuilder } from '@/scenario';
import { withMapSize } from '@/townmaker/oneworld';
import { emptyWorld } from '@/world/world';

/** An Empire's world is a map wider than the island (src/rules/roles/work-yard.lib.ts inEmpire); 64 keeps every key as on 48. */
const EMPIRE_MAP = 64;
/** Runs fn on an Empire's map, or with `free` on Free build's island. */
const onMap = <T>(fn: () => T, free = false): T => withMapSize(free ? MAP_DEFAULT : EMPIRE_MAP, fn);

/** An island at level 1 with a rock shelf at level 3 north of z = 20 (a face along z = 19|20). */
function ground() {
  const t = new TerrainBuilder(4);
  t.flat(1);
  t.rect(4, 4, 44, 19, 3);
  return t.build();
}

/** The town: a sawyer's cottage by a copse, a quarryman's cottage at the rock, and (with `flag`, an old save's) a Flag. */
function town(o: { flag?: boolean; sawYard?: (b: TownBuilder) => void; quarryYard?: (b: TownBuilder) => void } = {}) {
  const t = ground();
  const b = new TownBuilder(emptyWorld(4), t);
  // The sawpit: a cottage, its yard of two squares east of it, three trees beside.
  b.house(10, 30, { floors: 1, w: 2, d: 2, color: 2 });
  (o.sawYard ?? ((x) => x.path(12, 30, 13, 30)))(b);
  b.put('tree', 14, 28).put('tree', 15, 30).put('tree', 13, 32);
  // The quarry: a cottage at the rock's foot, its yard of two squares against the face.
  b.house(24, 21, { floors: 1, w: 2, d: 1, color: 5 });
  (o.quarryYard ?? ((x) => x.path(26, 20, 26, 21)))(b);
  // The rest of the town, well away.
  b.house(34, 34, { floors: 2, w: 2, d: 2 }).path(30, 36, 40, 36);
  if (o.flag) b.plaza(36, 30, 38, 32).put('flag', 37, 31);
  return { world: b.world, terrain: t };
}

function resolve(w: { world: World; terrain: ReturnType<typeof ground> }) {
  return resolveTown(w.world, w.terrain);
}
/** The town of `o` built and worked out on an Empire's map (or Free build's island). */
const made = (o: Parameters<typeof town>[0] = {}, free = false) => onMap(() => resolve(town(o)), free);
const roles = (shape: ShapePlan, role: string): number => [...shape.roles.values()].filter((r) => r.role === role).length;

describe('the sawpit and the quarry (Empire only)', () => {
  test('a cottage with a yard of path by the woods is a sawpit, one at the rock face a quarry', () => {
    const { shape, dressing } = made();
    expect(roles(shape, 'sawpit')).toBe(1);
    expect(roles(shape, 'quarry')).toBe(1);
    const yards = shape.sockets.filter((s) => s.type === 'work-yard');
    expect(yards).toHaveLength(2);
    expect(shape.sockets.filter((s) => s.type === 'quarry-face')).toHaveLength(1);
    // The Empire's rules find them by role, at the house's door.
    const kinds = findProducers(shape, dressing, null).map((p) => p.kind);
    expect(kinds).toContain('sawpit');
    expect(kinds).toContain('quarry');
  });

  test('an Empire world with no Flag gets a Sawpit: no piece need stand for the yards', () => {
    const { shape } = made();
    expect([...shape.structures.values()].some((s) => s.kind === 'flag')).toBe(false);
    expect(roles(shape, 'sawpit')).toBe(1);
    expect(shape.sockets.filter((s) => s.type === 'work-yard').map((s) => shape.roles.get(s.structure!)?.role).sort()).toEqual(['quarry', 'sawpit']);
  });

  test('an old save with a Flag still standing keeps its yards, the same as without', () => {
    const { shape } = made({ flag: true });
    expect(roles(shape, 'sawpit')).toBe(1);
    expect(roles(shape, 'quarry')).toBe(1);
  });

  test('Free build (its 48 island is never an Empire’s): the same blocks make no sawpit and no quarry', () => {
    const { shape, dressing } = made({}, true);
    expect(roles(shape, 'sawpit')).toBe(0);
    expect(roles(shape, 'quarry')).toBe(0);
    expect(shape.sockets.some((s) => s.type === 'work-yard' || s.type === 'quarry-face')).toBe(false);
    expect(dressing.props.some((p) => p.type === 'work-yard')).toBe(false);
    const kinds = findProducers(shape, dressing, null).map((p) => p.kind);
    expect(kinds).not.toContain('sawpit');
    expect(kinds).not.toContain('quarry');
  });

  test('not by accident: a yard that is a way somewhere, too big, or without its woods is nothing', () => {
    // The yard joined to a lane: a street, not a yard.
    expect(roles(made({ sawYard: (b) => b.path(12, 30, 20, 30) }).shape, 'sawpit')).toBe(0);
    // One square: no shed fits.
    expect(roles(made({ sawYard: (b) => b.path(12, 30) }).shape, 'sawpit')).toBe(0);
    // Five squares: a yard is two to four.
    expect(roles(made({ sawYard: (b) => b.path(12, 30, 12, 34) }).shape, 'sawpit')).toBe(0);
    // A plaza beside it: part of a square.
    expect(roles(made({ sawYard: (b) => b.path(12, 30, 13, 30).plaza(12, 31, 13, 31) }).shape, 'sawpit')).toBe(0);
    // The quarry's yard away from the face: only a yard.
    expect(roles(made({ quarryYard: (b) => b.path(26, 21, 27, 21) }).shape, 'quarry')).toBe(0);
  });

  test('no woods, no sawpit: a yard with two trees is a yard', () => {
    onMap(() => {
      const t = ground();
      const b = new TownBuilder(emptyWorld(4), t);
      b.house(10, 30, { floors: 1, w: 2, d: 2 }).path(12, 30, 13, 30).put('tree', 14, 28).put('tree', 15, 30);
      expect(roles(resolveTown(b.world, t).shape, 'sawpit')).toBe(0);
    });
  });

  test('a big house is a home, not a sawyer’s: three storeys or more than four squares', () => {
    onMap(() => {
      const t = ground();
      for (const opts of [{ floors: 3, w: 2, d: 2 }, { floors: 1, w: 3, d: 2 }]) {
        const b = new TownBuilder(emptyWorld(4), t);
        b.house(10, 30, opts).path(12, 30, 13, 30).put('tree', 14, 28).put('tree', 15, 30).put('tree', 13, 32);
        expect(roles(resolveTown(b.world, t).shape, 'sawpit')).toBe(0);
      }
    });
  });
});
