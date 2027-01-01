// The great works on her harbour's water (Home 18, part 2; Home 30: pieces she sets down). One set down goes up before her
// eyes: its four stages come down one on another, each with a drop, a squash and a ring of dust, two builders hammering at it,
// and then it is the town's own drawing (src/gen/{greatmarket,drydock,seafort}). Standing, the market has its shoppers, the
// fort its lookout, and the dry dock holds the frames of the hull her yard is building (then the slip has her). While one is
// in her hand, two good places near her landing are roped off with stakes. Owner: Home.

import { CELL_H, columnIndex, SEA_Y, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { compose, rotationY, scaling, translation, type Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { GREAT_KINDS, onWater, WATER_SIZE, wholeCells, type GreatKind, type WaterKind } from '@/core/whole';
import type { Empire } from '@/empire/lights-api';
import { goodSites, siteOf, siteYaw, type Site } from '@/empire/lights/home/great-sites';
import { hullOf } from '@/empire/voyage/sailing';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { easeIn, easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { cradleFoot, stageMesh, type YardKind } from '@/parts/actors/ships/build-stages';
import { DOCK_FLOOR, DOCK_GATES, DOCK_MOUTH, DOCK_WALL, dockWaterMesh, gateMesh, greatMesh, stakesMesh } from '@/parts/lights/great-works';
import { poseOf, type PoseName } from '@/parts/people/pose';
import { shutWater } from '@/rules/life/waterway';
import type { ShapePlan } from '@/resolve/plan';
import { cellsOfKind } from '@/world/standing';
import { empireOf, landingOf } from '../../empire';
import { Figure } from '../../pieces/figure';
import { ShipBody } from '@/life/ships/body';
import { DOCK_KEY } from '@/empire/lights/home/realm';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { drawingOf, lookOf } from '../../ships/director';
import { shipsOf } from '../../ships/show';
import { stageOf } from '../../ships/yard.system';
import { MeshPool } from '../../view';
import { harboursideOf, waysOf, yardGeos } from './harbourside';

/** One that stands: its first square, and its place. */
/** (Home 46) The interface's way to open a work's card, for a prepared scene. */
const cards = new WeakMap<LifeStage, (first: CellKey) => boolean>();
export const setGreatCard = (stage: LifeStage, open: (first: CellKey) => boolean): void => void cards.set(stage, open);
export const openGreatCard = (stage: LifeStage, first: CellKey): boolean => cards.get(stage)?.(first) ?? false;

export interface GreatWork {
  kind: GreatKind;
  first: CellKey;
  site: Site;
  /** All of its stages are up. */
  done: boolean;
}
const KINDS = GREAT_KINDS;
const standing = new WeakMap<LifeStage, readonly GreatWork[]>();
/** The great works that stand now (the interface's cards: src/ui/lights/works/great-ui.ts). */
export const greatWorks = (stage: LifeStage): readonly GreatWork[] => standing.get(stage) ?? [];
/** The piece in her hand, for the good places. */
const hands = new WeakMap<LifeStage, WaterKind>();
export const greatInHand = (stage: LifeStage, item: string | null): void => void (item !== null && onWater(item) ? hands.set(stage, item) : hands.delete(stage));

/** Seconds from one stage to the next, of its drop into place, and to settle. */
const EACH = 0.95;
const DROP = 0.4;
const SETTLE = 0.45;
/** Until the town has drawn it, its last stage is ours. */
const RISE = EACH * 3 + DROP + SETTLE;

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
  greatmarket: [
    [{ x: -1.6, y: Q, z: 1.35, pose: 'hammer', face: Math.PI }, { x: 1.9, y: Q, z: 3.6, pose: 'hammer', face: 0.4 }],
    [{ x: -0.1, y: Q, z: 2.6, pose: 'hammer', face: 1.2 }, { x: 2.1, y: Q, z: 4.72, pose: 'look', face: Math.PI }],
    [{ x: -1.4, y: Q, z: 4.85, pose: 'hammer', face: Math.PI }, { x: 0.8, y: Q, z: 4.75, pose: 'look', face: Math.PI }],
  ],
  drydock: [
    [{ x: 1.9, y: W, z: 4.8, pose: 'hammer', face: -1.4 }, { x: -1.8, y: W, z: 6.2, pose: 'look', face: 1.2 }],
    [{ x: 0.5, y: DOCK_FLOOR, z: 4.2, pose: 'hammer', face: -1 }, { x: -1.8, y: W, z: 5.9, pose: 'hammer', face: 1.5 }],
    [{ x: -0.6, y: DOCK_FLOOR, z: 3.4, pose: 'hammer', face: 1.4 }, { x: 1.85, y: W, z: 4.6, pose: 'hammer', face: -1.3 }],
  ],
  seafort: [
    [{ x: 0.9, y: Q, z: 4.8, pose: 'hammer', face: 0.6 }, { x: -1.2, y: Q, z: 2.7, pose: 'hammer', face: 2.4 }],
    [{ x: 0.7, y: Q, z: 4.4, pose: 'hammer', face: 1.2 }, { x: 0.3, y: Q, z: 0.75, pose: 'look', face: 0 }],
    [{ x: 1.6, y: 2.55, z: 3.9, pose: 'hammer', face: -1.2 }, { x: 0.3, y: Q, z: 0.75, pose: 'look', face: 0 }],
  ],
};
const FOLK: Readonly<Record<GreatKind, readonly Stander[]>> = {
  greatmarket: [
    // (Home 46) The port's: two by the unpacked goods in the aisle, one carrying, the harbour master at the office's door.
    { x: 0.05, y: Q, z: 1.35, pose: 'chat', face: 0.2 },
    { x: 0.12, y: Q, z: 1.78, pose: 'chat', face: 3.3 },
    { x: 0, y: Q, z: 3, pose: 'carry', face: 2.8 },
    { x: -2.9, y: Q, z: 2.35, pose: 'look', face: 0.2 },
  ],
  drydock: [{ x: 1.75, y: W, z: 3.4, pose: 'hammer', face: -1.5 }, { x: -1.75, y: W, z: 6.4, pose: 'look', face: 0.2 }],
  seafort: [{ x: 1.1, y: 2.55, z: 5.1, pose: 'look', face: 0.6 }, { x: 0.3, y: Q, z: 0.72, pose: 'stand', face: Math.PI }],
};

const DUST = [0, 1, 2, 3].map((look) => ({ actor: 'puff' as const, variant: 'dust' as const, params: { look } }));
/** A ring of dust round a work as a stage lands on it. */
function dust(stage: LifeStage, seed: number, s: Site, kind: WaterKind): void {
  const fx = fxOf(stage), { w, l } = WATER_SIZE[kind], n = 14;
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

interface Work extends GreatWork {
  seq: number;
  /** When it was set down (this system's clock); long ago for what stood already. */
  at: number;
  dusted: number;
  folk: Figure[];
  lift: InstanceHandle | null;
  /** (Home 46) The container ship built in this dock: on its blocks (`out` null), or floating out of it. */
  /** Seconds till its gates are shut again behind her. */
  shut?: number;
  hull: { ship: number; out: { t: number; body: ShipBody } | null } | null;
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  /** Another town than the last look at what stands. */
  fresh: boolean;
  pool: MeshPool;
  works: Map<CellKey, Work> | null;
  list: Work[];
  clock: number;
  /** The good places for the piece in hand, and what they were looked for. */
  good: Site[];
  goodFor: string;
  goodShape: ShapePlan | null;
}

/** A work's own frame in the world, `up` over its place and squashed by `sy`. */
const frameOf = (s: Site, up = 0, sy = 1): Mat4 => compose(translation(s.x, up, s.z), rotationY(siteYaw(s)), scaling(1, sy, 1));

function stand(st: State, w: Work, folk: readonly Stander[]): void {
  const s = w.site, yaw = siteYaw(s), c = Math.cos(yaw), n = Math.sin(yaw);
  folk.forEach((f, i) => {
    w.folk[i] ??= new Figure(st.stage, st.seed + 77 * (KINDS.indexOf(w.kind) + 1) + w.first, i + 1);
    w.folk[i]!.draw(poseOf(f.pose, st.clock, i * 0.31), s.x + f.x * c + f.z * n, f.y, s.z - f.x * n + f.z * c, yaw + f.face);
  });
  for (let i = folk.length; i < w.folk.length; i++) w.folk[i]!.hide();
}
const gone = (w: Work): void => {
  w.hull?.out?.body.release();
  w.lift?.release();
  for (const f of w.folk) f.release();
};

/** What stands now: those that were not there before go up from the water. */
function look(st: State): void {
  const shape = st.shape!, was = st.works, now = new Map<CellKey, Work>();
  for (const kind of KINDS)
    for (const c of cellsOfKind(shape.world, kind)) {
      const b = shape.world.blocks.get(c)!;
      if (b.color !== 0) continue;
      const cells = wholeCells(kind, c, b.rot as Dir4);
      if (!cells?.every((q) => shape.world.blocks.get(q)?.kind === kind && !shape.world.blocks.get(q)!.ruin)) continue;
      const old = was?.get(c), site = siteOf(kind, c, b.rot as Dir4);
      // (Home 40) Turned: the very same blocks. It stands, and does not go up again.
      const stood = was === null || [...was.values()].some((x) => x.seq === b.seq);
      const same = old?.kind === kind && old.site.dx === site.dx && old.site.dz === site.dz;
      now.set(c, same ? old : { kind, first: c, seq: b.seq, site, done: stood, at: stood ? -99 : st.clock, dusted: stood ? 4 : 0, folk: [], lift: null, hull: null });
      // The town's small boats go round it.
      shutWater(shape.facts, cells.map((q) => columnIndex(keyX(q), keyZ(q))));
    }
  for (const [c, w] of was ?? []) if (now.get(c) !== w) gone(w);
  st.works = now;
  st.list = [...now.values()];
  standing.set(st.stage, st.list);
}

/** The hull her yard is building, on the dry dock's blocks till its frames are up; the slip has it for the rest. */
function hullIn(st: State, s: Site, nth: number): void {
  const on = shipsOf(st.stage)?.director?.ships.filter((x) => x.state === 'building' && x.progress < 0.5)[nth];
  if (!on) return;
  if (nth === 0) shipsOf(st.stage)!.director!.inDock = on.id;
  const d = drawingOf(on.kind), hull = d.hull as YardKind;
  const [long, beam] = hullOf(on.kind);
  const k = d.scale * Math.min(1, 5.8 / long, 1.75 / beam);
  const { step } = stageOf(hull, on.progress);
  const y = DOCK_FLOOR + 0.2 - cradleFoot(hull) * k;
  st.pool.draw(`hull-${hull}-${step}`, () => stageMesh(hull, 0, step), compose(translation(s.x + s.dx * 4.2, y, s.z + s.dz * 4.2), rotationY(siteYaw(s)), scaling(k)));
}

/** (Home 46) A ship built in the dock: how much smaller she is in it than afloat, where her middle is, and how long she takes to go out. */
const HERS = { scale: 0.64, at: 4.25, rest: 15.5, gates: 1.6, out: 7.5, shut: 2.2 } as const;
/**
 * (Home 46) The dry dock's own ship: she grows on the blocks (the shipyard's own stages), then the water is let in, the gates swing,
 * and she floats out to the open water, where the fleet has her. The gates are drawn here always, for they move.
 */
function ownHull(st: State, w: Work, dt: number): boolean {
  const s = w.site, director = shipsOf(st.stage)?.director, yard = DOCK_KEY + w.first;
  let open = 0;
  const on = director?.ships.find((x) => x.yard === yard && x.state === 'building');
  if (director) {
    director.docks.add(yard);
    if (on) w.hull = { ship: on.id, out: null };
    else if (w.hull && !w.hull.out) {
      if (director.sliding.has(w.hull.ship)) w.hull.out = { t: 0, body: new ShipBody(st.stage, 'freighter', lookOf(w.hull.ship), frameOf(s), 0, { style: EMPIRE_STYLE.hers }) };
      else w.hull = null;
    }
  }
  const h = w.hull, yaw = siteYaw(s);
  if (on) {
    const { step } = stageOf('freighter', on.progress), k = HERS.scale;
    st.pool.draw(`own-${on.id}-${step}`, () => stageMesh('freighter', lookOf(on.id), step), compose(translation(s.x + s.dx * HERS.at, DOCK_FLOOR + 0.2 - cradleFoot('freighter') * k, s.z + s.dz * HERS.at), rotationY(yaw), scaling(k)));
  } else if (h?.out) {
    const o = h.out;
    o.t += dt;
    const g = Math.min(1, o.t / HERS.gates), u = Math.max(0, Math.min(1, (o.t - HERS.gates) / HERS.out)), go = u * u * (3 - 2 * u);
    open = easeInOut(g);
    // (She is her full size by the time her stern is past the gates.)
    const d = HERS.at + (HERS.rest - HERS.at) * go, k = HERS.scale + (1 - HERS.scale) * easeInOut(Math.min(1, go * 1.15));
    const inside = DOCK_FLOOR + 0.08 + 0.12 * open, y = inside + (SEA_Y - inside) * Math.min(1, go * 2.2);
    const m = compose(translation(s.x + s.dx * d, y, s.z + s.dz * d), rotationY(yaw), scaling(k));
    o.body.pose(m, yaw, k);
    if (u < 0.75) st.pool.draw('dock-water', dockWaterMesh, frameOf(s, DOCK_FLOOR + 0.03 + 0.12 * open));
    if (u >= 1) {
      const x = s.x + s.dx * d, z = s.z + s.dz * d;
      director!.hooks.afloat({ ship: h.ship, yard: w.first, x, z, yaw, body: o.body, m });
      w.hull = null;
      w.shut = HERS.shut;
    }
  } else if (w.shut) {
    w.shut = Math.max(0, w.shut - dt);
    open = easeInOut(w.shut / HERS.shut);
  }
  for (const side of [1, -1] as const) st.pool.draw(`dock-gate${side}`, () => gateMesh(side), compose(frameOf(s), translation(side * DOCK_MOUTH, 0, DOCK_GATES), rotationY(side * (-0.2 + 1.7 * open))));
  return !!on || !!w.hull;
}

/** The best places for the piece in hand: by her market post, her yard, off her pier; else her landing. */
function goodPlaces(st: State, kind: WaterKind): readonly Site[] {
  if (st.goodFor === kind && st.goodShape === st.shape) return st.good;
  [st.goodFor, st.goodShape, st.good] = [kind, st.shape, []];
  const shape = st.shape!, h = harboursideOf(st.stage, shape), landing = landingOf(st.stage);
  if (!h || !landing) return st.good;
  const ways = waysOf(st.stage, shape), home = ways[ways.length - 1], yard = yardGeos(st.stage)[0], post = cellsOfKind(shape.world, 'marketpost')[0];
  const near =
    kind === 'greatmarket' && post !== undefined ? { x: keyX(post) + 0.5, z: keyZ(post) + 0.5 }
    : kind === 'drydock' && yard ? { x: yard.ox, z: yard.oz }
    : kind === 'seafort' && home ? { x: home.x + home.dx * (home.n + 9), z: home.z + home.dz * (home.n + 9) }
    : kind === 'fishmarket' && home ? { x: home.x + home.dx * 2, z: home.z + home.dz * 2 }
    : { x: landing.fire.x + 0.5, z: landing.fire.z + 0.5 };
  return (st.good = goodSites(kind, h, near, kind === 'greatmarket' ? 4 : 2));
}

export default defineSystem<State>({
  id: 'lights.home.great',
  create: (ctx) => ({ stage: ctx.stage, seed: ctx.seed, shape: null, fresh: false, pool: new MeshPool(ctx.stage), works: null, list: [], clock: 0, good: [], goodFor: '', goodShape: null }),
  sync(st, next: { shape: ShapePlan }) {
    st.fresh ||= st.shape?.world !== next.shape.world;
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as (Partial<Empire> & object) | null;
    if (!e?.realm || !st.shape) return;
    st.clock += dt;
    if (st.fresh) {
      st.fresh = false;
      look(st);
    }
    const hand = hands.get(st.stage);
    if (!hand && st.goodFor !== '') st.goodFor = '';
    st.pool.begin();
    if (hand) for (const s of goodPlaces(st, hand)) st.pool.draw(`stakes-${hand}`, () => stakesMesh(WATER_SIZE[hand].w, WATER_SIZE[hand].l), frameOf(s));
    const director = shipsOf(st.stage)?.director;
    if (director && st.list.length) director.inDock = null;
    director?.docks.clear();
    let docks = 0;
    for (const w of st.list) {
      const s = w.site, age = st.clock - w.at;
      if (!w.done) {
        // The town's own drawing waits, unseen, till ours has gone up in its place.
        if (!w.lift) {
          const id = st.shape.structureAt.get(w.first);
          w.lift = id === undefined ? null : st.stage.liftStructure(id);
          w.lift?.setVisible(false);
        }
        const n = Math.min(4, 1 + Math.floor(age / EACH)), t = (age - (n - 1) * EACH) / DROP, k = (age - (n - 1) * EACH - DROP) / SETTLE;
        const up = t < 1 ? 1.4 * (1 - t * t) : 0, sy = t >= 1 && k < 1 ? 1 - 0.07 * Math.sin(k * Math.PI) * (1 - k) * 2 : 1;
        if (age >= RISE) {
          w.done = true;
          w.lift?.release();
          w.lift = null;
        } else {
          if (t < 1 && n > 1) st.pool.draw(`${w.kind}-${n - 1}`, () => greatMesh(w.kind, n - 1), frameOf(s));
          st.pool.draw(`${w.kind}-${n}`, () => greatMesh(w.kind, n), frameOf(s, up, sy));
          if (t >= 1 && w.dusted < n) {
            w.dusted = n;
            dust(st.stage, st.seed + n, s, w.kind);
          }
        }
        // (The builders of the stage that stands; none under one coming down on them.)
        if (n > 1 || t >= 1.2) stand(st, w, BUILDERS[w.kind][Math.min(3, t >= 1 ? n : n - 1) - 1]!);
        continue;
      }
      stand(st, w, FOLK[w.kind]);
      // (Its own ship first; else the frames of one a yard is building.)
      if (w.kind === 'drydock' && !ownHull(st, w, dt)) hullIn(st, s, docks++);
    }
    st.pool.end();
  },
  dispose(st) {
    st.pool.release();
    for (const w of st.list) gone(w);
    standing.delete(st.stage);
    hands.delete(st.stage);
  },
});
