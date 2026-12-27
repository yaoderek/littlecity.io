// (Look 07) The missile's blast, staged (./shape.ts says what is where when) and told to the renderer (src/render/blasts.ts).
// Its room is made and its shaders built while the missile's breath is held; nothing is made at the hit. Owner: Look.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, SIZE_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { filmLaid } from '@/life/lights/films/hold';
import { inSolid } from '@/life/lights/fighting/blast/solid';
import { fewer } from '@/life/quality';
import { mischiefOf, type MischiefEvent } from '@/life/mischief/director';
import { blastPicture, setBlast, type BlastPicture } from '@/render/blasts';
import type { ShapePlan } from '@/resolve/plan';
import { rgb } from '@/style/damage';
import { rampColor } from '@/style/palette';
import { unpackRuin } from '@/world/damage';
import { seaOf } from '../../show';
import { missileOn, PILOT } from '../pilot';
import { BEAT, layBlast, planBlast, ROOM, type Ground, type Struck } from './shape';

type Plan = ReturnType<typeof planBlast>;
interface State {
  shape: ShapePlan | null;
  picture: BlastPicture | null;
  plan: Plan | null;
  t: number;
  frame: number;
  off: () => void;
}

/** (Platform 37) A film told this near a blast is told without it: the kraken's was all white, in the middle of its cloud. */
const CLEAR = 60;

const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** On twos; the first second, when everything flies, on ones. */
const paceOf = (t: number): number => (t < BEAT.flash ? 60 : t < 1.3 ? 24 : 12);

export const groundOf = (st: { shape: ShapePlan | null }): Ground => ({
  at(x, z) {
    const fx = Math.floor(x), fz = Math.floor(z), h = st.shape && inColumnBounds(fx, fz) ? st.shape.terrain.height[columnIndex(fx, fz)]! : 0;
    return h === 0 ? { y: SEA_Y, water: true } : { y: h * CELL_H, water: false };
  },
  solid(x, y, z) {
    if (inSolid(x, y, z)) return true;
    const cx = Math.floor(x), cy = Math.floor(y / CELL_H), cz = Math.floor(z);
    if (!st.shape || !inColumnBounds(cx, cz) || cy < 0 || cy >= SIZE_Y) return false;
    const b = st.shape.world.blocks.get(key(cx, cy, cz));
    return !!b && b.kind !== 'tree' && unpackRuin(b.ruin).stage !== 3;
  },
});

/** The colours of what it broke nearest where it went off; pale stone where nothing says. */
function coloursOf(shape: ShapePlan | null, e: Extract<MischiefEvent, { type: 'blast' }>): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const h of e.blast.hit) {
    const s = shape?.structures.get(shape.structureAt.get(h.cell)!), b = shape?.world.blocks.get(h.cell);
    if (!s || !b || s.kind === 'tree' || out.length >= 12) continue;
    const [r, g, c] = rgb(rampColor(s.kind, b.color));
    out.push([r / 255, g / 255, c / 255]);
  }
  return out.length ? out : [[0.9, 0.87, 0.82], [0.8, 0.75, 0.68], [0.68, 0.3, 0.26]];
}

function goesOff(st: State, stage: LifeStage, e: MischiefEvent): void {
  if (e.type === 'reset') {
    st.plan = null;
    setBlast(null);
    return;
  }
  const o = missileOn(stage);
  if (e.type !== 'blast' || !e.nuke || (e.size ?? 1) === 1 || !o?.at) return;
  const [x, y, z] = o.at, a = (o.f.heading * Math.PI) / 180, dir: [number, number] = [-Math.sin(a), -Math.cos(a)];
  const s: Struck = { id: e.bomb, x, y, z, dir, wall: o.wall, colours: coloursOf(st.shape, e), eye: [x - dir[0] * PILOT.off * 0.8, y * 0.6 + PILOT.up, z - dir[1] * PILOT.off * 0.8], few: fewer(), calm: lessMotion() };
  begin(st, s);
}

function begin(st: State, s: Struck): void {
  st.picture ??= blastPicture(ROOM.big, ROOM.small, ROOM.pieces);
  st.plan = planBlast(s, groundOf(st));
  st.t = 0;
  st.frame = -1;
  setBlast(st.picture);
}

/** (The picture tool, tools/blast-look.mjs) A blast laid at `t`, wherever it is asked for. */
export function showBlast(stage: LifeStage, s: Struck, t: number): void {
  const st = shown.get(stage);
  if (!st) return;
  if (st.plan?.s.id !== s.id) begin(st, s);
  st.t = t;
  st.frame = Infinity;
  layBlast(st.plan!, t, groundOf(st), { dirX: 0.8, dirZ: 0.6, strength: 0.4 }, st.picture!);
}
const shown = new WeakMap<LifeStage, State>();

export default defineSystem<State>({
  id: 'lights.sea.missile.blast',
  order: 48,
  create(ctx) {
    const st: State = { shape: null, picture: null, plan: null, t: 0, frame: -1, off: () => {} };
    st.off = mischiefOf(ctx.stage).on((e) => goesOff(st, ctx.stage, e));
    shown.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    if (!st.plan) {
      // (As her missile's breath is held: the room for it, its shapes and its shaders.)
      if (!st.picture && missileOn(ctx.stage)) setBlast((st.picture = blastPicture(ROOM.big, ROOM.small, ROOM.pieces)));
      return;
    }
    if (st.frame === Infinity) return;
    // (The first frame of it is the hit itself, however long that frame was.)
    if (st.frame >= 0) st.t += st.t < BEAT.flash ? Math.min(dt, 1 / 30) : dt;
    const boat = filmLaid() ? seaOf(ctx.stage)?.voyage.boat : null;
    if (st.t > BEAT.mark || (boat && Math.hypot(boat.x - st.plan.s.x, boat.z - st.plan.s.z) < CLEAR)) {
      st.plan = null;
      setBlast(null);
      return;
    }
    const pace = paceOf(st.t), frame = Math.floor(st.t * pace) + pace * 1e4;
    if (frame === st.frame) return;
    st.frame = frame;
    layBlast(st.plan, st.t, groundOf(st), signals.wind(st.plan.s.x, st.plan.s.z), st.picture!);
  },
  dispose(st, ctx) {
    st.off();
    shown.delete(ctx.stage);
    setBlast(null);
  },
});
