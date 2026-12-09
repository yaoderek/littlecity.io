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
import { rand } from '@/core/rand';
import { generateTerrain, initialWorld, terrainFromHeights } from '@/terrain/terrain';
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

/** What a region of the hand-made sea holds: one big island, a smaller one, two or three islets, or a skerry. */
export type IslandForm = 'big' | 'small' | 'islets' | 'skerry';

/** The form of a filled region, seeded: many skerries, some islets and small islands, a few big ones. */
export function formOf(seed: number): IslandForm {
  const r = rand(seed, 'form');
  return r < 0.38 ? 'skerry' : r < 0.58 ? 'islets' : r < 0.8 ? 'small' : 'big';
}

/** A generated island's heights, shrunk by `scale` and moved so its middle is at (cx, cz), laid over `into`. */
function stamp(into: Uint8Array, from: Terrain, scale: number, cx: number, cz: number): void {
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const sx = Math.round((x - cx) / scale + SIZE_X / 2), sz = Math.round((z - cz) / scale + SIZE_Z / 2);
      if (sx < 0 || sz < 0 || sx >= SIZE_X || sz >= SIZE_Z) continue;
      const h = from.height[columnIndex(sx, sz)]!;
      if (h > into[columnIndex(x, z)]!) into[columnIndex(x, z)] = Math.max(1, Math.round(h * Math.min(1, scale + 0.25)));
    }
  }
}

/** The ground of a region of the given form, off the middle of its region as the dice say. */
export function groundOf(seed: number, form: IslandForm): Terrain {
  const at = (what: string, lo: number, hi: number): number => lo + rand(seed, what) * (hi - lo);
  if (form === 'big') {
    const height = new Uint8Array(SIZE_X * SIZE_Z);
    stamp(height, generateTerrain(seed, 2), 1, 24 + at('bx', -7, 7), 24 + at('bz', -7, 7));
    return clearChannels(terrainFromHeights(seed, height));
  }
  if (form === 'small') {
    const height = new Uint8Array(SIZE_X * SIZE_Z);
    stamp(height, generateTerrain(seed, 2), at('s', 0.45, 0.65), at('cx', 14, 34), at('cz', 14, 34));
    return clearChannels(terrainFromHeights(seed, height));
  }
  if (form === 'islets') {
    const height = new Uint8Array(SIZE_X * SIZE_Z);
    const n = 2 + Math.floor(rand(seed, 'n') * 2);
    for (let i = 0; i < n; i++) stamp(height, generateTerrain(seed + i * 101, 2), at(`s${i}`, 0.22, 0.36), at(`x${i}`, 10, 38), at(`z${i}`, 10, 38));
    return clearChannels(terrainFromHeights(seed, height));
  }
  // A skerry: one to four columns of bare rock, anywhere clear of the channels.
  const height = new Uint8Array(SIZE_X * SIZE_Z);
  const material = new Uint8Array(SIZE_X * SIZE_Z);
  const x0 = Math.floor(at('kx', 8, 38)), z0 = Math.floor(at('kz', 8, 38));
  const n = 1 + Math.floor(rand(seed, 'k') * 4);
  for (let i = 0; i < n; i++) {
    const c = columnIndex(x0 + (i % 2), z0 + (i >> 1));
    height[c] = 1;
    material[c] = MAT.rock;
  }
  return { seed, height, material };
}

/** An island of a seed with some of a grown town on it (0 none, 1 all of it). */
export function islandOf(seed: number, town: number, form?: IslandForm): { terrain: Terrain; world: World } {
  const terrain = form ? groundOf(seed, form) : clearChannels(generateTerrain(seed, 2));
  let world = initialWorld(seed, terrain, 2);
  if (town > 0) {
    const edits = growTown(terrain, seed);
    const n = Math.round(edits.length * Math.min(1, town));
    for (let i = 0; i < n; i++) if (canApply(world, terrain, edits[i]!).ok) world = applyEdit(world, terrain, edits[i]!);
  }
  return { terrain, world };
}

const NAMES = [
  'Gullholm', 'Brackenrise', 'The Saltings', 'Merrow Point', 'Thistle Isle', 'Copperstrand', 'Holloway', 'Wrenmouth', 'Duncastle', 'Eelbrook',
  'Farthing Rock', 'Larkspur', 'Cormorant Key', 'Hob Island', 'Lantern Holm', 'Puffin Stack', 'Saltmarsh', 'Kestrel Isle', 'Oysterbed', 'Blackwater',
  'Fennick', 'Marram', 'Westerholm', 'Pebblecombe', 'Ravensrock', 'Sealsands', 'Whitehaven', 'Bramble Isle', 'Netherby', 'Skerrymore',
];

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
  const named = new Map<string, { seed: number; town: number; form?: IslandForm }>();
  for (const r of def.regions ?? []) named.set(`${r.at[0]},${r.at[1]}`, { seed: r.seed, town: r.town ?? 0, form: r.form });
  const fill = def.fill ?? 0;
  for (let dz = -fill; dz <= fill; dz++) {
    for (let dx = -fill; dx <= fill; dx++) {
      if ((dx === 0 && dz === 0) || named.has(`${dx},${dz}`)) continue;
      const gx = ax + dx, gz = az + dz;
      if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) continue;
      const seed = 1000 + gx * 31 + gz * 977;
      const form = def.varied ? formOf(seed) : undefined;
      named.set(`${dx},${dz}`, { seed, form, town: (form === undefined || form === 'big') && (gx * 7 + gz * 3) % 5 === 0 ? 0.35 : 0 });
    }
  }
  const regions: SeaRegion[] = [];
  const forms = new Map<RegionId, IslandForm | undefined>();
  for (const [k, { seed, town, form }] of named) {
    const [dx, dz] = k.split(',').map(Number) as [number, number];
    const gx = ax + dx, gz = az + dz;
    if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) continue;
    const { terrain, world } = islandOf(seed, town, form);
    forms.set(gx + gz * SEA_REGIONS, form);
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
    const special: Bounty[] = ['forest', 'plain', 'shoals', 'marble', 'ruins', 'snow', 'port', 'nest'];
    const built = new Set(regions.filter((r) => r.plans && r.plans.shape.structures.size > 30).map((r) => r.id));
    let yours = 0;
    const picture: ChartPicture = {
      origin,
      regions: [
        { id: ax + az * SEA_REGIONS, bounty: 'island', name: 'Home', yours: true, inked: true },
        ...regions.map((r, i) => {
          const skerry = forms.get(r.id) === 'skerry';
          const bounty: Bounty = skerry ? 'skerry' : rand(r.id, 'bounty') < 0.3 ? special[Math.floor(rand(r.id, 'which') * special.length)]! : 'island';
          const mine = built.has(r.id) && yours < 2 && Math.max(Math.abs(r.offset[0]), Math.abs(r.offset[1])) <= REGION;
          if (mine) yours++;
          // A name of its own: the list, then the list again with a second word.
          const name = i < NAMES.length ? NAMES[i]! : `${['Little', 'Great', 'North', 'South', 'Outer', 'Old'][Math.floor(i / NAMES.length - 1) % 6]} ${NAMES[i % NAMES.length]!}`;
          return { id: r.id, bounty, name: skerry ? '' : name, yours: mine, inked: inked.has(r.id) };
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
      for (let i = 0; i < 900 && (i < 3 || !(hooks.ready && hooks.settled())); i++) await frame(signals);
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
      return `focus moved in ${ms.toFixed(1)} ms (${view.stats().rebuildMs.toFixed(1)} ms of it drawing in setTown), the region left ${stage ? 'is awake' : 'has no stage'}`;
    },
  };
}
