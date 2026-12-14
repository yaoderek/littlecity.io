// The Fallen Tower's rules (number 3: forty of her blocks carried out, then its gold; a Flag once) through
// createEmpire, and its prepared scene opened as the shell opens it (`readyScene`, seed 7).
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import dryLamp from '../dry-lamp/dry-lamp.rules';
import { OFF } from '../firstlight/firstlight.scene';
import firstlight from '../firstlight/firstlight.rules';
import { coursesFor } from './fallen-tower.show';
import lines from './fallen-tower.lines';
import fallenTower, { UNDER_THE_STONES } from './fallen-tower.rules';
import scene, { ABOARD, UP } from './fallen-tower.scene';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-2', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
];
const GOLD = CHAIN.gold[2]!;
const BLOCKS = CHAIN.carried[3]!.find((c) => c.what === 'blocks')!.count;
const LIT = [
  { id: 'beacon', x: 100, z: 100 },
  { id: 'beacon-2', x: 130, z: 100 },
];
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 3, the boat mended, every beacon seen, numbers 1 and 2 lit; 5,000 gold and 100 blocks. */
function opened(over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(1, { ...base, chapter: 3, gold: 5000, blocksIn: 100, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, ...over }, 0, [fallenTower]);
  e.setFinds(FINDS);
  return e;
}
const tray = (e: Empire) => e.specials().find((s) => s.piece === 'flag')?.held ?? 0;
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}

describe('The Fallen Tower', () => {
  test('dead; contested once blocks are set down; the gold last and whole; lit; a Flag once, in her tray before chapter 5', () => {
    const e = opened();
    const me = contentOf(e, fallenTower)!;
    expect(me.place).toMatchObject({ n: 3, id: 'beacon-3' });
    expect(me.blocks).toBe(BLOCKS);
    expect(me.state()).toBe('dead');
    expect(e.owed('beacon-3')).toEqual({ blocks: BLOCKS });
    expect(e.relightBlock('beacon-3')).toBe('owed');
    const gifts = heard(e, 'lighthouseGift');
    const had = e.blocks;
    let trips = 0;
    while ((e.owed('beacon-3')!.blocks ?? 0) > 0 && trips < 10) {
      expect(e.load('blocks')).toBeGreaterThan(0);
      e.carryUp('beacon-3');
      trips++;
      expect(me.state()).toBe('contested');
      if (e.owed('beacon-3')!.blocks) {
        const gold = e.gold;
        expect(e.relight('beacon-3')).toBeNull();
        expect(e.gold).toBe(gold);
      }
    }
    expect(trips).toBe(4);
    expect(e.blocks).toBe(had - BLOCKS);
    expect(me.given('blocks')).toBe(BLOCKS);
    expect(e.relightBlock('beacon-3')).toBeNull();
    const before = e.gold;
    expect(tray(e)).toBe(0);
    expect(e.relight('beacon-3')).not.toBeNull();
    expect(e.gold).toBe(before - GOLD);
    expect(me.state()).toBe('lit');
    expect(tray(e)).toBe(UNDER_THE_STONES);
    expect(gifts).toEqual([{ id: 'beacon-3', name: 'fallen-tower' }]);
    expect(e.relight('beacon-3')).toBeNull();
    expect(tray(e)).toBe(UNDER_THE_STONES);
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, fallenTower)!.state()).toBe('lit');
    expect(again.relight('beacon-3')).toBeNull();
    expect(tray(again)).toBe(UNDER_THE_STONES);
  });

  test('every block set down but short of gold: it waits, nothing set down is lost', () => {
    const e = opened({ gold: GOLD - 1, chain: { given: { 'beacon-3': { blocks: BLOCKS } } } });
    expect(e.relightBlock('beacon-3')).toBe('gold');
    expect(e.relight('beacon-3')).toBeNull();
    expect(e.gold).toBe(GOLD - 1);
    expect(e.owed('beacon-3')).toEqual({ blocks: 0 });
  });

  test('lit in an old save: lit, never given its Flag', () => {
    const e = opened({ relit: [...LIT, { id: 'beacon-3', x: 160, z: 100 }] });
    expect(contentOf(e, fallenTower)!.state()).toBe('lit');
    expect(e.relight('beacon-3')).toBeNull();
    expect(tray(e)).toBe(0);
  });

  test('a missing or broken bag never throws', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { blocks: 'many' }]) {
      expect(() => fallenTower.read(bag)).not.toThrow();
      expect(contentOf(opened({ content: { 'fallen-tower': bag } }), fallenTower)!.state()).toBe('dead');
    }
  });

  test('its gift line, and the blocks carried up said, not counted, in every language', () => {
    expect(lines.byLang.en['fallen-tower.gift']).toBe('Under the fallen stones: a Flag');
    expect(String(lines.byLang.en['fallen-tower.carried']).replace('{n}', '10').replace('{of}', '20')).toBe('10 of 20 blocks carried up');
    for (const [lang, said] of Object.entries(lines.byLang)) {
      expect(said['fallen-tower.carried'], lang).toContain('{n}');
      expect(said['fallen-tower.carried'], lang).toContain('{of}');
    }
  });

  test('a course rises on the stump for each 10 blocks carried up, never more than four', () => {
    expect([undefined, 0, 9, 10, 19, 20, 30, 39, 40, 55].map(coursesFor)).toEqual([0, 0, 0, 1, 1, 2, 3, 3, 4, 4]);
    expect(coursesFor(BLOCKS)).toBe(4);
  });
});

describe("The Fallen Tower's scene", () => {
  test('numbers 1 and 2 lit (no gifts), 2,200 gold, 30 blocks up and 10 aboard, the boat afloat within 6 columns: owed until they are carried up', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, dryLamp, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const me = contentOf(e, fallenTower)!;
    const at = me.place!;
    expect(at.n).toBe(3);
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
    expect(contentOf(e, dryLamp)!.state()).toBe('lit');
    expect(e.gold).toBe(2200);
    expect(me.state()).toBe('contested');
    expect(me.given('blocks')).toBe(UP);
    expect(e.aboard()).toEqual({ oil: 0, blocks: ABOARD, craft: 'first' });
    expect(e.relightBlock(at.id)).toBe('owed');
    expect(e.carryUp(at.id)).toEqual({ oil: 0, blocks: ABOARD });
    expect(e.relightBlock(at.id)).toBeNull();
    const gifts = heard(e, 'lighthouseGift');
    // (Unseen by this test's empire, the home Flag planted in chapter 2 still counts as held: compare.)
    const flags = tray(e);
    expect(e.relight(at.id)).not.toBeNull();
    expect(gifts).toEqual([{ id: at.id, name: 'fallen-tower' }]);
    expect(tray(e)).toBe(flags + UNDER_THE_STONES);
    expect(e.specials().find((s) => s.piece === 'lighthouse')?.held ?? 0).toBe(0); // number 2 lit without its gift
  });
});
