// Empire's own kinds: Cannon, Flag and Monument (design 7, 11), where they may stand and that they stand alone; (Home 19)
// the Brickworks and the Factory, laid whole on several squares and one piece from then on; and that Free build never sees them (its kind list, its share code, the Change tool).

import { describe, expect, test } from 'vitest';
import { key, type Dir4 } from '@/core/grid';
import { ALL_KINDS, EMPIRE_KINDS, EVERY_KIND, isEmpireKind, KINDS, type PlacedKind } from '@/core/kinds';
import type { World } from '@/core/world';
import { resolveShape } from '@/resolve/index';
import { wholeCells, wholeFirst, wholeSize, type WholeKind } from '@/core/whole';
import { flatTerrain } from '@/scenario';
import { decodeTown, encodeDeflated, encodeRanged, encodeTown, withoutEmpireKinds } from './save';
import { applyEdit, canApply, emptyWorld } from './world';

const flat = flatTerrain(4);
/** Those that stand alone on one square. */
const ALONE = ['cannon', 'flag', 'monument', 'longgun', 'greatgun', 'mortar', 'greatmortar'] as const;
const at = (w: World, kind: PlacedKind, x: number, y: number, z: number): World =>
  applyEdit(w, flat, { type: 'placeBlock', cell: key(x, y, z), kind, color: 0, from: null });
const can = (w: World, kind: PlacedKind, x: number, y: number, z: number): boolean =>
  canApply(w, flat, { type: 'placeBlock', cell: key(x, y, z), kind, color: 0, from: null }).ok;

describe('the kind table', () => {
  test('Free build’s kinds are the fourteen they always were, in the same order', () => {
    expect(ALL_KINDS).toEqual(['house', 'tower', 'lighthouse', 'arch', 'dock', 'marble', 'pillar', 'stairs', 'windmill', 'tree', 'fountain', 'stall', 'fence', 'wall']);
    expect(EMPIRE_KINDS).toEqual(['cannon', 'flag', 'monument', 'brickworks', 'factory', 'sawpit', 'quarry', 'marketpost', 'greatmarket', 'drydock', 'seafort', 'boatyard', 'goldblock', 'fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'longgun', 'greatgun', 'mortar', 'greatmortar', 'runway', 'rocketworks', 'charthouse']);
    expect(EVERY_KIND).toEqual([...ALL_KINDS, 'cannon', 'flag', 'monument', 'brickworks', 'factory', 'sawpit', 'quarry', 'marketpost', 'greatmarket', 'drydock', 'seafort', 'boatyard', 'goldblock', 'fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'longgun', 'greatgun', 'mortar', 'greatmortar', 'runway', 'rocketworks', 'charthouse']);
    for (const k of ALL_KINDS) expect(KINDS[k].empireOnly, k).toBe(false);
    for (const k of EMPIRE_KINDS) expect(isEmpireKind(k)).toBe(true);
    expect(isEmpireKind('auto')).toBe(false);
  });

  test('both stand on a walkable top like a stall: not solid, no building, merge with nothing, not for Auto', () => {
    for (const k of ALONE) {
      const info = KINDS[k];
      expect(info).toMatchObject({ solid: false, building: false, autoTarget: false, merge: 'none', needsWalkableTop: true, waterOnly: false, keepsFloor: true, empireOnly: true });
    }
  });
});

describe('placing them', () => {
  const w0 = emptyWorld(4);

  test('on the ground, on a floor, on the top of a tower, a keep or a dock; never on water or on a stall', () => {
    for (const k of ALONE) {
      expect(can(w0, k, 10, 1, 10), `${k} on ground`).toBe(true);
      expect(can(w0, k, 2, 0, 2), `${k} on water`).toBe(false);
      let w = at(w0, 'tower', 12, 1, 12);
      w = at(w, 'tower', 12, 2, 12);
      expect(can(w, k, 12, 3, 12), `${k} on a tower`).toBe(true);
      w = at(w0, 'marble', 14, 1, 14);
      expect(can(w, k, 14, 2, 14), `${k} on marble`).toBe(true);
      w = at(w0, 'dock', 2, 0, 20);
      expect(can(w, k, 2, 1, 20), `${k} on a dock`).toBe(true);
      w = at(w0, 'stall', 16, 1, 16);
      expect(can(w, k, 16, 2, 16), `${k} on a stall`).toBe(false);
      // Not in the air.
      expect(can(w0, k, 18, 3, 18), `${k} in the air`).toBe(false);
    }
  });

  test('nothing stands on one, and a path under one stays', () => {
    for (const k of ALONE) {
      let w = applyEdit(w0, flat, { type: 'placeFloor', cell: key(10, 1, 10), floor: 'path' });
      w = at(w, k, 10, 1, 10);
      expect(w.floors.get(key(10, 1, 10))).toBe('path');
      expect(can(w, 'house', 10, 2, 10)).toBe(false);
      expect(can(w, k, 10, 2, 10)).toBe(false);
    }
  });

  test('side by side they stay two structures, and the Change tool leaves them alone', () => {
    let w = at(w0, 'cannon', 10, 1, 10);
    w = at(w, 'cannon', 11, 1, 10);
    w = at(w, 'flag', 12, 1, 10);
    const shape = resolveShape(w, flat);
    const ids = [10, 11, 12].map((x) => shape.structureAt.get(key(x, 1, 10)));
    expect(new Set(ids).size).toBe(3);
    expect(shape.kinds.get(key(10, 1, 10))).toBe('cannon');
    expect(shape.kinds.get(key(12, 1, 10))).toBe('flag');
    expect(canApply(w, flat, { type: 'setKind', cell: key(10, 1, 10), kind: 'house' }).ok).toBe(false);
    expect(canApply(w, flat, { type: 'setKind', cell: key(12, 1, 10), kind: 'auto' }).ok).toBe(false);
  });
});

describe('laid whole: the Brickworks and the Factory', () => {
  const whole = (w: World, kind: WholeKind, x: number, z: number, rot: Dir4): World =>
    wholeCells(kind, key(x, 1, z), rot)!.reduce((now, cell, color) => applyEdit(now, flat, { type: 'placeBlock', cell, kind, color, rot, from: null }), w);
  const KINDS_WHOLE = [['brickworks', 2], ['factory', 6], ['sawpit', 2], ['quarry', 2]] as const;

  test('every square knows the first, whichever way it runs', () => {
    for (const [kind, n] of KINDS_WHOLE) {
      expect(wholeSize(kind)).toBe(n);
      for (const rot of [0, 1, 2, 3] as const) {
        const cells = wholeCells(kind, key(20, 1, 20), rot)!;
        expect(new Set(cells).size).toBe(n);
        cells.forEach((c, part) => expect(wholeFirst(kind, c, part, rot)).toBe(key(20, 1, 20)));
      }
    }
  });

  test('its squares are one building, two side by side are two, and any square taken away takes the whole', () => {
    for (const [kind, n] of KINDS_WHOLE)
      for (const rot of [0, 1, 2, 3] as const) {
        const one = whole(emptyWorld(4), kind, 20, 20, rot);
        // The next stands against its side.
        const side = [[-1, 0], [0, -1], [1, 0], [0, 1]][rot]!, wide = kind === 'factory' ? 2 : 1;
        const two = whole(one, kind, 20 + side[0]! * wide, 20 + side[1]! * wide, rot);
        const shape = resolveShape(two, flat);
        const mine = wholeCells(kind, key(20, 1, 20), rot)!;
        expect(new Set(mine.map((c) => shape.structureAt.get(c))).size, `${kind} ${rot}`).toBe(1);
        expect([...shape.structures.values()].filter((s) => s.kind === kind).map((s) => s.cells.length)).toEqual([n, n]);
        expect([...shape.roles.values()].filter((r) => r.role === kind).length).toBe(2);
        for (const c of mine) expect([...applyEdit(two, flat, { type: 'eraseBlock', cell: c }).blocks.values()].filter((b) => b.kind === kind).length).toBe(n);
      }
  });

  test('nothing stands on it, it keeps its colour, and the ground under it stays', () => {
    for (const [kind] of KINDS_WHOLE) {
      const w = whole(emptyWorld(4), kind, 20, 20, 2);
      const cell = key(20, 1, 20);
      expect(can(w, 'house', 20, 2, 20)).toBe(false);
      expect(canApply(w, flat, { type: 'setKind', cell, kind: 'house' }).ok).toBe(false);
      expect(canApply(w, flat, { type: 'paint', cell, color: 3 } as never).ok).toBe(false);
      expect(canApply(w, flat, { type: 'land', up: [20 + 20 * 48], down: [] }).ok).toBe(false);
    }
  });
});

describe('the share code never holds them', () => {
  const town = at(at(emptyWorld(4), 'house', 10, 1, 10), 'tower', 14, 1, 14);
  const withPieces = at(at(town, 'cannon', 20, 1, 20), 'flag', 22, 1, 22);

  test('a town with none is handed back as it is: the same object, the same bytes', () => {
    expect(withoutEmpireKinds(town)).toBe(town);
  });

  test('if one ever reached the encoder, the town is written without it, not damaged', () => {
    expect(encodeTown(withPieces)).toBe(encodeTown({ ...withPieces, blocks: town.blocks }));
    expect(encodeRanged(withPieces)).toBe(encodeRanged({ ...withPieces, blocks: town.blocks }));
    expect(encodeDeflated(withPieces)).toBe(encodeDeflated({ ...withPieces, blocks: town.blocks }));
    const back = decodeTown(encodeTown(withPieces));
    expect(back.ok && [...back.world.blocks.values()].map((b) => b.kind).sort()).toEqual(['house', 'tower']);
  });
});
