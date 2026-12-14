// The tide gives back, as it is seen (rules: tide.rules.ts). When the deck brings a piece at dawn it comes in
// on the swell over nine seconds, rocking, to the wet sand at the water's edge (in the fire's light where it
// can be, in plain view, off the wreck, piers and hulls: ./tide.sand.ts). There it lies glinting, a paper tag
// over it saying what it is, until it is tapped. One tap: what it held rises at once (a coin for its gold, a
// card for its Blocks), and two people come out of the nearest doors, walk down to the sand, wade out
// knee-deep either side of it, lift it between them and carry it up to where it is kept (./tide.keep.ts: the
// bell by the fire, the lantern at the pier, the rest by the fire), set it down and go home. From then on
// ./tide-keep.show.ts draws it there. With no doors near (no homes yet) it goes up the beach by itself. On a
// load a piece is simply lying there, or kept. Nothing here is saved.

import type { Mat4Like } from '@/core/mat4';
import { CELL_H, columnIndex, inColumnBounds, SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { homeDoors } from '@/life/lights/doorlight.system';
import { Walker, type Pt } from '@/life/lights/walker';
import { pathsOf, syncPaths } from '@/life/lights/work/paths';
import { empireOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import { landfallOn } from '@/life/lights/landfall.system';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { seaOf } from '@/life/lights/sea/show';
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
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { PALETTE } from '@/style/palette';
import lines from './tide.lines';
import tide, { TIDE, type Piece } from './tide.rules';
import { keepSpots, type Spot } from './tide.keep';
import { sandFor, seenFromView, type Sand } from './tide.sand';

/** Seconds: its coming in on the swell (seen for eight or more), its going up the beach once taken. */
const COME = 9;
const UP = 1.6;
/** A wader's feet in the water (world y): knee-deep. */
const KNEE = SEA_Y - 0.1;
/** Seconds bent to lift it and to set it down; the second carrier this far behind the first (columns). */
const LIFT = 1.6;
const APART = 0.55;
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

/** The few pieces with no mesh of their own elsewhere: the bell, the rolled chart, the lantern, the figurehead. */
export function pieceMesh(p: Piece): MeshData {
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

/** Two from the nearest doors fetching a piece: down to the sand, out into the water, up to where it is kept. */
interface Carry {
  piece: Piece;
  h: InstanceHandle;
  /** The two (the first leads, carrying up), their doors, their place on the dry sand and in the water. */
  w: [Walker, Walker];
  doors: [Pt, Pt];
  dry: [Pt, Pt];
  wade: [Pt, Pt];
  /** Where it is set down, and where the first stops beside it. */
  keep: Spot;
  phase: 'down' | 'wade' | 'lift' | 'up' | 'set' | 'home';
  t: number;
  /** The piece's place now (world), and where it was when this phase began. */
  at: { x: number; y: number; z: number };
  from: { x: number; y: number; z: number };
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  /** The piece drawn and its mesh. */
  piece: Piece | null;
  h: InstanceHandle | null;
  glint: InstanceHandle | null;
  /** Where it lies, where it came in from, seconds since it was first seen coming. */
  at: { x: number; y: number; z: number } | null;
  sand: Sand | null;
  sea: { x: number; z: number } | null;
  t: number;
  /** Taken with no doors near: going up the beach to where it is kept by itself. */
  up: { piece: Piece; h: InstanceHandle; from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number }; t: number } | null;
  carry: Carry | null;
  tag: HTMLElement | null;
  untap: () => void;
}

const states = new WeakMap<LifeStage, State>();

/** The piece being carried up now (or going up by itself), if any: not yet where it is kept. */
export function tideCarried(stage: LifeStage): Piece | null {
  const st = states.get(stage);
  return st?.carry && st.carry.phase !== 'home' ? st.carry.piece : (st?.up?.piece ?? null);
}

/** What the tide's drawing is doing now (tests, the pictures). */
export function tideOn(stage: LifeStage): { at: { x: number; y: number; z: number } | null; carry: { phase: Carry['phase']; at: { x: number; z: number }; people: { x: number; y: number; z: number }[] } | null } | null {
  const st = states.get(stage);
  if (!st) return null;
  const c = st.carry;
  return { at: st.at, carry: c ? { phase: c.phase, at: { x: c.at.x, z: c.at.z }, people: c.w.map((w) => ({ x: w.x, y: w.y, z: w.z })) } : null };
}

const fireOf = (stage: LifeStage) => landfallOn(stage)?.beach?.fire ?? null;

/** Where this piece is kept (./tide.keep.ts), on this stage now. */
export function keptAt(stage: LifeStage, shape: ShapePlan, piece: Piece): Spot | null {
  const f = fireOf(stage);
  if (!f) return null;
  const pier = seaOf(stage)?.pier ?? null;
  return keepSpots(shape, f, pier ? { ...(pier.quay ?? pier), seaward: pier.seaward } : null)[piece];
}

function lay(st: State): boolean {
  const f = fireOf(st.stage), shape = st.shape;
  if (!f || !shape) return false;
  const wreck = landfallOn(st.stage)?.beach?.wreck ?? null;
  // The wet sand at the water's edge in the fire's light, in plain view, off the wreck, the piers and every hull (./tide.sand.ts).
  const hulls = (seaOf(st.stage)?.voyage.hulls() ?? []).map((h) => ({ x: h.x, z: h.z, long: h.long }));
  const p = sandFor(shape, f, wreck, hulls);
  if (!p) return false;
  st.sand = p;
  st.at = { ...p.at };
  st.sea = p.sea;
  return true;
}

/** Two from the nearest doors to fetch it (null: no homes near, or nowhere to keep it). */
function fetch(st: State, piece: Piece, h: InstanceHandle): Carry | null {
  const shape = st.shape, sand = st.sand, at = st.at;
  if (!shape || !sand || !at || !st.dressing) return null;
  const keep = keptAt(st.stage, shape, piece);
  const doors = homeDoors(shape, st.dressing)
    .map((d) => ({ d, k: Math.hypot(d.x - sand.dry.x, d.z - sand.dry.z) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 2)
    .map((o) => ({ x: o.d.x, y: o.d.y, z: o.d.z }));
  if (!keep || doors.length === 0) return null;
  const d2 = doors[1] ?? doors[0]!;
  // Across the shore (along the water's edge): one either side of it.
  const ax = -sand.out.z, az = sand.out.x;
  // In the water either side of it: as far out as it takes to be over water (the shore bends), never past a column.
  const wet = (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return inColumnBounds(cx, cz) && (shape.terrain.height[columnIndex(cx, cz)] ?? 1) === 0;
  };
  // In the water round it where the default view sees them (not behind the bank), apart as seen (one each
  // side of it where the shore lets them, else both on its open side), nearer first. Else straight out either side.
  const LAT = { x: Math.SQRT1_2, z: -Math.SQRT1_2 }, EYE = { x: Math.SQRT1_2, z: Math.SQRT1_2 };
  const round: { x: number; z: number; lat: number; cost: number }[] = [];
  for (const r of [0.5, 0.65, 0.8, 0.95])
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2, dx = Math.sin(t) * r, dz = Math.cos(t) * r;
      // Clear of the beach's slope into the water: water all round him.
      const x = at.x + dx, z = at.z + dz;
      if (!wet(x + 0.3, z + 0.3) || !wet(x - 0.3, z + 0.3) || !wet(x + 0.3, z - 0.3) || !wet(x - 0.3, z - 0.3) || !seenFromView(shape, at.x + dx, KNEE + 0.2, at.z + dz)) continue;
      const depth = dx * EYE.x + dz * EYE.z;
      round.push({ x: at.x + dx, z: at.z + dz, lat: dx * LAT.x + dz * LAT.z, cost: r + Math.max(0, -depth - 0.1) * 2 + Math.max(0, depth - 0.25) * 1.5 });
    }
  let pair: [(typeof round)[number], (typeof round)[number]] | null = null, pairCost = Infinity;
  for (const p of round)
    for (const q of round) {
      const sep = p.lat - q.lat;
      if (sep < 0.5) continue;
      const cost = p.cost + q.cost + (p.lat > 0.15 && q.lat < -0.15 ? 0 : 0.6) + Math.max(0, sep - 0.9);
      if (cost < pairCost) {
        pair = [p, q];
        pairCost = cost;
      }
    }
  const side = (k: number): [Pt, Pt] => {
    // On the dry sand on the same side as seen.
    const j = k * (ax * LAT.x + az * LAT.z < 0 ? -1 : 1);
    const dry = { x: sand.dry.x + ax * 0.3 * j, y: CELL_H, z: sand.dry.z + az * 0.3 * j };
    const seen = pair ? pair[k > 0 ? 0 : 1] : null;
    if (seen) return [dry, { x: seen.x, y: KNEE, z: seen.z }];
    let o = 0.3;
    while (o < 1 && !wet(at.x + sand.out.x * o + ax * 0.3 * k, at.z + sand.out.z * o + az * 0.3 * k)) o += 0.1;
    return [dry, { x: at.x + sand.out.x * (o + 0.05) + ax * 0.3 * k, y: KNEE, z: at.z + sand.out.z * (o + 0.05) + az * 0.3 * k }];
  };
  const [dry1, wade1] = side(1), [dry2, wade2] = side(-1);
  const n = (contentOf(empireOf(st.stage)!, tide)?.given().length ?? 0) * 2;
  const w: [Walker, Walker] = [new Walker(st.stage, st.seed, 300 + n, false), new Walker(st.stage, st.seed, 301 + n, false)];
  const paths = pathsOf(st.stage);
  w[0].at(doors[0]!, 0);
  w[1].at(d2, 0);
  w[0].walk(paths.way(doors[0]!, dry1));
  w[1].walk(paths.way(d2, dry2));
  return { piece, h, w, doors: [doors[0]!, d2], dry: [dry1, dry2], wade: [wade1, wade2], keep, phase: 'down', t: 0, at: { ...at }, from: { ...at } };
}

/** One step of the fetch: true while it goes on. */
function stepCarry(st: State, c: Carry, dt: number): boolean {
  const [a, b] = c.w;
  const paths = pathsOf(st.stage);
  c.t += dt;
  if (c.phase === 'down' && a.arrived && b.arrived) {
    // Out into the water, either side of it.
    a.walk([c.wade[0]]);
    b.walk([c.wade[1]]);
    c.phase = 'wade';
  } else if (c.phase === 'wade' && a.arrived && b.arrived) {
    a.face(c.at.x, c.at.z);
    b.face(c.at.x, c.at.z);
    a.still = b.still = 'tend';
    c.phase = 'lift';
    c.t = 0;
  } else if (c.phase === 'lift' && c.t >= LIFT) {
    // Up the beach together, the first leading, the second a step behind: the piece between them.
    const k = c.keep;
    const from = { x: (c.dry[0].x + c.dry[1].x) / 2, y: CELL_H, z: (c.dry[0].z + c.dry[1].z) / 2 };
    const d = Math.hypot(k.x - from.x, k.z - from.z) || 1;
    const stop = { x: k.x - ((k.x - from.x) / d) * 0.45, z: k.z - ((k.z - from.z) / d) * 0.45 };
    const way = [from, ...paths.way(from, stop)];
    a.still = b.still = 'stand';
    a.walk(way);
    b.walk([{ x: c.at.x, y: KNEE, z: c.at.z }, ...way]);
    c.phase = 'up';
    c.t = 0;
  } else if (c.phase === 'up') {
    // The second keeps a step behind (waits a moment at first, stops once the first has).
    if (a.arrived && Math.hypot(b.x - a.x, b.z - a.z) <= APART + 0.05) {
      b.at({ x: b.x, y: b.y, z: b.z }, b.heading);
      a.face(c.keep.x, c.keep.z);
      b.face(c.keep.x, c.keep.z);
      a.still = b.still = 'tend';
      c.phase = 'set';
      c.from = { ...c.at };
      c.t = 0;
    }
  } else if (c.phase === 'set' && c.t >= LIFT) {
    a.still = b.still = 'stand';
    a.walk(paths.way({ x: a.x, z: a.z }, c.doors[0]));
    b.walk(paths.way({ x: b.x, z: b.z }, c.doors[1]));
    c.h.setMatrix(HIDDEN);
    c.phase = 'home';
  } else if (c.phase === 'home') {
    if (a.arrived) a.hide();
    if (b.arrived) b.hide();
    if (!a.shown && !b.shown) {
      a.release();
      b.release();
      c.h.release();
      return false;
    }
  }
  // The second sets off up the beach a step after the first.
  const held = c.phase === 'up' && c.t < APART / a.pace;
  a.update(dt);
  if (!held) b.update(dt);
  else b.update(0);
  // The piece: on the sand, lifted, carried between them at their hands, set down.
  const hand = 0.17 * a.look.scale;
  if (c.phase === 'lift') {
    const k = easeInOut(Math.min(1, c.t / LIFT));
    // Up off the sand and in between the two of them, at their hands.
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, my = Math.max((a.y + b.y) / 2 + hand, c.from.y + 0.12);
    c.at = { x: c.from.x + (mx - c.from.x) * k, y: c.from.y + (my - c.from.y) * k, z: c.from.z + (mz - c.from.z) * k };
  } else if (c.phase === 'up') {
    c.at = { x: (a.x + b.x) / 2, y: Math.max((a.y + b.y) / 2 + hand, c.from.y + 0.12), z: (a.z + b.z) / 2 };
  } else if (c.phase === 'set') {
    const k = easeInOut(Math.min(1, c.t / LIFT));
    c.at = { x: c.from.x + (c.keep.x - c.from.x) * k, y: c.from.y + (c.keep.y - c.from.y) * k, z: c.from.z + (c.keep.z - c.from.z) * k };
  }
  if (c.phase !== 'home') {
    const yaw = c.phase === 'up' ? Math.atan2(a.x - b.x, a.z - b.z) + Math.PI / 2 : 0.7;
    c.h.setMatrix(c.piece === 'barrel' || c.piece === 'cask' ? fly(c.at.x, c.at.y + 0.02, c.at.z, yaw, Math.PI / 2, 0, 1, M) : place(c.at.x, c.at.y, c.at.z, yaw, 1, 1, 1, M));
  }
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
  if (!st.piece || !at || st.t < COME * 0.5 || st.carry) return [];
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
        // What it held rises at the tap: no wait for the carrying.
        if ((TIDE.gold[piece] ?? 0) > 0) riseTo(st.stage, c.x, c.y + 0.2, c.z, 1);
        const n = TIDE.blocks[piece] ?? 0;
        if (n > 0) riseTo(st.stage, c.x, c.y + 0.2, c.z, n, { card: 'blocks', delay: 0.2 });
        if (st.h) {
          st.carry = fetch(st, piece, st.h);
          if (!st.carry) {
            const k = st.shape ? keptAt(st.stage, st.shape, piece) : null;
            const f = k ?? fireOf(st.stage) ?? c;
            st.up = { piece, h: st.h, from: { ...c }, to: { x: f.x, y: f.y, z: f.z }, t: 0 };
          }
        }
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
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, dressing: null, piece: null, h: null, glint: null, at: null, sand: null, sea: null, t: 0, up: null, carry: null, tag: null, untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.dressing = next.dressing ?? st.dressing;
    syncPaths(st.stage, next.shape, next.dressing ?? null);
    if (!st.carry) st.at = null;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage);
    const td = e ? contentOf(e, tide) : null;
    const lying = td?.lying() ?? null;
    const now = signals.time.seconds;
    if (st.carry && !stepCarry(st, st.carry, dt)) st.carry = null;
    // Taken with nobody to fetch it: up the beach to where it is kept, by itself.
    if (st.up) {
      const u = st.up;
      u.t += dt;
      const k = Math.min(1, u.t / UP);
      const x = u.from.x + (u.to.x - u.from.x) * easeInOut(k), z = u.from.z + (u.to.z - u.from.z) * easeInOut(k);
      u.h.setMatrix(place(x, u.from.y + (u.to.y - u.from.y) * k + arc(k) * 0.35, z, 0, 1, 1, 1, M));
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
      if (!st.carry) st.at = null;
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
    if (st.carry) {
      for (const w of st.carry.w) w.release();
      st.carry.h.release();
    }
    states.delete(st.stage);
    st.h?.release();
    st.glint?.release();
    st.up?.h.release();
    st.tag?.remove();
  },
});
