// Firstlight's rules (number 1: reach it, light it, free; the keeper's store once; its power) through createEmpire, and
// its prepared scene opened as the shell opens it (src/app/lights-ready.ts `readyScene`, seed 7).
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { contentOf, type ContentRules } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fallenTower from '../fallen-tower/fallen-tower.rules';
import { OFF } from '../scenes';
import firstlight, { KEEPERS_STORE } from './firstlight.rules';
import scene from './light-first.scene';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
];
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 3, the boat mended, every beacon seen, no gold at all. */
function opened(over: Record<string, unknown> = {}, content: readonly ContentRules[] = [firstlight]): Empire {
  const e = createEmpire(1, { ...base, chapter: 3, gold: 0, blocksIn: 20, boatRepaired: true, seen: FINDS.map((f) => f.id), ...over }, 0, content);
  e.setFinds(FINDS);
  return e;
}
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}

describe('Firstlight', () => {
  test('dead; no guard, no price; lit; its power hers and the keeper\'s store home, once', () => {
    const e = opened();
    const me = contentOf(e, firstlight)!;
    expect(me.place).toMatchObject({ n: 1, id: 'beacon' });
    expect(me.state()).toBe('dead');
    expect(e.placeWon('beacon')).toBe(true);
    expect(e.relightBlock('beacon')).toBeNull();
    expect(e.lightPower('chart')).toBeNull();
    const blocks = heard(e, 'blocks');
    const had = e.blocks;
    expect(e.relight('beacon')).not.toBeNull();
    expect(e.gold).toBe(0);
    expect(me.state()).toBe('lit');
    expect(e.lightPower('chart')).toBeGreaterThan(1);
    expect(e.blocks).toBe(had + KEEPERS_STORE);
    expect(blocks.filter((b) => b.why === 'lighthouse')).toMatchObject([{ n: KEEPERS_STORE, at: expect.any(Number) }]);
    expect(e.relight('beacon')).toBeNull();
    // Reopened from that save: lit, its power kept, and the store is not given again.
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, firstlight)!.state()).toBe('lit');
    expect(again.lightPower('chart')).toBeGreaterThan(1);
    expect(again.relight('beacon')).toBeNull();
    expect(again.blocks).toBe(had + KEEPERS_STORE);
  });

  test('lit in an old save: lit, its power hers, never given its store', () => {
    const e = opened({ relit: [{ id: 'beacon', x: 100, z: 100 }] });
    const had = e.blocks;
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
    expect(e.lightPower('chart')).toBeGreaterThan(1);
    expect(e.relight('beacon')).toBeNull();
    expect(e.blocks).toBe(had);
  });

  test('a missing or broken bag never throws', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { lit: 'x' }]) {
      expect(() => firstlight.read(bag)).not.toThrow();
      const e = opened({ content: { firstlight: bag } });
      expect(contentOf(e, firstlight)!.state()).toBe('dead');
    }
    expect(() => opened({ content: 'junk' })).not.toThrow();
  });
});

describe("Firstlight's scene", () => {
  test('the boat afloat within reach of number 1, dark: E lights it now', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const me = contentOf(e, firstlight)!.place!;
    expect(me.n).toBe(1);
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (me.x + 0.5), lying.z - (me.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    expect(e.nextLighthouse()?.id).toBe(me.id);
    expect(e.relightBlock(me.id)).toBeNull();
    expect(e.relight(me.id)).not.toBeNull();
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
  });
});
