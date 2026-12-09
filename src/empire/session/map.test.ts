// The giant map without a browser (design 9.5): the regions held, the view's sea fed, focus following
// the camera across channels, awake and asleep, and the copy to Free build.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { EmpireState } from '../api';
import { createGame, type Game } from '@/app/game';
import type { LifeStage } from '@/life/api';
import { recordingStage } from '@/life/testing/stage';
import { crowdOf } from '@/life/doors/table';
import { INDOORS_S } from './awake';
import type { CameraPose, EyePose, TownView } from '@/render/api';
import { islandOf } from '@/terrain/land';
import { terrainOf } from '@/terrain/terrain';
import { HOME, REGION, type RegionId, type SeaRegion, type SeaView } from '../api';
import { makeChart, neighbours, regionStart } from '../chart';
import { freeBuildCopy } from './copy';
import { bootEmpire, createEmpireSession, REVEAL_S, type EmpireBoot, type SessionDriver } from './index';
import { around, createRegions, HOLD, PLANS, ringsApart } from './regions';

function fakeView() {
  let camera: CameraPose = { target: [24, 0, 24], yaw: 45, pitch: 35, zoom: 1 } as CameraPose;
  let eye: EyePose | null = null;
  const calls: { open: unknown[]; refocus: [number, number][]; regions: SeaRegion[][]; inked: Set<RegionId>[] } = { open: [], refocus: [], regions: [], inked: [] };
  const stages = new Map<RegionId, LifeStage>();
  const sea: SeaView = {
    open: (o) => void calls.open.push(o),
    refocus(d) {
      calls.refocus.push([d[0], d[1]]);
      camera = { ...camera, target: [camera.target[0] - d[0], camera.target[1], camera.target[2] - d[1]] };
    },
    setRegions: (r) => void calls.regions.push([...r]),
    stageFor(id) {
      if (!stages.has(id)) stages.set(id, recordingStage().stage);
      return stages.get(id)!;
    },
    setVessels() {},
    setFloating() {},
    setInked: (s) => void calls.inked.push(new Set(s)),
    setChart() {},
    charting: false,
    pick: () => null,
  };
  const view = {
    stage: recordingStage().stage,
    sea,
    getCamera: () => camera,
    setCamera: (p: Partial<CameraPose>) => void (camera = { ...camera, ...p }),
    getEyeCamera: () => eye,
  } as unknown as TownView;
  return { view, calls, sea, setEye: (e: EyePose | null) => void (eye = e), look: (x: number, z: number) => void (camera = { ...camera, target: [x, 0, z] }) };
}

function play(boot: EmpireBoot, opts: { desktop?: boolean; gliding?: () => boolean } = {}) {
  const fake = fakeView();
  let session: SessionDriver | null = null;
  const game: Game = createGame(boot.start, { show: (s) => session?.shown(s) });
  session = createEmpireSession({ boot, view: fake.view, game, open: (next, between) => (between?.(), game.restart(next)), clock: () => 1000, ...opts });
  const run = (frames: number): void => {
    for (let i = 0; i < frames; i++) {
      session!.frame(0.1, 0.1);
      const ready = game.poll();
      if (ready) session!.dressed(ready);
    }
  };
  return { session, game, ...fake, run };
}

async function founded(seed = 7): Promise<EmpireBoot> {
  const boot = await bootEmpire({ kind: 'new', seed }, 1000);
  (boot.empire.state as EmpireState).founded = 0;
  return boot;
}

describe('the regions held', () => {
  test('nearest first, ring by ring', () => {
    const order = around(HOME, 2);
    expect(order[0]).toBe(HOME);
    expect(order).toHaveLength(25);
    for (let i = 1; i < order.length; i++) expect(ringsApart(order[i]!, HOME)).toBeGreaterThanOrEqual(ringsApart(order[i - 1]!, HOME));
  });

  test('one piece of work a step: land first, then each near island its shape, then its dressing', () => {
    const chart = makeChart(7);
    const boot = { state: { regions: {} } as unknown as EmpireState };
    const regions = createRegions({ chart, state: () => boot.state });
    let steps = 0;
    while (regions.step(HOME)) steps++;
    const held = around(HOME, HOLD).filter((id) => id !== HOME);
    const islands = held.filter((id) => chart.regions[id]!.bounty !== 'skerry' && ringsApart(id, HOME) <= PLANS);
    expect(regions.size).toBe(held.length);
    expect(steps).toBe(held.length + 2 * islands.length);
    const sea = regions.sea(HOME);
    expect(sea.map((r) => r.id)).toEqual(held);
    for (const r of sea) {
      expect(Math.abs(r.offset[0] % REGION)).toBe(0);
      expect(Math.abs(r.offset[1] % REGION)).toBe(0);
      expect(r.plans !== null).toBe(islands.includes(r.id));
    }
  });
});

describe('the sea in the view', () => {
  test('a founded empire opens on the sea at once; the focus corner is the origin; regions and inked go to the view', async () => {
    const { calls, run } = play(await founded());
    expect(calls.open).toEqual([{ origin: [-12 * REGION, -12 * REGION] }]);
    run(3);
    // A new empire starts with home and its eight neighbours inked.
    expect(calls.inked.at(-1)).toEqual(new Set([HOME, ...neighbours(HOME)]));
    expect(calls.regions.length).toBeGreaterThan(0);
  });

  test('a new empire stays on its slab until the Flag goes up, then the sea washes in', async () => {
    const boot = await bootEmpire({ kind: 'new', seed: 7 }, 1000);
    // (Until the Flag is a kind, the ledger founds home at its first look: kept from founding here.)
    const see = boot.empire.see.bind(boot.empire);
    boot.empire.see = (f) => {
      const was = boot.empire.state.founded;
      see(f);
      if (was === undefined) delete (boot.empire.state as EmpireState).founded;
    };
    const { calls, run } = play(boot);
    run(5);
    expect(calls.open).toEqual([]);
    (boot.empire.state as EmpireState).founded = 1;
    run(1);
    expect(calls.open).toEqual([{ origin: [-12 * REGION, -12 * REGION], reveal: REVEAL_S }]);
  });
});

describe('focus', () => {
  test('follows the middle of the view across a channel, not into it, and moves everything by the difference', async () => {
    const boot = await founded();
    const { session, calls, look, view, run, game } = play(boot);
    run(200);
    look(REGION + 1, 24); // in the channel on the far side: not yet
    run(1);
    expect(boot.empire.state.at).toBe(HOME);
    look(REGION + 4, 24); // past it
    run(1);
    expect(boot.empire.state.at).toBe(HOME + 1);
    expect(calls.refocus).toEqual([[REGION, 0]]);
    expect(view.getCamera().target[0]).toBe(4);
    expect(game.world).toBe(session.region(HOME + 1).world);
    // Coming back the same way.
    look(-4, 24);
    run(1);
    expect(boot.empire.state.at).toBe(HOME);
  });

  test('not while the camera glides (Escape back to the whole island): it waits for it to land', async () => {
    const boot = await founded();
    let gliding = true;
    const { look, run } = play(boot, { gliding: () => gliding });
    run(200);
    look(REGION + 10, 24); // half way across the next region, mid-glide
    run(1);
    expect(boot.empire.state.at).toBe(HOME);
    look(24, 24); // landed back home
    gliding = false;
    run(1);
    expect(boot.empire.state.at).toBe(HOME);
  });

  test('the eye leads when there is one', async () => {
    const boot = await founded();
    const { setEye, run } = play(boot);
    setEye({ eye: [24, 10, -10], yaw: 0, pitch: 0, fov: 60 });
    run(1);
    expect(boot.empire.state.at).toBe(HOME - 25);
  });

  test('not while the empire says the player may not leave', async () => {
    const boot = await founded();
    const { session } = play(boot);
    boot.empire.mayLeave = () => false;
    expect(session.focus(HOME + 1)).toBe(false);
    expect(boot.empire.state.at).toBe(HOME);
  });

  test('what was built on the region left is there when the player comes back', async () => {
    const boot = await founded();
    const { session, game, run } = play(boot);
    run(2);
    let placed = false;
    for (let x = 8; x < 40 && !placed; x++) for (let y = 1; y < 7 && !placed; y++) placed = game.edit({ type: 'placeBlock', cell: key(x, y, 24), kind: 'house', color: 'auto', from: null }).ok;
    expect(placed).toBe(true);
    const built = game.world;
    run(2);
    session.focus(HOME + 1);
    run(2);
    session.focus(HOME);
    expect(game.world).toBe(built);
  });

  test('a change of focus onto plans already worked out resolves nothing (fast)', async () => {
    const boot = await founded();
    const { session, run } = play(boot);
    run(400);
    const t0 = performance.now();
    session.focus(HOME + 1);
    const ms = performance.now() - t0;
    expect(session.debug.focusMs).toBeLessThan(250);
    expect(ms).toBeLessThan(250);
  });
});

describe('awake and asleep', () => {
  test('on a desktop the region left stays awake on its own stage until the player comes back', async () => {
    const boot = await founded();
    const { session, run } = play(boot, { desktop: true });
    run(400);
    session.focus(HOME + 1);
    expect(session.debug.awake).toEqual([HOME]);
    run(200);
    expect(session.debug.awake).toEqual([HOME]);
    session.focus(HOME);
    expect(session.debug.awake).toEqual([HOME + 1]);
  });

  test('on a phone its people walk home and go in, and once nobody is out it sleeps; nobody vanishes in the open', async () => {
    const boot = await founded();
    const { session, run, sea, game } = play(boot, { desktop: false });
    // A hamlet on home: houses along two rows, a path between.
    let houses = 0;
    for (const z of [20, 23]) for (let x = 8; x < 40 && houses < 12; x += 2) for (let y = 1; y < 7; y++) if (game.edit({ type: 'placeBlock', cell: key(x, y, z), kind: 'house', color: 'auto', from: null }).ok) { houses++; break; }
    expect(houses).toBeGreaterThan(6);
    run(400);
    session.focus(HOME + 1);
    expect(session.debug.awake).toEqual([HOME]);
    const stage = sea.stageFor(HOME)!;
    let lastOut = -1;
    let frames = 0;
    let homeward = false;
    let people = 0;
    let mostOut = 0;
    while (session.debug.awake.length > 0 && frames < 700) {
      const crowd = crowdOf(stage);
      lastOut = crowd?.outdoors() ?? -1;
      mostOut = Math.max(mostOut, lastOut);
      homeward ||= crowd?.homeward === true;
      people = Math.max(people, crowd?.people.length ?? 0);
      run(1);
      frames++;
    }
    expect(session.debug.awake).toEqual([]);
    // (When it sleeps its crowd goes with its life.)
    expect(crowdOf(stage)).toBeNull();
    expect(homeward).toBe(true);
    expect(people).toBeGreaterThan(0);
    expect(mostOut).toBeGreaterThan(0);
    // It slept before the ten seconds a phone waits when it has no crowd to watch, so it slept because
    // nobody was out any more (the last one in on the frame it slept).
    expect(lastOut).toBeLessThanOrEqual(1);
    expect(frames).toBeLessThan(INDOORS_S * 10);
  });
});

describe('Copy this island to Free build', () => {
  test('the same land on the newest generator, the same pieces but cannons and flags', () => {
    const chart = makeChart(7);
    const start = regionStart(chart, HOME);
    const blocks = new Map(start.world.blocks);
    blocks.set(key(20, 3, 20), { kind: 'house', color: 1, rot: 0, seq: 900 });
    blocks.set(key(21, 3, 20), { kind: 'flag' as 'house', color: 1, rot: 0, seq: 901 });
    const world = { ...start.world, blocks };
    const island = islandOf(world, start.terrain);
    const copy = freeBuildCopy(world, island);
    expect(Array.from(terrainOf(copy).height)).toEqual(Array.from(island.height));
    expect(copy.blocks.has(key(20, 3, 20))).toBe(true);
    expect(copy.blocks.has(key(21, 3, 20))).toBe(false);
  });
});
