// The price being paid and the slot's rules (order Lighthouses 03): a lighthouse defined here, in the test, claims
// its number from its own rules; carried things go out a boatload at a time and are set down; the gold is taken
// last and whole; its guard can stop it; its gift comes home once. Numbers nobody claims are plain.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents, type Find, type LighthousePlace } from '../../lights-api';
import { defineRules, type ContentRules } from '../shared/content';
import { NEIGHBOURS_BAG } from '../neighbours/bag';
import { neighboursOf } from '../neighbours/rules';
import type { LighthouseHandle } from './claim';
import { chainLoading } from './rules';
import { newChain, readChain } from './state';
import { CARGO, CHAIN } from './tuning';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-2', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
  { id: 'beacon-4', kind: 'beacon', x: 190, z: 100, landmass: 1 },
  { id: 'great', kind: 'beacon', x: 220, z: 100, landmass: 1 },
];

/** A lighthouse of its own: number 4, 3,000 gold, 3 casks and 15 blocks carried, a guard, a gift. */
function rock(n = 4, name = 'test-rock') {
  const spy = { gifts: 0, guarded: false, handle: null as LighthouseHandle | null };
  const rules = defineRules<object>({
    name,
    read: () => ({}),
    install({ ctx }) {
      spy.handle = ctx.claimLighthouse({
        n,
        name,
        gold: 3000,
        carried: [
          { what: 'oil', count: 3 },
          { what: 'blocks', count: 15 },
        ],
        ready: () => !spy.guarded,
        gift: () => void spy.gifts++,
      });
      return {};
    },
  });
  return { rules, spy };
}

const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 4, the boat mended, every beacon seen, `gold` and 200 blocks. */
function opened(content: readonly ContentRules[], over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(1, { ...base, chapter: 4, gold: 10_000, blocksIn: 200, boatRepaired: true, seen: FINDS.map((f) => f.id), ...over }, 0, content);
  e.setFinds(FINDS);
  return e;
}
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}
const stateOf = (e: Empire, id: string) => e.lighthouses().find((l) => l.id === id)?.state;

describe('a lighthouse of its own folder', () => {
  test('dead, contested after the first carry, lit; the gold taken last and whole; the gift once', () => {
    const { rules, spy } = rock();
    // 2 and 3 already lit, so what is owed is this one's alone.
    const e = opened([rules], { relit: FINDS.slice(1, 3).map((f) => ({ id: f.id, x: f.x, z: f.z })) });
    const carried = heard(e, 'carried');
    const gifts = heard(e, 'lighthouseGift');
    expect(spy.handle!.place).toMatchObject({ n: 4, id: 'beacon-4', x: 190, z: 100 });
    expect(spy.handle!.state()).toBe('dead');
    expect(e.lighthousePrice('beacon-4')).toEqual({ gold: 3000 });
    expect(e.owed('beacon-4')).toEqual({ oil: 3, blocks: 15 });
    expect(e.relightBlock('beacon-4')).toBe('owed');

    // A boatload of oil: two casks for the first boat, bought at the quay.
    expect(e.load('oil')).toBe(CARGO.oil.trip.first);
    expect(e.gold).toBe(10_000 - 2 * CARGO.oil.gold);
    expect(e.load('oil')).toBe(0); // she is full of oil
    expect(e.aboard()).toEqual({ oil: 2, blocks: 0, craft: 'first' });
    expect(e.carryUp('beacon-4')).toEqual({ oil: 2, blocks: 0 });
    expect(carried).toEqual([{ id: 'beacon-4', what: 'oil', n: 2, given: 2, of: 3 }]);
    expect(stateOf(e, 'beacon-4')).toBe('contested');
    expect(spy.handle!.state()).toBe('contested');
    expect(spy.handle!.given('oil')).toBe(2);
    expect(e.owed('beacon-4')).toEqual({ oil: 1, blocks: 15 });

    // Not yet: the gold is not touched while anything is owed.
    const gold = e.gold;
    expect(e.relight('beacon-4')).toBeNull();
    expect(e.gold).toBe(gold);

    // Blocks come out of hers; the rest of the oil; two trips of blocks (10 a trip), the second only what is owed.
    const blocks = e.blocks;
    expect(e.load('blocks')).toBe(10);
    expect(e.blocks).toBe(blocks - 10);
    expect(e.load('oil')).toBe(1); // only one is owed by anyone
    e.carryUp('beacon-4');
    expect(e.load('blocks')).toBe(5);
    e.carryUp('beacon-4');
    expect(e.owed('beacon-4')).toEqual({ oil: 0, blocks: 0 });
    expect(e.aboard()).toEqual({ oil: 0, blocks: 0, craft: 'first' });
    expect(e.relightBlock('beacon-4')).toBeNull();

    // The gold last and whole.
    const before = e.gold;
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(e.gold).toBe(before - 3000);
    expect(spy.gifts).toBe(1);
    expect(gifts).toEqual([{ id: 'beacon-4', name: 'test-rock' }]);
    expect(stateOf(e, 'beacon-4')).toBe('lit');
    expect(e.owed('beacon-4')).toEqual({});
    expect(e.relight('beacon-4')).toBeNull();
    expect(spy.gifts).toBe(1);

    // Reopened: lit, and no gift again.
    const again = opened([rules], e.snapshot() as Record<string, unknown>);
    expect(stateOf(again, 'beacon-4')).toBe('lit');
    expect(again.relight('beacon-4')).toBeNull();
    expect(spy.gifts).toBe(1);
  });

  test('short of gold with everything carried: it waits, nothing set down is lost', () => {
    const { rules } = rock();
    const e = opened([rules], { gold: 100, chain: { given: { 'beacon-4': { oil: 3, blocks: 15 } } } });
    expect(e.relightBlock('beacon-4')).toBe('gold');
    expect(e.relight('beacon-4')).toBeNull();
    expect(e.gold).toBe(100);
    expect(e.owed('beacon-4')).toEqual({ oil: 0, blocks: 0 });
  });

  test('its guard: ready() false stops the relight and the carrying; begin() marks it contested', () => {
    const { rules, spy } = rock();
    const e = opened([rules], { chain: { given: { 'beacon-4': { oil: 3, blocks: 15 } } } });
    spy.guarded = true;
    expect(e.relightBlock('beacon-4')).toBe('guarded');
    expect(e.relight('beacon-4')).toBeNull();
    expect(e.gold).toBe(10_000);
    expect(spy.gifts).toBe(0);
    expect(stateOf(e, 'beacon-4')).toBe('dead');
    spy.handle!.begin();
    expect(stateOf(e, 'beacon-4')).toBe('contested');
    expect((e.snapshot() as { chain: { begun: string[] } }).chain.begun).toEqual(['beacon-4']);
    // A load for another, guarded: none of it is set down here.
    const f = opened([rules]);
    f.load('oil');
    expect(f.carryUp('beacon-4')).toEqual({ oil: 0, blocks: 0 });
    expect(f.aboard().oil).toBe(2);
    spy.guarded = false;
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(spy.gifts).toBe(1);
  });

  test('two claims on one number are refused, naming both', () => {
    expect(() => opened([rock(4, 'one-rock').rules, rock(4, 'two-rock').rules])).toThrow(/number 4: 'one-rock' and 'two-rock'/);
  });

  test('a claim on a lighthouse already lit in an old save: lit, never given its gift', () => {
    const { rules, spy } = rock(1);
    const e = opened([rules], { relit: [{ id: 'beacon', x: 100, z: 100 }] });
    expect(spy.handle!.state()).toBe('lit');
    expect(e.owed('beacon')).toEqual({});
    expect(e.relight('beacon')).toBeNull();
    expect(spy.gifts).toBe(0);
  });
});

describe("a claim's ground", () => {
  test('is its light, and still is when the town is opened again', () => {
    const wide = defineRules<object>({
      name: 'wide-rock',
      read: () => ({}),
      install({ ctx }) {
        ctx.claimLighthouse({ n: 1, name: 'wide-rock', gold: 900, ground: 22, gift: () => undefined });
        return {};
      },
    });
    const e = opened([wide]);
    expect(e.relight('beacon')).toMatchObject({ id: 'beacon:beacon', reach: 22 });
    expect(e.lights().find((l) => l.id === 'beacon:beacon')?.reach).toBe(22);
    const again = createEmpire(1, e.snapshot(), 0, [wide]);
    again.setFinds(FINDS);
    expect(again.lights().find((l) => l.id === 'beacon:beacon')?.reach).toBe(22);
    // A plain one keeps the reach every beacon had.
    const plain = opened([], { relit: [{ id: 'beacon', x: 100, z: 100 }] });
    expect(plain.lights().find((l) => l.id === 'beacon:beacon')?.reach).toBe(16);
  });
});

describe('plain lighthouses (nobody claims them)', () => {
  test("CHAIN's gold and carried things; the gift is 12 blocks", () => {
    const e = opened([]);
    expect(e.owed('beacon')).toEqual({});
    expect(e.owed('beacon-2')).toEqual({ oil: 4 });
    expect(e.owed('beacon-3')).toEqual({ blocks: 40 });
    expect(e.owed('nowhere')).toBeNull();
    expect(e.lighthousePrice('beacon-2')).toEqual({ gold: CHAIN.gold[1] });
    expect(e.relightBlock('beacon-2')).toBe('owed');
    const blocks = heard(e, 'blocks');
    const gifts = heard(e, 'lighthouseGift');
    // Number 1 wants only gold: relit at once, 12 blocks home.
    const had = e.blocks;
    expect(e.relight('beacon')).not.toBeNull();
    expect(e.blocks).toBe(had + CHAIN.plainGift);
    expect(blocks.filter((b) => b.why === 'lighthouse')).toMatchObject([{ n: 12 }]);
    expect(gifts).toEqual([{ id: 'beacon', name: 'beacon' }]);
    // Number 2: two trips of oil.
    for (let i = 0; i < 2; i++) {
      expect(e.load('oil')).toBe(2);
      e.carryUp('beacon-2');
    }
    const gold = e.gold;
    expect(e.relight('beacon-2')).not.toBeNull();
    expect(e.gold).toBe(gold - CHAIN.gold[1]!);
  });

  test("a load goes where it is owed: oil carried up to 3 (which wants blocks) stays aboard", () => {
    const e = opened([]);
    e.load('oil');
    expect(e.carryUp('beacon-3')).toEqual({ oil: 0, blocks: 0 });
    expect(stateOf(e, 'beacon-3')).toBe('dead');
    expect(e.aboard().oil).toBe(2);
  });

  test('the Great one sleeps until the ten; a fort is never bought', () => {
    const e = opened([]);
    const places: LighthousePlace[] = FINDS.map((f, i) => ({ n: f.id === 'great' ? 11 : i + 1, id: f.id, x: f.x, z: f.z, kind: f.id === 'great' ? 'great' : 'headland', off: { x: f.x, z: f.z } }));
    e.setLighthouses([...places, { n: 6, id: 'fort:red-sails', x: 10, z: 10, kind: 'fort', off: { x: 10, z: 12 } }]);
    expect(e.relightBlock('great')).toBe('asleep');
    expect(e.relightBlock('fort:red-sails')).toBe('fort');
    expect(e.owed('great')).toEqual({});
  });
});

describe('loading', () => {
  test("a boatload for her kind, or less: what is owed, what she has; never unmended or on a second craft", () => {
    expect(opened([], { boatRepaired: false }).load('oil')).toBe(0);
    // Gold for one cask only.
    expect(opened([], { gold: 60 }).load('oil')).toBe(1);
    // Blocks she has: 6.
    const poor = opened([], { blocksIn: 6 });
    expect(poor.load('blocks')).toBe(6);
    expect(poor.blocks).toBe(0);
    // A cog from the yard carries 30 blocks a trip; the first boat may not load while the cog carries.
    const ship = { id: 3, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null };
    const e = opened([], { ships: [ship] });
    expect(e.load('blocks', 3)).toBe(CARGO.blocks.trip.cog);
    expect(e.load('oil')).toBe(0);
    expect(e.aboard()).toEqual({ oil: 0, blocks: 30, craft: 3 });
    // Nothing owed by anyone: nothing goes aboard.
    expect(opened([], { relit: FINDS.slice(0, 4).map((f) => ({ id: f.id, x: f.x, z: f.z })) }).load('oil')).toBe(0);
  });

  test('she founders with a load aboard: it lies in her hold, and comes back aboard when she is afloat', () => {
    const e = opened([]);
    e.load('oil');
    const id = e.sink({ kind: 'first', ship: null, x: 120, z: 120 });
    expect(e.aboard()).toEqual({ oil: 0, blocks: 0, craft: 'first' });
    expect(e.sunk().find((h) => h.id === id)?.hold).toEqual({ oil: 2 });
    expect(e.carryUp('beacon-2')).toEqual({ oil: 0, blocks: 0 });
    expect(e.load('oil')).toBe(0); // the first boat lies sunk
    // Saved and reopened while sunk: still in the hold, not doubled.
    const back = opened([], e.snapshot() as Record<string, unknown>);
    expect(back.aboard().oil).toBe(0);
    expect(back.sunk()[0]!.hold).toEqual({ oil: 2 });
    expect(back.raise(id)).toBeNull();
    expect(back.afloat(id)).toBe(true);
    expect(back.aboard()).toEqual({ oil: 2, blocks: 0, craft: 'first' });
    expect(back.carryUp('beacon-2')).toEqual({ oil: 2, blocks: 0 });
  });
});

describe('the save', () => {
  test('a missing or broken chain reads as empty', () => {
    expect(readChain(undefined)).toEqual(newChain());
    expect(readChain('begun:beacon-2')).toEqual(newChain());
    expect(readChain({ given: 'x', aboard: { oil: -3, blocks: 'many', craft: {}, since: -1, sunk: 'a' } })).toEqual(newChain());
    expect(readChain({ given: { 'beacon-2': { oil: 2.7, blocks: -1, gold: 9 }, x: 5 }, aboard: [] }).given).toEqual({ 'beacon-2': { oil: 2 } });
    for (const chain of ['junk', { aboard: { oil: -5 } }, { given: [1, 2] }]) {
      const e = opened([], { chain });
      expect(e.aboard()).toEqual({ oil: 0, blocks: 0, craft: 'first' });
      expect(e.owed('beacon-2')).toEqual({ oil: 4 });
    }
  });

  test("02's fixtures still load: the beacon lit, nothing given, nothing aboard", () => {
    const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
    for (const name of ['save-beacon-lit', 'save-chain-broken', 'save-neither', 'save-red-sails-beaten']) {
      const { rules, spy } = rock(1);
      const saved = fixture(name);
      const e = createEmpire(7, saved, 1000, [rules]);
      e.setFinds(FINDS);
      expect(e.aboard(), name).toEqual({ oil: 0, blocks: 0, craft: 'first' });
      expect((e.snapshot() as { chain: unknown }).chain, name).toMatchObject({ given: {}, aboard: { oil: 0, blocks: 0 } });
      expect(spy.handle!.state(), name).toBe((saved.relit as unknown[]).length ? 'lit' : 'dead');
      expect(spy.gifts).toBe(0);
    }
  });
});

describe("the towns' hold and the chain's (Neighbours 02b)", () => {
  test("no boatload goes aboard while the towns' hold has a load in it, and it says so; landed, it loads", () => {
    const { rules } = rock();
    const held = opened([rules], { content: { [NEIGHBOURS_BAG]: { hold: 'apples' } } });
    expect(neighboursOf(held).hold).toBe('apples');
    const gold = (held.snapshot() as { gold: number }).gold;
    expect(chainLoading(held).loadWhy('oil')).toBe('hold');
    expect(held.load('oil')).toBe(0);
    expect(held.load('blocks')).toBe(0);
    expect(held.aboard()).toMatchObject({ oil: 0, blocks: 0 });
    expect((held.snapshot() as { gold: number }).gold).toBe(gold);
    // The same save with the hold empty: it loads.
    const snap = held.snapshot() as { content: Record<string, Record<string, unknown>> };
    const empty = opened([rules], { content: { ...snap.content, [NEIGHBOURS_BAG]: { ...snap.content[NEIGHBOURS_BAG], hold: null } } });
    expect(chainLoading(empty).loadWhy('oil')).toBeNull();
    expect(empty.load('oil')).toBeGreaterThan(0);
  });

  test('its other reasons: short of gold, nothing owed, a trip aboard, not a carried thing', () => {
    const { rules } = rock();
    expect(chainLoading(opened([rules], { gold: 0 })).loadWhy('oil')).toBe('gold');
    expect(chainLoading(opened([rules])).loadWhy('fish' as never)).toBe('cargo');
    const lit = opened([], { relit: FINDS.slice(0, 4).map((f) => ({ id: f.id, x: f.x, z: f.z })) });
    expect(chainLoading(lit).loadWhy('oil')).toBe('owed');
    const e = opened([rules]);
    while (e.load('oil') > 0);
    expect(chainLoading(e).loadWhy('oil')).toMatch(/full|owed/);
  });
});
