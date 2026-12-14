// The tide gives back, as it is seen (rules: tide.rules.ts). When the deck brings a piece at dawn it comes in
// on the swell over eight seconds, rocking, to the wet sand below the fire, on the side of the beach away from
// the wreck (never on a hull or a pier: the tide line in the fire's light, landfall's own `tidePoint`). There
// it lies glinting, a paper tag over it saying what it is, until it is tapped: one tap on it and it goes up the
// beach to the fire, and what it held rises (a coin for its gold, a card for its Blocks). On a load it is
// simply lying there. Nothing here is saved.

import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import { landfallOn } from '@/life/lights/landfall.system';
import { groundY, isLand } from '@/life/lights/paths';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { bearingOf, tidePoint } from '@/life/lights/shore/night';
import { addTapTargets, hitSphere, type TapTarget } from '@/life/lights/taps';
import { appView } from '@/life/lights/view';
import { sparkMesh } from '@/life/mischief/meshes';
import { arc, easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { debrisMesh } from '@/parts/lights/landfall';
import { chestMesh } from '@/parts/lights/shore';
import { restingMesh } from '@/parts/people/loads';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import lines from './tide.lines';
import tide, { TIDE, type Piece } from './tide.rules';

/** Seconds: its coming in on the swell (seen for eight or more), its going up the beach once taken. */
const COME = 9;
const UP = 1.6;
/** Columns out from the fire the tide line is looked for (the fire's light). */
const REACH = 7;
/** Columns clear of the wreck the piece lies. */
const CLEAR = 3;
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

/** The few pieces with no mesh of their own elsewhere: the bell, the rolled chart, the lantern, the figurehead. */
function pieceMesh(p: Piece): MeshData {
  if (p === 'barrel' || p === 'cask') return debrisMesh('barrel');
  if (p === 'nails') return restingMesh('crate');
  if (p === 'chest') return chestMesh();
  return cached(`tide-${p}`, () => {
    const b = new MeshBuilder({ ink: `tide-${p}` });
    if (p === 'bell')
      b.with({ color: '#c9a04a', pattern: PATTERN.none, ink: 'bell' }, () => {
        tube(b, [[0, 0.02, 0], [0, 0.12, 0], [0, 0.2, 0]], [0.12, 0.09, 0.05], { seg: 10, capStart: true, capEnd: true });
      });
    else if (p === 'chart')
      b.with({ color: '#e8dcc0', pattern: PATTERN.none, ink: 'chart' }, () => {
        tube(b, [[-0.16, 0.04, 0], [0.16, 0.04, 0]], [0.04, 0.04], { seg: 8, capStart: true, capEnd: true });
      });
    else if (p === 'lantern') {
      b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'lantern' }, () => b.box([-0.07, 0, -0.07], [0.07, 0.2, 0.07]));
      b.with({ color: '#ffd27a', pattern: PATTERN.none, ink: 'glass' }, () => b.box([-0.075, 0.04, -0.075], [0.075, 0.16, 0.075]));
    } else
      b.with({ color: '#b98a5a', pattern: PATTERN.bark, ink: 'figurehead' }, () => {
        tube(b, [[-0.3, 0.07, 0], [0.05, 0.09, 0], [0.3, 0.12, 0.02]], [0.08, 0.09, 0.06], { seg: 8, capStart: true, capEnd: true });
      });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  /** The piece drawn and its mesh. */
  piece: Piece | null;
  h: InstanceHandle | null;
  glint: InstanceHandle | null;
  /** Where it lies, where it came in from, seconds since it was first seen coming. */
  at: { x: number; y: number; z: number } | null;
  sea: { x: number; z: number } | null;
  t: number;
  /** Taken: going up the beach to the fire. */
  up: { piece: Piece; h: InstanceHandle; from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number }; t: number } | null;
  tag: HTMLElement | null;
  untap: () => void;
}

const fireOf = (stage: LifeStage) => landfallOn(stage)?.beach?.fire ?? null;

function lay(st: State): boolean {
  const f = fireOf(st.stage), shape = st.shape;
  if (!f || !shape) return false;
  const beach = landfallOn(st.stage)?.beach;
  const out = bearingOf(f, landingOf(st.stage)?.cove ?? beach?.wreck ?? f);
  const wreck = beach?.wreck ?? null;
  // Round the shore from the cove, either way, to the first tide line well clear of the wreck (it lies on the sand).
  let p: ReturnType<typeof tidePoint> = null;
  for (const turn of [1.2, -1.2, 1.9, -1.9, 0.6, -0.6, 2.6, -2.6]) {
    const q = tidePoint(f, REACH, out + turn, (x, z) => isLand(shape, x, z));
    if (q && (!wreck || Math.hypot(q.at.x - wreck.x, q.at.z - wreck.z) >= CLEAR)) {
      p = q;
      break;
    }
  }
  if (!p) return false;
  st.at = { x: p.at.x, y: groundY(shape, p.at.x, p.at.z), z: p.at.z };
  st.sea = p.sea;
  return true;
}

function showTag(st: State, text: string | null): void {
  if (typeof document === 'undefined') return;
  if (text === null || !st.at) {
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
    el.dataset.ui = 'tide-tag';
    el.style.pointerEvents = 'none';
    el.appendChild(document.createElement('b'));
    layer.appendChild(el);
    st.tag = el;
  }
  const el = st.tag;
  el.hidden = false;
  const b = el.querySelector('b')!;
  if (b.textContent !== text) b.textContent = text;
  const [sx, sy] = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [st.at.x, st.at.y + 0.55, st.at.z]);
  el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
}

function targets(st: State): readonly TapTarget[] {
  const at = st.at;
  if (!st.piece || !at || st.t < COME * 0.5) return [];
  const c = { x: at.x, y: at.y + 0.12, z: at.z };
  return [
    {
      hit: (o, d) => hitSphere(o, d, c, 0.45),
      near: { at: c, r: 0.3 },
      act() {
        const e = empireOf(st.stage);
        const td = e ? contentOf(e, tide) : null;
        const piece = st.piece;
        if (!td || !piece || !td.take()) return;
        const f = fireOf(st.stage) ?? c;
        if ((TIDE.gold[piece] ?? 0) > 0) riseTo(st.stage, c.x, c.y + 0.2, c.z, 1);
        const n = TIDE.blocks[piece] ?? 0;
        if (n > 0) riseTo(st.stage, c.x, c.y + 0.2, c.z, n, { card: 'blocks', delay: 0.2 });
        if (st.h) st.up = { piece, h: st.h, from: { ...c }, to: { x: f.x, y: f.y, z: f.z }, t: 0 };
        st.h = null;
        st.piece = null;
      },
    },
  ];
}

export default defineSystem<State>({
  id: 'lights.tide',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, piece: null, h: null, glint: null, at: null, sea: null, t: 0, up: null, tag: null, untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.at = null;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    const td = e ? contentOf(e, tide) : null;
    const lying = td?.lying() ?? null;
    const now = signals.time.seconds;
    // Carried up: up the beach to the fire, then gone.
    if (st.up) {
      const u = st.up;
      u.t += dt;
      const k = Math.min(1, u.t / UP);
      const x = u.from.x + (u.to.x - u.from.x) * easeInOut(k), z = u.from.z + (u.to.z - u.from.z) * easeInOut(k);
      u.h.setMatrix(place(x, u.from.y + (u.to.y - u.from.y) * k + arc(k) * 0.35, z, 0, 1 - k * 0.5, 1 - k * 0.5, 1 - k * 0.5, M));
      if (k >= 1) {
        u.h.release();
        st.up = null;
      }
    }
    if (lying !== st.piece) {
      st.h?.release();
      st.h = null;
      st.piece = lying;
      st.t = 0;
    }
    if (!lying || (!st.at && !lay(st))) {
      st.glint?.setMatrix(HIDDEN);
      showTag(st, null);
      return;
    }
    const at = st.at!, sea = st.sea!;
    st.t += dt;
    const h = (st.h ??= st.stage.spawnMesh(pieceMesh(lying), HIDDEN));
    const k = Math.min(1, st.t / COME);
    // Coming in on the swell: from beyond the tide line to the wet sand, rocking, slower as it grounds.
    const x = sea.x + (at.x - sea.x) * easeInOut(k), z = sea.z + (at.z - sea.z) * easeInOut(k);
    const rock = (1 - k) * 0.12 + 0.02;
    const y = at.y - (1 - k) * 0.08 + Math.sin(now * 1.4) * rock * 0.3;
    const yaw = 0.7 + Math.sin(now * 0.3) * (1 - k) * 0.6;
    h.setMatrix(lying === 'barrel' || lying === 'cask' ? fly(x, y + 0.02, z, yaw, Math.PI / 2, Math.sin(now * 1.1) * rock, 1, M) : fly(x, y, z, yaw, Math.sin(now * 1.2) * rock, Math.cos(now * 0.9) * rock, 1, M));
    // A glint every few seconds once it has grounded: a spark winks on it.
    const g = (st.glint ??= st.stage.spawnMesh(sparkMesh(), HIDDEN));
    const w = (now * 0.45) % 1;
    const on = k >= 1 && w < 0.18 ? Math.sin((w / 0.18) * Math.PI) : 0;
    g.setMatrix(on > 0.02 ? place(at.x + 0.06, at.y + 0.22, at.z, now, on * 1.6, on * 1.6, on * 1.6, M) : HIDDEN);
    showTag(st, k >= 0.5 ? lines.line(`tide.${lying}`) : null);
  },
  dispose(st) {
    st.untap();
    st.h?.release();
    st.glint?.release();
    st.up?.h.release();
    st.tag?.remove();
  },
});
