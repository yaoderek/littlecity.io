// (Slice 04e) The bread chain on seed 7, played as she would: the orchard sells, she lays the field where the guide
// plans it (one Block), buys and sets the Windmill (two), sets a House right beside it (one). The rules then find a wheat
// field, a Windmill and a bakery; grain, flour and loaves are carried; her stall sells bread and earns more. And the
// three prepared scenes open as the address opens them, the guide saying their step.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key, setMapSize } from '@/core/grid';
import type { Edit } from '@/core/world';
import { readyBoot, Stage } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { advance, factsAt, progressFrom, STEPS } from '@/ui/lights/guide/steps';
import { breadTown } from './bread-field.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const LOOK = { x: 72, z: 93, zoom: 2.6 };
const stallRate = (st: Stage): number => st.e.producers().filter((p) => p.kind === 'stall').reduce((a, p) => a + p.rate, 0);

describe('the bread chain on seed 7', () => {
  test('field, Windmill, bakery by her hand: 4 Blocks; then her stall sells bread and earns more', () => {
    const st = new Stage(7);
    const { plan } = breadTown(st, 'field', LOOK);
    expect(plan).not.toBeNull();
    const p = plan!;
    st.grant({ setBlocks: 4 });
    st.tick(0.5);
    const before = { rate: st.e.rate, stall: stallRate(st), played: st.e.played };
    // The field: one patch of four, as the Garden is picked up.
    const edits: Edit[] = p.field.map((c) => ({ type: 'placeFloor', cell: key(c.x, st.b.floorLevel(c.x, c.z), c.z), floor: 'garden' }));
    const a = st.e.allows(edits);
    expect(a.ok && a.edits.length).toBe(4);
    for (const e of edits) st.b.edit(e);
    st.look();
    st.tick(0.5);
    expect(st.e.blocks).toBe(3);
    // The Windmill: bought with its 2 Blocks as it is set down.
    expect(st.e.specials().some((s) => s.piece === 'windmill')).toBe(true);
    expect(st.e.buySpecial('windmill')).toBe(true);
    expect(st.e.blocks).toBe(1);
    st.b.block('windmill', p.mill.x, st.b.ground(p.mill.x, p.mill.z), p.mill.z, { color: 3 });
    st.look();
    st.tick(0.5);
    // (The wheat field is a Discovery: it pays its Blocks.)
    const found = st.e.blocks;
    console.log(`bread on seed 7: Blocks after the Windmill (its Discovery paid) ${found}`);
    // The bakery: a House right beside the Windmill.
    st.b.block('house', p.bakery.x, st.b.ground(p.bakery.x, p.bakery.z), p.bakery.z, { color: 3 });
    st.look();
    st.tick(0.5);
    console.log(`bread on seed 7: Blocks after the bakery ${st.e.blocks}`);
    const kinds = new Set(st.e.producers().map((q) => q.kind));
    for (const k of ['wheat-field', 'windmill', 'bakery', 'stall', 'orchard'] as const) expect(kinds.has(k)).toBe(true);
    let t = 0;
    for (; t < 240 && !st.e.links().some((l) => l.good === 'loaves' && l.to.startsWith('stall@') && l.share > 0); t++) st.tick(1);
    const goods = new Set(st.e.links().map((l) => l.good));
    for (const g of ['grain', 'flour', 'loaves'] as const) expect(goods.has(g)).toBe(true);
    st.tick(60);
    st.look();
    const after = { rate: st.e.rate, stall: stallRate(st) };
    expect(after.stall).toBeGreaterThan(before.stall);
    expect(after.rate).toBeGreaterThan(before.rate);
    // The pace, for the order's Result.
    console.log(`bread on seed 7: orchard sold at ${(before.played ?? 0).toFixed(0)} s of play, ${before.rate.toFixed(3)} g/s (stall ${before.stall.toFixed(3)}); loaves at the stall ${t} s after the House; then ${after.rate.toFixed(3)} g/s (stall ${after.stall.toFixed(3)})`);
  });
});

describe('the bread scenes, opened as the address opens them', () => {
  const NOW = 1_800_000_000_000;
  const open = (ready: string) => {
    const say: string[] = [];
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=${ready}`), NOW, say);
    expect(say).toEqual([]);
    return JSON.parse(JSON.stringify(boot.state)) as { empire: { chapter: number; gold: number; content?: Record<string, unknown> }; guide: unknown };
  };
  const said = (s: ReturnType<typeof open>, part: 'field' | 'mill' | 'bakery' | null, sold = false): string | null => {
    const p = progressFrom(s.guide, false, s.empire.chapter).progress;
    const f = factsAt({ chapter: s.empire.chapter, gold: s.empire.gold, inHand: null, stall: { price: 60, blocks: 1, held: 0, built: 1, earning: 1 }, orchards: 1, houses: 3, boat: { repaired: false, cost: 150 }, bread: { part, short: 0, sold }, taught: p.taught });
    let id: string | null = null;
    for (let i = 0; i < 6; i++) id = advance(STEPS, f, p, 1).step?.id ?? null;
    return id;
  };

  test('bread-field, bread-mill and bread-sold open, each on its step', () => {
    const field = open('bread-field');
    expect(field.empire.gold).toBeGreaterThan(0);
    expect(field.empire.gold).toBeLessThan(150);
    expect(said(field, 'field')).toBe('bread-field');
    const mill = open('bread-mill');
    expect(said(mill, 'mill')).toBe('bread-mill');
    expect((mill.empire.content?.bread as { mine?: unknown[] } | undefined)?.mine ?? []).toEqual([]);
    const sold = open('bread-sold');
    expect(said(sold, null, true)).toBe('bread-sold');
  });
});
