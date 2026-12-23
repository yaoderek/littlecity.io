// (Sea 37) `moor-in` and `moor-crowded` open as the shell opens them, seed 7, and are played through the voyage: E is
// offered, she sails in without a leap, clear of land, docks and every hull, and lies still after.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { deepestIn, hullOf, type Afloat } from '@/empire/voyage/sailing';
import { builtOnWater, depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { createVoyage } from '@/empire/voyage/voyage';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { fleetSea } from '@/life/lights/fighting/fleet/fleet.sea';
import take from '../acts/take.act';
import moorCrowded from './moor-crowded.scene';
import moorIn from './moor-in.scene';
import { ropesOf } from './ropes';

const NOW = 1_700_000_000_000;
const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };
beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

function open(scene: typeof moorIn, gripped = () => false) {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const { plan, terrain, world, state } = r.boot;
  const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  const f = contentOf(e, fleet)!;
  const hulls = (): Afloat[] => f.ships().filter((s) => s.ship !== v.craft.ship && Number.isFinite(s.x) && s.out).map((s) => ({ what: `ship:${s.ship}`, x: s.x, z: s.z, heading: s.heading, long: hullOf('cog')[0], beam: hullOf('cog')[1] }));
  const v = createVoyage({
    plan, height: terrain.height, material: terrain.material, atSea: builtOnWater(world.blocks.keys(), terrain.height, plan.size, world.blocks),
    field: { look: () => false, seen: () => true, version: 0 }, rules: e, saved: JSON.parse(JSON.stringify(state.voyage)), lies: (c) => (c === true ? null : f.where(c)), hulls: () => hulls(), gripped,
  });
  f.moor(v.berth.x, v.berth.z);
  return { f, v, hulls };
}

describe('Sea 37 scenes', () => {
  for (const scene of [moorIn, moorCrowded])
    test(`${scene.id}: she sails in, no leap, touching nothing, and her ropes have a dock to go to`, { timeout: 180_000 }, () => {
      const { v, hulls } = open(scene);
      const others = scene === moorCrowded ? 2 : 0;
      expect(v.takeHelm(v.craft.ship!)).toBe(true);
      expect(hulls().length).toBeGreaterThanOrEqual(others);
      v.step(0.05, WIND);
      expect(v.dock()).not.toBeNull();
      const to = v.moor()!;
      const [long, beam] = hullOf(v.craft.kind);
      let t = 0, was = { x: v.boat.x, z: v.boat.z };
      for (; t < 12 && v.sailingIn; t += 0.05) {
        v.step(0.05, WIND);
        expect(Math.hypot(v.boat.x - was.x, v.boat.z - was.z)).toBeLessThan(0.2);
        was = { x: v.boat.x, z: v.boat.z };
        const box = { x: v.boat.x, z: v.boat.z, heading: v.boat.heading, long, beam };
        expect(depthIn(v.solid, box)).toBeLessThanOrEqual(SOLID_TOL + 1e-6);
        expect(deepestIn(box, hulls())).toBe(0);
      }
      expect(t).toBeGreaterThan(2.5);
      expect(t).toBeLessThan(7);
      expect(Math.hypot(v.boat.x - to.x, v.boat.z - to.z)).toBeLessThan(1e-6);
      const ropes = ropesOf(v.boat, [long, beam], v.isDock)!;
      expect(ropes).not.toBeNull();
      for (const r of ropes) {
        expect(v.isDock(r.to.x, r.to.z)).toBe(true);
        expect(Math.hypot(r.to.x - r.from.x, r.to.z - r.from.z)).toBeLessThan(4);
      }
    });
});

test('on a harpoon\'s rope she is offered no mooring, and one that bites as she sails in gives the helm back (Fighting 27)', { timeout: 120_000 }, () => {
  let on = false;
  const { v } = open(moorIn, () => on);
  expect(v.takeHelm(v.craft.ship!)).toBe(true);
  v.step(0.05, WIND);
  expect(v.dock()).not.toBeNull();
  on = true;
  expect([v.dock(), v.moor()]).toEqual([null, null]);
  on = false;
  expect(v.moor()).not.toBeNull();
  let back = 0, moored = false;
  v.on('helm', () => back++);
  v.on('moored', () => (moored = true));
  for (let i = 0; i < 20; i++) v.step(0.05, WIND);
  expect(v.sailingIn).toBe(true);
  on = true;
  v.step(0.05, WIND);
  expect([v.sailingIn, v.helm, back, v.dock()]).toEqual([false, true, 1, null]);
  for (let i = 0; i < 200; i++) v.step(0.05, WIND);
  expect(moored).toBe(false);
  // The rope gone, she may moor.
  on = false;
  v.step(0.05, WIND);
  expect(v.dock()).not.toBeNull();
});

test('tied, she stays tied: the act that takes prizes tells her nowhere once her helm is let go', () => {
  const sea = fleetSea({ ships: [{ id: 1, kind: 'cog' }] });
  const at = { x: 60.5, z: 90.5, heading: 90 };
  const told = (helm: boolean): void => void take.targets({ empire: sea.e, voyage: { helm, boat: at, craft: { kind: 'cog', ship: 1 } } } as never);
  told(true);
  sea.run(0.5, () => told(true));
  sea.f.tie(1, at.x, at.z, at.heading);
  const lies = () => sea.f.ships().find((s) => s.ship === 1)!.lies;
  sea.run(1, () => told(false));
  expect(lies()).toBe('moored');
});
