// The ships' prepared scenes (./ships.ts): each built headlessly, opened as the shell opens an empire (runLights
// over the boot, the town's plans shown it, a few frames played with the sky), and checked for what its line in
// the list promises. When one fails, the scene no longer shows what its card says: mend the scene.

import { afterAll, describe, expect, test } from 'vitest';
import { keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { SHIPS } from '@/empire/lights/sea/tuning';
import { hullOf, type Solid } from '@/empire/voyage/sailing';
import { builtOnWater, depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import { clearMooring } from '@/life/lights/ships/fleet.system';
import { landingFor } from '@/life/lights/towns/landing';
import { SeaRoute } from '@/life/lights/towns/trader';
import { traderWay } from '@/world/big/towns';
import type { Empire } from '@/empire/lights-api';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { readyBoot, SCENES, type SceneId } from '../lights-ready';
import { runLights, skyNow, type LightsBoot } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(boot: LightsBoot): { e: Empire; frames(seconds: number): void; seen(x: number, z: number): boolean } {
  let clock = NOW + 300;
  // Worked out as the game works an Empire world out (src/app/game.ts): district by district, each in its own box,
  // taking the districts the scene worked out and handed on (Platform 14c). Not the whole 1024 world at once: a
  // harbour ringed by Docks (`walled`) then searched the whole sea for a way in, about a minute.
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  let phase = (boot.state.sky as { phase: number }).phase;
  const frames = (seconds: number): void => {
    for (let i = 0; i < seconds * 4; i++) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
  };
  frames(0.5);
  return { e: run.empire, frames, seen: (x, z) => run.field.seen(x, z) };
}

const scene = (id: SceneId | 'walled' | 'quay'): LightsBoot => readyBoot(new URLSearchParams(`empire=new&ready=${id}`), NOW, []);

describe('the ships’ prepared scenes', () => {
  test('listed once each', () => {
    for (const id of ['shipyard-town', 'launch', 'route']) expect(SCENES.filter((s) => s.id === id).length).toBe(1);
  });

  test('shipyard-town: chapter 5, a shipyard on the shore, nothing on the slip, 1,500 gold, a cog affordable', () => {
    const { e } = open(scene('shipyard-town'));
    expect(e.chapter).toBe(5);
    const yards = e.yards();
    expect(yards.length).toBe(1);
    expect(yards[0]!.building).toBeNull();
    expect(e.gold).toBeGreaterThanOrEqual(1500);
    expect(e.gold).toBeLessThan(1600);
    expect(yards[0]!.offers.find((o) => o.kind === 'cog')!.can).toBe(true);
    expect(e.ships()).toEqual([]);
  });

  test('launch: a cog on the slip, launched between 5 and 15 seconds after the page opens', () => {
    const { e, frames } = open(scene('launch'));
    const cog = e.ships().find((s) => s.kind === 'cog');
    expect(cog?.state).toBe('building');
    // Nearly done: 5 to 15 seconds of her time on the slip left (SHIPS: a cog is 30 s on it since 2026-12-14).
    const left = (1 - cog!.progress) * SHIPS.cog.minutes * 60;
    expect(left).toBeGreaterThanOrEqual(5);
    expect(left).toBeLessThanOrEqual(15);
    let at = -1;
    e.on('launched', () => void (at < 0 && (at = t)));
    let t = 0;
    for (; t < 20 && at < 0; t += 0.5) frames(0.5);
    expect(at).toBeGreaterThanOrEqual(5);
    expect(at).toBeLessThanOrEqual(15);
  });

  test('route: one cog plying to a friendly town, a second idle at the quay with another friendly town to send her to', () => {
    const boot = scene('route');
    const { e, seen } = open(boot);
    const cogs = e.ships().filter((s) => s.kind === 'cog');
    expect(cogs.length).toBe(2);
    const plying = cogs.find((s) => s.state === 'route');
    const idle = cogs.find((s) => s.state === 'idle');
    expect(plying?.route).toBeTruthy();
    expect(idle).toBeTruthy();
    expect((boot.state.ships as { lying: Record<number, string> }).lying[idle!.id]).toBe('quay');
    const free = e.towns().filter((x) => x.stance === 'friendly' && x.met && x.id !== plying!.route);
    expect(free.length).toBeGreaterThan(0);
    expect(e.producers().some((p) => p.key === `ship@${plying!.id}`)).toBe(true);
    // Her whole route is already open water (explored, saved in the seen mask): from the quay to their pier.
    const plan = boot.plan;
    const size = plan.size;
    const atSea = new Set<number>();
    const docks = new Set<number>();
    for (const [c, b] of boot.world.blocks) {
      if (keyY(c) !== 0) continue;
      atSea.add(keyX(c) + keyZ(c) * size);
      if (b.kind === 'dock' && !plan.towns.some((o) => Math.hypot(keyX(c) - o.x, keyZ(c) - o.z) <= 14)) docks.add(keyX(c) + keyZ(c) * size);
    }
    const q = landingFor(plan, boot.terrain.height, atSea, () => true, docks)!;
    const berth = plan.towns.find((x) => x.id === plying!.route)!.berth;
    const way = traderWay(boot.terrain.height, size, atSea, q.open, Math.floor(berth.x) + Math.floor(berth.z) * size)!;
    expect(way.length).toBeGreaterThan(20);
    expect(way.filter((c) => !seen(c % size, Math.floor(c / size)))).toEqual([]);
    // Calm: no raid opens the scene (the last one was seen off just before).
    expect(e.raiding).toBeNull();
    expect(e.raidDue === null || e.raidDue > 300).toBe(true);
  });

  /** (Sea 16d) The shell's quay and the sea as a hull meets it (land, and anything built on the water). */
  const seaOf = (boot: LightsBoot): { q: NonNullable<ReturnType<typeof landingFor>>; solid: Solid; atSea: Set<number> } => {
    const plan = boot.plan;
    const size = plan.size;
    const h = boot.terrain.height;
    const atSea = new Set(builtOnWater(boot.world.blocks.keys(), h, size));
    const docks = new Set<number>();
    for (const [c, b] of boot.world.blocks)
      if (b.kind === 'dock' && keyY(c) === 0 && !plan.towns.some((o) => Math.hypot(keyX(c) - o.x, keyZ(c) - o.z) <= 14)) docks.add(keyX(c) + keyZ(c) * size);
    const q = landingFor(plan, h, atSea, () => true, docks)!;
    const solid: Solid = (x, z) => {
      const cx = Math.floor(x), cz = Math.floor(z);
      return cx < 0 || cz < 0 || cx >= size || cz >= size || h[cx + cz * size]! > 0 || atSea.has(cx + cz * size);
    };
    return { q, solid, atSea };
  };

  test('walled (Sea 16d): her route to the far town is ringed by Docks but for one column, and no hull gets through', () => {
    const boot = scene('walled');
    const { e } = open(boot);
    const plying = e.ships().find((s) => s.state === 'route')!;
    expect(plying?.route).toBeTruthy();
    const size = boot.plan.size;
    const { q, solid, atSea } = seaOf(boot);
    const berth = boot.plan.towns.find((x) => x.id === plying.route)!.berth;
    // The trader's way still finds the gap (so she keeps her route) ...
    const way = traderWay(boot.terrain.height, size, atSea, q.open, Math.floor(berth.x) + Math.floor(berth.z) * size);
    expect(way).not.toBeNull();
    // ... and laid round what is solid for her hull, it is walled: the card's line (ships/way.lines.ts 'way.walled').
    const [long, beam] = hullOf('cog');
    expect(SeaRoute.round(SeaRoute.fromColumns([q.water, ...way!], size), solid, long, beam).walled).toBe(true);
  });

  test('quay (Sea 16d): the idle cog is saved where Docks now stand, and is moored clear of them, close by', () => {
    const boot = scene('quay');
    open(boot);
    const idle = Object.entries((boot.state.ships as { lying: Record<number, string> }).lying).find(([, v]) => v === 'quay');
    expect(idle).toBeTruthy();
    const size = boot.plan.size;
    const { q, solid } = seaOf(boot);
    // Where fleet.system.ts lays the first idle cog at the quay (quayMooring, k = 1).
    const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
    const ox = (q.open % size) + 0.5, oz = Math.floor(q.open / size) + 0.5;
    const d = Math.hypot(ox - wx, oz - wz) || 1;
    const [long, beam] = hullOf('cog');
    const out = 1.6 + long + 1;
    const pose = { x: wx + ((ox - wx) / d) * out, z: wz + ((oz - wz) / d) * out, yaw: Math.atan2(ox - wx, oz - wz) };
    const heading = ((((pose.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
    expect(depthIn(solid, { x: pose.x, z: pose.z, heading, long, beam })).toBeGreaterThan(SOLID_TOL);
    const moored = clearMooring(pose, 'cog', solid);
    const h2 = ((((moored.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
    expect(depthIn(solid, { x: moored.x, z: moored.z, heading: h2, long, beam })).toBeLessThanOrEqual(SOLID_TOL);
    expect(Math.hypot(moored.x - pose.x, moored.z - pose.z)).toBeLessThan(4);
  });
});
