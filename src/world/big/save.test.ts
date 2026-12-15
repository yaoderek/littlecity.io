// One world's save (plan Review Focus 4): a record comes back as the world it was; a damaged one opens
// repaired (its bad pieces dropped) or is refused; a newer one is refused.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { generateEmpireWorld } from './empire-world';
import { readRecord, toRecord, RECORD_VERSION } from './save';

beforeAll(() => setMapSize(512));
afterAll(() => setMapSize(48));

describe('the empire record', () => {
  test('a record comes back as the world it was, seen and all', () => {
    const { world } = generateEmpireWorld(4);
    const seen = new Uint8Array(512 * 512);
    seen[1234] = 1;
    const back = readRecord(structuredClone(toRecord('main', world, 512, seen, { coins: 3 }, 1)));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect([...back.world.blocks]).toEqual([...world.blocks]);
    expect(back.world.nextSeq).toBe(world.nextSeq);
    expect(back.seen[1234]).toBe(1);
    expect(back.state).toEqual({ coins: 3 });
    expect(back.dropped).toBe(0);
  });
  test('a hand-edited record opens repaired: its impossible pieces are dropped', () => {
    const { world } = generateEmpireWorld(4);
    const rec = toRecord('main', world, 512, new Uint8Array(512 * 512), {}, 1);
    rec.blocks.push([-5, 'house', 0, 0, 999, 0, 0], [key(3, 1, 3), 'dragon', 0, 0, 998, 0, 0], [key(4, 1, 3), 'house', 42, 0, 997, 0, 0]);
    (rec as unknown as { seen: unknown }).seen = 'nothing';
    const back = readRecord(rec);
    expect(back.ok && back.dropped).toBe(4);
    expect(back.ok && back.world.blocks.size).toBe(world.blocks.size);
  });
  test('(World 01) a record saved on the 256 map before the chart opens on the 512 one: every piece in its cell, its land and what it had seen in the same columns', () => {
    const { world } = generateEmpireWorld(4);
    const old = { ...world, blocks: new Map([...world.blocks].filter(([c]) => (c >> 22) === 0)), terrainEdits: new Map([[3 + 200 * 256, 5]]) };
    const seen = new Uint8Array(256 * 256);
    seen[7 + 250 * 256] = 1;
    const back = readRecord(structuredClone(toRecord('main', old, 256, seen, {}, 1)));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect([...back.world.blocks]).toEqual([...old.blocks]);
    expect([...back.world.terrainEdits!]).toEqual([[3 + 200 * 512, 5]]);
    expect(back.seen.length).toBe(512 * 512);
    expect(back.seen[7 + 250 * 512]).toBe(1);
    expect(back.seen.reduce((a, b) => a + b, 0)).toBe(1);
    expect(back.dropped).toBe(0);
  });
  test('a record that cannot be read, or one from a newer version, is refused', () => {
    expect(readRecord(null)).toEqual({ ok: false, why: 'damaged' });
    expect(readRecord({ v: 1, seed: 'x' })).toEqual({ ok: false, why: 'damaged' });
    expect(readRecord({ v: RECORD_VERSION + 1 })).toEqual({ ok: false, why: 'newer' });
    expect(readRecord({ v: 1, seed: 1, size: 48, blocks: [] })).toEqual({ ok: false, why: 'damaged' });
  });
});
