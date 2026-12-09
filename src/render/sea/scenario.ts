// A hand-made sea for pictures (the scenario's `sea` field, src/scenario/scenario.ts): islands of
// their own seeds round the scenario's town, a few of them built up by the town maker, ships and
// things afloat, the chart's names. Used by the screenshot page (tools/shot/main.ts) only, until the
// session (src/empire/session) feeds the view's sea for real.
//
//   npm run shots -- 'empire/sea*'

import { CHANNEL, REGION, SEA_REGIONS, type Bounty, type ChartPicture, type Floating, type RegionId, type SeaRegion, type Vessel } from '@/empire/api';
import { columnIndex, SIZE_X, SIZE_Z } from '@/core/grid';
import { MAT, type Terrain, type World } from '@/core/world';
import type { SignalsDriver } from '@/life/api';
import { resolveDressing, resolveShape } from '@/resolve/index';
import type { BuiltScenario, ScenarioSea } from '@/scenario';
import { generateTerrain, initialWorld } from '@/terrain/terrain';
import { growTown } from '@/townmaker/index';
import { applyEdit, canApply } from '@/world/world';
import type { CameraPose, TownView } from '../api';
import type { SeaHooks } from './index';

/** Keeps a generated island out of the channels (the session's islands are made so; these are not). */
function clearChannels(t: Terrain): Terrain {
  const height = t.height.slice(), material = t.material.slice();
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      if (x >= CHANNEL + 1 && z >= CHANNEL + 1 && x < SIZE_X - CHANNEL - 1 && z < SIZE_Z - CHANNEL - 1) continue;
      height[columnIndex(x, z)] = 0;
      material[columnIndex(x, z)] = MAT.water;
    }
  }
  return { seed: t.seed, height, material };
}

/** An island of a seed with some of a grown town on it (0 none, 1 all of it). */
export function islandOf(seed: number, town: number): { terrain: Terrain; world: World } {
  const terrain = clearChannels(generateTerrain(seed, 2));
  let world = initialWorld(seed, terrain, 2);
  if (town > 0) {
    const edits = growTown(terrain, seed);
    const n = Math.round(edits.length * Math.min(1, town));
    for (let i = 0; i < n; i++) if (canApply(world, terrain, edits[i]!).ok) world = applyEdit(world, terrain, edits[i]!);
  }
  return { terrain, world };
}

const NAMES = ['Gullholm', 'Brackenrise', 'The Saltings', 'Merrow Point', 'Thistle Isle', 'Copperstrand', 'Holloway', 'Wrenmouth', 'Duncastle', 'Eelbrook', 'Farthing Rock', 'Larkspur'];

export interface SeaShow {
  /** Before a camera's picture: its eye or the orbit camera, its moment of the reveal; draws until the sea is built. */
  camera(name: string, signals: SignalsDriver, pose: CameraPose): Promise<string | null>;
}

/** Opens the view's sea as the scenario's `sea` field describes. Null when the scenario has none. */
export async function scenarioSea(view: TownView, built: BuiltScenario): Promise<SeaShow | null> {
  const def: ScenarioSea | undefined = built.scenario.sea;
  const sea = view.sea as (TownView['sea'] & { hooks: SeaHooks }) | undefined;
  if (!def || !sea) return null;
  const [ax, az] = def.at ?? [12, 12];
  const origin: [number, number] = [-ax * REGION, -az * REGION];
  sea.open({ origin });
  // The regions: those named, then the ring filled with islands of their own.
  const named = new Map<string, { seed: number; town: number }>();
  for (const r of def.regions ?? []) named.set(`${r.at[0]},${r.at[1]}`, { seed: r.seed, town: r.town ?? 0 });
  const fill = def.fill ?? 0;
  for (let dz = -fill; dz <= fill; dz++) {
    for (let dx = -fill; dx <= fill; dx++) {
      if ((dx === 0 && dz === 0) || named.has(`${dx},${dz}`)) continue;
      const gx = ax + dx, gz = az + dz;
      if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) continue;
      const seed = 1000 + gx * 31 + gz * 977;
      named.set(`${dx},${dz}`, { seed, town: (gx * 7 + gz * 3) % 5 === 0 ? 0.35 : 0 });
    }
  }
  const regions: SeaRegion[] = [];
  for (const [k, { seed, town }] of named) {
    const [dx, dz] = k.split(',').map(Number) as [number, number];
    const gx = ax + dx, gz = az + dz;
    if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) continue;
    const { terrain, world } = islandOf(seed, town);
    const near = Math.max(Math.abs(dx), Math.abs(dz)) <= 5;
    const shape = near || town > 0 ? resolveShape(world, terrain) : null;
    const plans = shape ? { shape, dressing: resolveDressing(shape) } : null;
    regions.push({ id: gx + gz * SEA_REGIONS, offset: [dx * REGION, dz * REGION], terrain, plans, version: 1 });
  }
  regions.sort((a, b) => Math.hypot(...a.offset) - Math.hypot(...b.offset));
  sea.setRegions(regions);
  // Inked: this region and those drawn round it, but for the mist.
  const mist = new Set((def.mist ?? []).map(([dx, dz]) => ax + dx + (az + dz) * SEA_REGIONS));
  const inked = new Set<RegionId>([ax + az * SEA_REGIONS, ...regions.map((r) => r.id)].filter((id) => !mist.has(id)));
  sea.setInked(inked);
  const vessels: Vessel[] = (def.vessels ?? []).map((v, i) => ({ id: i + 1, kind: v.kind, x: v.x, z: v.z, heading: v.heading, sail: v.sail ?? 1, speed: v.speed ?? 0, lit: v.lit }));
  sea.setVessels(vessels);
  const floating: Floating[] = (def.floating ?? []).map((f, i) => ({ id: i + 1, kind: f.kind, x: f.x, z: f.z }));
  sea.setFloating(floating);
  if (def.chart) {
    const bounties: Bounty[] = ['island', 'forest', 'plain', 'shoals', 'marble', 'ruins', 'island', 'port'];
    const marked = new Set(regions.filter((r) => r.plans && r.plans.shape.structures.size > 30).map((r) => r.id));
    let named = 0;
    const picture: ChartPicture = {
      origin,
      regions: [
        { id: ax + az * SEA_REGIONS, bounty: 'island', name: 'Home', yours: true, inked: true },
        ...regions.map((r) => {
          const big = marked.has(r.id);
          const i = big ? named++ : 0;
          return { id: r.id, bounty: bounties[i % bounties.length]!, name: big ? NAMES[i % NAMES.length]! : '', yours: big && i < 2, inked: inked.has(r.id) };
        }),
      ],
      routes: vessels.filter((v) => v.kind === 'cog' || v.kind === 'galleon' || v.kind === 'trader').map((v) => [[v.x, v.z], [v.x + 90, v.z - 40], [v.x + 150, v.z + 60]] as (readonly [number, number])[]),
    };
    sea.setChart(picture);
  }
  const hooks = sea.hooks;
  // A handle for the measuring tools (.context/empire-seaview/tools/measure.mjs).
  (globalThis as { __lcSea?: unknown }).__lcSea = { view, sea, hooks };
  const frame = (signals: SignalsDriver): Promise<void> =>
    new Promise((resolve) => {
      view.render(signals);
      requestAnimationFrame(() => resolve());
    });
  return {
    async camera(name, signals, pose) {
      (globalThis as { __lcSignals?: unknown }).__lcSignals = signals;
      // Until the sea's shaders are built the camera keeps to the map: set again once they are.
      for (let i = 0; i < 600 && !hooks.ready; i++) await frame(signals);
      view.setCamera(pose);
      const eye = def.eyes?.[name];
      view.setEyeCamera(eye ? { eye: eye.eye, yaw: eye.yaw, pitch: eye.pitch, fov: eye.fov } : null);
      const at = def.reveal?.[name];
      if (at !== undefined) {
        sea.open({ origin, reveal: def.revealSeconds ?? 4 });
        for (let s = 0; s < at; s += 1 / 30) {
          signals.advance(1 / 30);
          view.render(signals);
        }
      } else if (def.reveal) sea.open({ origin });
      // Until the shaders are built and every region is drawn as the budget wants.
      for (let i = 0; i < 600 && !(hooks.ready && hooks.settled()); i++) await frame(signals);
      const move = def.refocus?.[name];
      if (!move) return null;
      // The focus moves to a neighbour as the session moves it: refocus, then setTown with that region's plans.
      const d: [number, number] = [move[0] * REGION, move[1] * REGION];
      const to = regions.find((r) => r.offset[0] === d[0] && r.offset[1] === d[1] && r.plans);
      if (!to) return 'refocus: no such region';
      const from = ax + az * SEA_REGIONS;
      const t0 = performance.now();
      sea.refocus(d);
      view.setTown(to.plans!.shape, to.plans!.dressing);
      const ms = performance.now() - t0;
      const stage = sea.stageFor(from);
      view.setCamera({ ...pose, target: [pose.target[0] - d[0], pose.target[1], pose.target[2] - d[1]] });
      for (let i = 0; i < 30; i++) await frame(signals);
      return `focus moved in ${ms.toFixed(1)} ms (adopted: ${view.stats().rebuildMs.toFixed(1)} ms rebuilding), the region left ${stage ? 'is awake' : 'has no stage'}`;
    },
  };
}
