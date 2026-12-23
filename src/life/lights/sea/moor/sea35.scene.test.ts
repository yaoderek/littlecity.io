// (Sea 35) The two scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7, and are played
// through the voyage and her fleet as the sea's shell wires them (./../start.ts: the helm told to the rules each tick,
// her helm taken where her fleet has her, the ship let go told where she glides to).
//
//   leave-far   at the helm of her cog 200 columns from home, two cogs in her line: Escape, and over a minute she, her
//               two and her first boat at home lie where they are; reopened from the save, the same
//   moor-fleet  her cog off a dock of hers: "Moor" is offered; E: she sails in alongside, clear of the planks, and is
//               moored; her moored cog never moves, her unmoored one within reach joins her line
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { tellHer } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { builtOnWater, depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { hullOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import fleet, { FLEET, type Fleet } from '@/life/lights/fighting/fleet/fleet.rules';
import leaveFar, { LEAVE_FAR } from './leave-far.scene';
import moorFleet from './moor-fleet.scene';

const NOW = 1_700_000_000_000;
const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };
const DT = 0.1;
beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

/** A scene opened as the shell opens it; the empire, her fleet and her voyage wired as the sea's shell wires them. */
function open(scene: typeof leaveFar, saved?: { empire: unknown; voyage: unknown }) {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const { plan, terrain, world, state } = r.boot;
  let ctx: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe35', read: () => ({}), install: (k) => ((ctx = k.ctx), { api: null }) });
  const e = createEmpire(7, JSON.parse(JSON.stringify(saved?.empire ?? state.empire)), NOW, [...foundRules(), probe]);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < plan.size && z < plan.size && terrain.height[x + z * plan.size] === 0);
  const f = contentOf(e, fleet)!;
  const atSea = builtOnWater(world.blocks.keys(), terrain.height, plan.size, world.blocks);
  const v = createVoyage({
    plan, height: terrain.height, material: terrain.material, atSea, field: { look: () => false, seen: () => true, version: 0 }, rules: e,
    saved: JSON.parse(JSON.stringify(saved?.voyage ?? state.voyage ?? null)),
    lies: (c) => (c === true && !f.ships().some((s) => s.ship === 'first' && s.out) ? null : f.where(c === true ? 'first' : c)),
  });
  f.moor(v.berth.x, v.berth.z);
  let play = 0;
  /** Seconds of play: the voyage stepped, her helm told to the rules, the ship let go told to her fleet. */
  const run = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      v.step(DT, WIND);
      const b = v.boat, ship = v.craft.ship ?? 'first';
      if (v.helm) tellHer(ctx!, { x: b.x, z: b.z, heading: b.heading, craft: { kind: v.craft.kind, ship: v.craft.ship } });
      else if (Math.abs(b.speed) > 1e-3 || v.coming) f.lies(ship, b.x, b.z, b.heading);
      play = Math.round((play + DT) * 1000) / 1000;
      e.tick(NOW + play * 1000, play);
    }
  };
  e.tick(NOW, 0);
  return { r, e, f, v, run, state };
}

const where = (f: Fleet): Record<string, string> => Object.fromEntries(f.ships().map((s) => [s.key, `${s.x.toFixed(2)},${s.z.toFixed(2)} ${s.lies}`]));

describe('Sea 35 scenes', () => {
  test(`leave-far: at the helm ${LEAVE_FAR.out} columns from home, two cogs with her; Escape: everyone lies where they are over a minute and after a reload`, { timeout: 120_000 }, () => {
    const { e, f, v, run } = open(leaveFar);
    expect(v.takeHelm(v.craft.ship!)).toBe(true);
    expect(Math.hypot(v.boat.x - v.berth.x, v.boat.z - v.berth.z)).toBeGreaterThan(LEAVE_FAR.out - 25);
    run(3);
    const cogs = f.ships().filter((s) => s.kind !== 'first' && !s.helm);
    expect(cogs).toHaveLength(2);
    for (const c of cogs) expect(c.following, c.key).toBe(true);
    // Under way, then Escape.
    v.throttle = 1;
    run(4);
    v.takeHelm(false);
    expect(v.sailingIn).toBe(false);
    expect(v.coming).toBe(false);
    run(6);
    const at = where(f);
    const her = { x: v.boat.x, z: v.boat.z };
    expect(at[`cog-${v.craft.ship}`]).toContain('sea');
    for (const c of cogs) expect(Math.hypot(f.ships().find((s) => s.key === c.key)!.x - her.x, f.ships().find((s) => s.key === c.key)!.z - her.z), c.key).toBeLessThan(FLEET.join);
    run(60);
    expect(where(f)).toEqual(at);
    expect(Math.hypot(v.boat.x - her.x, v.boat.z - her.z)).toBeLessThan(1e-9);
    // Saved and reopened: the same.
    const again = open(leaveFar, { empire: e.snapshot(), voyage: v.snapshot() });
    again.run(20);
    expect(where(again.f)).toEqual(at);
    expect(again.v.helm).toBe(false);
    // Her helm taken again: where she lies.
    expect(again.v.takeHelm(v.craft.ship!)).toBe(true);
    expect(Math.hypot(again.v.boat.x - her.x, again.v.boat.z - her.z)).toBeLessThan(0.05);
  });

  test('moor-fleet: Moor is offered by her dock; E: she comes alongside, clear of the planks, and is moored; the moored cog stays; the unmoored one joins her', { timeout: 120_000 }, () => {
    const { f, v, run } = open(moorFleet);
    const ship = v.craft.ship!;
    expect(v.takeHelm(ship)).toBe(true);
    run(0.5);
    const moored = f.ships().find((s) => !s.helm && (s.lies === 'moored' || (s.lies === 'home' && s.out)));
    const loose = f.ships().find((s) => !s.helm && (s.lies === 'sea' || s.lies === 'with'));
    expect(moored && loose).toBeTruthy();
    const mooredAt = [moored!.x, moored!.z];
    run(8);
    expect(f.ships().find((s) => s.key === loose!.key)!.following).toBe(true);
    const d = v.dock();
    expect(d?.how).toBe('dock');
    const to = v.moor();
    expect(to).not.toBeNull();
    expect(v.helm).toBe(true);
    const [long, beam] = hullOf('cog');
    for (let k = 0; k < 150 && v.sailingIn; k++) {
      run(DT);
      expect(depthIn(v.solid, { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam })).toBeLessThanOrEqual(SOLID_TOL + 1e-6);
    }
    expect(Math.hypot(v.boat.x - to!.x, v.boat.z - to!.z)).toBeLessThan(1e-6);
    // (The shell ties her where she lies alongside: ./../start.ts.)
    f.tie(ship, v.boat.x, v.boat.z, v.boat.heading);
    v.takeHelm(false);
    const tied = where(f)[`cog-${ship}`];
    expect(tied).not.toContain('sea');
    run(30);
    expect(where(f)[`cog-${ship}`]).toEqual(tied);
    expect([f.ships().find((s) => s.key === moored!.key)!.x, f.ships().find((s) => s.key === moored!.key)!.z]).toEqual(mooredAt);
  });
});
