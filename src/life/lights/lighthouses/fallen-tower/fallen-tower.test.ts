// The Fallen Tower's rules (number 3: its stones raised course by course from her ship, then lit, free; a Monument once;
// travel) through createEmpire, and its prepared scene opened as the shell opens it (`readyScene`, seed 7).
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire, type Empire, type Find } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import firstlight from '../firstlight/firstlight.rules';
import { OFF } from '../scenes';
import fallenTower, { COURSES, UNDER_THE_STONES } from './fallen-tower.rules';
import scene from './light-tower.scene';

const FINDS: Find[] = [
  { id: 'beacon', kind: 'beacon', x: 100, z: 100, landmass: 1 },
  { id: 'beacon-3', kind: 'beacon', x: 160, z: 100, landmass: 1 },
];
const LIT = [{ id: 'beacon', x: 100, z: 100 }];
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
/** Chapter 3, the boat mended, every beacon seen, Firstlight lit, no gold. */
function opened(over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(1, { ...base, chapter: 3, gold: 0, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, ...over }, 0, [fallenTower]);
  e.setFinds(FINDS);
  return e;
}
const tray = (e: Empire) => e.specials().find((s) => s.piece === 'monument')?.held ?? 0;

describe('The Fallen Tower', () => {
  test('held till its stones stand again; whole, it is lit for nothing; a Monument and travel, once', () => {
    const e = opened();
    const me = contentOf(e, fallenTower)!;
    expect(me.place).toMatchObject({ n: 3, id: 'beacon-3' });
    expect([me.state(), me.up()]).toEqual(['dead', 0]);
    for (let i = 0; i < COURSES; i++) {
      expect(e.placeWon('beacon-3')).toBe(false);
      expect(e.relightBlock('beacon-3')).toBe('held');
      expect(e.relight('beacon-3')).toBeNull();
      expect(me.raise()).toBe(true);
      expect(me.state()).toBe('contested');
    }
    expect(me.raise()).toBe(false);
    expect(e.placeWon('beacon-3')).toBe(true);
    // (Its lantern is in the air a moment: "Light it" waits for it.)
    expect(me.flying()).toBe(true);
    play(e, 2);
    expect(me.flying()).toBe(false);
    expect(tray(e)).toBe(0);
    expect(e.relight('beacon-3')).not.toBeNull();
    expect([e.gold, me.state(), tray(e)]).toEqual([0, 'lit', UNDER_THE_STONES]);
    expect(e.lightPower('travel')).not.toBeNull();
    expect(e.relight('beacon-3')).toBeNull();
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, fallenTower)!.state()).toBe('lit');
    expect(tray(again)).toBe(UNDER_THE_STONES);
  });

  test('half raised, it is kept in the save', () => {
    const e = opened();
    contentOf(e, fallenTower)!.raise();
    contentOf(e, fallenTower)!.raise();
    const again = contentOf(opened(JSON.parse(JSON.stringify(e.snapshot())) as Record<string, unknown>), fallenTower)!;
    expect([again.up(), again.state()]).toEqual([2, 'contested']);
  });

  test('lit in an old save: whole, lit, never given its gift', () => {
    const e = opened({ relit: [...LIT, { id: 'beacon-3', x: 160, z: 100 }] });
    const me = contentOf(e, fallenTower)!;
    expect([me.state(), me.up(), me.raise()]).toEqual(['lit', COURSES, false]);
    expect(e.relight('beacon-3')).toBeNull();
    expect(tray(e)).toBe(0);
  });

  test('a missing or broken bag never throws', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { up: 'many' }, { up: -3 }, { up: Number.NaN }]) {
      expect(fallenTower.read(bag)).toEqual({ up: 0 });
      expect(contentOf(opened({ content: { 'fallen-tower': bag } }), fallenTower)!.state()).toBe('dead');
    }
    expect(fallenTower.read({ up: 99 })).toEqual({ up: COURSES });
  });
});

describe("The Fallen Tower's scene", () => {
  test('Firstlight lit, the boat afloat within reach, the tower down: each E a course, the last lights it', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, terrain, state } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    const me = contentOf(e, fallenTower)!;
    const at = me.place!;
    expect(at.n).toBe(3);
    const lying = state.voyage as { x: number; z: number; heading: number };
    expect(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
    expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(contentOf(e, firstlight)!.state()).toBe('lit');
    expect(me.up()).toBe(0);
    for (let i = 0; i < COURSES; i++) expect(me.raise()).toBe(true);
    expect(e.relight(at.id)).not.toBeNull();
  });
});
