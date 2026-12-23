// (Platform 33) What is kept of a world along its edits is what a walk through that world finds, in its order.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { columnIndex, key, keyX, keyZ, setMapSize, SIZE_X, SIZE_Z } from '@/core/grid';
import { wholeCells } from '@/core/whole';
import type { World } from '@/core/world';
import { spentIn } from '@/empire/lights/shared/blocks';
import { hersIn } from '@/empire/lights/shared/own';
import { piecesOf } from '@/empire/lights/shared/pieces';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { craftSea, seaBuilt } from '@/empire/voyage/solid';
import { randomEdit } from '@/scenario/edits';
import { generateOneWorld, type OneWorld } from '@/townmaker/oneworld';
import { packRuin } from './damage';
import { layerEdits, OverMap } from './over';
import { builtColumns, cellsOfKind, groundCells, keptWhile, ruinedCells } from './standing';
import { applyEdit, applyEdits, canApply } from './world';

let ow: OneWorld;
beforeAll(() => {
  setMapSize(128);
  ow = generateOneWorld(3, 128, 2);
  layerEdits(true, 64); // (this world is small: laid over all the same)
});
afterAll(() => {
  layerEdits(false);
  setMapSize(48);
});

test('edit by edit, undone, damaged and mended: the lists a walk makes', () => {
  const height = ow.terrain.height, water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && height[x + z * SIZE_X] === 0;
  const mine = { baseSeq: ow.world.nextSeq, laid: [[ow.world.nextSeq + 30, ow.world.nextSeq + 40]] as [number, number][] };
  const built = seaBuilt(height, SIZE_X, true), builtAll = seaBuilt(height, SIZE_X, false);
  const list = (w: World): Record<string, unknown> => {
    const sea = craftSea(water, w)!, open: number[] = [];
    for (let i = 0; i < SIZE_X * SIZE_Z; i++) if (sea(i % SIZE_X, Math.floor(i / SIZE_X))) open.push(i);
    const s = spentIn(w, mine, new Set());
    return {
      pieces: piecesOf(w), hers: hersIn(w, mine), low: groundCells(w), ruins: ruinedCells(w), houses: cellsOfKind(w, 'house'), docks: cellsOfKind(w, 'dock'),
      built: built(w), builtAll: builtAll(w), open, spent: { ...s, ruins: [...s.ruins] },
      yards: findPieceYards({ blocks: w.blocks, docks: piecesOf(w).docks }, water),
    };
  };
  let w = ow.world, same = 0, layered = 0, n = 0;
  const past: World[] = [];
  for (let i = 0; i < 260; i++) {
    const was = w, step = i % 13;
    if (step === 5 && past.length > 3) w = past[past.length - 1 - (i % 3)]!;
    else if (step === 9) {
      const cells = [...w.blocks.keys()].filter((_, k) => k % 211 === i % 211);
      w = applyEdits(w, ow.terrain, cells.map((cell) => ({ type: 'setRuin' as const, cell, ruin: packRuin({ stage: ((i % 3) + 1) as 1 | 2 | 3 }) }))).world;
    } else if (step === 11) w = applyEdits(w, ow.terrain, ruinedCells(w).slice(0, 5).map((cell) => ({ type: 'repair' as const, cell }))).world;
    else if (step === 3 || step === 4) {
      // Docks out from the shore, two wide, and houses behind them.
      const c = [...w.blocks.keys()][(i * 7919) % w.blocks.size]!;
      const x = keyX(c), z = keyZ(c);
      for (let k = 0; k < 24; k++) {
        const e = { type: 'placeBlock' as const, cell: key(x + (k % 2), 0, z + (k >> 1)), kind: k % 5 ? ('dock' as const) : ('house' as const), color: 'auto' as const, from: null };
        if (canApply(w, ow.terrain, e).ok) w = applyEdit(w, ow.terrain, e);
      }
    } else {
      const e = randomEdit(w, ow.terrain, 5, i);
      if (e) w = applyEdit(w, ow.terrain, e);
    }
    if (w === was) continue;
    past.push(was);
    n++;
    if (w.blocks instanceof OverMap) layered++;
    if (cellsOfKind(was, 'dock') === cellsOfKind(w, 'dock')) same++;
    const columns = builtColumns(w), all = new Set([...w.blocks.keys()].map((c) => columnIndex(keyX(c), keyZ(c))));
    let wrong = 0;
    for (let c = 0; c < SIZE_X * SIZE_Z; c++) if (columns.has(c) !== all.has(c)) wrong++;
    expect(wrong, `columns ${i}`).toBe(0);
    // (A copy of the world was made by no edit: it is walked through. Its maps poured: read as plain ones.)
    const walked = { ...w, blocks: new Map(w.blocks) };
    expect(list(w), `step ${i}`).toEqual(list(walked));
    expect(findPieceYards({ blocks: walked.blocks }, water), `yards ${i}`).toEqual(findPieceYards({ blocks: w.blocks, docks: piecesOf(w).docks }, water));
  }
  expect(n).toBeGreaterThan(200);
  expect(layered).toBeGreaterThan(150);
  expect(same).toBeGreaterThan(80);
});

test('a blast: standing pieces become ruins, each in its place in the world\'s order, and no walk after the first', () => {
  // The world made in three parts, the last made put first: its numbers run up in stretches.
  const all = [...ow.world.blocks], third = Math.floor(all.length / 3);
  const parted: World = { ...ow.world, blocks: new Map([...all.slice(2 * third), ...all.slice(0, third), ...all.slice(third, 2 * third)]) };
  const mixed: World = { ...ow.world, blocks: new Map(all.sort((a, b) => ((a[0] * 7919) % 1009) - ((b[0] * 7919) % 1009))) };
  for (const [name, from, most] of [['parted', parted, 0], ['mixed', mixed, 40]] as const) {
    let w: World = from, walks = 0;
    ruinedCells(w);
    for (let i = 0; i < 40; i++) {
      const cells = [...w.blocks.keys()].filter((_, k) => k % 97 === (i * 31) % 97);
      w = applyEdits(w, ow.terrain, cells.map((cell, k) => (k % 5 ? { type: 'setRuin' as const, cell, ruin: packRuin({ stage: ((i + k) % 3) as 0 | 1 | 2 }) } : { type: 'repair' as const, cell }))).world;
      const blocks = w.blocks, each = blocks.forEach.bind(blocks), walked: number[] = [];
      each((b, c) => void (b.ruin && walked.push(c)));
      blocks.forEach = ((fn: Parameters<typeof each>[0]) => (walks++, each(fn))) as typeof blocks.forEach;
      expect(ruinedCells(w), `${name} ${i}`).toEqual(walked);
    }
    expect(walks, name).toBeLessThanOrEqual(most);
  }
});

test('keptWhile: the same thing until a cell it minds is touched', () => {
  let read = 0;
  const docks = keptWhile((w) => ({ n: ++read, docks: [...w.blocks].filter(([, b]) => b.kind === 'dock').length }), (w, c) => w.blocks.get(c)?.kind === 'dock');
  let w = ow.world;
  const first = docks(w), cells = [...w.blocks].filter(([, b]) => b.kind === 'house').slice(0, 5).map(([c]) => c);
  for (const cell of cells) w = applyEdit(w, ow.terrain, { type: 'eraseBlock', cell });
  expect(docks(w)).toBe(first);
  const dock = [...w.blocks].find(([, b]) => b.kind === 'dock');
  if (dock) {
    w = applyEdit(w, ow.terrain, { type: 'eraseBlock', cell: dock[0] });
    expect(docks(w)).toEqual({ n: 2, docks: first.docks - 1 });
  }
  expect(docks({ ...w }).docks).toBe(docks(w).docks);
});

test('a building laid whole, erased by any square: every square it stood on is told', () => {
  const mine = { baseSeq: ow.world.nextSeq, laid: [] };
  let w = ow.world, laid = 0;
  for (let i = 0; i < SIZE_X * SIZE_Z && laid < 3; i += 7) {
    const cells = wholeCells('factory', key(i % SIZE_X, ow.terrain.height[i]!, Math.floor(i / SIZE_X)), 1);
    if (!cells || cells.some((c) => w.blocks.has(c))) continue;
    let next: World | null = w;
    for (const [part, cell] of cells.entries()) {
      const e = { type: 'placeBlock' as const, cell, kind: 'factory' as const, color: part, rot: 1 as const, from: null };
      next = next && canApply(next, ow.terrain, e).ok ? applyEdit(next, ow.terrain, e) : null;
    }
    if (!next) continue;
    laid++;
    w = next;
    expect(cellsOfKind(w, 'factory')).toEqual([...w.blocks].filter(([, b]) => b.kind === 'factory').map(([c]) => c));
    const hers = hersIn(w, mine).length;
    w = applyEdit(w, ow.terrain, { type: 'eraseBlock', cell: cells[3]! });
    expect(cellsOfKind(w, 'factory')).toEqual([]);
    expect(hersIn(w, mine).length).toBe(hers - 6);
  }
  expect(laid).toBeGreaterThan(0);
});

test('the sea a world was opened with is the sea after a house ashore, and another after a dock', () => {
  layerEdits(false);
  const w = { ...ow.world }, height = ow.terrain.height, water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE_X && z < SIZE_Z && height[x + z * SIZE_X] === 0;
  const built = seaBuilt(height, SIZE_X, true), first = craftSea(water, w), columns = built(w);
  layerEdits(true, 64);
  expect(craftSea(water, w)).toBe(first);
  const put = (from: World, kind: 'house' | 'dock', ashore: boolean): World => {
    for (let i = 0; i < SIZE_X * SIZE_Z; i++) {
      const x = i % SIZE_X, z = Math.floor(i / SIZE_X), h = height[i]!;
      if (h > 0 !== ashore) continue;
      const e = { type: 'placeBlock' as const, cell: key(x, h, z), kind, color: 'auto' as const, from: null };
      if (!from.blocks.has(key(x, h, z)) && canApply(from, ow.terrain, e).ok) return applyEdit(from, ow.terrain, e);
    }
    throw new Error('nowhere');
  };
  const house = put(w, 'house', true);
  expect(house.blocks.size).toBeGreaterThan(w.blocks.size);
  expect(craftSea(water, house)).toBe(first);
  expect(built(house)).toBe(columns);
  const dock = put(house, 'dock', false);
  expect(craftSea(water, dock)).not.toBe(first);
  expect(built(dock)).not.toBe(columns);
});
