// One world's save (plan Review Focus 4): a record comes back as the world it was; a damaged one opens
// repaired (its bad pieces dropped) or is refused; a newer one is refused.
// Towns (Stage 3): the empire world grows its survivor towns with the town maker, handed over here.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import { EMPIRE_SIZE as S, generateEmpireWorld } from './empire-world';
import { groundOf, groundWalk } from './relay';
import { packSteps, readRecord, toRecord, unpackRecord, versionOf, RECORD_VERSION } from './save';

beforeAll(() => setMapSize(S));
afterAll(() => setMapSize(48));

describe('the empire record', () => {
  test('a record comes back as the world it was, seen and all', () => {
    const { world } = generateEmpireWorld(4);
    const seen = new Uint8Array(S * S);
    seen[1234] = 1;
    const back = readRecord(structuredClone(toRecord('main', world, S, seen, { coins: 3 }, 1, [[300 + 400 * S, 3, 2]])));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect([...back.world.blocks]).toEqual([...world.blocks]);
    expect(back.world.nextSeq).toBe(world.nextSeq);
    expect(back.seen[1234]).toBe(1);
    expect(back.state).toEqual({ coins: 3 });
    expect(back.ground).toEqual([[300 + 400 * S, 3, 2]]);
    expect(back.dropped).toBe(0);
  });
  test('(Home 43) a record handed over as numbers is written as the very same record', () => {
    const { world, terrain } = generateEmpireWorld(4);
    let n = 0;
    const blocks = new Map([...world.blocks].map(([c, b]) => (n++ % 50 === 0 ? [c, { ...b, front: 1 + (n % 3), ruin: n, style: 2 } as typeof b] : [c, b])));
    const w = { ...world, blocks, edges: new Map([[key(3, 1, 3) * 2, 'fence'], [key(1000, 1, 1000) * 2 + 1, 'fence']]) as typeof world.edges, terrainEdits: new Map([[3 + 200 * S, 5]]) };
    const seen = new Uint8Array(S * S), state = { landing: 15, baseSeq: 40, laid: [[60, 70]] }, walk = groundWalk(state, terrain, S);
    const steps = packSteps(w, walk.each, 64);
    let r = steps.next(), took = 1;
    while (!r.done) {
      r = steps.next();
      took++;
    }
    const ground = walk.ground();
    expect(took).toBeGreaterThan(5);
    expect(ground).toEqual(groundOf(w, state, terrain, S));
    const out = unpackRecord(structuredClone({ v: versionOf(state), id: 'main', seed: w.seed, size: S, nextSeq: w.nextSeq, lists: r.value, land: [...w.terrainEdits], seen, state, ...(ground.length ? { ground } : {}), saved: 9 }));
    expect(JSON.stringify({ ...out, seen: 0 }) === JSON.stringify({ ...toRecord('main', w, S, seen, state, 9, ground), seen: 0 })).toBe(true);
  });
  test('a hand-edited record opens repaired: its impossible pieces are dropped', () => {
    const { world } = generateEmpireWorld(4);
    const rec = toRecord('main', world, S, new Uint8Array(S * S), {}, 1);
    rec.blocks.push([-5, 'house', 0, 0, 999, 0, 0], [key(3, 1, 3), 'dragon', 0, 0, 998, 0, 0], [key(4, 1, 3), 'house', 42, 0, 997, 0, 0]);
    (rec as unknown as { seen: unknown }).seen = 'nothing';
    const back = readRecord(rec);
    expect(back.ok && back.dropped).toBe(4);
    expect(back.ok && back.world.blocks.size).toBe(world.blocks.size);
  });
  test('(World 01) a record saved on the 256 map before the chart opens on the wide one: every piece in its cell, its land and what it had seen in the same columns', () => {
    const { world } = generateEmpireWorld(4);
    const old = { ...world, blocks: new Map([...world.blocks].filter(([c]) => (c >> 22) === 0)), terrainEdits: new Map([[3 + 200 * 256, 5]]) };
    const seen = new Uint8Array(256 * 256);
    seen[7 + 250 * 256] = 1;
    const back = readRecord(structuredClone(toRecord('main', old, 256, seen, {}, 1)));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect([...back.world.blocks]).toEqual([...old.blocks]);
    expect([...back.world.terrainEdits!]).toEqual([[3 + 200 * S, 5]]);
    expect(back.seen.length).toBe(S * S);
    expect(back.seen[7 + 250 * S]).toBe(1);
    expect(back.seen.reduce((a, b) => a + b, 0)).toBe(1);
    expect(back.dropped).toBe(0);
  });
  test('(World 06) a record saved on the 512 chart opens on the 1024 one: every piece in its cell, its land, ground and what it had seen in the same columns', () => {
    const { world } = generateEmpireWorld(4);
    const old = { ...world, blocks: new Map([...world.blocks].filter(([c]) => (c >> 24) === 0)), terrainEdits: new Map([[3 + 450 * 512, 5]]) };
    const seen = new Uint8Array(512 * 512);
    seen[500 + 300 * 512] = 1;
    const back = readRecord(structuredClone(toRecord('main', old, 512, seen, {}, 1, [[260 + 300 * 512, 4, 2]])));
    expect(S).toBe(1024);
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect([...back.world.blocks]).toEqual([...old.blocks]);
    expect([...back.world.terrainEdits!]).toEqual([[3 + 450 * S, 5]]);
    expect(back.ground).toEqual([[260 + 300 * S, 4, 2]]);
    expect(back.seen[500 + 300 * S]).toBe(1);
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
