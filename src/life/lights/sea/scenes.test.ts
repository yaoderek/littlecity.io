// Sea's prepared scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7.

import { beforeAll, describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { darkAt, lampOf } from '@/empire/lights/sea/water';
import { clearAhead, directionOf, hullFits } from '@/empire/voyage/sailing';
import { berthOf, solidOf } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import boatMend from './boat-mend.scene';
import boatOil from './boat-oil.scene';
import boatPier from './boat-pier.scene';
import dark from './dark.scene';
import fitout from './fitout.scene';
import heavy from './heavy.scene';
import twoFoes, { TWO_FOES } from './two-foes.scene';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { DUEL_SCENE } from '@/life/lights/fighting/foes/sloop/duel.scene';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';

const NOW = 1_700_000_000_000;
type Lying = { x: number; z: number; heading: number };

function opened(scene: typeof dark) {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const state = r.boot.state;
  const plan = r.boot.plan;
  const lying = state.voyage as Lying;
  const { solid } = solidOf(EMPIRE_SIZE, r.boot.terrain.height, []);
  const berth = berthOf(plan, solid, layBeach(r.boot.terrain, plan.landing, 7).wreck);
  return { r, state, plan, lying, solid, berth };
}

describe("Sea's prepared scenes", () => {
  beforeAll(async () => void (await loadContentRules()));
  it('dark: the fitted boat just inside lit water, her bow to the next dead lighthouse, the helm taken', () => {
    const { r, plan, lying, solid } = opened(dark);
    expect(lying).toBeTruthy();
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(14);
    // (The chain's number 1, the next dead lighthouse of a new Empire: its find is `beacon`.)
    const beacon = plan.finds.find((f) => f.id === 'beacon')!;
    const [dx, dz] = directionOf(lying.heading);
    const to = [beacon.x + 0.5 - lying.x, beacon.z + 0.5 - lying.z];
    const d = Math.hypot(to[0]!, to[1]!);
    expect((dx * to[0]! + dz * to[1]!) / d).toBeGreaterThan(0.99);
    expect(d).toBeLessThan(90);
    expect(r.look).toMatchObject({ x: lying.x, z: lying.z, on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it("heavy: one column inside her lamp's end, bow outward, water to run on into the dark", () => {
    const { r, lying, solid } = opened(heavy);
    expect(lying).toBeTruthy();
    expect({ x: r.look.x, z: r.look.z }).toEqual({ x: lying.x, z: lying.z });
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(clearAhead(solid, lying.x, lying.z, lying.heading, 40)).toBeGreaterThanOrEqual(14);
    expect(lampOf('first')).toBe(45);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });

  it('both lie where the rules say: dark at the edge of lit water, heavy a column short of the lamp', () => {
    for (const [scene, want] of [[dark, -1], [heavy, lampOf('first') - 1]] as const) {
      const { plan, lying, berth } = opened(scene);
      const lights = [{ x: berth.x, z: berth.z }, { x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
      const edge = Math.min(...lights.map((l) => Math.hypot(lying.x - l.x, lying.z - l.z) - 30));
      expect(Math.abs(edge - want)).toBeLessThanOrEqual(1.2);
      expect(darkAt(lights, lying.x, lying.z)).toBeCloseTo(Math.max(0, edge), 5);
    }
  });

  it('fitout: mended at her berth with nothing aboard and 400 gold; the three are bought, and no more than once', () => {
    const { state, lying } = opened(fitout);
    // (The shell makes the Empire from the record's saved state, through JSON as a save is read.)
    const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
    expect(e.boat.repaired).toBe(true);
    expect(e.kit).toEqual({ oil: false, glass: false, grapnel: false });
    expect(e.gold).toBe(400);
    // (She lies at her berth: the scene moved her nowhere.)
    expect(lying ?? null).toBeNull();
    expect(e.castOff()).toBe('no-oil');
    for (const [piece, gold] of [['oil', 60], ['glass', 80], ['grapnel', 80]] as const) {
      const had = e.gold;
      expect(e.fitOut(piece)).toBe(true);
      expect(had - e.gold).toBe(gold);
      expect(e.fitOut(piece)).toBe(false);
    }
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    expect(e.gold).toBe(180);
    expect(e.castOff()).toBeNull();
  });

  // (Sea 16) The first boat's three scenes. The record's Empire is read as a save is; the shell tells it the sea
  // at boot (the scenes told their own before their last look: a mend is refused with no pier).
  const docksOf = (r: ReturnType<typeof readyScene>): number[] => [...r.boot.world.blocks].filter(([, b]) => (b as { kind?: string }).kind === 'dock').map(([c]) => c as number);
  /** The record's Empire as the shell boots it: read as a save is, then told where the sea is. */
  const booted = (r: ReturnType<typeof readyScene>, state: Record<string, unknown>) => {
    const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
    const h = r.boot.terrain.height;
    e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0);
    return e;
  };
  it('boat-pier: chapter 3, the boat wrecked, no Dock standing, 250 gold and Blocks for a pier; the pier is the step', () => {
    const { r, state } = opened(boatPier);
    const e = booted(r, state);
    expect(e.boat.pier).toBe(false);
    expect(e.chapter).toBe(3);
    expect(e.boat.repaired).toBe(false);
    expect(e.gold).toBe(250);
    expect(e.blocks).toBeGreaterThanOrEqual(3);
    expect(docksOf(r)).toHaveLength(0);
    expect(e.boatSteps().map((s) => [s.step, s.done])).toEqual([['pier', false], ['mend', false], ['oil', false], ['cast-off', false]]);
    expect(e.boatSteps()[1]!.stop).toBe('no-pier');
    expect(e.repairBoat()).toBe(false);
    expect((state.guide as { taught: string[] }).taught).toContain('chapter-3');
  });

  it('boat-mend: her pier of three Docks in a row (the scene throws if the rules do not count it), the boat wrecked, 250 gold', () => {
    const { r, state } = opened(boatMend);
    // (Her pier is judged at the rules' look, which the page gives at boot; the scene's own look counted it, or it threw.)
    const e = booted(r, state);
    expect(e.boat.repaired).toBe(false);
    expect(e.gold).toBe(250);
    expect(docksOf(r)).toHaveLength(3);
    expect(e.kit).toEqual({ oil: false, glass: false, grapnel: false });
  });

  it('boat-oil: mended by the rules at her pier (refused with none), nothing aboard, 100 gold; the oil is the step', () => {
    const { r, state, lying } = opened(boatOil);
    const e = booted(r, state);
    expect(e.boat.repaired).toBe(true);
    expect(e.gold).toBe(100);
    expect(docksOf(r)).toHaveLength(3);
    expect(lying ?? null).toBeNull();
    expect(e.boatSteps().map((s) => [s.step, s.done, s.stop])).toEqual([['pier', true, null], ['mend', true, null], ['oil', false, null], ['cast-off', false, 'no-oil']]);
    expect(e.fitOut('oil')).toBe(true);
    expect(e.castOff('first', true)).toBeNull();
    expect(e.boatSteps()).toEqual([]);
  });

  it('duel-two: the duel, and a second sloop on her port quarter on open water', () => {
    const r = readyScene(twoFoes.from, 7, NOW, [], twoFoes);
    const lying = r.boot.state.voyage as Lying;
    expect(lying).toBeTruthy();
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    const ships = contentOf(e, sloop)!.ships;
    const a = ships[DUEL_SCENE.id]!, b = ships[TWO_FOES.id]!;
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(Math.hypot(a.x - lying.x, a.z - lying.z)).toBeCloseTo(DUEL_SCENE.ahead, 5);
    expect(Math.hypot(b.x - lying.x, b.z - lying.z)).toBeCloseTo(TWO_FOES.far, 5);
    // (Abaft her beam, to port: behind her and on her left hand.)
    const [fx, fz] = directionOf(lying.heading);
    const to = [b.x - lying.x, b.z - lying.z];
    expect(fx * to[0]! + fz * to[1]!).toBeLessThan(0);
    expect(-fz * to[0]! + fx * to[1]!).not.toBe(0);
    expect(r.boot.terrain.height[Math.floor(b.x) + Math.floor(b.z) * EMPIRE_SIZE]).toBe(0);
  });
});
