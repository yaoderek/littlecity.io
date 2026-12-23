// A sea stack's far draw, and the line under its arch (World card K2). Owner: World.
//
// A landmark: from the helm, a stack standing in the mist is seen from a long way off as one flat shape over the
// cloud, as the wonders stand over it (World 02) and as Sea's far towers are drawn (../../sea/horizon.ts): the two
// pillars and the arch between them in a warm sandstone wash and a soft pencil line, its foot lost in the cloud.
// It is drawn through the helm's eye from the stack's own heights, so it sits exactly where the stack is and is
// the size the eye would see it; it thins away at the end of its sight, and as she comes up to it (the real rock
// shows), and wherever the water round it is no longer mist. One canvas, one path a stack, a handful a frame: cheap.
//
// Her boat passing under an arch: the stack's line, once a visit (said again only after she has sailed off).
// Nothing here is saved or read by the rules.

import { CELL_H } from '@/core/grid';
import places from '@/empire/lights/places/places.rules';
import { contentOf } from '@/empire/lights/shared/content';
import { t } from '@/i18n';
import { defineSystem, type LifeStage } from '@/life/api';
import type { EyePose } from '@/render/api';
import type { WorldPlace } from '@/world/big/places';
import { Drawn, STEP } from '../../drawn';
import { empireOf } from '../../empire';
import { findsOf } from '../../finds/finds';
import { placeName } from '../../sea/acts/place.act';
import { eyeToScreen } from '../../sea/eye';
import { seaOf } from '../../sea/show';
import { passLine } from '../../tag/passing';
import { appView } from '../../view';
import { seaLayer } from '@/life/page';

/** Columns: how far off it is seen (thinning over the last `fade`), and the near span over which it gives way to the rock. */
export const STACK_SIGHT = { reach: 240, fade: 40, nearFrom: 30, nearTo: 46 } as const;
/** The cloud's top, where the shape's foot is lost (as Sea's far towers: ../../lighthouses/far.show.ts CLOUD_TOP). */
const CLOUD_TOP = 1.1;
/** The wash and the pencil (Sea's lit tower's tones: warm, never grey). */
const WASH = '150, 112, 96', LEAD = '104, 72, 62';
/** Within this many columns of the passage's middle, along it, she is under the arch. */
const UNDER = 2.5;
/** Seconds between two reads of the stacks. */
const READ = 0.5;

const L = (lv: number): number => lv * CELL_H;
/**
 * The arch's elevation as (s, y): s columns along the line through both stacks from the passage's middle, y world
 * height; the outline round the two stacks and over the arch, then back under it (./stack.place.ts's heights).
 */
const ARCH: readonly (readonly [number, number])[] = [
  [-12, -1], [-12, L(9)], [-11, L(10)], [-4.5, L(10)], [-4.5, L(16)], [4.5, L(16)], [4.5, L(10)], [11, L(10)],
  [12, L(9)], [12, -1],
  [3.5, -1], [3.5, L(12)], [2.5, L(13)], [1.5, L(14)], [0, L(15)], [-1.5, L(14)], [-2.5, L(13)], [-3.5, L(12)], [-3.5, -1],
];
/** One stack, and its stump. */
const LONE: readonly (readonly [number, number])[] = [
  [-6, -1], [-6, L(9)], [-5, L(10)], [5, L(10)], [6, L(9)], [6, L(6)], [8, L(6)], [8, -1],
];

interface Shown {
  p: WorldPlace;
  /** The passage's middle, and the unit along the line through the stacks (the arch's span). */
  mid: { x: number; z: number };
  u: { x: number; z: number };
  /** Along the passage (unit), for the line under it. */
  v: { x: number; z: number };
  outline: readonly (readonly [number, number])[];
  /** How strongly it shows now (eased), and whether its line was said this visit. */
  a: number;
  said: boolean;
}

interface State {
  stage: LifeStage;
  stacks: Shown[] | null;
  readIn: number;
  canvas: HTMLCanvasElement | null;
  /** (Platform 33) What lies on the canvas, and from what it was drawn (../../drawn.ts): drawn again only when a stack moved on the picture. */
  held: Drawn;
  drew: boolean;
}

/** A stack's far shape on the picture: its outline, and its foot's and head's heights (CSS pixels). */
interface Shape {
  a: number;
  pts: readonly (readonly [number, number])[];
  foot: number;
  head: number;
  /** Its box: left, top, right, bottom, with its line. */
  box: readonly [number, number, number, number];
}

const live = new Set<State>();

/** For tests and pictures: each stack's far shape as last drawn (how strongly, 0 to 1). */
export function stackDebug(): { id: string; a: number }[] {
  for (const st of live) return (st.stacks ?? []).map((s) => ({ id: s.p.id, a: s.a }));
  return [];
}

function shownOf(p: WorldPlace): Shown {
  const pier = p.marks.find((m) => m.kind === 'pier');
  const find = p.marks.find((m) => m.kind === 'find');
  const mid = find ? { x: find.x + 0.5, z: find.z + 0.5 } : { x: p.x + 0.5, z: p.z + 0.5 };
  let vx = pier ? pier.x + 0.5 - mid.x : 0, vz = pier ? pier.z + 0.5 - mid.z : 1;
  const n = Math.hypot(vx, vz) || 1;
  vx /= n;
  vz /= n;
  return { p, mid, u: { x: -vz, z: vx }, v: { x: vx, z: vz }, outline: find ? ARCH : LONE, a: 0, said: false };
}

function read(st: State): void {
  const empire = empireOf(st.stage);
  const api = empire ? contentOf(empire, places) : null;
  if (!api) return;
  const all = api.all().filter((p) => p.kind === 'stack');
  if (st.stacks && st.stacks.length === all.length) return;
  st.stacks = all.map(shownOf);
}

function canvasOf(st: State): HTMLCanvasElement | null {
  if (st.canvas?.isConnected) return st.canvas;
  const layer = seaLayer();
  if (!layer) return null;
  const c = document.createElement('canvas');
  c.className = 'lc-sea-horizon';
  c.dataset.ui = 'stack-far';
  layer.prepend(c);
  st.canvas = c;
  st.held.forget();
  return c;
}

const activeJob = (): unknown => (globalThis as { __lc?: { jobs?: { frame?: { active?: unknown } } } }).__lc?.jobs?.frame?.active ?? null;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** How strongly a stack `d` columns off shows, before the mist is asked. */
export function stackShows(d: number): number {
  const far = clamp01((STACK_SIGHT.reach - d) / STACK_SIGHT.fade);
  const near = clamp01((d - STACK_SIGHT.nearFrom) / (STACK_SIGHT.nearTo - STACK_SIGHT.nearFrom));
  return far * near;
}

function shapeOf(s: Shown, project: (p: readonly [number, number, number]) => [number, number] | null): Shape | null {
  const pts: [number, number][] = [];
  for (const [k, y] of s.outline) {
    const q = project([s.mid.x + s.u.x * k, Math.max(CLOUD_TOP - 0.6, y), s.mid.z + s.u.z * k]);
    if (!q) return null;
    pts.push(q);
  }
  const foot = project([s.mid.x, CLOUD_TOP, s.mid.z]);
  const head = project([s.mid.x, L(16), s.mid.z]);
  if (!foot || !head) return null;
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  return { a: s.a, pts, foot: foot[1], head: head[1], box: [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1] };
}

function draw(g: CanvasRenderingContext2D, { a, pts, foot, head }: Shape): void {
  const path = (): void => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  };
  const body = g.createLinearGradient(0, head, 0, foot);
  body.addColorStop(0, `rgba(${WASH}, ${0.82 * a})`);
  body.addColorStop(0.7, `rgba(${WASH}, ${0.66 * a})`);
  body.addColorStop(1, `rgba(${WASH}, 0)`);
  path();
  g.fillStyle = body;
  g.fill('evenodd');
  const line = g.createLinearGradient(0, head, 0, foot);
  line.addColorStop(0, `rgba(${LEAD}, ${0.9 * a})`);
  line.addColorStop(0.8, `rgba(${LEAD}, ${0.55 * a})`);
  line.addColorStop(1, `rgba(${LEAD}, 0)`);
  g.strokeStyle = line;
  g.lineJoin = 'round';
  g.lineWidth = 1.2;
  path();
  g.stroke();
}

export default defineSystem<State>({
  id: 'lights.place-stack',
  create: (ctx) => {
    const st: State = { stage: ctx.stage, stacks: null, readIn: 0, canvas: null, held: new Drawn(), drew: false };
    live.add(st);
    return st;
  },
  update(st, dt) {
    if ((st.readIn -= dt) <= 0) {
      st.readIn = READ;
      read(st);
    }
    const sea = seaOf(st.stage);
    const view = appView();
    if (!st.stacks?.length || !sea || !view?.canvas || typeof document === 'undefined') return;
    const boat = sea.voyage.boat;
    const eye = (view.getEyeCamera?.() ?? null) as EyePose | null;
    const helm = !!eye && activeJob() === 'helm';
    const finds = findsOf(st.stage);
    let any = false;
    for (const s of st.stacks) {
      const dx = boat.x - s.mid.x, dz = boat.z - s.mid.z;
      const d = Math.hypot(dx, dz);
      // Under the arch: within the passage, the line once a visit.
      if (s.outline === ARCH && Math.abs(dx * s.v.x + dz * s.v.z) <= UNDER && Math.abs(dx * s.u.x + dz * s.u.z) <= 3.5) {
        if (!s.said) passLine(st.stage, { key: `stack:${s.p.id}`, text: t('stack.under', { name: placeName(s.p) }).replace(/^./, (c) => c.toLocaleUpperCase()), life: 6 });
        s.said = true;
      } else if (d > 40) s.said = false;
      const misted = !finds || finds.mist(Math.floor(s.mid.x), Math.floor(s.mid.z)) < 2;
      const want = helm && misted ? stackShows(d) : 0;
      s.a += (want - s.a) * Math.min(1, dt * 2);
      if (s.a > 0.01) any = true;
    }
    if (!any && !st.drew) return;
    const c = canvasOf(st);
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const project = (p: readonly [number, number, number]): [number, number] | null => (eye ? eyeToScreen(eye, p, w, h) : null);
    const shapes: Shape[] = [];
    st.held.begin().of(c.width).of(c.height);
    for (const s of st.stacks) {
      const shape = s.a > 0.01 ? shapeOf(s, project) : null;
      if (!shape || shape.box[0] > w || shape.box[1] > h || shape.box[2] < 0 || shape.box[3] < 0) continue;
      shapes.push(shape);
      st.held.of(shape.a, 1 / 256).of(shape.foot, STEP).of(shape.head, STEP);
      for (const [x, y] of shape.pts) st.held.of(x, STEP).of(y, STEP);
    }
    st.drew = shapes.length > 0;
    if (st.held.same()) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.held.wipe(g);
    for (const shape of shapes) {
      draw(g, shape);
      st.held.covers(...shape.box);
    }
  },
  dispose(st) {
    st.canvas?.remove();
    st.canvas = null;
    live.delete(st);
  },
});
