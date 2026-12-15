// The Sealed Light as it is seen (Lighthouses 09): the Grey Court's tower, round and smooth in pale grey dressed
// stone on a stepped plinth, a cornice, and over its lantern a smooth stone drum and dome with a finial: the
// lantern capped, no glass anywhere. Its door is walled up in lighter blocks, and from the finial flies the
// Court's grey pennant. Beside the plain dead towers (dark, eight-sided, an iron cage on top) it reads from far off
// as something else: pale, round, closed.
//
// Broken (the Big One fell within reach: ./sealed-light.rules.ts), the seaward part of the cap is gone: the drum's
// wall stands only on the landward side with a jagged top, a broken rim of the dome over it, the lantern room open
// to the sky, and the fallen piece lies at the foot among rubble. When it breaks in view, the Big One's own fall
// comes first (the power's drawing, NUKE.fall seconds from its drop); then the cap cracks and its piece tips off
// the tower and falls to the foot, and the rubble is there when it lands. Relit, the finds' fire burns in the
// open lantern (`lamp.bowl`) and the gift's pennant flies from the broken rim (`lamp.top`).
//
// It speaks for number 9 through the slot (../slot.ts, `tower: true`): the plain tower steps aside and this draws
// it. While it is sealed, and she is near, a tag over it names the Big One and its price now.
// Caps: one tower, one cap, one fallen piece, eight rubble stones, one tag.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { num } from '@/i18n';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import powers from '@/life/lights/fighting/powers/powers.rules';
import { groundY } from '@/life/lights/paths';
import { hullOf } from '@/life/lights/sea/boat.system';
import { sayAtSea } from '@/life/lights/sea/show';
import { fly, place } from '@/life/motion/pose';
import { NUKE } from '@/life/mischief/director';
import { cached } from '@/parts/lights/art';
import type { ShapePlan } from '@/resolve/plan';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import lines from './sealed-light.lines';
import sealed, { BREAKER, N } from './sealed-light.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** Round, not eight-sided as the plain towers are. */
const ROUND = 20;
/** Heights over its foot: plinth top, shaft top, cornice top (the lantern room's floor), where the drum's wall is broken down to, the drum's top, the dome's top, the finial's. */
const H = { plinth: 0.34, shaft: 3.3, floor: 3.6, sill: 3.86, drum: 4.28, dome: 4.72, finial: 5.02 } as const;
/** Radii: the shaft at foot and top, the drum (outside, inside), the dome's springing. */
const R = { foot: 0.5, top: 0.39, drum: 0.37, inner: 0.3, dome: 0.4 } as const;
/** Told to the slot: the finds' fire burns on the lantern room's floor, their pennant flies from the broken rim. */
const HEIGHT = { bowl: H.floor + 0.18, top: H.drum + 0.12 } as const;
/** The seaward part that falls: its middle is the front (+z, angle π/2) and it spans this much of the round. */
const GAP = 3.9;
const GAP_FROM = Math.PI / 2 - GAP / 2;
/** The fall: seconds the cap holds after the Big One's drop (its own fall, then the fireball lifting off the ground so the
 *  break is seen), seconds the piece falls, how far out it lands. */
const FALL = { hold: NUKE.fall + 1.2, drop: 1.25, out: 1.15 } as const;
/** How near she comes before the tag is put up; its height over the foot. */
const TAG = { near: 24, y: 6 } as const;
const LOOK = {
  plinth: '#7f848b',
  shaft: '#a9adb2',
  course: '#8f949a',
  cornice: '#8a8f96',
  cap: '#c4c7ca',
  rim: '#b6babe',
  inside: '#686b71',
  floor: '#595b60',
  walled: '#cfd0ce',
  mortar: '#8c8f92',
  lintel: '#7a7f86',
  staff: '#5c5f66',
  pennant: '#8d929a',
} as const;

/** A thick wall of the round between radii `ri` and `ro`, heights y0 to y1, from angle t0 over `sweep`, its cut ends closed. */
function wall(b: MeshBuilder, ro: number, ri: number, y0: number, y1: number, t0: number, sweep: number, segs: number): void {
  b.lathe([[ro, y0], [ro, y1], [ri, y1], [ri, y0], [ro, y0]], { segments: segs, smooth: false, start: t0, sweep });
  if (sweep >= Math.PI * 2 - 1e-6) return;
  for (const t of [t0, t0 + sweep]) {
    const c = Math.cos(t), s = Math.sin(t);
    const a: [number, number, number] = [ri * c, y0, ri * s], o: [number, number, number] = [ro * c, y0, ro * s];
    const oo: [number, number, number] = [ro * c, y1, ro * s], ai: [number, number, number] = [ri * c, y1, ri * s];
    b.quad(a, o, oo, ai);
    b.quad(ai, oo, o, a);
  }
}

/** A piece of the dome's shell: the round from t0 over `sweep`, from its springing up to `upTo` (0 to 1 of the way to its crown). */
function domeShell(b: MeshBuilder, t0: number, sweep: number, upTo: number, segs: number): void {
  const rise = H.dome - H.drum, out: [number, number][] = [], back: [number, number][] = [];
  const steps = Math.max(2, Math.round(6 * upTo));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * upTo * (Math.PI / 2);
    out.push([R.dome * Math.cos(a), H.drum + rise * Math.sin(a)]);
    back.unshift([Math.max(0, (R.dome - 0.06) * Math.cos(a)), H.drum + (rise - 0.06) * Math.sin(a)]);
  }
  b.lathe([...out, ...back, out[0]!], { segments: segs, smooth: true, start: t0, sweep });
}

/** The tower to the lantern room's floor: plinth, shaft with two courses, its walled-up door, the cornice. */
function towerMesh(): MeshData {
  return cached('sealed-light-tower', () => {
    const b = new MeshBuilder({ ink: 'sealed-light-tower' });
    b.setColor(LOOK.plinth).setPattern(PATTERN.stone).setInk('plinth');
    b.lathe([[R.foot + 0.12, 0], [R.foot + 0.12, 0.17], [R.foot + 0.05, 0.17], [R.foot + 0.05, H.plinth], [0, H.plinth]], { segments: ROUND, smooth: false });
    b.setColor(LOOK.shaft).setInk('shaft');
    b.lathe([[R.foot, H.plinth], [R.top, H.shaft], [0, H.shaft]], { segments: ROUND });
    b.setColor(LOOK.course).setInk('course');
    for (const y of [1.4, 2.45]) {
      const r = R.foot + (R.top - R.foot) * ((y - H.plinth) / (H.shaft - H.plinth)) + 0.025;
      b.lathe([[r, y], [r, y + 0.07], [0, y + 0.07]], { segments: ROUND, smooth: false });
    }
    // The door, walled up: a dark lintel over three courses of pale blocks, proud of the wall.
    const dz = R.foot - 0.03;
    b.setColor(LOOK.mortar).setPattern(PATTERN.none).setInk('door');
    b.boxAt([0, H.plinth, dz], [0.3, 0.58, 0.05]);
    b.setColor(LOOK.walled).setPattern(PATTERN.stone).setInk('walled');
    for (let row = 0; row < 3; row++) {
      const y = H.plinth + 0.01 + row * 0.185;
      const xs = row % 2 === 0 ? [-0.068, 0.068] : [-0.1, 0, 0.1];
      for (const x of xs) b.boxAt([x, y, dz + 0.02], [row % 2 === 0 ? 0.125 : 0.085, 0.17, 0.05]);
    }
    b.setColor(LOOK.lintel).setInk('lintel');
    b.boxAt([0, H.plinth + 0.58, dz + 0.01], [0.38, 0.09, 0.07]);
    b.setColor(LOOK.cornice).setInk('cornice');
    b.lathe([[R.top, H.shaft], [R.top + 0.13, H.shaft + 0.13], [R.top + 0.13, H.floor], [0, H.floor]], { segments: ROUND, smooth: false });
    return b.build();
  });
}

/** The finial over the dome, its staff and the Court's grey pennant (from the crown). */
function finial(b: MeshBuilder): void {
  b.setColor(LOOK.rim).setPattern(PATTERN.none).setInk('finial');
  b.lathe([[0.07, H.dome - 0.03], [0.09, H.dome + 0.06], [0.04, H.dome + 0.15], [0.06, H.finial - 0.08], [0, H.finial]], { segments: 10 });
  b.setColor(LOOK.staff).setPattern(PATTERN.metal).setInk('staff');
  b.boxAt([0, H.finial - 0.02, 0], [0.025, 0.62, 0.025]);
  b.setColor(LOOK.pennant).setPattern(PATTERN.cloth).setInk('pennant');
  const y = H.finial + 0.58;
  for (const s of [1, -1]) b.tri([0, y, 0.012 * s], [0.5, y - 0.1, 0.012 * s], [0, y - 0.22, 0.012 * s]);
  b.tri([0, y, 0.012], [0, y - 0.22, 0.012], [0.5, y - 0.1, 0.012]);
  b.tri([0, y, -0.012], [0.5, y - 0.1, -0.012], [0, y - 0.22, -0.012]);
}

/** The cap whole: the drum from the floor, its dome, the finial and pennant. */
function capMesh(): MeshData {
  return cached('sealed-light-cap', () => {
    const b = new MeshBuilder({ ink: 'sealed-light-cap' });
    b.setColor(LOOK.cap).setPattern(PATTERN.stone).setInk('drum');
    b.lathe([[R.drum, H.floor], [R.drum, H.drum], [0, H.drum]], { segments: ROUND });
    b.setColor(LOOK.rim).setPattern(PATTERN.none).setInk('rim');
    b.lathe([[R.dome + 0.04, H.drum - 0.05], [R.dome + 0.04, H.drum + 0.02], [0, H.drum + 0.02]], { segments: ROUND, smooth: false });
    b.setColor(LOOK.cap).setInk('dome');
    domeShell(b, 0, Math.PI * 2, 1, ROUND);
    finial(b);
    return b.build();
  });
}

/** How high the broken wall stands at step `i` of the round (0 to 1 between the sill and the drum's top): jagged, highest landward. */
function jag(i: number, n: number): number {
  const u = i / (n - 1), edge = Math.min(u, 1 - u) * 2;
  return Math.min(1, 0.25 + edge * 1.3 + ((i * 7) % 5) * 0.06);
}

/** What stands once it is broken: the lantern room's dark floor and inside, the drum's low wall all round, and landward its jagged wall and a broken rim of the dome. */
function remainsMesh(): MeshData {
  return cached('sealed-light-remains', () => {
    const b = new MeshBuilder({ ink: 'sealed-light-remains' });
    b.setColor(LOOK.floor).setPattern(PATTERN.stone).setInk('floor');
    b.lathe([[R.inner, H.floor + 0.02], [0, H.floor + 0.02]], { segments: ROUND, smooth: false });
    b.setColor(LOOK.cap).setInk('sill');
    wall(b, R.drum, R.inner, H.floor, H.sill, 0, Math.PI * 2, ROUND);
    const left = Math.PI * 2 - GAP, from = GAP_FROM + GAP, steps = 9;
    for (let i = 0; i < steps; i++) {
      const t = from + (left * i) / steps, k = jag(i, steps);
      b.setColor(LOOK.cap).setInk('wall');
      wall(b, R.drum, R.inner, H.sill, H.sill + (H.drum - H.sill) * k, t, left / steps, 1);
      if (k < 0.99) continue;
      b.setColor(LOOK.rim).setPattern(PATTERN.none).setInk('rim');
      wall(b, R.dome + 0.04, R.inner, H.drum - 0.05, H.drum + 0.02, t, left / steps, 1);
      b.setColor(LOOK.cap).setPattern(PATTERN.stone).setInk('dome');
      domeShell(b, t, left / steps, 0.3 + ((i * 3) % 4) * 0.12, 1);
    }
    // Its inside, dark: the far wall seen through the gap.
    b.setColor(LOOK.inside).setPattern(PATTERN.none).setInk('inside');
    b.lathe([[R.inner - 0.01, H.drum - 0.02], [R.inner - 0.01, H.floor + 0.02]], { segments: ROUND, smooth: false, start: from, sweep: left });
    return b.build();
  });
}

/** Where the fallen piece's own origin is in the tower (its middle), so it turns about itself as it falls. */
const PIECE = { y: (H.sill + H.dome) / 2, z: R.drum * 0.55 } as const;

/** The piece that falls: the seaward drum wall above the sill, the dome over it, the finial and pennant; about its middle. */
function pieceMesh(): MeshData {
  return cached('sealed-light-piece', () => {
    const b = new MeshBuilder({ ink: 'sealed-light-piece' });
    b.at(place(0, -PIECE.y, -PIECE.z, 0, 1, 1, 1), () => {
    b.setColor(LOOK.cap).setPattern(PATTERN.stone).setInk('drum');
    wall(b, R.drum, R.inner, H.sill, H.drum, GAP_FROM, GAP, 10);
    b.setColor(LOOK.rim).setPattern(PATTERN.none).setInk('rim');
    wall(b, R.dome + 0.04, R.inner, H.drum - 0.05, H.drum + 0.02, GAP_FROM, GAP, 10);
    b.setColor(LOOK.cap).setPattern(PATTERN.stone).setInk('dome');
    domeShell(b, GAP_FROM, GAP, 1, 10);
    b.setColor(LOOK.inside).setPattern(PATTERN.none).setInk('inside');
    b.lathe([[R.inner - 0.01, H.drum - 0.02], [R.inner - 0.01, H.sill]], { segments: 10, smooth: false, start: GAP_FROM, sweep: GAP });
    finial(b);
    });
    return b.build();
  });
}

/** A rubble stone of the cap's: a squat block, one of three shapes. */
function rubbleMesh(k: number): MeshData {
  return cached(`sealed-light-rubble-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sealed-light-rubble' });
    b.setColor(k === 1 ? LOOK.rim : LOOK.cap).setPattern(PATTERN.stone).setInk('rubble');
    const [w, h, d] = k === 0 ? [0.26, 0.14, 0.2] : k === 1 ? [0.18, 0.11, 0.16] : [0.32, 0.1, 0.14];
    b.boxAt([0, 0, 0], [w, h, d]);
    b.at(fly(w * 0.25, h * 0.6, 0, 0.7, 0.2), () => b.boxAt([0, 0, 0], [w * 0.5, h * 0.6, d * 0.6]));
    return b.build();
  });
}

/** Rubble at the foot, seaward: [out along the front, to the side, size, shape, yaw]. */
const RUBBLE: readonly [number, number, number, number, number][] = [
  [0.82, -0.38, 1, 0, 0.4], [0.95, 0.42, 0.9, 1, 1.9], [0.7, 0.62, 0.8, 2, 2.6], [1.35, 0.15, 1.1, 1, 0.9],
  [0.66, -0.7, 0.85, 2, 3.4], [1.5, -0.55, 0.75, 0, 5.1], [0.6, 0.05, 0.7, 2, 4.2], [1.2, 0.8, 0.95, 0, 1.2],
];

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  empire: Empire | null;
  /** Its cap broken, as the rules have it. */
  broken: boolean;
  /** Seconds since it broke in view (negative while the Big One still falls), or null when it is not falling now. */
  falling: number | null;
  stale: boolean;
  things: InstanceHandle[];
  piece: InstanceHandle | null;
  /** The fallen piece's pose on the tower and where it comes to rest. */
  from: { x: number; y: number; z: number; yaw: number };
  rest: { x: number; y: number; z: number; yaw: number };
  unsay: (() => void) | null;
  off: () => void;
}

function clear(st: State): void {
  for (const h of st.things) h.release();
  st.piece?.release();
  st.things = [];
  st.piece = null;
}

/** Drawn as it is now: sealed (the cap whole), or broken (the remains, the fallen piece at its foot or falling, the rubble). */
function draw(st: State): void {
  clear(st);
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  const { foot, front } = seen;
  const at = (out: number, side: number): { x: number; z: number } => {
    const fx = Math.sin(front), fz = Math.cos(front);
    return { x: foot.x + fx * out + fz * side, z: foot.z + fz * out - fx * side };
  };
  st.things.push(st.stage.spawnMesh(towerMesh(), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M)));
  const sealedNow = !st.broken && seen.state !== 'lit';
  const fallingNow = st.falling !== null && st.falling < 0;
  if (sealedNow || fallingNow) st.things.push(st.stage.spawnMesh(capMesh(), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M)));
  if (sealedNow) return;
  if (!fallingNow) st.things.push(st.stage.spawnMesh(remainsMesh(), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M)));
  const on = at(PIECE.z, 0);
  st.from = { x: on.x, y: foot.y + PIECE.y, z: on.z, yaw: front };
  const down = at(FALL.out, -0.15);
  const ground = Math.max(SEA_Y - 0.12, groundY(shape, down.x, down.z));
  st.rest = { x: down.x, y: ground + 0.22, z: down.z, yaw: front + 0.35 };
  st.piece = st.stage.spawnMesh(pieceMesh(), HIDDEN);
  pose(st);
  if (st.falling !== null && st.falling < FALL.drop) return;
  rubble(st, at);
}

function rubble(st: State, at: (out: number, side: number) => { x: number; z: number }): void {
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  for (const [out, side, size, k, yaw] of RUBBLE) {
    const p = at(out, side);
    const y = Math.max(SEA_Y - 0.06, groundY(shape, p.x, p.z));
    st.things.push(st.stage.spawnMesh(rubbleMesh(k), fly(p.x, y - 0.02, p.z, yaw, 0.12 * (k - 1), 0.08 * k, size, M)));
  }
}

/** The fallen piece where it is: on the tower until it cracks, then tipping seaward off it and down to the foot, then at rest. */
function pose(st: State): void {
  if (!st.piece) return;
  const t = st.falling;
  const u = t === null ? 1 : Math.max(0, Math.min(1, t / FALL.drop));
  const g = u * u, a = st.from, b = st.rest;
  // It tips out over the edge first (slowly), then falls; it turns over on its way down.
  const out = Math.min(1, u * 1.6);
  const x = a.x + (b.x - a.x) * out, z = a.z + (b.z - a.z) * out;
  const y = a.y + (b.y - a.y) * g;
  st.piece.setMatrix(fly(x, y, z, a.yaw + (b.yaw - a.yaw) * u, 1.75 * Math.min(1, u * 1.2), 0.3 * u, 1, M));
}

/** The tag over the tower while it is sealed and she is near: the Big One and its price now. */
function tag(st: State, e: Empire | null): void {
  const seen = st.seen;
  const hull = hullOf(st.stage);
  const want = !!seen && !!e && !st.broken && seen.state !== 'lit' && !!hull && Math.hypot(hull.x - seen.foot.x, hull.z - seen.foot.z) <= TAG.near;
  if (want && !st.unsay && seen && e) {
    const gold = contentOf(e, powers)?.price(BREAKER) ?? 0;
    st.unsay = sayAtSea({ ui: 'sea-guarded', text: lines.line('sealed-light.guarded', { gold: num(Math.floor(gold)) }), x: seen.foot.x, y: seen.foot.y + TAG.y, z: seen.foot.z, life: 1e9 }, st.stage);
  } else if (!want && st.unsay) {
    st.unsay();
    st.unsay = null;
  }
}

export default defineSystem<State>({
  id: 'lights.lighthouses.sealed-light',
  order: 45,
  create(ctx) {
    const zero = { x: 0, y: 0, z: 0, yaw: 0 };
    const st: State = { stage: ctx.stage, shape: null, seen: null, empire: null, broken: false, falling: null, stale: false, things: [], piece: null, from: zero, rest: zero, unsay: null, off: () => {} };
    st.off = drawLighthouse({
      n: N,
      tower: true,
      lamp: HEIGHT,
      show(seen, stage) {
        if (stage !== st.stage) return;
        st.seen = seen;
        st.stale = true;
      },
    });
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    st.stale = true;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    const broken = !!e && !!contentOf(e, sealed)?.broken();
    if (e !== st.empire) {
      // A town opened (or another): as it is, no fall.
      st.empire = e;
      st.broken = broken;
      st.falling = null;
      st.unsay?.();
      st.unsay = null;
      st.stale = true;
    } else if (broken !== st.broken) {
      st.broken = broken;
      // Broken in view: the Big One's fall first, then the cap's.
      st.falling = broken ? -FALL.hold : null;
      st.stale = true;
    }
    if (st.falling !== null) {
      const was = st.falling;
      st.falling += dt;
      if ((was < 0 && st.falling >= 0) || (was < FALL.drop && st.falling >= FALL.drop)) st.stale = true;
      if (st.falling >= FALL.drop + 0.5) st.falling = null;
    }
    if (st.stale) {
      st.stale = false;
      draw(st);
    } else if (st.falling !== null && st.falling >= 0) pose(st);
    tag(st, e);
  },
  dispose(st) {
    st.off();
    st.unsay?.();
    clear(st);
  },
});
