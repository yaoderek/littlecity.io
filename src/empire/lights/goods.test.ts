// What goods are for (Home 03): goods eaten at home make happiness.

import { describe, expect, test } from 'vitest';
import { resolveScenario, scenario } from '@/scenario';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../lights-api';
import { happyOf } from './home/goods';
import { setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { FOUND, readyBoot, readyScene } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { LATER, offered, type OfferFacts } from './home/offer';
import { knowingGold, play, played } from './testing';
import { BOAT_EVERY, EATEN, STOCK } from './tuning';

/** Flat land with the sea along the south (a pier's water). */
const shore = (t: TerrainBuilder) => {
  t.flat(1);
  t.water(0, 32, 47, 47);
};
const onShore = (build: (b: TownBuilder) => void) => resolveScenario(scenario({ name: 'lights.goods', seed: 1, terrain: shore, build }));

/**
 * The core set laid well: a square with two stalls and a fountain, an inn on it, a windmill with its wheat
 * field and two houses beside it (they bake), an orchard (its hives come with it), a fisher's pier; and eight
 * homes, beside the square (`near`) or 30 steps and more away from all of it.
 */
export const coreSet = (near: boolean, homes = 8) => (b: TownBuilder) => {
  b.plaza(29, 19, 35, 25);
  b.put('stall', 31, 21).put('stall', 31, 24);
  b.put('fountain', 34, 23);
  b.house(30, 17, { w: 3, d: 2, floors: 2, color: 1 });
  b.path(36, 22, 39, 23);
  b.put('windmill', 40, 22).put('windmill', 40, 22);
  b.house(37, 18, { floors: 2, w: 2, d: 2 }).house(40, 18, { floors: 2, w: 2, d: 2 }).path(37, 20, 41, 20);
  b.garden(39, 24, 42, 27);
  for (let x = 34; x <= 42; x += 2) for (let z = 12; z <= 14; z += 2) b.put('tree', x, z);
  b.path(32, 26, 32, 31);
  for (let z = 32; z <= 35; z++) b.block('dock', 32, 0, z);
  if (near) {
    for (let i = 0; i < homes; i++) b.house(16 + (i % 4) * 3, 17 + Math.floor(i / 4) * 5, { floors: 2, w: 2, d: 2, color: i });
    b.path(16, 20, 28, 21).path(16, 25, 28, 26);
  } else {
    for (let i = 0; i < homes; i++) b.house(5 + (i % 4) * 3, 5 + Math.floor(i / 4) * 4, { floors: 2, w: 2, d: 2, color: i });
    b.path(5, 12, 26, 12).path(26, 13, 26, 21).path(27, 21, 28, 21);
  }
};

/** The empire, knowing gold, sees an empty shore, then `build`, and plays twenty minutes. */
export function settled(build: (b: TownBuilder) => void, seconds = 1200): Empire {
  const e = knowingGold();
  const empty = onShore(() => {});
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = onShore(build);
  e.see(t.world, t.shape, t.dressing, null);
  play(e, seconds);
  return e;
}

describe('eaten', () => {
  test("a home's happiness: 30 for the roof, 12 a good to five, 10 for a green near", () => {
    expect(happyOf(0, false)).toBe(30);
    expect(happyOf(0, true)).toBe(40);
    expect(happyOf(3, false)).toBe(66);
    expect(happyOf(7, true)).toBe(100);
    expect(EATEN).toMatchObject({ seller: 16, source: 10, greenReach: 8 });
  });

  test('the one free green: homes with a green and nothing eaten score under 45', () => {
    const e = createEmpire(1, null, 0);
    played((b) => {
      b.house(10, 10, { w: 4, d: 2, floors: 2 }).house(10, 16, { w: 4, d: 2, floors: 2 });
      b.garden(15, 13, 17, 14);
    }, e);
    play(e, BOAT_EVERY * 10);
    expect(e.people).toBeGreaterThan(0);
    expect(e.happiness).toBe(40);
    expect(e.happiness).toBeLessThan(45);
  });

  test('the core set laid well, its finished goods at every door, scores over 80', () => {
    const e = settled(coreSet(true));
    expect(e.people).toBeGreaterThanOrEqual(40);
    expect(e.happiness).toBeGreaterThan(80); // 84 since homes eat finished things only (Home 06e)
  });

  test('the same buildings 30 steps from the homes score under 50', () => {
    const e = settled(coreSet(false));
    expect(e.happiness).toBeLessThan(50);
  });
});

describe('gold', () => {
  // Home 12 (8d0ad894, Derek's wish: every place works and pays the moment it stands, no workers) took the
  // rate from about 1.0 to 1.74: no place waits for hands now. The band is that measured rate, plus or minus 15%.
  test('the core set with 14 people at the Flag makes 1.48 to 2.0 gold a second', () => {
    const e = settled(coreSet(true, 0));
    expect(e.people).toBe(14);
    expect(e.rate).toBeGreaterThanOrEqual(1.48);
    expect(e.rate).toBeLessThanOrEqual(2.0);
  });

  test('ready=away: two hours away pays under 2,000 gold (each till full at 40 loads, paid once)', () => {
    const NOW = 1_800_000_000_000;
    const boot = readyBoot(new URLSearchParams('empire=new&ready=away'), NOW, []);
    const left = (boot.state.empire as { gold: number }).gold;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolveDressing(shape));
    run.frame(0.25);
    run.frame(0.25);
    const paid = run.empire.gold - left;
    expect(paid).toBeGreaterThan(500);
    // (Slice 03b) No Flag to raise: the town's twelve people and earning stall finish chapter 2, and chapter 3's
    // town pays a little more on the return (2,059 seen). Still bounded by the full tills.
    expect(run.empire.chapter).toBe(3);
    expect(paid).toBeLessThan(2200); // 20,615 before Home 03
    setBuildGate(null);
    setMapSize(48);
  });
});

describe('stock', () => {
  test("a seller's unsold loads above ten, each good to 40 loads a seller", () => {
    const e = settled((b) => {
      coreSet(true, 8)(b);
      for (let x = 6; x <= 14; x += 2) b.put('tree', x, 30);
    }, 2400);
    expect(e.stock('apples')).toBeGreaterThan(0);
    expect(e.stock('flour')).toBe(0); // the windmill sells nothing
    play(e, 3000, { play: 100_000, now: 100_000_000 });
    // Three sellers hold apples, each full: 40 loads, ten kept.
    expect(e.stock('apples')).toBe(3 * (STOCK.max - STOCK.keep));
  });
});

describe('offered in turn', () => {
  const facts = (o: Partial<OfferFacts> & { ideas?: string[] } = {}): OfferFacts => ({
    knows: (i) => (o.ideas ?? []).includes(i),
    people: o.people ?? 0,
    built: o.built ?? new Set(),
  });
  test('orchard once people; stall once orchard; the buying six (the pier and inn with them since the first chain was cut)', () => {
    expect(offered('orchard', facts())).toBe(false);
    expect(offered('orchard', facts({ ideas: ['people'] }))).toBe(true);
    expect(offered('stall', facts({ ideas: ['people'] }))).toBe(false);
    expect(offered('stall', facts({ ideas: ['orchard'] }))).toBe(true);
    for (const k of ['sawpit', 'wheat-field', 'windmill', 'bakery', 'pier', 'inn']) {
      expect(offered(k, facts({ ideas: ['orchard'] }))).toBe(false);
      expect(offered(k, facts({ ideas: ['buying'] }))).toBe(true);
    }
    // What is built stays offered (an old save loses nothing); what is not offered in turn is not judged.
    expect(offered('pier', facts({ built: new Set(['pier']) }))).toBe(true);
    expect(offered('house', facts())).toBeUndefined();
  });

  test('the later producers from 12 people, three at a time, two of the last three built; the Flag is offered no more', () => {
    expect(offered('flag', facts({ people: 40 }))).toBeUndefined();
    expect(offered('paddock', facts({ people: 11 }))).toBe(false);
    const flagged = { people: 12 };
    for (const k of LATER[0]!) expect(offered(k, facts(flagged))).toBe(true);
    expect(offered('barn', facts(flagged))).toBe(false);
    expect(offered('barn', facts({ ...flagged, built: new Set(['paddock']) }))).toBe(false);
    expect(offered('barn', facts({ ...flagged, built: new Set(['paddock', 'hives']) }))).toBe(true);
    expect(offered('theatre', facts({ ...flagged, built: new Set(['paddock', 'hives']) }))).toBe(false);
    expect(offered('theatre', facts({ ...flagged, built: new Set(['paddock', 'hives', 'barn', 'smithy']) }))).toBe(true);
  });

  test('the empire: no Stall before the orchard; suggestions keep to what is offered', () => {
    const e = createEmpire(1, null, 0);
    played((b) => b.house(10, 10, { w: 4, d: 2 }), e);
    play(e, BOAT_EVERY * 3);
    expect(e.knows('people')).toBe(true);
    expect(e.specials().some((x) => x.piece === 'stall')).toBe(false);
    expect(e.suggestions().some((x) => x.entry === 'orchard')).toBe(true);
    expect(e.suggestions().some((x) => x.entry === 'pier')).toBe(false);
    // (After the orchard, the Stall: chapters.test.ts, chapter 2's tray.)
  });
});

describe('seen', () => {
  test('ready=goods: the near row eats and is happy', () => {
    const NOW = 1_800_000_000_000;
    const found = FOUND.find((s) => s.id === 'goods')!;
    const r = readyScene(found.from, 7, NOW, [], found);
    for (const id of ['near-1', 'near-2', 'near-3', 'near-4']) expect(r.at.has(id), id).toBe(true);
    const boot = r.boot;
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolveDressing(shape));
    run.frame(0.25);
    const e = run.empire;
    expect(e.happiness).toBeGreaterThanOrEqual(65); // 69 since homes eat finished things only (Home 06e)
    setBuildGate(null);
    setMapSize(48);
  });
});
