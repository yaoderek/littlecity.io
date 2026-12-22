// The great works on her harbour's water (Home 18, part 2): the great market and the dry dock grown out from the shore, the
// sea fort off it. A work whose time has come is marked out by four stakes with red pennants and a rope between them; each
// stage bought goes up with a drop, a squash and a ring of dust; two builders hammer at it till the last one. Standing, the
// market has its shoppers, the fort its lookout, and the dry dock holds the frames of the hull
// her yard is building (then the slip has her).
//
// Where each stands is found here once (src/empire/lights/home/great-sites.ts, off the ways of every pier and slip) and
// kept by the rules from the first stage on. The tags and the card: src/ui/lights/works/great-ui.ts. Owner: Home.

import { CELL_H, columnIndex, keyX, keyY, keyZ, key } from '@/core/grid';
import { compose, rotationY, scaling, translation, type Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import type { Empire } from '@/empire/lights-api';
import { findSite, FOOTPRINT, siteColumns, siteYaw, type Site, type Way } from '@/empire/lights/home/great-sites';
import { GREATS, type GreatKind, type GreatState } from '@/empire/lights/home/realm';
import { hullOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { easeIn, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { floatsOf } from '@/life/ships/news';
import { raidsOf } from '@/life/raid/raids';
import type { ShipyardChain, YardGeo } from '@/life/town/chains/shipyard';
import { cradleFoot, stageMesh, type YardKind } from '@/parts/actors/ships/build-stages';
import { DOCK_FLOOR, DOCK_WALL, greatMesh, stakesMesh } from '@/parts/lights/great-works';
import { poseOf, type PoseName } from '@/parts/people/pose';
import { shutWater } from '@/rules/life/waterway';
import type { ShapePlan } from '@/resolve/plan';
import { islandOf } from '@/terrain/land';
import { empireOf, landingOf } from '../../empire';
import { Figure } from '../../pieces/figure';
import { pierOfHead, pierOfYard } from '../../ships/harbour';
import { fleetOf } from '../../ships/fleet.system';
import { drawingOf } from '../../ships/director';
import { shipsOf } from '../../ships/show';
import { seaOf } from '../../sea/show';
import { stageOf } from '../../ships/yard.system';
import { MeshPool } from '../../view';
import { marketAt } from '../market/market.show';

/** Where each work stands, or would (null: no room now): the same for the drawing and the interface. */
const spots = new WeakMap<LifeStage, Map<GreatKind, Site | null>>();
export const greatAt = (stage: LifeStage, kind: GreatKind): Site | null => spots.get(stage)?.get(kind) ?? null;

/** Seconds a stage takes to drop into place, and to settle. */
const DROP = 0.45;
const SETTLE = 0.6;

/** Who stands about: where in the work's own frame, what they do, which way they face (radians in that frame). */
interface Stander {
  x: number;
  y: number;
  z: number;
  pose: PoseName;
  face: number;
}
const Q = CELL_H, W = DOCK_WALL;
const BUILDERS: Readonly<Record<GreatKind, readonly (readonly Stander[])[]>> = {
  market: [
    [{ x: -1.6, y: Q, z: 1.35, pose: 'hammer', face: Math.PI }, { x: 1.9, y: Q, z: 3.6, pose: 'hammer', face: 0.4 }],
    [{ x: -0.1, y: Q + 0.09, z: 2.6, pose: 'hammer', face: 1.2 }, { x: 2.1, y: Q, z: 4.72, pose: 'look', face: Math.PI }],
    [{ x: -1.4, y: Q, z: 4.85, pose: 'hammer', face: Math.PI }, { x: 0.8, y: Q, z: 4.75, pose: 'look', face: Math.PI }],
  ],
  dock: [
    [{ x: 1.9, y: W, z: 4.8, pose: 'hammer', face: -1.4 }, { x: -1.8, y: W, z: 6.2, pose: 'look', face: 1.2 }],
    [{ x: 0.5, y: DOCK_FLOOR, z: 4.2, pose: 'hammer', face: -1 }, { x: -1.8, y: W, z: 5.9, pose: 'hammer', face: 1.5 }],
    [{ x: -0.6, y: DOCK_FLOOR, z: 3.4, pose: 'hammer', face: 1.4 }, { x: 1.85, y: W, z: 4.6, pose: 'hammer', face: -1.3 }],
  ],
  fort: [
    [{ x: 0.9, y: Q, z: 4.8, pose: 'hammer', face: 0.6 }, { x: -1.2, y: Q, z: 2.7, pose: 'hammer', face: 2.4 }],
    [{ x: 0.7, y: Q, z: 4.4, pose: 'hammer', face: 1.2 }, { x: 0.3, y: Q, z: 0.75, pose: 'look', face: 0 }],
    [{ x: 1.6, y: 2.55, z: 3.9, pose: 'hammer', face: -1.2 }, { x: 0.3, y: Q, z: 0.75, pose: 'look', face: 0 }],
  ],
};
const FOLK: Readonly<Record<GreatKind, readonly Stander[]>> = {
  market: [
    { x: -2, y: Q, z: 4.72, pose: 'chat', face: 1.4 },
    { x: -1.62, y: Q, z: 4.74, pose: 'chat', face: -1.5 },
    { x: 0.72, y: Q, z: 4.62, pose: 'look', face: Math.PI },
    { x: 1.6, y: Q, z: 4.7, pose: 'carry', face: 2.8 },
    { x: 0, y: Q + 0.09, z: 2.5, pose: 'stand', face: 0.6 },
  ],
  dock: [{ x: 1.75, y: W, z: 3.4, pose: 'hammer', face: -1.5 }, { x: -1.75, y: W, z: 6.4, pose: 'look', face: 0.2 }],
  fort: [{ x: 1.1, y: 2.55, z: 5.1, pose: 'look', face: 0.6 }, { x: 0.3, y: Q, z: 0.72, pose: 'stand', face: Math.PI }],
};

const DUST = [0, 1, 2, 3].map((look) => ({ actor: 'puff' as const, variant: 'dust' as const, params: { look } }));
/** A ring of dust round a work as a stage lands on it. */
function dust(stage: LifeStage, seed: number, s: Site, kind: GreatKind): void {
  const fx = fxOf(stage), { w, l } = FOOTPRINT[kind], n = 14;
  const cx = s.x + (s.dx * l) / 2, cz = s.z + (s.dz * l) / 2;
  const hx = s.dz !== 0 ? w / 2 : l / 2, hz = s.dz !== 0 ? l / 2 : w / 2;
  for (let i = 0; i < n; i++) {
    const r = (what: string): number => rand(seed, 'great-dust', i, what);
    const a = ((i + r('a')) / n) * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a);
    const big = 0.45 + 0.35 * r('s'), out = 0.5 + 0.5 * r('o');
    fx.play(DUST[i % DUST.length]!, 1 + 0.5 * r('t'), (t, m) => {
      const k = big * (t < 0.2 ? 0.5 + 2.5 * t : 1 - 0.85 * easeIn((t - 0.2) / 0.8));
      const f = 0.85 + (out * easeOut(t)) / 2;
      place(cx + cos * hx * f, CELL_H * 0.8 + 0.5 * easeOut(t), cz + sin * hz * f, a, k, k, k, m);
    }, { smooth: true, delay: 0.02 * i });
  }
}

interface Work {
  stage: number;
  /** When its newest stage was bought (this system's clock). */
  at: number;
  dusted: boolean;
  folk: Figure[];
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  pool: MeshPool;
  works: Map<GreatKind, Work>;
  clock: number;
  again: number;
  /** Works on the water told to the small boats, and for which shape. */
  shut: number;
  shutFor: ShapePlan | null;
  /** Not looked for again before this (no room was found, by kind). */
  wait: Map<GreatKind, number>;
}

/** Every slip of hers: a yard of pieces, or the Free game's own (a wide dock and its warehouse). */
function yardGeos(stage: LifeStage): YardGeo[] {
  const chain = raidsOf(stage).board?.chains.find((c) => c.id === 'shipyard') as ShipyardChain | undefined;
  return [...(shipsOf(stage)?.pieceYards().map((y) => y.geo) ?? []), ...(chain?.yards.filter((y) => !y.dead).map((y) => y.geo) ?? [])];
}

/** The ways in and out of her piers and slips, which nothing is built across. */
function waysOf(st: State): Way[] {
  const show = shipsOf(st.stage), shape = st.shape!;
  if (!show) return [];
  const out: Way[] = yardGeos(st.stage).map(pierOfYard);
  const q = show.quay();
  if (q) {
    const height = islandOf(shape.world, shape.facts.terrain).height, size = show.size;
    const pier = q.pier ? pierOfHead(q.shore, (x, z) => shape.kinds.get(key(x, 0, z)) === 'dock', (x, z) => (height[x + z * size] ?? 0) > 0) : null;
    out.push(pier ?? { x: q.shore.x, z: q.shore.z, dx: Math.sign((q.open % size) - (q.water % size)), dz: Math.sign(Math.floor(q.open / size) - Math.floor(q.water / size)), n: 2, w: 1 });
  }
  return out;
}

/** Looks for the place of each work that is offered and has none. */
function findSpots(st: State, e: Pick<Empire, 'realm'>, greats: readonly GreatState[]): void {
  const shape = st.shape!, show = shipsOf(st.stage), landing = landingOf(st.stage);
  let map = spots.get(st.stage);
  if (!map) spots.set(st.stage, (map = new Map()));
  let built: Set<number> | null = null;
  const size = show?.size ?? 0;
  const columns = (): Set<number> => {
    if (built) return built;
    built = new Set();
    for (const c of shape.world.blocks.keys()) built.add(keyX(c) + keyZ(c) * size);
    for (const c of shape.world.floors.keys()) if (keyY(c) === 0) built.add(keyX(c) + keyZ(c) * size);
    return built;
  };
  for (const g of greats) {
    if (g.site) {
      map.set(g.kind, g.site);
      continue;
    }
    if (!g.offered || g.waits || !show || !landing) {
      map.set(g.kind, null);
      continue;
    }
    const was = map.get(g.kind);
    if (was && !siteColumns(g.kind, was).some(([x, z]) => columns().has(x + z * size))) continue;
    if (!was && (st.wait.get(g.kind) ?? 0) > st.clock) continue;
    const height = islandOf(shape.world, shape.facts.terrain).height;
    const at = (x: number, z: number): number => (x < 2 || z < 2 || x >= size - 2 || z >= size - 2 ? -1 : (height[x + z * size] ?? -1));
    const ways = waysOf(st), home = ways[ways.length - 1];
    const post = marketAt(st.stage), yard = yardGeos(st.stage)[0];
    const near =
      g.kind === 'market' && post !== null ? { x: keyX(post) + 0.5, z: keyZ(post) + 0.5 }
      : g.kind === 'dock' && yard ? { x: yard.ox, z: yard.oz }
      : g.kind === 'fort' && home ? { x: home.x + home.dx * (home.n + 9), z: home.z + home.dz * (home.n + 9) }
      : { x: landing.fire.x + 0.5, z: landing.fire.z + 0.5 };
    const taken = new Set<string>();
    for (const k of GREATS) {
      const s = map.get(k);
      if (k !== g.kind && s) for (const [x, z] of siteColumns(k, s, 1)) taken.add(`${x},${z}`);
    }
    // Nor on any hull lying at her pier or off it, with water round her.
    const hulls = [...fleetOf(st.stage), ...(seaOf(st.stage)?.voyage ? [seaOf(st.stage)!.voyage.boat] : [])];
    const moored = floatsOf(st.stage).filter(([, f]) => f.speed < 0.05);
    const lies = (x: number, z: number): boolean => moored.some(([, f]) => Math.hypot(f.x - x - 0.5, f.z - z - 0.5) < 1.6) || hulls.some((h) => Math.hypot(h.x - x - 0.5, h.z - z - 0.5) < 3.2);
    const site = findSite(g.kind, { water: (x, z) => at(x, z) === 0, land: (x, z) => at(x, z) > 0, free: (x, z) => !columns().has(x + z * size) && show.lit(x, z) && !lies(x, z), ways }, near, taken);
    map.set(g.kind, site);
    if (!site) st.wait.set(g.kind, st.clock + 6);
    // (A save whose place was lost: it is given one, and kept.)
    else if (g.stage > 0) e.realm.siteGreat(g.kind, site);
  }
}

/** A work's own frame in the world, `up` over its place and squashed by `sy`. */
const frameOf = (s: Site, up = 0, sy = 1): Mat4 => compose(translation(s.x, up, s.z), rotationY(siteYaw(s)), scaling(1, sy, 1));

function stand(st: State, w: Work, s: Site, folk: readonly Stander[], kind: GreatKind): void {
  const yaw = siteYaw(s), c = Math.cos(yaw), n = Math.sin(yaw);
  folk.forEach((f, i) => {
    w.folk[i] ??= new Figure(st.stage, st.seed + 77 * (GREATS.indexOf(kind) + 1), i + 1);
    w.folk[i]!.draw(poseOf(f.pose, st.clock, i * 0.31), s.x + f.x * c + f.z * n, f.y, s.z - f.x * n + f.z * c, yaw + f.face);
  });
  for (let i = folk.length; i < w.folk.length; i++) w.folk[i]!.hide();
}

/** The hull her yard is building, on the dry dock's blocks till its frames are up; the slip has it for the rest. */
function hullIn(st: State, s: Site): void {
  const director = shipsOf(st.stage)?.director;
  if (!director) return;
  const on = director.ships.find((x) => x.state === 'building' && x.progress < 0.5);
  director.inDock = on?.id ?? null;
  if (!on) return;
  const d = drawingOf(on.kind), hull = d.hull as YardKind;
  const [long, beam] = hullOf(on.kind);
  const k = d.scale * Math.min(1, 5.8 / long, 1.75 / beam);
  const { step } = stageOf(hull, on.progress);
  const y = DOCK_FLOOR + 0.2 - cradleFoot(hull) * k;
  st.pool.draw(`hull-${hull}-${step}`, () => stageMesh(hull, 0, step), compose(translation(s.x + s.dx * 4.2, y, s.z + s.dz * 4.2), rotationY(siteYaw(s)), scaling(k)));
}

export default defineSystem<State>({
  id: 'lights.home.great',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, pool: new MeshPool(ctx.stage), works: new Map(), clock: 0, again: 0, shut: 0, shutFor: null, wait: new Map() }),
  sync(st, next: { shape: ShapePlan }) {
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    if (!e?.realm || !st.shape) return;
    st.clock += dt;
    const greats = e.realm.greats();
    if ((st.again -= dt) <= 0) {
      st.again = 0.5;
      findSpots(st, e as Pick<Empire, 'realm'>, greats);
      // The town's small boats go round what stands.
      const laid = greats.filter((g) => g.stage > 0 && g.site);
      if (laid.length !== st.shut || st.shape !== st.shutFor) {
        [st.shut, st.shutFor] = [laid.length, st.shape];
        for (const g of laid) shutWater(st.shape.facts, siteColumns(g.kind, g.site!).map(([x, z]) => columnIndex(x, z)));
      }
    }
    st.pool.begin();
    for (const g of greats) {
      const s = greatAt(st.stage, g.kind);
      let w = st.works.get(g.kind);
      if (!w) st.works.set(g.kind, (w = { stage: g.stage, at: -99, dusted: true, folk: [] }));
      if (g.stage > w.stage) [w.at, w.dusted] = [st.clock, false];
      w.stage = g.stage;
      if (!s) {
        for (const f of w.folk) f.hide();
        continue;
      }
      if (g.stage === 0) {
        if (!g.waits) st.pool.draw(`stakes-${g.kind}`, () => stakesMesh(FOOTPRINT[g.kind].w, FOOTPRINT[g.kind].l), frameOf(s));
        continue;
      }
      const t = (st.clock - w.at) / DROP, k = (st.clock - w.at - DROP) / SETTLE;
      // The new stage comes down over the one before it, lands, and gives a little.
      const up = t < 1 ? 1.4 * (1 - t * t) : 0, sy = t >= 1 && k < 1 ? 1 - 0.07 * Math.sin(k * Math.PI) * (1 - k) * 2 : 1;
      if (t < 1 && g.stage > 1) st.pool.draw(`${g.kind}-${g.stage - 1}`, () => greatMesh(g.kind, g.stage - 1), frameOf(s));
      st.pool.draw(`${g.kind}-${g.stage}`, () => greatMesh(g.kind, g.stage), frameOf(s, up, sy));
      if (t >= 1 && !w.dusted) {
        w.dusted = true;
        dust(st.stage, st.seed + g.stage, s, g.kind);
      }
      if (t >= 1.2) stand(st, w, s, g.stage < 4 ? BUILDERS[g.kind][g.stage - 1]! : FOLK[g.kind], g.kind);
      else for (const f of w.folk) f.hide();
      if (g.kind === 'dock' && g.stage >= 4) hullIn(st, s);
    }
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    for (const w of st.works.values()) for (const f of w.folk) f.release();
    spots.delete(st.stage);
  },
});
