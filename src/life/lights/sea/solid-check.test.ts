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
//   her fleet       three cogs following her first boat through the piers (Fighting 26b)
//
// (Sea 37) Every kind of raider through a crowd of ships, no hull ever in another: ./raid-traffic.test.ts (those the rules
// sail) and ../raid/lanes.test.ts (a raid's own boats, an assault's longships).
//
// It fails if any craft's hull rectangle ever lies in a solid column (land, any block standing in the water at any
// height, the world's edge, a wreck) deeper than SOLID_TOL; and (Sea 19c) if a lane run neither comes to the far end
// of its lane nor is walled off (built across from shore to shore, her card saying so).
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { key, setMapSize, type CellKey } from '@/core/grid';
import { FIRE_REACH, maskOf } from '@/empire/light';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import type { ShipKind } from '@/empire/lights-api';
import { Keeper, laneOf, wayRound } from '@/empire/voyage/keepoff';
import { directionOf, hullOf, turnFrom, headingOf, type Boat } from '@/empire/voyage/sailing';
import { builtOnWater, depthIn, nearestClear, SOLID_TOL } from '@/empire/voyage/solid';
import { createVoyage, solidOf, type VoyageRules } from '@/empire/voyage/voyage';
import { SeaRoute } from '@/life/lights/towns/trader';
import wayLines from '@/life/lights/ships/way.lines';
import { generateEmpireWorld, type WorldPlan } from '@/world/big/empire-world';
import { traderWay } from '@/world/big/towns';
import type { World } from '@/core/world';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { tellHer } from '@/empire/lights/fighting/foes';
import duel from '@/life/lights/fighting/duel/duel.rules';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import hulk, { HULK_BEAM, HULK_LONG } from '@/life/lights/fighting/foes/hulk/hulk.rules';
import sloop, { SLOOP_BEAM, SLOOP_LONG } from '@/life/lights/fighting/foes/sloop/sloop.rules';
import duelScene from '@/life/lights/fighting/foes/sloop/duel.scene';
import gun from './acts/gun.rules';
import boatMend from './boat-mend.scene';
import goods from '@/life/lights/home/scenes/goods.scene';
import { FULL } from '../../../../tests/helpers/tier';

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
  // (Sea 19c, line 4) On boat-mend the check's piers (rows 112 to 130 by her berth) leave a gap a cog fits: neither the
  // piers nor the lane are at fault. The way round them runs south to row 157, 4 to 8 columns outside the 18-column
  // box the near search looks in, so the lane was kept as laid and she waited at the pier. The search over the whole
  // sea (keepoff.ts `layRound`) finds it; a pier layout with no way at all leaves the route `walled` (her card says so).
  out.push(scene('boat-mend', readyScene(boatMend.from, 7, NOW, [], boatMend)));
  out.push(scene('goods', readyScene(goods.from, 7, NOW, [], goods)));
  out.push(scene('fleet', readyScene('fleet', 7, NOW, [])));
  out.push(scene('voyage', readyScene('voyage', 7, NOW, [])));
  out.push(scene('duel', readyScene(duelScene.from, 7, NOW, [], duelScene)));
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

/** An empire on the place's water with the duel, fleet command, her gun, the sloop and the hulk; the world it last saw holds `world`'s blocks. */
function rulesSea(p: Place, sea: (x: number, z: number) => boolean, world: World, content: Record<string, unknown>, dt = 0.1) {
  let kept: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx }) => ((kept = ctx), { api: null }) });
  const rules = [duel, fleet, gun, sloop, hulk, probe];
  const base = createEmpire(p.seed, null, 0, rules).snapshot() as Record<string, unknown>;
  const ships = [1, 2, 3].map((id) => ({ id, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null }));
  const e = createEmpire(p.seed, { ...base, chapter: 3, boatRepaired: true, gold: 400, ships, content: { gun: { fitted: true }, ...content } }, 0, rules);
  e.setFire(p.plan.landing.fire.x, p.plan.landing.fire.z);
  e.setWater(sea);
  kept!.world = world;
  let play = 0;
  e.tick(0, 0);
  return {
    f: contentOf(e, fleet)!,
    gun: contentOf(e, gun)!,
    sloop: contentOf(e, sloop)!,
    hulk: contentOf(e, hulk)!,
    ctx: () => kept!,
    run(seconds: number, each: () => void) {
      for (let i = 0; i < Math.round(seconds / dt); i++) {
        play = Math.round((play + dt) * 1000) / 1000;
        each();
        e.tick(play * 1000, play);
      }
    },
  };
}

/**
 * (Fighting 26b) Her fleet as it is played: three cogs follow her first boat through the piers, on these places. Her
 * pace (columns a second); seconds she then lies there while they come up; and how near her each must be, following
 * still. (Before, the check gave fleet orders, `sailTo`, which nothing in the game gives since order 11.)
 */
const FOLLOW = 'her cogs following';
const FOLLOW_AT = ['seed 7', 'seed 12', 'goods', 'voyage'];
const FOLLOW_PACE = 1.8;
const FOLLOW_SETTLE = 45;
const FOLLOW_NEAR = 20;
/** (Sea 19d) The rules' craft: runs that must get there, of all the runs on seeds 7 and 12 and the five scenes.
 * (Fighting 26b: the hulk's and the sloop's counted again, 36 of 37 and 31 of 35 before. Home's coast was redrawn on
 * 2026-12-16 and 12-18, and the starts that fell away are aimed at its land; one hulk and two sloops fall short, no
 * more than before: the hulk at seed 7 drifts 0.8 columns, the sloops at seed 12 stop 10.7 and 11.2 from her, not 10.) */
const RULES_CRAFT: Record<string, [number, number]> = { [FOLLOW]: [72, 72], 'foe (hulk adrift)': [33, 34], 'duel (sloop)': [27, 29] };

interface Tally {
  place: string;
  craft: string;
  runs: number;
  through: number;
  deepest: number;
  where: string;
  /** On a lane: runs that came to the far end of it (the rest wait at something built across it). */
  arrived: number;
  /** Where runs that did not come to the far end stopped. */
  stops?: string[];
  /** (Sea 19c) On a lane built across from shore to shore: runs that stay at her berth, her card saying so. */
  walled?: number;
  /** (Sea 19d) The rules' craft: runs that could not get there, and why (no way their hull fits from where they lay). */
  walledWhy?: string[];
  /** (Sea 19c) Milliseconds each lane took to lay round what is built (the first time: nothing cached). */
  layMs?: number[];
}


// (Sea 19d, second builder) Walled off, judged apart from any rule's search: every pose of her hull reached from where
// she lay, by moves of a quarter column along either axis or a turn in place of 10 degrees, each laid clear of
// everything (no deeper than where she lay). This is more than any craft can do (none goes sideways), so when no
// pose it reaches comes within `within` of the mark, no craft could: the run is truly walled off.
function reaches(from: { x: number; z: number; heading: number }, mark: { x: number; z: number }, within: number, solid: (x: number, z: number) => boolean, long: number, beam: number): boolean {
  const room = Math.max(SOLID_TOL, depthIn(solid, { ...from, long, beam }));
  const R = Math.ceil((Math.hypot(from.x - mark.x, from.z - mark.z) + within + 4) / 0.25);
  const seen = new Set<number>();
  const id = (i: number, j: number, h: number) => ((i + R) * (2 * R + 1) + (j + R)) * 18 + h;
  const todo: [number, number, number][] = [[0, 0, 0]];
  seen.add(id(0, 0, 0));
  while (todo.length) {
    const [i, j, h] = todo.pop()!;
    const x = from.x + i * 0.25, z = from.z + j * 0.25;
    if (Math.hypot(x - mark.x, z - mark.z) < within) return true;
    for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, 17]] as const) {
      const [ni, nj, nh] = [i + a, j + b, (h + c) % 18];
      if (Math.abs(ni) > R || Math.abs(nj) > R || seen.has(id(ni, nj, nh))) continue;
      seen.add(id(ni, nj, nh));
      const heading = from.heading + nh * 10;
      if (depthIn(solid, { x: from.x + ni * 0.25, z: from.z + nj * 0.25, heading, long, beam }) > room) continue;
      if (c && depthIn(solid, { x, z, heading: heading - 5 * (c === 1 ? 1 : -1), long, beam }) > room) continue;
      todo.push([ni, nj, nh]);
    }
  }
  return false;
}

function check(p: Place): Tally[] {
  const size = p.plan.size;
  const fire = p.plan.landing.fire;
  const field = maskOf(size, [{ id: 'fire', x: fire.x, z: fire.z, great: true, reach: FIRE_REACH }], new Uint8Array(size * size));
  const rules: VoyageRules = {
    chapter: 3,
    gold: 0,
    boat: { repaired: true, cost: 20 },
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
  // (Sea 19b) A run is left out where the way to a town leaves her berth: she is never walled in.
  const wayOut = (x: number, z: number): boolean => lanes.some((r) => [2, 4, 6, 8, 10].some((s) => Math.hypot(r.at(s).x - x, r.at(s).z - z) < 4.5));
  for (let k = 0; k < 6; k++) {
    const [bx, bz] = directionOf(berth.heading + k * 60 + 30);
    const d = 6 + (k % 3);
    if (wayOut(berth.x + bx * d, berth.z + bz * d)) continue;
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
  // (SEA19_PART=rules: only the rules' craft, to split the run.)
  const rulesOnly = process.env.SEA19_PART === 'rules';
  // ── her helm ──
  for (const on of rulesOnly ? [] : ([true, 1, 2, 3] as const)) {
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
  // ── on a lane: her cog on a route, the trader's cog (Sea 19b: the lane laid again round what is built, as
  // fleet.system.ts and towns.system.ts lay it; every step counts, from berth to berth, and she must come to the far
  // end) ──
  const [cl, cb] = hullOf('cog');
  const laid = (r: SeaRoute): SeaRoute => (SeaRoute as unknown as { round?: (w: SeaRoute, s: unknown, l: number, b: number) => SeaRoute }).round?.(r, v.solid, cl, cb) ?? r;
  const berths = tally('berths (cog)');
  // (Sea 19c) Each lane laid once, timed (the near search, then the whole sea where that finds nothing).
  berths.layMs = [];
  const laidOf = new Map<SeaRoute, SeaRoute>();
  for (const r0 of lanes) {
    const t0 = performance.now();
    laidOf.set(r0, laid(r0));
    berths.layMs.push(Math.round(performance.now() - t0));
  }
  for (const r0 of lanes) {
    const r = laidOf.get(r0)!;
    for (const s of [0, r.length]) {
      const a = r.at(s);
      const d = depthIn(truth, { x: a.x, z: a.z, heading: (((a.yaw * 180) / Math.PI + 180) % 360 + 360) % 360, long: cl, beam: cb });
      berths.runs++;
      berths.arrived++;
      if (d > SOLID_TOL) berths.through++;
      if (d > berths.deepest) [berths.deepest, berths.where] = [d, `${s === 0 ? 'her berth' : 'a town berth'} ${a.x.toFixed(1)},${a.z.toFixed(1)}`];
    }
  }
  for (const craft of rulesOnly ? [] : ['ship (cog)', 'trader (cog)']) {
    const [long, beam] = [cl, cb];
    const t = tally(craft);
    for (const r0 of lanes)
      for (const back of [false, true]) {
        const r = laidOf.get(r0)!;
        // (Sea 19c) Each on the stretch the game sails: her ship OFF short of each end (fleet.system.ts), the trader
        // BOW_OFF short of the town's end (towns.system.ts).
        const ship = craft.startsWith('ship');
        const lane = laneOf(r, ship ? 1.6 : 0, back);
        const length = r.length - (ship ? 3.2 : 1.6);
        const way = back ? (s: number) => lane(length - s) : lane;
        const k = new Keeper(long, beam, way, 0);
        let worst = 0;
        // (Sea 19c) Both turned as the game turns them (fleet.system.ts, towns.system.ts): 1.6 under way, 0.6 held.
        let made = true;
        for (let s = 0; s < length / 1.8 + 30; s += 0.1) {
          const want = Math.min(length, k.s + 1.8 * 0.1);
          const at = k.step(way, length, want, 0.1, [], v.solid, made ? 1.6 : 0.6);
          made = !at.held;
          const d = depthIn(truth, { x: at.x, z: at.z, heading: at.heading, long, beam });
          worst = Math.max(worst, d);
          if (d > t.deepest) [t.deepest, t.where] = [d, `${back ? 'home' : 'out'} at ${at.s.toFixed(1)} of ${length.toFixed(0)}, ${at.x.toFixed(1)},${at.z.toFixed(1)}`];
        }
        t.runs++;
        if (worst > SOLID_TOL) t.through++;
        if (k.s >= length - 0.5) t.arrived++;
        // (Sea 19c) Walled off: the game keeps her at her berth (ply.ts, trader.ts) and her card says why.
        else if (r.walled && wayLines.line('way.walled')) t.walled = (t.walled ?? 0) + 1;
        else (t.stops ??= []).push(`${back ? 'home' : 'out'} held at ${k.s.toFixed(1)} of ${length.toFixed(1)}, ${k.x.toFixed(1)},${k.z.toFixed(1)}`);
      }
  }
  // ── by the rules: a fleet order, a foe adrift, a duel (Sea 19b), on the place's water with its blocks seen. They
  // keep out of land and of everything built in the water; a wreck (a find, nothing built) is not theirs to keep off ──
  const built0 = solidOf(size, p.height, builtOnWater(blocks, p.height, size), []).solid;
  const world = { blocks: new Map(blocks.map((c) => [c, 1])) } as unknown as World;
  const sea = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && p.height[x + z * size] === 0;
  const clearNear = (x: number, z: number, heading: number, long: number, beam: number) => nearestClear(truth, { x, z, heading, long, beam }, 4);
  const out = (k: number, d: number) => {
    const [dx, dz] = directionOf(berth.heading + k * 60 + 30);
    return { x: berth.x + dx * d, z: berth.z + dz * d };
  };
  // Her fleet as it is played (Fighting 26b): her first boat at the helm sails from her berth past each run built round it
  // and down each lane, by a way clear of them; three cogs of hers, cast off by her berth, follow her through.
  if (FOLLOW_AT.includes(p.name)) {
    const t = tally(FOLLOW);
    const w = rulesSea(p, sea, world, {});
    w.f.moor(berth.x, berth.z);
    const aims: { x: number; z: number }[] = [];
    for (let k = 0; k < 6; k++) aims.push(out(k, 13));
    for (const r of lanes) aims.push(r.at(Math.min(34, r.length - 4)));
    const [hl, hb] = hullOf('first');
    for (const a0 of aims) {
      const a = clearNear(a0.x, a0.z, 0, cl, cb);
      if (!a) continue;
      const start = nearestClear(truth, { ...berth, long: hl, beam: hb });
      expect(start, `${p.name}: room for her first boat by her berth`).not.toBeNull();
      const way = wayRound(start!, a, truth, hl, hb);
      expect(way.walled, `${p.name}: a way for her to ${a.x.toFixed(1)},${a.z.toFixed(1)}`).toBe(false);
      for (const id of [1, 2, 3]) {
        const c = nearestClear(truth, { x: berth.x + (id - 2) * 4, z: berth.z + (id === 2 ? 4 : 2), heading: berth.heading, long: cl, beam: cb }, 14);
        expect(c, `${p.name}: room for cog ${id} by her berth`).not.toBeNull();
        w.f.lay(id, c!.x, c!.z, c!.heading);
      }
      const her = { x: start!.x, z: start!.z, heading: start!.heading };
      const len = way.points.reduce((n, q, k) => (k ? n + Math.hypot(q.x - way.points[k - 1]!.x, q.z - way.points[k - 1]!.z) : 0), 0);
      const worst = new Map<string, number>();
      let next = 0;
      w.run(len / FOLLOW_PACE + FOLLOW_SETTLE, () => {
        for (let left = FOLLOW_PACE * 0.1; left > 0 && next < way.points.length; ) {
          const q = way.points[next]!, d = Math.hypot(q.x - her.x, q.z - her.z), go = Math.min(left, d);
          if (d > 1e-9) {
            her.heading = headingOf(q.x - her.x, q.z - her.z);
            her.x += ((q.x - her.x) / d) * go;
            her.z += ((q.z - her.z) / d) * go;
          }
          left -= go;
          if (go >= d) next++;
        }
        tellHer(w.ctx(), { ...her, craft: { kind: 'first', ship: null } });
        for (const s of w.f.ships()) {
          if (s.ship === 'first') continue;
          const d = depthIn(built0, { x: s.x, z: s.z, heading: s.heading, long: cl, beam: cb });
          worst.set(s.key, Math.max(worst.get(s.key) ?? 0, d));
          if (d > t.deepest) [t.deepest, t.where] = [d, `${s.key} to ${a.x.toFixed(1)},${a.z.toFixed(1)} at ${s.x.toFixed(1)},${s.z.toFixed(1)}`];
        }
      });
      for (const s of w.f.ships()) {
        if (s.ship === 'first') continue;
        t.runs++;
        if ((worst.get(s.key) ?? 0) > SOLID_TOL) t.through++;
        const off = Math.hypot(s.x - her.x, s.z - her.z);
        if (s.following && off <= FOLLOW_NEAR) t.arrived++;
        else (t.stops ??= []).push(`${s.key} after her to ${a.x.toFixed(1)},${a.z.toFixed(1)}: at ${s.x.toFixed(1)},${s.z.toFixed(1)}, ${off.toFixed(1)} off her${s.following ? '' : ', no longer following'}`);
      }
    }
  }
  // A foe adrift: a hulk 11 columns out beyond each run built round her berth, drifting at her berth through it.
  {
    const t = tally('foe (hulk adrift)');
    for (let k = 0; k < 6; k++) {
      const o = out(k, 11);
      const heading = (berth.heading + k * 60 + 120) % 360;
      const at = clearNear(o.x, o.z, heading, HULK_LONG, HULK_BEAM);
      if (!at) continue;
      const hk = { at: { x: at.x, z: at.z }, heading: at.heading, way: Math.atan2(berth.z - at.z, berth.x - at.x), taken: 0, n: 1, sunk: 0, next: 1e9 };
      const w = rulesSea(p, sea, world, { hulk: hk }, 1);
      let worst = 0;
      w.run(420, () => {
        const h = w.hulk.at;
        if (!h) return;
        const d = depthIn(built0, { x: h.x, z: h.z, heading: w.hulk.heading, long: HULK_LONG, beam: HULK_BEAM });
        worst = Math.max(worst, d);
        if (d > t.deepest) [t.deepest, t.where] = [d, `bearing ${k * 60 + 30} at ${h.x.toFixed(1)},${h.z.toFixed(1)}`];
      });
      t.runs++;
      if (worst > SOLID_TOL) t.through++;
      const h = w.hulk.at;
      if (h && Math.hypot(h.x - at.x, h.z - at.z) > 1) t.arrived++;
      else (t.stops ??= []).push(`bearing ${k * 60 + 30} from ${at.x.toFixed(1)},${at.z.toFixed(1)} h ${at.heading.toFixed(0)}: at ${h ? `${h.x.toFixed(1)},${h.z.toFixed(1)}` : 'none'}`);
    }
  }
  // A duel: her first boat lying at her berth, the wreckers' sloop laid 13 columns out beyond each run built round
  // it, its bow toward her, its home round her; forty seconds of the duel's own sailing.
  {
    const t = tally('duel (sloop)');
    const [fl, fb] = hullOf('first');
    const her = nearestClear(truth, { ...berth, long: fl, beam: fb });
    for (let k = 0; her && k < 6; k++) {
      const o = out(k, 13);
      const heading = (berth.heading + k * 60 + 210) % 360;
      const at = clearNear(o.x, o.z, heading, SLOOP_LONG, SLOOP_BEAM);
      if (!at) continue;
      const w = rulesSea(p, sea, world, {});
      w.sloop.lay('w', at.x, at.z, at.heading, { x: berth.x, z: berth.z, r: 24 });
      let worst = 0, least = Infinity;
      w.run(40, () => {
        w.gun.her({ x: her.x, z: her.z, heading: her.heading, craft: { kind: 'first', ship: null } });
        const s = w.sloop.ships.w;
        if (!s || s.struck) return;
        const d = depthIn(built0, { x: s.x, z: s.z, heading: s.heading, long: SLOOP_LONG, beam: SLOOP_BEAM });
        worst = Math.max(worst, d);
        least = Math.min(least, Math.hypot(s.x - her.x, s.z - her.z));
        if (d > t.deepest) [t.deepest, t.where] = [d, `bearing ${k * 60 + 30} at ${s.x.toFixed(1)},${s.z.toFixed(1)}`];
      });
      t.runs++;
      if (worst > SOLID_TOL) t.through++;
      if (least < 10) t.arrived++;
      else {
        const s = w.sloop.ships.w!;
        const why = `bearing ${k * 60 + 30} from ${at.x.toFixed(1)},${at.z.toFixed(1)}: at ${s.x.toFixed(1)},${s.z.toFixed(1)} h ${s.heading.toFixed(0)}, least ${least.toFixed(1)}, her ${her.x.toFixed(1)},${her.z.toFixed(1)}`;
        // (Sea 19d) Walled off: no pose of its hull from where it was laid comes within 10 of her (`reaches`).
        if (!reaches(at, her, 10, truth, SLOOP_LONG, SLOOP_BEAM)) (t.walledWhy ??= []).push(`${why}: walled off (no pose of its hull from where it lay comes within 10 of her)`);
        else (t.stops ??= []).push(why);
      }
    }
  }
  // (Something really was built in her way: the runs are not on open water.)
  expect(built.length, `${p.name}: blocks laid`).toBeGreaterThan(30);
  return tallies;
}

// (Platform 32) The full run's (minutes of sailing). (Fighting 26) The twelve lane runs held at one spot are mended
// (keepoff.ts LAY_BETWEEN and LAY_ON; ../ships/way.test.ts holds both stretches).
describe.runIf(FULL)('Sea 19: nothing passes through a pier (the headless check)', () => {
  beforeAll(async () => void (await loadContentRules()));
  afterAll(() => setMapSize(48));
  test('every craft at piers, a quay, a slip and a span on seeds 7 and 12 and five prepared scenes', () => {
    // (SEA19_ONLY=name,name checks those places alone, to split the run.)
    const only = process.env.SEA19_ONLY?.split(',');
    const all = places().filter((p) => !only || only.includes(p.name)).flatMap(check);
    const through = all.filter((t) => t.through > 0);
    if (process.env.SEA19_OUT) writeFileSync(process.env.SEA19_OUT, JSON.stringify(all, null, 1));
    expect(all.reduce((n, t) => n + t.runs, 0)).toBeGreaterThan(only ? 20 : 200);
    expect(through.map((t) => `${t.place}, ${t.craft}: ${t.through} of ${t.runs} runs through, ${t.deepest.toFixed(2)} deep (${t.where})`)).toEqual([]);
    // (Sea 19c) Every lane run comes to the far end of its lane, or its lane is walled off and her card says so.
    const lanes = all.filter((t) => !Object.hasOwn(RULES_CRAFT, t.craft));
    expect(lanes.flatMap((t) => (t.stops ?? []).map((w) => `${t.place}, ${t.craft}: ${w}`))).toEqual([]);
    // (Sea 19d) The rules' craft get there: her cogs come with her, the hulk adrift moves on, the sloop closes.
    // A run walled off (no way its hull fits) is counted apart and says why; the rest must make the number.
    for (const [craft, [least, of]] of Object.entries(RULES_CRAFT)) {
      const ts = all.filter((t) => t.craft === craft);
      const runs = ts.reduce((n, t) => n + t.runs, 0), came = ts.reduce((n, t) => n + t.arrived, 0);
      const walled = ts.flatMap((t) => (t.walledWhy ?? []).map((w) => `${t.place}: ${w}`));
      const stops = ts.flatMap((t) => (t.stops ?? []).map((w) => `${t.place}: ${w}`));
      process.stderr.write(`${craft}: ${came} of ${runs} got there, ${walled.length} walled off\n${walled.join('\n')}\n${only ? `held:\n${stops.join('\n')}\n` : ''}`);
      if (only) continue;
      expect(runs, craft).toBe(of);
      expect(came + walled.length, `${craft}: ${came} of ${runs} got there, ${walled.length} walled off; held:\n${stops.join('\n')}`).toBeGreaterThanOrEqual(least);
    }
  }, 600_000);
});
