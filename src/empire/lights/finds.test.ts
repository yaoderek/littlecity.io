// Chapter 3, "Into the mist" (design 4, 6, 8): the boat repaired; finds seen, salvaged, relit, mended; the
// Lighthouse on the tray; the goal and the chapter into 4; all of it saved.

import { describe, expect, test } from 'vitest';
import { ENTRIES } from '@/guide/entries';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '../lights-api';
import { BEACON_REACH } from '../light';
import { goalOf } from './shared/chapters';
import { town } from './testing';
import { BEACON, BOAT_REPAIR, KIT, SALVAGE, SPECIAL } from './tuning';

const FINDS: Find[] = [
  { id: 'w1', kind: 'wreck', x: 90, z: 90, landmass: 0 },
  { id: 't1', kind: 'timber', x: 60, z: 70, landmass: 1 },
  { id: 'f1', kind: 'fragment', x: 95, z: 80, landmass: 0 },
  { id: 'b1', kind: 'beacon', x: 120, z: 100, landmass: 2 },
  { id: 'b2', kind: 'beacon', x: 160, z: 140, landmass: 3 },
  { id: 'r1', kind: 'ruin', x: 70, z: 75, landmass: 1 },
  { id: 's1', kind: 'shoal', x: 85, z: 95, landmass: 0 },
];

/** An empire in chapter 3 with `gold` and `blocks` (made from a saved state, as the game would reopen one). */
function inChapter3(gold = 0, blocks = 0): Empire {
  const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, gold, blocksIn: blocks }, 0);
  e.setFinds(FINDS);
  return e;
}

describe('the boat', () => {
  test('lies wrecked until chapter 3; mending her costs gold, no blocks', () => {
    const early = createEmpire(1, { ...(createEmpire(1, null, 0).snapshot() as object), gold: 1000 }, 0);
    expect(early.boat).toEqual({ repaired: false, cost: BOAT_REPAIR, pier: true }); // not told where the sea is: no pier to judge (Sea 15)
    expect(BOAT_REPAIR).toBe(150);
    expect(early.repairBoat()).toBe(false); // chapter 1
    const poor = inChapter3(BOAT_REPAIR - 1, 100);
    expect(poor.repairBoat()).toBe(false);
    const e = inChapter3(BOAT_REPAIR + 3, 7);
    expect(e.repairBoat()).toBe(true);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBe(3);
    expect(e.blocks).toBe(7);
    expect(e.repairBoat()).toBe(false); // once
  });
});

describe('finds', () => {
  test('found once, with the event', () => {
    const e = inChapter3();
    const got: EmpireEvents['found'][] = [];
    e.on('found', (p) => got.push(p));
    expect(e.found('w1')).toBe(true);
    expect(e.found('w1')).toBe(false);
    expect(e.found('nope')).toBe(false);
    expect(got).toEqual([{ id: 'w1', kind: 'wreck', x: 90, z: 90 }]);
    expect(e.finds().seen).toEqual(['w1']);
  });

  test('a wreck, the timber and a fragment are salvaged once each, after being seen; others are not salvage', () => {
    const e = inChapter3(BOAT_REPAIR + KIT.grapnel);
    e.repairBoat();
    expect(e.salvage('w1')).toBeNull(); // not seen yet
    for (const f of FINDS) e.found(f.id);
    expect(e.salvageWhy('w1')).toBe('no-grapnel');
    expect(e.salvage('w1')).toBeNull(); // no grapnel aboard
    expect(e.fitOut('grapnel')).toBe(true);
    expect(e.salvage('w1')).toEqual(SALVAGE.wreck);
    expect(e.salvage('w1')).toBeNull();
    expect(e.salvage('t1')).toEqual(SALVAGE.timber);
    expect(e.salvage('f1')).toEqual(SALVAGE.fragment);
    expect(e.salvage('b1')).toBeNull();
    expect(e.salvage('s1')).toBeNull();
    expect(e.gold).toBe(SALVAGE.wreck.gold + SALVAGE.fragment.gold);
    expect(e.blocks).toBe(SALVAGE.wreck.blocks + SALVAGE.timber.blocks);
  });

  test('a dead beacon is relit for gold once the boat is repaired and it is seen: its great light of reach 16', () => {
    const e = inChapter3(5000 + BOAT_REPAIR);
    const relit: EmpireEvents['relit'][] = [];
    e.on('relit', (p) => relit.push(p));
    e.found('b1');
    expect(e.relight('b1')).toBeNull(); // the boat is still wrecked
    e.repairBoat();
    expect(e.relight('b2')).toBeNull(); // not seen
    expect(e.beaconPrice).toBe(BEACON.price);
    const light = e.relight('b1')!;
    expect(light).toMatchObject({ x: 120, z: 100, great: true, reach: BEACON_REACH });
    expect(BEACON_REACH).toBe(16);
    expect(e.gold).toBe(5000 - BEACON.price);
    expect(relit).toEqual([{ id: 'b1', light }]);
    expect(e.lights()).toEqual([light]);
    expect(e.relight('b1')).toBeNull();
    expect(e.beaconPrice).toBeGreaterThan(BEACON.price);
  });

  test('not enough gold: nothing relit, nothing spent', () => {
    const e = inChapter3(BEACON.price - 1 + BOAT_REPAIR);
    e.repairBoat();
    e.found('b1');
    expect(e.relight('b1')).toBeNull();
    expect(e.gold).toBe(BEACON.price - 1);
  });

  test('a ruin is mended once (its land lit); a beacon is not a ruin', () => {
    const e = inChapter3();
    expect(e.mend('r1')).toBe(true);
    expect(e.mend('r1')).toBe(false);
    expect(e.mend('b1')).toBe(false);
    expect(e.finds().mended).toEqual(['r1']);
  });
});

describe('chapter 3', () => {
  test('the Lighthouse joins the tray, its price rising with each bought', () => {
    const e = inChapter3(100_000);
    const lh = () => e.specials().find((s) => s.piece === 'lighthouse')!;
    expect(lh().price).toBe(SPECIAL.lighthouse.price);
    expect(e.buySpecial('lighthouse')).toBe(true);
    expect(lh().held).toBe(1);
    expect(lh().price).toBeGreaterThan(SPECIAL.lighthouse.price);
    expect(createEmpire(1, null, 0).specials().some((s) => s.piece === 'lighthouse')).toBe(false);
  });

  test('its goal: the boat repaired and a beacon relit; then chapter 4 begins, once', () => {
    const facts = { houseBuilt: true, nightPassed: true, people: 12, stallEarning: true, flags: 1, boatRepaired: false, beaconsRelit: 0 };
    expect(goalOf(3, facts)).toMatchObject({ done: 0, of: 2 });
    expect(goalOf(3, { ...facts, boatRepaired: true })).toMatchObject({ done: 1, of: 2 });
    expect(goalOf(3, { ...facts, boatRepaired: true, beaconsRelit: 1 })).toMatchObject({ done: 2, of: 2 });
    expect(goalOf(4, facts).line).toMatch(/trade/i);

    const e = inChapter3(5000);
    const chapters: number[] = [];
    e.on('chapter', (p) => chapters.push(p.n));
    expect(e.goal.line).toMatch(/beacon/);
    e.repairBoat();
    expect(e.goal.done).toBe(1);
    e.found('b1');
    e.relight('b1');
    expect(chapters).toEqual([4]);
    expect(e.chapter).toBe(4);
    e.found('b2');
    e.relight('b2');
    expect(chapters).toEqual([4]);
  });
});

describe('saved', () => {
  test('the boat, what was seen, salvaged, relit and mended come back; the beacons give their lights at once', () => {
    const e = inChapter3(5000);
    e.repairBoat();
    e.fitOut('grapnel');
    for (const f of FINDS) e.found(f.id);
    e.salvage('w1');
    e.relight('b1');
    e.mend('r1');
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0);
    expect(back.boat.repaired).toBe(true);
    expect(back.lights()).toEqual(e.lights()); // before setFinds: the shell needs them at boot
    back.setFinds(FINDS);
    expect(back.finds()).toEqual(e.finds());
    expect(back.salvage('w1')).toBeNull();
    expect(back.found('w1')).toBe(false);
    expect(back.chapter).toBe(4);
  });
});

describe('a mended ruin', () => {
  test("its buildings become the player's: the first of their kind pays its discovery prize", () => {
    const shop = ENTRIES.find((x) => x.id === 'shop')!;
    // The world holds a shop the empire did not build (as a ruin's building stands, once repaired).
    const t = town((b) => shop.build(b));
    const e = createEmpire(1, null, 0);
    e.setFinds([{ id: 'r', kind: 'ruin', x: 19, z: 19, landmass: 0 }]);
    const got: string[] = [];
    e.on('discovered', (p) => got.push(p.entry));
    e.see(t.world, t.shape, t.dressing, null);
    expect(got).not.toContain('shop');
    expect(e.mend('r')).toBe(true);
    e.see(t.world, t.shape, t.dressing, null);
    expect(got).toContain('shop');
  });
});
