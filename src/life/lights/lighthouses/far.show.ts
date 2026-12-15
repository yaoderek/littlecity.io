// The far lighthouse as it is seen from the helm (Lighthouses, order 04): the second one to steer for.
//
// When a lighthouse is relit, Sea's answering light swings round and comes to rest on the next one
// (src/life/lights/sea/horizon.ts, unchanged). Once three are lit there is a harder, richer one too
// (`farLighthouse()`), and from the same lamp a second beam, thinner and paler, swings round a moment behind the
// first and comes to rest on it; its dark tower stands above the mist wherever it is for as long as that beam
// rests there, as the next one's does. The two beams cannot be mistaken: the first is a wide warm wash with a
// core, this one a pale thread a third as wide.
//
// The tower is Sea's own (a second `createHorizon` on the sea's layer, drawn only where Sea's does not already
// draw it: Sea draws every beacon find within far sight; the Red Fort's lighthouse is no find, so here it is
// drawn within far sight too while it is the far one). The beam is drawn after it on the same canvas.
//
// A lighthouse of the chain whose shape stands above the mist has been seen: it is told to the rules
// (`found`), so the map marks it and its name is written at the helm, the Great one's too.
//
// The Great one is told from the lesser ones at a glance: Sea draws its far shape twice their height
// (src/life/lights/sea/start.ts `standing`), and over it here it is given a broad lower stage, a second gallery
// and a finial, in the same pencil.
//
// Nothing here is saved. `rehearseFar()` plays the far beam from home's fire for a picture, as Sea's
// `rehearse()` plays the first.

import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import { findsOf } from '@/life/lights/finds/finds';
import { groundY } from '@/life/lights/paths';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { ANSWER, createHorizon, shows, THIN, type Horizon, type Standing } from '@/life/lights/sea/horizon';
import { seaOf } from '@/life/lights/sea/show';
import { appView } from '@/life/lights/view';
import type { EyePose } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { GREAT, GREAT_TALL, greatOnWonder } from './chain';

/** Sea's own (src/life/lights/sea/start.ts `standing`, `offRelit`, `rehearse`): the cloud's top where a far shape's foot stands, a tower's head and its lamp over its rock, home's fire over its ground. */
const CLOUD_TOP = 1.1;
const TOWER = 5.2;
const LAMP = 4.6;
const FIRE = 2.4;
/**
 * The far beam beside Sea's (whose two passes are 2.6 and 1 wide at 0.22 and 0.5 of added warm light, each
 * `wide × (5 + 8 × (1 − u))` pixels): a thread `wide × (thin + taper × (1 − u))`, setting out `late` seconds behind
 * the first. Added light is lost over pale land and water, so the thread is drawn as the towers are: a faint
 * wash, then a soft pencil line (`lead` at `edge`) a pixel and a half wider than the pale core laid over it.
 */
export const FAR_BEAM = { passes: [[2.6, 0.14], [1, 0.85]], thin: 2, taper: 2.2, rgb: '255, 246, 228', lead: '52, 36, 58', edge: 0.34, late: 0.5 } as const;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const ease = (t: number): number => {
  const k = clamp01(t);
  return k * k * (3 - 2 * k);
};
/** (Sea's own hash: the far beam swings round the same way as the first.) */
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

/**
 * How strongly this file draws the far tower `d` columns off (0 to 1, before it thins as she comes up to it):
 * `pointed` (the far beam rests on it) it stands whole wherever Sea's own does not; not pointed, only what Sea
 * never draws (`seaDraws` false: no find), within far sight.
 */
export function farStrength(d: number, sight: number, pointed: boolean, seaDraws: boolean): number {
  const within = clamp01((sight - d) / THIN.far);
  if (pointed) return seaDraws ? 1 - within : 1;
  return seaDraws ? 0 : within;
}

interface Beam {
  from: { x: number; z: number; head: number };
  to: { id: string; x: number; z: number };
  /** Seconds since the first beam set out (the far one sets out `FAR_BEAM.late` behind it). */
  t: number;
  side: number;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: Empire | null;
  off: (() => void) | null;
  own: { layer: HTMLElement; canvas: HTMLCanvasElement; horizon: Horizon } | null;
  beam: Beam | null;
  /** Far sight now, eased as Sea eases its own (90 columns; the glass, Space held, doubles it). */
  sight: number;
  glass: boolean;
  /** Seconds to the next look for lighthouses standing in sight. */
  look: number;
  /** The Great one while it is dead (read at each look): where its far shape stands. */
  great: { x: number; z: number; head: number } | null;
  /** Whether the last frame drew anything of its own over its horizon (so the next clears it). */
  drew: boolean;
  onKey: ((e: KeyboardEvent) => void) | null;
  onBlur: (() => void) | null;
}

const live = new Set<State>();
const activeJob = (): unknown => (globalThis as { __lc?: { jobs?: { frame?: { active?: unknown } } } }).__lc?.jobs?.frame?.active ?? null;
const chainOf = (st: State): Empire | null => empireOf(st.stage) as unknown as Empire | null;
const headOver = (st: State, x: number, z: number, over: number): number => Math.max(st.shape ? groundY(st.shape, x, z) : 0, CLOUD_TOP) + over;
const isFind = (st: State, id: string): boolean => !!findsOf(st.stage)?.finds.some((f) => f.id === id);
/** A far tower's height over its foot: the Great one's is twice a lesser one's. */
const towerOf = (id: string): number => TOWER * (id === GREAT.id ? GREAT_TALL : 1);

/**
 * What tells the Great one's far shape from a lesser one's, over Sea's tower of `hpx` pixels standing at
 * (x, footY): a broad lower stage either side of the shaft up to a second gallery half way, and a finial over
 * the cap. Sea's own leads and washes (horizon.ts `tower`, a dead one's).
 */
function drawGreat(g: CanvasRenderingContext2D, x: number, footY: number, hpx: number, a: number): void {
  if (a <= 0.01 || hpx < 8) return;
  const w = Math.max(4, hpx * 0.24), shaft = hpx * 0.74;
  const y2 = footY - shaft * 0.5, hw = w * 0.4, skirt = w * 0.86, lip = w * 0.24, gal = Math.max(1.5, hpx * 0.02);
  const top = footY - hpx;
  g.save();
  const body = g.createLinearGradient(0, top, 0, footY);
  body.addColorStop(0, `rgba(74, 52, 78, ${0.86 * a})`);
  body.addColorStop(0.72, `rgba(74, 52, 78, ${0.7 * a})`);
  body.addColorStop(1, 'rgba(74, 52, 78, 0)');
  const lead = g.createLinearGradient(0, top, 0, footY);
  lead.addColorStop(0, `rgba(52, 36, 58, ${0.9 * a})`);
  lead.addColorStop(0.8, `rgba(52, 36, 58, ${0.6 * a})`);
  lead.addColorStop(1, 'rgba(52, 36, 58, 0)');
  g.fillStyle = body;
  g.strokeStyle = lead;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.lineWidth = hpx > 40 ? 1.4 : 1.1;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * w * 0.5, footY);
    g.lineTo(x + s * skirt, footY);
    g.lineTo(x + s * (hw + w * 0.12), y2);
    g.lineTo(x + s * hw, y2);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(x + s * skirt, footY);
    g.lineTo(x + s * (hw + w * 0.12), y2);
    g.lineTo(x + s * (hw + lip), y2);
    g.lineTo(x + s * (hw + lip), y2 - gal);
    g.lineTo(x + s * (hw - w * 0.02), y2 - gal);
    g.stroke();
  }
  g.fillRect(x - hw - lip, y2 - gal, (hw + lip) * 2, gal);
  g.beginPath();
  g.moveTo(x, top + 1);
  g.lineTo(x, top - hpx * 0.09);
  g.moveTo(x - w * 0.14, top - hpx * 0.045);
  g.lineTo(x + w * 0.14, top - hpx * 0.045);
  g.stroke();
  g.restore();
}

/** The far beam set out from a lamp at (x, z, head) to the far lighthouse now, which is pointed out (found). */
function point(st: State, empire: Empire, from: Beam['from']): void {
  const to = empire.farLighthouse();
  if (!to) return;
  const first = empire.nextLighthouse();
  st.beam = { from, to: { id: to.id, x: to.x + 0.5, z: to.z + 0.5 }, t: 0, side: hash(first?.id ?? 'none') > 0.5 ? 1 : -1 };
  if (isFind(st, to.id)) empire.found(to.id);
}

/** For pictures only: the far beam played from home's fire, as Sea's `rehearse()` plays the first. */
export function rehearseFar(): void {
  for (const st of live) {
    const empire = chainOf(st);
    const fire = landingOf(st.stage)?.fire;
    if (empire && fire) point(st, empire, { x: fire.x + 0.5, z: fire.z + 0.5, head: headOver(st, fire.x, fire.z, FIRE) });
  }
}

/** For tests and pictures: the far beam now, far sight as this file has it, and what its horizon drew last. */
export function farDebug(): { beam: { to: string; t: number } | null; sight: number; drawn: ReturnType<Horizon['drawn']> } | null {
  for (const st of live) return { beam: st.beam ? { to: st.beam.to.id, t: st.beam.t } : null, sight: st.sight, drawn: st.own?.horizon.drawn() ?? [] };
  return null;
}

function horizonOf(st: State): NonNullable<State['own']> | null {
  if (st.own?.layer.isConnected) return st.own;
  st.own?.horizon.dispose();
  st.own = null;
  const layer = document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer) return null;
  const horizon = createHorizon(layer);
  // (createHorizon puts its canvas first in the layer.)
  const canvas = layer.firstElementChild as HTMLCanvasElement;
  canvas.dataset.ui = 'far-horizon';
  st.own = { layer, canvas, horizon };
  return st.own;
}

function quiet(st: State): void {
  st.own?.horizon.clear();
}

/** The thread itself: from the lamp down onto the cloud's top and along it, swung round once onto its mark. */
function drawBeam(g: CanvasRenderingContext2D, b: Beam, w: number, project: (p: readonly [number, number, number]) => readonly [number, number] | null): void {
  const t = b.t - FAR_BEAM.late;
  if (t <= 0) return;
  const fade = t > ANSWER.swing + ANSWER.rest ? Math.max(0, 1 - (t - ANSWER.swing - ANSWER.rest) / (ANSWER.fade - FAR_BEAM.late)) : Math.min(1, t / 0.6);
  const rest = Math.atan2(b.to.z - b.from.z, b.to.x - b.from.x);
  const k = ease(t / ANSWER.swing);
  const ang = rest - b.side * (1 - k) * Math.PI * 1.7;
  const reach = Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z);
  const cx = Math.cos(ang), cz = Math.sin(ang);
  const pts: ([number, number, number] | null)[] = [];
  for (const u of [0, 0.02, 0.05, 0.1, 0.16, 0.23, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.93, 1]) {
    const dist = Math.max(0.6, u * reach);
    const y = b.from.head + (1.6 - b.from.head) * ease(Math.min(1, u / 0.7));
    const p = project([b.from.x + cx * dist, y, b.from.z + cz * dist]);
    pts.push(p ? [p[0], p[1], u] : null);
  }
  g.save();
  g.lineCap = 'butt';
  const goes: [GlobalCompositeOperation, string, number, number, number][] = [
    ['lighter', FAR_BEAM.rgb, FAR_BEAM.passes[0][0], 0, FAR_BEAM.passes[0][1]],
    ['source-over', FAR_BEAM.lead, FAR_BEAM.passes[1][0], 1.5, FAR_BEAM.edge],
    ['source-over', FAR_BEAM.rgb, FAR_BEAM.passes[1][0], 0, FAR_BEAM.passes[1][1]],
  ];
  for (const [op, rgb, wide, more, strong] of goes) {
    g.globalCompositeOperation = op;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      if (!p || !q || Math.hypot(q[0] - p[0], q[1] - p[1]) > w) continue;
      const grad = g.createLinearGradient(p[0], p[1], q[0], q[1]);
      grad.addColorStop(0, `rgba(${rgb}, ${strong * fade * (1 - 0.35 * p[2])})`);
      grad.addColorStop(1, `rgba(${rgb}, ${strong * fade * (1 - 0.35 * q[2])})`);
      g.strokeStyle = grad;
      g.lineWidth = wide * (FAR_BEAM.thin + FAR_BEAM.taper * (1 - q[2])) + more;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
      g.stroke();
    }
  }
  g.globalCompositeOperation = 'lighter';
  // Come to rest, a small pale light at the head of the tower it found.
  const end = pts[pts.length - 1];
  if (end && k > 0.9) {
    const a = 0.7 * fade * ease((k - 0.9) / 0.1), r = 20;
    const grad = g.createRadialGradient(end[0], end[1] - 8, 0, end[0], end[1] - 8, r);
    grad.addColorStop(0, `rgba(255, 246, 224, ${a})`);
    grad.addColorStop(0.3, `rgba(${FAR_BEAM.rgb}, ${a * 0.7})`);
    grad.addColorStop(1, `rgba(${FAR_BEAM.rgb}, 0)`);
    g.fillStyle = grad;
    g.fillRect(end[0] - r, end[1] - 8 - r, r * 2, r * 2);
  }
  g.restore();
}

/** The chain's dead lighthouses standing in sight from the helm are seen: the rules are told, once each. */
function lookRound(st: State, empire: Empire, from: { x: number; z: number }): void {
  const host = findsOf(st.stage);
  st.great = null;
  if (!host) return;
  for (const l of empire.lighthouses()) {
    if (l.n === GREAT.n && l.state !== 'lit' && !greatOnWonder(l.x, l.z)) st.great = { x: l.x + 0.5, z: l.z + 0.5, head: headOver(st, l.x, l.z, towerOf(l.id)) };
    if (l.state === 'lit' || shows(Math.hypot(l.x + 0.5 - from.x, l.z + 0.5 - from.z), st.sight) < 0.5) continue;
    if (host.finds.some((f) => f.id === l.id) && !host.rules.status(l.id).found) empire.found(l.id);
  }
}

export default defineSystem<State>({
  id: 'lights.lighthouses.far',
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, empire: null, off: null, own: null, beam: null, sight: 90, glass: false, look: 0, great: null, drew: false, onKey: null, onBlur: null };
    if (typeof window !== 'undefined') {
      st.onKey = (e) => {
        if (e.code === 'Space') st.glass = e.type === 'keydown';
      };
      st.onBlur = () => void (st.glass = false);
      window.addEventListener('keydown', st.onKey);
      window.addEventListener('keyup', st.onKey);
      window.addEventListener('blur', st.onBlur);
    }
    live.add(st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const empire = chainOf(st);
    if (empire !== st.empire) {
      st.off?.();
      st.empire = empire;
      st.beam = null;
      // A lighthouse relit: the far beam sets out from its lamp beside Sea's.
      st.off = empire?.on?.('relit', (r) => {
        const l = empire.lighthouses().find((q) => q.id === r.id);
        if (l) point(st, empire, { x: l.x + 0.5, z: l.z + 0.5, head: headOver(st, l.x, l.z, LAMP) });
      }) ?? null;
    }
    const sea = seaOf(st.stage);
    const view = appView();
    if (!empire?.farLighthouse || !sea || !view?.canvas || !view.worldToScreen || typeof document === 'undefined') return quiet(st);
    const far = empire.farSight();
    st.sight += ((st.glass ? far : Math.min(90, far)) - st.sight) * Math.min(1, dt * 2.5);
    if (st.beam) {
      st.beam.t += dt;
      if (st.beam.t > ANSWER.swing + ANSWER.rest + ANSWER.fade) st.beam = null;
    }
    const eye = (view.getEyeCamera?.() ?? null) as EyePose | null;
    const job = activeJob();
    const helm = !!eye && job === 'helm';
    // Out of the helm (the view lifted over a landfall) only the far beam and the tower it found, as Sea's.
    if (!helm && !(st.beam && !eye && job === null)) return quiet(st);
    const boat = sea.voyage.boat;
    if (helm && (st.look -= dt) <= 0) {
      st.look = 0.5;
      lookRound(st, empire, boat);
    }
    // (The far one is handed to the horizon every frame, so it thins away as it came; nothing to draw: nothing drawn.)
    const target = empire.farLighthouse();
    const things: Standing[] = [];
    let sight = 0;
    let idle = true;
    let pointedAt: string | null = null;
    if (target) {
      const x = target.x + 0.5, z = target.z + 0.5;
      const d = Math.hypot(x - boat.x, z - boat.z);
      const pointed = !!st.beam && st.beam.to.id === target.id && st.beam.t - FAR_BEAM.late > ANSWER.swing * 0.8;
      const strength = helm ? farStrength(d, st.sight, pointed, isFind(st, target.id)) : pointed ? 1 : 0;
      things.push({ id: target.id, x, z, foot: CLOUD_TOP, head: headOver(st, target.x, target.z, towerOf(target.id)), kind: 'dead' });
      sight = d + THIN.far * strength;
      pointedAt = pointed ? target.id : null;
      if (strength > 0) idle = false;
    }
    // The Great one, standing in sight (Sea's shape, or this file's when the far beam rests on it).
    const gr = helm ? st.great : null;
    const greatShows = gr ? (pointedAt === GREAT.id ? 1 : shows(Math.hypot(gr.x - boat.x, gr.z - boat.z), st.sight)) : 0;
    if (greatShows > 0.01) idle = false;
    if (idle && !st.beam && !st.own?.horizon.drawn().length && !st.drew) return quiet(st);
    const own = horizonOf(st);
    if (!own) return;
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight;
    const project = (p: readonly [number, number, number]): [number, number] | null => (helm ? eyeToScreen(eye, p, w, h) : view.worldToScreen!([p[0], p[1], p[2]]));
    own.horizon.draw({ w, h, dt, project, from: boat, sight, things });
    const g = st.beam || (gr && greatShows > 0.01) ? own.canvas.getContext('2d') : null;
    st.drew = !!g;
    if (g && gr && greatShows > 0.01) {
      const foot = project([gr.x, CLOUD_TOP, gr.z]), head = project([gr.x, gr.head, gr.z]);
      if (foot && head) drawGreat(g, foot[0], foot[1], foot[1] - head[1], greatShows);
    }
    if (g && st.beam) drawBeam(g, st.beam, w, project);
  },
  dispose(st) {
    live.delete(st);
    st.off?.();
    st.own?.horizon.dispose();
    if (typeof window !== 'undefined' && st.onKey && st.onBlur) {
      window.removeEventListener('keydown', st.onKey);
      window.removeEventListener('keyup', st.onKey);
      window.removeEventListener('blur', st.onBlur);
    }
  },
});
