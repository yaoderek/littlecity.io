// The first roof's window, lit by day (Home 05e). Owner: Home.
//
// A window's glass lights only with the evening (pattern 7 in the surface shader takes the page's glow), so
// the first roof's lamp, held lit as its people go in (occupancy.ts holdLit), was dark by day. In an empire
// this lays a warm lamp-gold pane, self-lit, just proud of the first roof's glass and under its glazing
// bars, from the moment its people are home. It grows calmly from the pane's middle over a breath, and at
// full night it gives way to the glass's own lamplight (the same gold), so the silhouettes keep the pane.
//
// Free build's windows are untouched: this is laid beside src/life/dusk/window-light.behaviour.ts, never in
// it, and does nothing outside an empire.

import { multiply } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { archPts, circlePts, rectPts, shrink, type P2 } from '@/parts/openings/lib';
import type { DressingPlan, ShapePlan, StructureId } from '@/resolve/plan';
import { ruinedStructures } from '@/resolve/ruins';
import { walksOf } from '@/resolve/walks';
import { GRADE } from '@/style/look';
import { defineSystem, type InstanceHandle, type LifeStage } from '../api';
import { glowOf } from '../dusk/glow';
import { houseGlowOf, litHeld } from '../dusk/occupancy';
import { easeInOut } from '../motion/ease';
import { empireOf } from './empire';
import { firstHouse, landfallOn } from './landfall.system';

/** The pane's outline in the window socket's frame (the sill's middle, +Z out), per look (window.part.ts). */
export function paneOf(variant: string | undefined): P2[] | null {
  // Each frame less its border, and a hair more so the gold never shows past the frame.
  const inset = 0.006;
  switch (variant ?? 'square') {
    case 'square':
      return shrink(rectPts(0.33, 0.37), 0.042 + inset);
    case 'tall':
      return shrink(rectPts(0.27, 0.46), 0.04 + inset);
    case 'shuttered':
      return shrink(rectPts(0.26, 0.37), 0.04 + inset);
    case 'arched':
      return shrink(archPts(0.3, 0.27), 0.042 + inset);
    case 'round':
      // The gable's round light: its sill is the circle's foot, and its glass stands proud of the sill.
      return circlePts(0.105 - 0.034 - inset, 0, 0.105, 16);
    default:
      return null; // the lancets, roses and shopfronts are not a home's window
  }
}

/** The pane's depth in the socket's frame: the glass is at -0.031, its bars at -0.028 (round: +0.004, +0.007). */
export function paneZ(variant: string | undefined): number {
  return variant === 'round' ? 0.0049 : -0.0301;
}
/** Seconds the lamp takes to come up in the pane. */
export const WARM_UP = 1.4;
/** The page's glow at which every pane of a lit house is lit by the glass itself (surface.ts, pattern 7). */
export const GLASS_LIT = 0.9;

/**
 * Whether the first roof's own pane is shown (pure): its people are home, and the glass is not yet lit by the
 * night on its own (`glow` the page's glow, `level` the house's light).
 */
export function paneShown(home: boolean, glow: number, level: number): boolean {
  return home && !(glow >= GLASS_LIT && level >= 1);
}

const meshes = new Map<string, MeshData>();
/** A pane's drawing, self-lit (Sea 49: a new area's windows too). */
export function paneMesh(variant: string, pts: P2[]): MeshData {
  let m = meshes.get(variant);
  if (m) return m;
  const b = new MeshBuilder({ ink: 'first-window' });
  b.setPattern(PATTERN.glow).setInk('glow').setColor(GRADE.lamp);
  b.polygon(pts.map(([x, y]) => [x, y, 0] as [number, number, number]));
  meshes.set(variant, (m = b.build()));
  return m;
}

interface Pane {
  socket: string;
  variant: string;
  /** The pane's middle in the socket's frame, the point it grows from. */
  cx: number;
  cy: number;
  h: InstanceHandle | null;
}

interface State {
  stage: LifeStage;
  next: { shape: ShapePlan; dressing: DressingPlan } | null;
  /** (Fighting 39) Houses in ruins: no window of theirs is lit. */
  broken?: ReadonlySet<StructureId>;
  house: StructureId | null;
  panes: Pane[];
  /** Its people have gone in (once home, always home). */
  home: boolean;
  /** 0 to 1: how far the lamp has come up. */
  up: number;
}

const states = new WeakMap<LifeStage, State>();
const local = new Array<number>(16).fill(0);

/** The first roof's lamp as drawn (tests, the ready scenes): its house, panes shown, how far up. */
export function firstWindowOn(stage: LifeStage): { house: StructureId | null; panes: number; up: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { house: st.house, panes: st.panes.filter((p) => p.h).length, up: st.up };
}

function clear(st: State): void {
  for (const p of st.panes) p.h?.release();
  st.panes = [];
}

export default defineSystem<State>({
  id: 'lights.firstwindow',
  order: 39,
  create(ctx) {
    const st: State = { stage: ctx.stage, next: null, house: null, panes: [], home: false, up: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.broken = ruinedStructures(next.shape);
    if (next.dressing) st.next = { shape: next.shape, dressing: next.dressing };
  },
  update(st, dt, signals, ctx) {
    if (!empireOf(ctx.stage)) {
      if (st.panes.length) clear(st);
      return;
    }
    const lf = landfallOn(ctx.stage);
    // The town changed (or the beach was only just laid): find the first roof and its windows again.
    if (st.next && lf?.beach) {
      const { shape, dressing } = st.next;
      st.next = null;
      const house = firstHouse(shape, walksOf(dressing), lf.beach.fire)?.id ?? null;
      if (house !== st.house) {
        st.home = false;
        st.up = 0;
      }
      clear(st);
      st.house = house;
      if (house !== null) {
        for (const f of shape.featuresByStructure.get(house) ?? []) {
          if (f.type !== 'window') continue;
          const pts = paneOf(f.variant);
          if (!pts) continue;
          let y0 = Infinity, y1 = -Infinity;
          for (const [, y] of pts) {
            y0 = Math.min(y0, y);
            y1 = Math.max(y1, y);
          }
          st.panes.push({ socket: `${f.id}/window`, variant: f.variant ?? 'square', cx: 0, cy: (y0 + y1) / 2, h: null });
        }
      }
    }
    if (st.house === null) return;
    if (st.broken?.has(st.house)) return void st.panes.forEach((p) => p.h?.setVisible(false));
    const now = signals.time.seconds;
    if (!st.home && (litHeld(ctx.stage, st.house, now) || lf?.done)) st.home = true;
    const show = paneShown(st.home, glowOf(signals.time), houseGlowOf(ctx.stage, st.house));
    // Coming up, calmly; once the night's glass has it, the pane is let go at once (the same gold under it).
    st.up = show ? Math.min(1, st.up + dt / WARM_UP) : 0;
    const k = easeInOut(st.up);
    for (const p of st.panes) {
      const frame = show && k > 0.001 ? ctx.stage.socket(p.socket) : null;
      if (!frame) {
        p.h?.setVisible(false);
        continue;
      }
      // The socket's frame · T(middle) · S(k) · T(-middle), at the pane's depth.
      local.fill(0);
      local[0] = k;
      local[5] = k;
      local[10] = 1;
      local[12] = p.cx * (1 - k);
      local[13] = p.cy * (1 - k);
      local[14] = paneZ(p.variant);
      local[15] = 1;
      const m = multiply(frame, local);
      if (!p.h) p.h = ctx.stage.spawnMesh(paneMesh(p.variant, paneOf(p.variant)!), m);
      else p.h.setMatrix(m);
      p.h.setParams(1, 0, 0, 2);
      p.h.setVisible(true);
    }
  },
  dispose(st) {
    clear(st);
    states.delete(st.stage);
  },
});
