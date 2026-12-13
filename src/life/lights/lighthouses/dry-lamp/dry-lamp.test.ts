// The Dry Lamp's rules (number 2: four casks of oil carried out, then its gold; a Lighthouse piece once)
// through createEmpire, and its prepared scene opened as the shell opens it (`readyScene`, seed 7).
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { OFF } from '../firstlight/firstlight.scene';
import fallenTower from '../fallen-tower/fallen-tower.rules';
import firstlight from '../firstlight/firstlight.rules';
import lines from './dry-lamp.lines';
import dryLamp, { LAMP_ROOM } from './dry-lamp.rules';
import scene, { ABOARD, UP } from './dry-lamp.scene';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-2', kind: 'beacon', x: 130, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
];
const GOLD = CHAIN.gold[1]!;
const CASKS = CHAIN.carried[2]!.find((c) => c.what === 'oil')!.count;
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 3, the boat mended, every beacon seen, number 1 lit; 5,000 gold. */
function opened(over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(1, { ...base, chapter: 3, gold: 5000, blocksIn: 20, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: [{ id: 'beacon', x: 100, z: 100 }], ...over }, 0, [dryLamp]);
  e.setFinds(FINDS);
  return e;
}
const tray = (e: Empire) => e.specials().find((s) => s.piece === 'lighthouse')?.held ?? 0;
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}

describe('The Dry Lamp', () => {
  test('dead; contested once oil is set down; the gold last and whole; lit; a Lighthouse piece once', () => {
    const e = opened();
    const me = contentOf(e, dryLamp)!;
    expect(me.place).toMatchObject({ n: 2, id: 'beacon-2' });
    expect(me.casks).toBe(CASKS);
    expect(me.state()).toBe('dead');
    expect(e.owed('beacon-2')).toEqual({ oil: CASKS });
    expect(e.relightBlock('beacon-2')).toBe('owed');
    const gifts = heard(e, 'lighthouseGift');
    let trips = 0;
    while ((e.owed('beacon-2')!.oil ?? 0) > 0 && trips < 10) {
      expect(e.load('oil')).toBeGreaterThan(0);
      e.carryUp('beacon-2');
      trips++;
      expect(me.state()).toBe('contested');
      if (e.owed('beacon-2')!.oil) {
        // Not yet: the gold is not touched while oil is owed.
        const gold = e.gold;
        expect(e.relight('beacon-2')).toBeNull();
        expect(e.gold).toBe(gold);
      }
    }
    expect(trips).toBe(2);
    expect(me.given('oil')).toBe(CASKS);
    expect(e.relightBlock('beacon-2')).toBeNull();
    const before = e.gold;
    const pieces = tray(e);
    expect(e.relight('beacon-2')).not.toBeNull();
    expect(e.gold).toBe(before - GOLD);
    expect(me.state()).toBe('lit');
    expect(tray(e)).toBe(pieces + LAMP_ROOM);
    expect(gifts).toEqual([{ id: 'beacon-2', name: 'dry-lamp' }]);
    expect(e.relight('beacon-2')).toBeNull();
    expect(tray(e)).toBe(pieces + LAMP_ROOM);
    // Reopened from that save: lit, and no piece again.
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, dryLamp)!.state()).toBe('lit');
    expect(again.relight('beacon-2')).toBeNull();
    expect(tray(again)).toBe(pieces + LAMP_ROOM);
  });

  test('every cask set down but short of gold: it waits, nothing set down is lost', () => {
    const e = opened({ gold: GOLD - 1, chain: { given: { 'beacon-2': { oil: CASKS } } } });
    expect(e.relightBlock('beacon-2')).toBe('gold');
    expect(e.relight('beacon-2')).toBeNull();
    expect(e.gold).toBe(GOLD - 1);
    expect(e.owed('beacon-2')).toEqual({ oil: 0 });
  });

  test('lit in an old save: lit, never given its piece', () => {
    const e = opened({ relit: [{ id: 'beacon', x: 100, z: 100 }, { id: 'beacon-2', x: 130, z: 100 }] });
    expect(contentOf(e, dryLamp)!.state()).toBe('lit');
    expect(e.relight('beacon-2')).toBeNull();
    expect(tray(e)).toBe(0);
  });

  test('a missing or broken bag never throws', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { oil: -3 }]) {
      expect(() => dryLamp.read(bag)).not.toThrow();
      expect(contentOf(opened({ content: { 'dry-lamp': bag } }), dryLamp)!.state()).toBe('dead');
    }
  });

  test('its gift line', () => {
    expect(lines.byLang.en['dry-lamp.gift']).toBe('From the lamp room: a Lighthouse piece');
  });
});

describe("The Dry Lamp's scene", () => {
  test('number 1 lit (no gift), 1,700 gold, 2 casks up and 2 aboard, the boat afloat within 6 columns: owed until they are carried up', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, dryLamp, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const me = contentOf(e, dryLamp)!;
    const at = me.place!;
    expect(at.n).toBe(2);
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
    expect(e.gold).toBe(1700);
    expect(me.state()).toBe('contested');
    expect(me.given('oil')).toBe(UP);
    expect(e.aboard()).toEqual({ oil: ABOARD, blocks: 0, craft: 'first' });
    expect(e.relightBlock(at.id)).toBe('owed');
    expect(e.carryUp(at.id)).toEqual({ oil: ABOARD, blocks: 0 });
    expect(e.relightBlock(at.id)).toBeNull();
    const gifts = heard(e, 'lighthouseGift');
    const pieces = tray(e);
    expect(e.relight(at.id)).not.toBeNull();
    expect(gifts).toEqual([{ id: at.id, name: 'dry-lamp' }]); // and none for number 1
    expect(tray(e)).toBe(pieces + LAMP_ROOM);
  });
});
