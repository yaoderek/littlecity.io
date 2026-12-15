// The price (Slice 01): a lighthouse's price is gold alone, taken whole at the press, and the lamp is lit at once.
// A lighthouse defined here, in the test, claims its number from its own rules; its guard can stop it; its gift
// comes home once. Numbers nobody claims are plain. Old saves with a half-carried price load simply unlit.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents, type Find, type LighthousePlace } from '../../lights-api';
import { defineRules, type ContentRules } from '../shared/content';
import type { LighthouseHandle } from './claim';
import { newChain, readChain } from './state';
import { CHAIN } from './tuning';
import { wonderReach } from './wonders';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-2', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
  { id: 'beacon-4', kind: 'beacon', x: 190, z: 100, landmass: 1 },
  { id: 'great', kind: 'beacon', x: 220, z: 100, landmass: 1 },
];

/** A lighthouse of its own: number 4, 3,000 gold, a guard, a gift. */
function rock(n = 4, name = 'test-rock') {
  const spy = { gifts: 0, guarded: false, handle: null as LighthouseHandle | null };
  const rules = defineRules<object>({
    name,
    read: () => ({}),
    install({ ctx }) {
      spy.handle = ctx.claimLighthouse({ n, name, gold: 3000, ready: () => !spy.guarded, gift: () => void spy.gifts++ });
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

describe('a lighthouse of its own folder', () => {
  test('dead until lit; the gold taken whole at once; its guard stops it; the gift once', () => {
    const { rules, spy } = rock();
    const e = opened([rules], { relit: FINDS.slice(1, 3).map((f) => ({ id: f.id, x: f.x, z: f.z })) });
    const gifts = heard(e, 'lighthouseGift');
    expect(spy.handle!.place).toMatchObject({ n: 4, id: 'beacon-4', x: 190, z: 100 });
    expect(spy.handle!.state()).toBe('dead');
    expect(e.lighthousePrice('beacon-4')).toEqual({ gold: 3000 });
    expect(e.relightBlock('beacon-4')).toBeNull();
    // Guarded: no.
    spy.guarded = true;
    expect(e.relightBlock('beacon-4')).toBe('guarded');
    expect(e.relight('beacon-4')).toBeNull();
    spy.guarded = false;
    // Short of gold: no, and nothing taken.
    const poor = opened([rock(4, 'poor-rock').rules], { gold: 2999 });
    expect(poor.relightBlock('beacon-4')).toBe('gold');
    expect(poor.relight('beacon-4')).toBeNull();
    expect(poor.gold).toBe(2999);
    // With the gold: lit at once, the gold gone, the gift home once.
    const gold = e.gold;
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(e.gold).toBe(gold - 3000);
    expect(spy.handle!.state()).toBe('lit');
    expect(spy.gifts).toBe(1);
    expect(gifts).toHaveLength(1);
    expect(e.relight('beacon-4')).toBeNull();
    expect(spy.gifts).toBe(1);
  });

  test('two claims on one number are refused, naming both', () => {
    expect(() => opened([rock(4, 'one-rock').rules, rock(4, 'two-rock').rules])).toThrow(/number 4: 'one-rock' and 'two-rock'/);
  });

  test('a claim on a lighthouse already lit in an old save: lit, never given its gift', () => {
    const { rules, spy } = rock(1);
    const e = opened([rules], { relit: [{ id: 'beacon', x: 100, z: 100 }] });
    expect(spy.handle!.state()).toBe('lit');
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
  test("CHAIN's gold, nothing else; the gift is 12 blocks", () => {
    const e = opened([]);
    expect(e.lighthousePrice('beacon-2')).toEqual({ gold: CHAIN.gold[1] });
    expect(e.relightBlock('beacon-2')).toBeNull();
    const blocks = heard(e, 'blocks');
    const gifts = heard(e, 'lighthouseGift');
    const had = e.blocks;
    expect(e.relight('beacon')).not.toBeNull();
    expect(e.blocks).toBe(had + CHAIN.plainGift);
    expect(blocks.filter((b) => b.why === 'lighthouse')).toMatchObject([{ n: 12 }]);
    expect(gifts).toEqual([{ id: 'beacon', name: 'beacon' }]);
    const gold = e.gold;
    expect(e.relight('beacon-2')).not.toBeNull();
    expect(e.gold).toBe(gold - CHAIN.gold[1]!);
  });

  test('the Great one sleeps until the ten; a fort is never bought', () => {
    const e = opened([]);
    const places: LighthousePlace[] = FINDS.map((f, i) => ({ n: f.id === 'great' ? 11 : i + 1, id: f.id, x: f.x, z: f.z, kind: f.id === 'great' ? 'great' : 'headland', off: { x: f.x, z: f.z } }));
    e.setLighthouses([...places, { n: 6, id: 'fort:red-sails', x: 10, z: 10, kind: 'fort', off: { x: 10, z: 12 } }]);
    expect(e.relightBlock('great')).toBe('asleep');
    expect(e.relightBlock('fort:red-sails')).toBe('fort');
  });
});

describe("(Slice 01c) the wonders' lights", () => {
  const tree: Find = { id: 'wonder-world-tree', kind: 'beacon', x: 307, z: 109, landmass: -1 };
  const colossus: Find = { id: 'wonder-colossus', kind: 'beacon', x: 211, z: 436, landmass: -1 };
  function withWonders(content: readonly ContentRules[] = []): Empire {
    const e = createEmpire(1, { ...base, chapter: 4, gold: 20_000, blocksIn: 200, boatRepaired: true, seen: [...FINDS, tree, colossus].map((f) => f.id), fire: { level: 1, x: 77, z: 97 } }, 0, content);
    e.setFinds([...FINDS, tree, colossus]);
    const places: LighthousePlace[] = FINDS.map((f, i) => ({ n: f.id === 'great' ? 11 : i + 1, id: f.id, x: f.x, z: f.z, kind: f.id === 'great' ? 'great' : 'headland', off: { x: f.x, z: f.z } }));
    e.setLighthouses([...places, { n: 12, id: tree.id, x: tree.x, z: tree.z, kind: 'wonder', off: { x: tree.x, z: tree.z } }, { n: 19, id: colossus.id, x: colossus.x, z: colossus.z, kind: 'wonder', off: { x: colossus.x, z: colossus.z } }]);
    return e;
  }

  test('dark, lit with E for gold, dearer farther out; never the next; the Great one waits for every wonder too', () => {
    const e = withWonders();
    const near = e.lighthousePrice(tree.id)!.gold, far = e.lighthousePrice(colossus.id)!.gold;
    expect(near).toBe(2800);
    expect(far).toBeGreaterThan(near);
    expect(e.lighthouses().find((l) => l.id === tree.id)?.state).toBe('dead');
    expect(e.nextLighthouse()?.id).toBe('beacon');
    for (const id of ['beacon', 'beacon-2', 'beacon-3', 'beacon-4']) e.relight(id);
    // (World 04) The goal is every light, then the Great one: a dark wonder holds it asleep.
    expect(e.relightBlock('great')).toBe('asleep');
    const gold = e.gold;
    const light = e.relight(tree.id);
    expect(e.gold).toBe(gold - near);
    e.relight(colossus.id);
    expect(e.relightBlock('great')).not.toBe('asleep');
    // Its light clears the whole wonder from its foot.
    expect(light?.reach).toBe(wonderReach(tree.id));
    expect(e.lights().some((l) => l.id === `beacon:${tree.id}` && l.reach === wonderReach(tree.id))).toBe(true);
  });

  test('a guarded wonder is held by the chain\'s guarded rule: its guns claim its number', () => {
    let guns = true;
    const guard = defineRules<object>({
      name: 'test-guns',
      read: () => ({}),
      install({ ctx }) {
        ctx.claimLighthouse({ n: 19, name: 'test-guns', gold: 4400, ready: () => !guns, gift: () => {} });
        return {};
      },
    });
    const e = withWonders([guard]);
    expect(e.relightBlock(colossus.id)).toBe('guarded');
    expect(e.relight(colossus.id)).toBeNull();
    guns = false;
    expect(e.relightBlock(colossus.id)).toBeNull();
    expect(e.relight(colossus.id)).not.toBeNull();
  });
});

describe('the save', () => {
  test('a missing or broken chain reads as empty', () => {
    expect(readChain(undefined)).toEqual(newChain());
    expect(readChain('begun:beacon-2')).toEqual(newChain());
    expect(readChain({ begun: ['beacon-2', 3, 'beacon-2'] }).begun).toEqual(['beacon-2']);
  });

  test('a half-carried price in an old save is simply unlit: the casks and blocks given are forgotten, the gold whole', () => {
    const chain = { given: { 'beacon-2': { oil: 2 }, 'beacon-3': { blocks: 20 } }, aboard: { oil: 2, blocks: 10, craft: 'first', since: 0 }, begun: ['beacon-2'] };
    const e = opened([], { chain });
    expect((e.snapshot() as { chain: unknown }).chain).toEqual({ begun: ['beacon-2'] });
    expect(e.lighthouses().find((l) => l.id === 'beacon-2')?.state).not.toBe('lit');
    expect(e.relightBlock('beacon-2')).toBeNull();
    expect(e.relight('beacon-2')).not.toBeNull();
  });

  test("02's fixtures still load: the beacon lit or not as it was", () => {
    const fixture = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
    for (const name of ['save-beacon-lit', 'save-chain-broken', 'save-neither', 'save-red-sails-beaten']) {
      const { rules, spy } = rock(1);
      const saved = fixture(name);
      const e = createEmpire(7, saved, 1000, [rules]);
      e.setFinds(FINDS);
      expect((e.snapshot() as { chain: unknown }).chain, name).toMatchObject({ begun: [] });
      expect(spy.handle!.state(), name).toBe((saved.relit as unknown[]).length ? 'lit' : 'dead');
      expect(spy.gifts).toBe(0);
    }
  });
});
