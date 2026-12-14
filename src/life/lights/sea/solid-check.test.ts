// Sea 19, the headless check: nothing passes through a pier. On seeds 7 and 12 and the prepared scenes boat-mend,
// goods, fleet and voyage, piers, a harbour's quay, a slip and a bridge's span (above the water, nothing under it at
// the water's level) are built across the water by her berth and across the trader's way to the towns, the way the
// game builds them (blocks in the world, the voyage told after: `Voyage.world`). Then every craft this file can drive
// as the game drives it sails at them on a sped clock:
//
//   her helm        the first boat, a skiff, a cog and a galleon of hers (`takeHelm`), from her berth toward twelve
//                   bearings, steered at a point 14 columns out, ten seconds each
//   on a lane       a cog of hers on a route and the trader's cog (the Keeper, as fleet.system.ts and
//                   towns.system.ts step it, with the voyage's solid), along `traderWay` laid before the building
//
// It fails if any craft's hull rectangle ever lies in a solid column (land, any block standing in the water at any
// height, the world's edge, a wreck) deeper than SOLID_TOL.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { key, setMapSize, type CellKey } from '@/core/grid';
import { FIRE_REACH, maskOf } from '@/empire/light';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import type { ShipKind } from '@/empire/lights-api';
import { Keeper, laneOf } from '@/empire/voyage/keepoff';
import { directionOf, hullOf, turnFrom, headingOf, type Boat, type HullBox } from '@/empire/voyage/sailing';
import { builtOnWater, depthIn, nearestClear, SOLID_TOL } from '@/empire/voyage/solid';
import { createVoyage, solidOf, type VoyageRules } from '@/empire/voyage/voyage';
import { SeaRoute } from '@/life/lights/towns/trader';
import { generateEmpireWorld, type WorldPlan } from '@/world/big/empire-world';
import { traderWay } from '@/world/big/towns';
import boatMend from './boat-mend.scene';
import goods from '@/life/lights/home/scenes/goods.scene';

const NOW = 1_700_000_000_000;
const CALM = { dirX: 1, dirZ: 0, strength: 0.8 };
const SHIPS: { id: number; kind: ShipKind }[] = [
  { id: 1, kind: 'skiff' },
  { id: 2, kind: 'cog' },
  { id: 3, kind: 'galleon' },
];

interface Place {
  name: string;
  seed: number;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  blocks: CellKey[];
}

function places(): Place[] {
  const out: Place[] = [];
  for (const seed of [7, 12]) {
    const g = generateEmpireWorld(seed);
    out.push({ name: `seed ${seed}`, seed, plan: g.plan, height: g.terrain.height, material: g.terrain.material, blocks: [...g.world.blocks.keys()] });
  }
  const scene = (name: string, r: ReturnType<typeof readyScene>): Place => ({ name, seed: 7, plan: r.boot.plan, height: r.boot.terrain.height, material: r.boot.terrain.material, blocks: [...r.boot.world.blocks.keys()] });
  out.push(scene('boat-mend', readyScene(boatMend.from, 7, NOW, [], boatMend)));
  out.push(scene('goods', readyScene(goods.from, 7, NOW, [], goods)));
  out.push(scene('fleet', readyScene('fleet', 7, NOW, [])));
  out.push(scene('voyage', readyScene('voyage', 7, NOW, [])));
  return out;
}

/** A run of blocks across the water: `long` along (dx, dz) through its middle, `wide` columns, at height `y`. */
function lay(p: Place, taken: Set<CellKey>, out: CellKey[], cx: number, cz: number, dx: number, dz: number, long: number, wide: number, y: number, keepClear: (x: number, z: number) => boolean): void {
  const size = p.plan.size;
  for (let u = -long / 2; u <= long / 2; u += 0.4)
    for (let w = 0; w < wide; w += 0.4) {
      const x = Math.floor(cx + dx * u - dz * w), z = Math.floor(cz + dz * u + dx * w);
      if (x < 6 || z < 6 || x >= size - 6 || z >= size - 6 || p.height[x + z * size] !== 0 || keepClear(x, z)) continue;
      const c = key(x, y, z);
      if (taken.has(c)) continue;
      taken.add(c);
      out.push(c);
    }
}

interface Tally {
  place: string;
  craft: string;
  runs: number;
  through: number;
  deepest: number;
  where: string;
  /** On a lane: runs that came to the far end of it (the rest wait at something built across it). */
  arrived: number;
  /** On a lane: how deep the berth she set out from lay in something, as she came out of it (0: clear). */
  leftBerth?: number;
}

function check(p: Place): Tally[] {
  const size = p.plan.size;
  const fire = p.plan.landing.fire;
  const field = maskOf(size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(size * size));
  const rules: VoyageRules = {
    chapter: 3,
    gold: 0,
    boat: { repaired: true, cost: 20 },
    beaconPrice: 900,
    found: () => false,
    relight: () => null,
    finds: () => ({ seen: [], relit: [] }),
    ships: () => SHIPS.map((s) => ({ ...s, state: 'idle' })),
  };
  // (What sea/start.ts hands the voyage, before and after the building.)
  const before = builtOnWater(p.blocks, p.height, size);
  const v = createVoyage({ plan: p.plan, height: p.height, material: p.material, atSea: before, field, rules, saved: null });
  const berth = { x: v.berth.x, z: v.berth.z, heading: v.berth.heading };
  // The trader's ways to the towns, laid before anything is built (as a route is laid when a ship sets out).
  const from = Math.floor(berth.x) + Math.floor(berth.z) * size;
  const lanes: SeaRoute[] = [];
  for (const t of p.plan.towns ?? []) {
    const way = traderWay(p.height, size, new Set(before), from, Math.floor(t.berth.x) + Math.floor(t.berth.z) * size);
    if (way && way.length > 12) lanes.push(SeaRoute.fromColumns([from, ...way], size));
    if (lanes.length === 2) break;
  }
  // What she builds: by her berth, six runs (piers and a quay at the water's level, spans above it) round her, out of
  // her own way; across each lane, three more, a pier, a span and a quay two wide.
  const taken = new Set<CellKey>(p.blocks);
  const built: CellKey[] = [];
  const offBerth = (x: number, z: number): boolean => Math.hypot(x + 0.5 - berth.x, z + 0.5 - berth.z) < 4.6;
  for (let k = 0; k < 6; k++) {
    const [bx, bz] = directionOf(berth.heading + k * 60 + 30);
    const d = 6 + (k % 3);
    lay(p, taken, built, berth.x + bx * d, berth.z + bz * d, -bz, bx, 6, k % 3 === 1 ? 2 : 1, k % 3 === 2 ? 1 : 0, offBerth);
  }
  for (const r of lanes)
    for (const [i, s] of [10, 18, 26].entries()) {
      if (s > r.length - 8) continue;
      const a = r.at(s);
      lay(p, taken, built, a.x, a.z, Math.cos(a.yaw), -Math.sin(a.yaw), 7, i === 2 ? 2 : 1, i === 1 ? 1 : 0, offBerth);
    }
  const blocks = [...p.blocks, ...built];
  v.world(builtOnWater(blocks, p.height, size));
  const wrecks = p.plan.finds.filter((f) => f.kind === 'wreck');
  const truth = solidOf(size, p.height, builtOnWater(blocks, p.height, size), wrecks).solid;
  const tallies: Tally[] = [];
  const tally = (craft: string): Tally => {
    const t: Tally = { place: p.name, craft, runs: 0, through: 0, deepest: 0, where: '', arrived: 0 };
    tallies.push(t);
    return t;
  };
  // ── her helm ──
  for (const on of [true, 1, 2, 3] as const) {
    const kind = on === true ? 'first' : SHIPS.find((s) => s.id === on)!.kind;
    const [long, beam] = hullOf(kind);
    const t = tally(`helm ${kind}`);
    v.takeHelm(false);
    expect(v.takeHelm(on), `${p.name}: the helm of the ${kind}`).toBe(true);
    for (let b = 0; b < 12; b++) {
      const boat = v.boat as Boat;
      // (She starts at her berth, or where a hull of her size lies clear nearest it: a galleon is not the first boat.)
      const start = nearestClear(truth, { ...berth, long, beam });
      expect(start, `${p.name}: room for the ${kind} by her berth`).not.toBeNull();
      Object.assign(boat, { ...start!, speed: 0, throttle: 0 });
      const [ax, az] = directionOf(berth.heading + b * 30);
      const aim = { x: berth.x + ax * 14, z: berth.z + az * 14 };
      v.throttle = 1;
      let worst = 0;
      for (let s = 0; s < 10; s += 0.1) {
        const want = headingOf(aim.x - boat.x, aim.z - boat.z);
        v.steer = Math.max(-1, Math.min(1, -turnFrom(boat.heading, want) / 25));
        v.step(0.1, CALM);
        const d = depthIn(truth, { x: boat.x, z: boat.z, heading: boat.heading, long, beam });
        worst = Math.max(worst, d);
        if (d > t.deepest) [t.deepest, t.where] = [d, `bearing ${b * 30} at ${s.toFixed(1)} s, ${boat.x.toFixed(1)},${boat.z.toFixed(1)}`];
      }
      t.runs++;
      if (worst > SOLID_TOL) t.through++;
    }
  }
  // ── on a lane: her cog on a route, the trader's cog ──
  for (const craft of ['ship (cog)', 'trader (cog)']) {
    const [long, beam] = hullOf('cog');
    const t = tally(craft);
    for (const r of lanes)
      for (const back of [false, true]) {
        const lane = laneOf(r, 0, back);
        const length = r.length;
        const way = back ? (s: number) => lane(length - s) : lane;
        const k = new Keeper(long, beam, way, 0);
        let worst = 0;
        // (She sets out from a berth that may lie in something (a town's quay, the shore): while she only comes out of
        // it, never deeper, that is the berth's matter and is counted apart; from the first move that is not clear or
        // coming out, every step counts.)
        let leaving = Infinity;
        for (let s = 0; s < length / 1.8 + 30; s += 0.1) {
          const want = Math.min(length, k.s + 1.8 * 0.1);
          const at = k.step(way, length, want, 0.1, [], v.solid, craft.startsWith('trader') ? 1.6 : Infinity);
          const box: HullBox = { x: at.x, z: at.z, heading: at.heading, long, beam };
          const d = depthIn(truth, box);
          if (d <= SOLID_TOL) leaving = 0;
          else if (d <= leaving + 1e-9) {
            leaving = d;
            t.leftBerth = Math.max(t.leftBerth ?? 0, d);
            continue;
          } else leaving = 0;
          // (The last columns are the berth she comes to: the berth is the berth's own check.)
          if (at.s > length - 3) continue;
          worst = Math.max(worst, d);
          if (d > t.deepest) [t.deepest, t.where] = [d, `${back ? 'home' : 'out'} at ${at.s.toFixed(1)} of ${length.toFixed(0)}, ${at.x.toFixed(1)},${at.z.toFixed(1)}`];
        }
        t.runs++;
        if (worst > SOLID_TOL) t.through++;
        if (k.s >= length - 0.5) t.arrived++;
      }
  }
  // (Something really was built in her way: the runs are not on open water.)
  expect(built.length, `${p.name}: blocks laid`).toBeGreaterThan(30);
  return tallies;
}

describe('Sea 19: nothing passes through a pier (the headless check)', () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => setMapSize(48));
  test('every craft at piers, a quay, a slip and a span on seeds 7 and 12 and four prepared scenes', () => {
    const all = places().flatMap(check);
    const through = all.filter((t) => t.through > 0);
    if (process.env.SEA19_OUT) writeFileSync(process.env.SEA19_OUT, JSON.stringify(all, null, 1));
    expect(all.reduce((n, t) => n + t.runs, 0)).toBeGreaterThan(200);
    expect(through.map((t) => `${t.place}, ${t.craft}: ${t.through} of ${t.runs} runs through, ${t.deepest.toFixed(2)} deep (${t.where})`)).toEqual([]);
  }, 600_000);
});
