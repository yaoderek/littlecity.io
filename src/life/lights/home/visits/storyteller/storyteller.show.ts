// The storyteller, as he is seen (rules: storyteller.rules.ts). When the deck brings him at dusk he comes along
// the shore, a lantern on a staff in his hand: over the sand at the water's edge (never over a pier, a hull's
// end or the wreck), slowly, a dozen columns or so in the default view, to a seat at the fire circle's edge on
// its far side, facing the fire and the eye. A paper tag over him says he is coming, then that he has a tale.
// There he sits the night with the town (`visitorsOf(stage).come('storyteller', 'fire')`). One tap and he tells
// of the almanac's next-offered building not yet found: its name on his tag, its drawing ribboned in the
// almanac and its plot pencilled on the ground (../../../shore/pencil.system.ts `pencilEntry`). At dawn he gets
// up and walks off up the shore the other way. On a load while he is here, he is simply sitting there. Nothing
// here is saved.

import type { Mat4Like } from '@/core/mat4';
import { CELL_H, columnIndex, inColumnBounds, key, SIZE_X } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { landfallOn } from '@/life/lights/landfall.system';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
import { pencilEntry } from '@/life/lights/shore/pencil.system';
import { addTapTargets, hitSphere, type TapTarget } from '@/life/lights/taps';
import { appView } from '@/life/lights/view';
import { Walker, type Pt } from '@/life/lights/walker';
import { syncPaths } from '@/life/lights/work/paths';
import { place } from '@/life/motion/pose';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import { CIRCLE } from '../../moments/fire-circle/fire-circle.rules';
import { seenFromView } from '../tide/tide.sand';
import { visitorsOf } from '../visits.system';
import lines from './storyteller.lines';
import storyteller from './storyteller.rules';

/** His pace (columns a second): an old man's, with a staff. His walk in is this many columns or so along the shore. */
const PACE = 0.5;
const ALONG = { min: 8, best: 12, max: 16 } as const;
/** Clear of a pier's column, a hull's end (past half its length), the wreck's middle (columns). */
const CLEAR = { pier: 2.6, hull: 1.6, wreck: 3.4 } as const;
/** Seconds his tag says what he told of, once told. */
const TOLD = 8;
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** (08c2) A building's name as the player reads it, handed in from the interface (src/ui/lights/names.ts), so life never reads src/ui. Null: his tag says only that he told. */
let nameOf: ((entry: string) => string) | null = null;
/** The interface hands in how buildings are named; his tag then names the one he told of. */
export function nameToldWith(fn: ((entry: string) => string) | null): void {
  nameOf = fn;
}
/** His tag once he has told of `entry`: its name when it is known, else the plain line. */
export function toldLine(entry: string): string {
  const name = nameOf?.(entry);
  return name ? lines.line('storyteller.toldOf', { name }) : lines.line('storyteller.told');
}

/** His staff with the lantern hung from its crook (the lantern lit). */
export function staffMesh(): MeshData {
  return cached('storyteller-staff', () => {
    const b = new MeshBuilder({ ink: 'storyteller-staff' });
    b.with({ color: '#8a6a48', pattern: PATTERN.bark, ink: 'staff' }, () => {
      tube(b, [[0, 0, 0], [0, 0.45, 0], [0.01, 0.78, 0], [0.07, 0.84, 0], [0.12, 0.8, 0]], [0.022, 0.02, 0.018, 0.016, 0.014], { seg: 6, capStart: true, capEnd: true });
    });
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'lantern' }, () => {
      b.box([0.08, 0.62, -0.045], [0.16, 0.76, 0.045]);
      b.box([0.115, 0.76, -0.01], [0.125, 0.8, 0.01]);
    });
    b.with({ color: '#ffd27a', pattern: PATTERN.none, ink: 'glass' }, () => b.box([0.075, 0.645, -0.05], [0.165, 0.735, 0.05]));
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  w: Walker | null;
  staff: InstanceHandle | null;
  /** coming: along the shore to his seat; sitting: at the fire; going: off up the shore at dawn. */
  phase: 'coming' | 'sitting' | 'going' | null;
  /** His way in (to his seat) and out. */
  inWay: Pt[];
  outWay: Pt[];
  seat: Pt | null;
  /** Seconds since he was first seen coming; since he told (null: not yet this visit). */
  t: number;
  toldAt: number | null;
  told: string | null;
  tag: HTMLElement | null;
  untap: () => void;
}

const states = new WeakMap<LifeStage, State>();

/** What the storyteller's drawing is doing now (tests, the pictures). */
export function storytellerOn(stage: LifeStage): { phase: State['phase']; at: { x: number; y: number; z: number } | null; seat: Pt | null; inWay: readonly Pt[]; t: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  return { phase: st.phase, at: st.w?.shown ? { x: st.w.x, y: st.w.y, z: st.w.z } : null, seat: st.seat, inWay: st.inWay, t: st.t };
}

const heightAt = (shape: ShapePlan, x: number, z: number): number => (inColumnBounds(x, z) ? (shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);
function built(shape: ShapePlan, x: number, z: number): boolean {
  for (let y = 14; y >= 0; y--) if (shape.kinds.has(key(x, y, z))) return true;
  return false;
}

/**
 * His seat by this fire and his ways in and out along the shore (null: no land by it). The seat: at the circle's
 * outer edge, on its far side from the eye where the land lets it (so he faces the fire and the view). The ways:
 * over land columns, along the water's edge where it can (a column beside open water, not a pier's, clear of
 * the wreck and every hull), in from a shore column a dozen steps off that the view sees, out to another.
 */
export function shoreFor(shape: ShapePlan, fire: { x: number; z: number }, wreck: { x: number; z: number } | null, hulls: readonly { x: number; z: number; long: number }[] = []): { seat: Pt; inWay: Pt[]; outWay: Pt[] } | null {
  const fy = heightAt(shape, Math.floor(fire.x), Math.floor(fire.z));
  if (fy <= 0) return null;
  // The seat: round the far side first (the eye is off toward +x +z).
  const r = CIRCLE.far + 0.3;
  let seat: Pt | null = null;
  for (let i = 0; i <= 12 && !seat; i++) {
    for (const s of i === 0 ? [1] : [1, -1]) {
      const a = Math.PI * 1.25 + s * i * (Math.PI / 12);
      const x = fire.x + Math.cos(a) * r, z = fire.z + Math.sin(a) * r;
      const cx = Math.floor(x), cz = Math.floor(z);
      if (heightAt(shape, cx, cz) !== fy || built(shape, cx, cz)) continue;
      seat = { x, y: fy * CELL_H, z };
      break;
    }
  }
  if (!seat) return null;
  const piers: { x: number; z: number }[] = [];
  const fx = Math.floor(fire.x), fz = Math.floor(fire.z), R = ALONG.max + 6;
  for (let z = fz - R; z <= fz + R; z++) for (let x = fx - R; x <= fx + R; x++) if (inColumnBounds(x, z) && heightAt(shape, x, z) === 0 && built(shape, x, z)) piers.push({ x: x + 0.5, z: z + 0.5 });
  const sx = Math.floor(seat.x), sz = Math.floor(seat.z);
  /** A column beside open water (not a pier's), clear of the piers, hulls and wreck. */
  const shore = (x: number, z: number): boolean => {
    if (heightAt(shape, x, z) <= 0 || built(shape, x, z)) return false;
    const px = x + 0.5, pz = z + 0.5;
    if (!DIRS.some(([dx, dz]) => heightAt(shape, x + dx, z + dz) === 0 && !built(shape, x + dx, z + dz))) return false;
    if (wreck && Math.hypot(px - wreck.x, pz - wreck.z) < CLEAR.wreck) return false;
    if (piers.some((p) => Math.hypot(p.x - px, p.z - pz) < CLEAR.pier)) return false;
    return !hulls.some((h) => Math.hypot(h.x - px, h.z - pz) < h.long / 2 + CLEAR.hull);
  };
  // Over the land from his seat: along the shore first (a step off it costs more), never over water or a building.
  const cost = new Map<number, number>([[columnIndex(sx, sz), 0]]);
  const from = new Map<number, number>();
  const steps = new Map<number, number>([[columnIndex(sx, sz), 0]]);
  const todo: [number, number, number][] = [[sx, sz, 0]];
  while (todo.length) {
    todo.sort((a, b) => b[2] - a[2]);
    const [x, z, c] = todo.pop()!;
    const k = columnIndex(x, z);
    if (c > (cost.get(k) ?? Infinity)) continue;
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      if (!inColumnBounds(nx, nz) || Math.abs(nx - sx) > R || Math.abs(nz - sz) > R) continue;
      const h = heightAt(shape, nx, nz);
      if (h <= 0 || built(shape, nx, nz) || Math.abs(h - heightAt(shape, x, z)) > 1) continue;
      const nk = columnIndex(nx, nz), nc = c + (shore(nx, nz) ? 1 : 2.5);
      if (nc >= (cost.get(nk) ?? Infinity)) continue;
      cost.set(nk, nc);
      from.set(nk, k);
      steps.set(nk, (steps.get(k) ?? 0) + 1);
      todo.push([nx, nz, nc]);
    }
  }
  // The ends: shore columns a dozen steps off, seen from the view, reached mostly along the shore.
  const ends: { x: number; z: number; k: number; score: number }[] = [];
  for (const [k, n] of steps) {
    if (n < ALONG.min || n > ALONG.max) continue;
    const x = colX(k), z = colZ(k);
    if (!shore(x, z) || !seenFromView(shape, x + 0.5, heightAt(shape, x, z) * CELL_H + 0.3, z + 0.5)) continue;
    const off = (cost.get(k) ?? 0) - n; // the steps taken off the shore, each 1.5 more
    ends.push({ x, z, k, score: Math.abs(n - ALONG.best) * 0.5 + off });
  }
  ends.sort((a, b) => a.score - b.score || a.k - b.k);
  const wayTo = (k: number): Pt[] => {
    const out: Pt[] = [];
    for (let c: number | undefined = k; c !== undefined && c !== columnIndex(sx, sz); c = from.get(c)) {
      const x = colX(c), z = colZ(c);
      out.push({ x: x + 0.5, y: heightAt(shape, x, z) * CELL_H, z: z + 0.5 });
    }
    return out;
  };
  const a = ends[0];
  if (!a) return { seat, inWay: [seat], outWay: [seat] };
  // Out the other way where the shore goes on (well apart from where he came in), else back the way he came.
  const b = ends.find((e) => Math.hypot(e.x - a.x, e.z - a.z) > ALONG.best * 0.8) ?? a;
  const inWay = [...wayTo(a.k), seat];
  const outWay = [...wayTo(b.k).reverse()];
  return { seat, inWay, outWay };
}

const colX = (k: number): number => k % SIZE_X;
const colZ = (k: number): number => Math.floor(k / SIZE_X);

function showTag(st: State, text: string | null): void {
  if (typeof document === 'undefined') return;
  const w = st.w;
  if (text === null || !w?.shown) {
    if (st.tag) st.tag.hidden = true;
    return;
  }
  const view = appView();
  if (!view?.worldToScreen) return;
  if (!st.tag) {
    const layer = document.querySelector<HTMLElement>('[data-ui="sea"]');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'lc-sea-bubble lc-sea-tag';
    el.dataset.ui = 'storyteller-tag';
    el.style.pointerEvents = 'none';
    el.appendChild(document.createElement('b'));
    layer.appendChild(el);
    st.tag = el;
  }
  const el = st.tag;
  el.hidden = false;
  const b = el.querySelector('b')!;
  if (b.textContent !== text) b.textContent = text;
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [w.x, w.y + (st.phase === 'sitting' ? 0.62 : 0.95), w.z]);
  el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
}

/** The entry he tells of: the almanac's next offered one without a ribbon (the town's own list), else his own pick. */
function targets(st: State): readonly TapTarget[] {
  const w = st.w;
  if (!w?.shown || st.phase !== 'sitting' || st.told) return [];
  const c = { x: w.x, y: w.y + 0.25, z: w.z };
  return [
    {
      hit: (o, d) => hitSphere(o, d, c, 0.45),
      near: { at: c, r: 0.3 },
      act() {
        const e = empireOf(st.stage);
        const sto = e ? contentOf(e, storyteller) : null;
        if (!e || !sto) return;
        // The almanac's own next offered one without a ribbon (its left page), else the rules' pick.
        let first: string | undefined;
        try {
          const offered = (e as { suggestions?(): readonly { entry: string }[] }).suggestions?.() ?? [];
          first = offered.map((x) => x.entry).find((x) => !sto.ribbons().includes(x));
        } catch {
          first = undefined;
        }
        if (!sto.tell(first)) return;
        const entry = sto.told();
        if (!entry) return;
        st.told = entry;
        st.toldAt = 0;
        pencilEntry(st.stage, entry);
      },
    },
  ];
}

/** Lays out his seat and ways by the fire now (false: no fire, no land). */
function plan(st: State): boolean {
  const f = landfallOn(st.stage)?.beach?.fire ?? null, shape = st.shape;
  if (!f || !shape) return false;
  const wreck = landfallOn(st.stage)?.beach?.wreck ?? null;
  const hulls = (seaOf(st.stage)?.voyage.hulls() ?? []).map((h) => ({ x: h.x, z: h.z, long: h.long }));
  const s = shoreFor(shape, f, wreck, hulls);
  if (!s) return false;
  st.seat = s.seat;
  st.inWay = s.inWay;
  st.outWay = s.outWay;
  return true;
}

function sitDown(st: State, w: Walker): void {
  const f = landfallOn(st.stage)?.beach?.fire;
  if (f) w.face(f.x, f.z);
  w.still = 'sit';
  st.phase = 'sitting';
  visitorsOf(st.stage).come('storyteller', 'fire');
}

export default defineSystem<State>({
  id: 'lights.storyteller',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, dressing: null, w: null, staff: null, phase: null, inWay: [], outWay: [], seat: null, t: 0, toldAt: null, told: null, tag: null, untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.dressing = next.dressing ?? st.dressing;
    syncPaths(st.stage, next.shape, next.dressing ?? null);
  },
  update(st, dt) {
    const e = empireOf(st.stage);
    const sto = e ? contentOf(e, storyteller) : null;
    const here = sto?.here() ?? false;
    if (here && !st.phase) {
      // He comes: along the shore from a dozen columns off (on a load while he is here: already sitting).
      if (!plan(st)) return;
      const w = (st.w ??= new Walker(st.stage, st.seed, 420, false));
      w.pace = PACE;
      st.t = 0;
      st.told = sto?.told() ?? null;
      st.toldAt = null;
      const start = st.inWay[0]!;
      const next = st.inWay[1] ?? st.seat!;
      w.at(start, Math.atan2(next.x - start.x, next.z - start.z));
      if (st.inWay.length > 1) {
        w.walk(st.inWay.slice(1));
        w.still = 'stand';
        st.phase = 'coming';
      } else sitDown(st, w);
    } else if (!here && (st.phase === 'coming' || st.phase === 'sitting')) {
      // Dawn: up and off along the shore.
      visitorsOf(st.stage).go('storyteller');
      const w = st.w!;
      w.still = 'stand';
      w.walk(st.outWay.length ? st.outWay : st.inWay.slice().reverse());
      st.phase = 'going';
    }
    const w = st.w;
    if (!w || !st.phase) {
      showTag(st, null);
      return;
    }
    st.t += dt;
    if (st.phase === 'coming' && w.arrived) sitDown(st, w);
    if (st.phase === 'going' && w.arrived) {
      w.hide();
      w.release();
      st.w = null;
      st.staff?.setMatrix(HIDDEN);
      st.phase = null;
      st.told = null;
      showTag(st, null);
      return;
    }
    w.update(dt);
    // His staff in his right hand as he walks; planted upright beside him where he sits.
    const h = (st.staff ??= st.stage.spawnMesh(staffMesh(), HIDDEN));
    const s = w.look.scale, rx = Math.cos(w.heading), rz = -Math.sin(w.heading);
    const side = st.phase === 'sitting' ? 0.2 : 0.13, ahead = st.phase === 'sitting' ? 0.04 : 0.08;
    const fx = Math.sin(w.heading), fz = Math.cos(w.heading);
    const bob = st.phase === 'sitting' ? 0 : Math.abs(Math.sin(st.t * PACE * Math.PI * 2)) * 0.02;
    h.setMatrix(place(w.x - rx * side * s + fx * ahead * s, w.y + bob, w.z - rz * side * s + fz * ahead * s, w.heading + Math.PI / 2, s, s, s, M));
    if (st.toldAt !== null) st.toldAt += dt;
    const text =
      st.phase === 'coming'
        ? lines.line('storyteller.coming')
        : st.phase === 'sitting' && st.told && (st.toldAt === null || st.toldAt < TOLD)
          ? toldLine(st.told)
          : st.phase === 'sitting' && !st.told
            ? lines.line('storyteller.sits')
            : null;
    showTag(st, text);
  },
  dispose(st) {
    st.untap();
    visitorsOf(st.stage).go('storyteller');
    st.w?.release();
    st.staff?.release();
    st.tag?.remove();
    states.delete(st.stage);
  },
});
