// The Fallen Tower as it is seen (Lighthouses 06): a broken stump of the old dark stone among the stones that
// fell from it, under a timber scaffold. Each 10 blocks carried up rises one course of new pale stone on the
// stump, and the scaffold climbs with them; on the fourth course the lamp is set. Lit, the scaffold is gone: a
// dark foot and four pale courses, its small lamp burning on top (the finds' own fire burns in the glass, their
// beam, smoke and pennant go from the height it tells the slot). Pale courses on a dark stump, and a scaffold,
// tell it from the plain tower, the Dry Lamp's tall glass and Firstlight from far off.
//
// It speaks for number 3 through the slot (../slot.ts, `tower: true`), so the plain tower and the plain foot
// step aside and this draws both. While its price is paid its foot is the plain one's stage (../plain.show.ts)
// without the courses of blocks on it (those go up on the tower), with only the next course's stones: three big
// pale blocks. Its one stage lantern stands at the corner by the tower, never on the seaward corners where the
// rower sets his load down (as at the Dry Lamp). Each boatload carried up is said over it once: "30 of 40
// blocks carried up".
// Caps: 4 courses, 6 fallen stones, 2 lanterns, one wisp, one line said at a time.

import { CELL_H } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { groundY } from '@/life/lights/paths';
import { sayAtSea } from '@/life/lights/sea/show';
import { fly, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { FINDS_LOOK, footLanternMesh, lanternGlowMesh, PRICE_LOOK, stageDeckMesh, stagePostMesh } from '@/parts/lights/finds';
import type { ShapePlan } from '@/resolve/plan';
import { driftWisp, spawnWisp, type Wisp } from '../plain.show';
import { FOOT, footLay } from '../price';
import { drawLighthouse, type LighthouseSeen } from '../slot';
import lines from './fallen-tower.lines';
import { N } from './fallen-tower.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** Courses: how many, blocks to one, the stump's broken top, a course's height and the shaft's radius at its foot and top. */
const COURSES = 4;
const PER = 10;
const TOWER = { stump: 1.15, course: 0.72, r0: 0.46, r1: 0.36 } as const;
const TOP = TOWER.stump + COURSES * TOWER.course;
/** The lamp on the fourth course: its gallery, glass and cap. */
const LAMP = { deck: 0.1, glass: 0.46, r: 0.27, cap: 0.36 } as const;
/** Told to the slot: the finds' fire burns low in the glass, their smoke and pennant go from the cap's top. */
const HEIGHT = { bowl: TOP + LAMP.deck + 0.1, top: TOP + LAMP.deck + LAMP.glass + LAMP.cap + 0.04 } as const;
/** The scaffold's square half-width round the shaft, and how far it stands over the work. */
const SCAFFOLD = { half: 0.56, over: 0.55 } as const;
/** The line said over the tower: how long, how far over the scaffold. */
const SAY = { life: 5, over: 1.1 } as const;
const LOOK = { glass: '#3a3f4a', lit: '#ffb84a', heart: '#fff0b8', mortar: '#a8957a' } as const;

const radius = (y: number): number => TOWER.r0 + (TOWER.r1 - TOWER.r0) * Math.min(1, y / TOP);

/** The old dark stump with its door, broken off jagged, and the stones fallen from it lying round its foot. */
function stumpMesh(lit: boolean): MeshData {
  return cached(`fallen-tower-stump-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'fallen-tower-stump' });
    b.setColor(FINDS_LOOK.towerDark).setPattern(PATTERN.stone).setInk('plinth');
    b.lathe([[0.56, 0], [0.56, 0.16], [0.5, 0.16], [0.5, 0.3], [0, 0.3]], { segments: 8, smooth: false });
    b.setColor(lit ? FINDS_LOOK.towerWarm : FINDS_LOOK.tower).setInk('stump');
    b.lathe([[TOWER.r0, 0.3], [radius(TOWER.stump), TOWER.stump], [0, TOWER.stump]], { segments: 8, smooth: false });
    b.setColor('#2b2826').setPattern(PATTERN.planks).setInk('door');
    b.boxAt([0, 0.3, TOWER.r0 - 0.03], [0.22, 0.48, 0.06]);
    // The broken top: teeth of the old wall standing round the rim (lit, the new courses stand on them).
    b.setColor(lit ? FINDS_LOOK.towerWarm : FINDS_LOOK.tower).setPattern(PATTERN.stone).setInk('teeth');
    const r = radius(TOWER.stump) - 0.06;
    [0.34, 0.16, 0.26, 0.1, 0.3].forEach((h, i) => {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      b.at(fly(Math.sin(a) * r, TOWER.stump, Math.cos(a) * r, a), () => b.boxAt([0, 0, 0], [0.26, h, 0.13]));
    });
    // The fallen stones round its foot, tipped as they lay (never on the stage's side, +X).
    b.setColor(FINDS_LOOK.tower).setInk('fallen');
    const fallen: [number, number, number, number, number][] = [
      [-0.9, 0.35, 0.3, 0.4, 0.2],
      [-0.75, -0.55, 1.1, -0.3, 0.15],
      [-0.2, 0.92, 2.0, 0.25, -0.35],
      [0.35, -0.95, 0.6, -0.2, 0.3],
      [-1.15, -0.1, 1.6, 0.1, -0.2],
      [0.15, 1.05, 2.6, -0.45, 0.1],
    ];
    fallen.forEach(([x, z, yaw, pitch, roll], i) => b.at(fly(x, 0.02, z, yaw, pitch, roll), () => b.boxAt([0, -0.04, 0], i % 2 === 0 ? [0.36, 0.2, 0.24] : [0.26, 0.17, 0.2])));
    return b.build();
  });
}

/** The courses of new pale stone standing on the stump, `n` of the four, a darker joint under each. */
function coursesMesh(n: number): MeshData {
  return cached(`fallen-tower-courses-${n}`, () => {
    const b = new MeshBuilder({ ink: 'fallen-tower-courses' });
    b.setPattern(PATTERN.stone);
    for (let i = 0; i < n; i++) {
      const y0 = TOWER.stump + i * TOWER.course, y1 = y0 + TOWER.course;
      const r0 = radius(y0), r1 = radius(y1);
      b.setColor(LOOK.mortar).setInk('joint');
      b.lathe([[r0 + 0.02, y0], [r0 + 0.02, y0 + 0.06], [0, y0 + 0.06]], { segments: 8, smooth: false });
      b.setColor(i % 2 === 0 ? PRICE_LOOK.block : PRICE_LOOK.blockShade).setInk(`course-${i}`);
      b.lathe([[r0, y0 + 0.06], [r1, y1], [0, y1]], { segments: 8, smooth: false });
    }
    return b.build();
  });
}

/** The lamp set on the fourth course: a stone gallery, a squat glass (dark, or burning) and an iron cap. From y 0. */
function lampMesh(lit: boolean): MeshData {
  return cached(`fallen-tower-lamp-${lit ? 'lit' : 'dead'}`, () => {
    const b = new MeshBuilder({ ink: 'fallen-tower-lamp' });
    b.setColor(PRICE_LOOK.block).setPattern(PATTERN.stone).setInk('gallery');
    b.lathe([[TOWER.r1, 0], [TOWER.r1 + 0.16, LAMP.deck * 0.4], [TOWER.r1 + 0.16, LAMP.deck], [0, LAMP.deck]], { segments: 8, smooth: false });
    if (lit) b.setColor(LOOK.lit).setPattern(PATTERN.glow).setInk('glass-lit');
    else b.setColor(LOOK.glass).setPattern(PATTERN.none).setInk('glass');
    b.lathe([[LAMP.r, LAMP.deck], [LAMP.r, LAMP.deck + LAMP.glass], [0, LAMP.deck + LAMP.glass]], { segments: 8 });
    if (lit) b.with({ color: LOOK.heart, ink: 'glass-heart' }, () => b.lathe([[LAMP.r + 0.005, LAMP.deck + LAMP.glass * 0.3], [LAMP.r + 0.005, LAMP.deck + LAMP.glass * 0.7]], { segments: 8 }));
    b.setColor(FINDS_LOOK.iron).setPattern(PATTERN.metal).setInk('cap');
    const y = LAMP.deck + LAMP.glass;
    b.lathe([[LAMP.r + 0.06, y], [LAMP.r + 0.06, y + 0.05], [0.05, y + LAMP.cap - 0.04], [0.03, y + LAMP.cap], [0, y + LAMP.cap]], { segments: 8 });
    return b.build();
  });
}

/** The timber scaffold round the shaft up to a little over `high`: four poles, ledgers and a working deck at the top. */
function scaffoldMesh(courses: number): MeshData {
  return cached(`fallen-tower-scaffold-${courses}`, () => {
    const b = new MeshBuilder({ ink: 'fallen-tower-scaffold' });
    const h = TOWER.stump + courses * TOWER.course + SCAFFOLD.over, s = SCAFFOLD.half;
    b.setColor(PRICE_LOOK.post).setPattern(PATTERN.planks).setInk('pole');
    for (const x of [-s, s]) for (const z of [-s, s]) b.boxAt([x, 0, z], [0.07, h, 0.07]);
    b.setInk('ledger');
    for (let y = 0.75; y < h - 0.2; y += 0.75) {
      for (const z of [-s, s]) b.boxAt([0, y, z], [2 * s + 0.08, 0.05, 0.05]);
      for (const x of [-s, s]) b.boxAt([x, y, 0], [0.05, 0.05, 2 * s + 0.08]);
    }
    // The working deck at the top, on the landward half (the seaward side stays open to the eye).
    b.setColor('#d6ab72').setInk('deck');
    b.boxAt([0, h - 0.32, -s + 0.2], [2 * s + 0.1, 0.06, 0.42]);
    // A brace across the back face, so it reads as built and not as four sticks.
    b.setColor(PRICE_LOOK.post).setInk('brace');
    b.at(fly(0, h / 2 - 0.2, -s, 0, 0, Math.atan2(h - 0.6, 2 * s)), () => b.boxAt([0, -0.025, 0], [Math.hypot(h - 0.6, 2 * s), 0.05, 0.04]));
    return b.build();
  });
}

/** The next course's stones waiting on the stage: three big pale blocks, two down and one up. */
function waitingMesh(): MeshData {
  return cached('fallen-tower-waiting', () => {
    const b = new MeshBuilder({ ink: 'fallen-tower-waiting' });
    b.setPattern(PATTERN.stone);
    b.with({ color: PRICE_LOOK.block, ink: 'waiting-a' }, () => b.boxAt([-0.17, 0, 0], [0.32, 0.24, 0.3]));
    b.with({ color: PRICE_LOOK.blockShade, ink: 'waiting-b' }, () => b.boxAt([0.17, 0, 0.02], [0.32, 0.24, 0.3]));
    b.with({ color: PRICE_LOOK.block, ink: 'waiting-c' }, () => b.at(fly(0.02, 0.24, 0, 0.3), () => b.boxAt([0, 0, 0], [0.32, 0.22, 0.28])));
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  seen: LighthouseSeen | null;
  /** Something of it changed: draw it again. */
  stale: boolean;
  things: InstanceHandle[];
  glows: { h: InstanceHandle; x: number; y: number; z: number; size: number; phase: number }[];
  wisp: Wisp;
  fire: { x: number; y: number; z: number };
  away: { x: number; z: number };
  /** The blocks last said over it (-1: none yet), and the line's unsay. */
  said: number;
  unsay: (() => void) | null;
  off: () => void;
}

function clear(st: State): void {
  for (const h of [...st.things, ...st.glows.map((g) => g.h), ...st.wisp.map((p) => p.h)]) h.release();
  st.things = [];
  st.glows = [];
  st.wisp = [];
}

/** Courses standing for `blocks` carried up: one for each 10, never more than four. */
export function coursesFor(blocks: number | undefined): number {
  return Math.max(0, Math.min(COURSES, Math.floor((blocks ?? 0) / PER)));
}

function draw(st: State): void {
  clear(st);
  const seen = st.seen, shape = st.shape;
  if (!seen || !shape) return;
  const { foot, front } = seen;
  const lit = seen.state === 'lit';
  const blocks = Math.max(0, Math.floor(seen.given.blocks ?? 0));
  const up = lit ? COURSES : coursesFor(blocks);
  const at = place(foot.x, foot.y, foot.z, front, 1, 1, 1, M);
  st.things.push(st.stage.spawnMesh(stumpMesh(lit), at));
  if (up > 0) st.things.push(st.stage.spawnMesh(coursesMesh(up), at));
  if (up === COURSES) {
    const lamp = st.stage.spawnMesh(lampMesh(lit), place(foot.x, foot.y + TOP, foot.z, front, 1, 1, 1, M));
    if (lit) lamp.setParams(1);
    st.things.push(lamp);
  }
  if (!lit) st.things.push(st.stage.spawnMesh(scaffoldMesh(up), place(foot.x, foot.y, foot.z, front, 1, 1, 1, M)));
  sayCarried(st, seen, blocks, up);
  if (seen.state !== 'contested') return;
  // Its foot while the blocks are carried up: the plain one's stage and legs, the next course's stones on it.
  const lay = footLay(foot.x, foot.z, front, {});
  const g = lay.stage, y = Math.max(foot.y, groundY(shape, g.x, g.z)) + 0.1;
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw);
  const on = (out: number, side: number): { x: number; z: number } => ({ x: g.x + fx * out + fz * side, z: g.z + fz * out - fx * side });
  st.things.push(st.stage.spawnMesh(stageDeckMesh(), place(g.x, y, g.z, g.yaw, g.wide, 1, g.deep, M)));
  for (const side of [-1, 1]) for (const out of [-1, 1]) {
    const p = on(out * (g.deep / 2 - 0.08), side * (g.wide / 2 - 0.08));
    const drop = y - 0.12 - groundY(shape, p.x, p.z);
    if (drop > 0.05) st.things.push(st.stage.spawnMesh(stagePostMesh(), place(p.x, y - 0.12, p.z, g.yaw, 1, drop + 0.15, 1, M)));
  }
  if (up < COURSES) {
    const w = on(-0.1, -(g.wide / 2 - 0.55));
    st.things.push(st.stage.spawnMesh(waitingMesh(), place(w.x, y, w.z, g.yaw, 1, 1, 1, M)));
  }
  // One lantern on the planks, at the corner by the tower (the watch fire lights the other end), and the plain
  // one's on the ground behind the tower.
  const k = FOOT.lantern;
  const posts = [{ ...on(-(g.deep / 2 - 0.1), -(g.wide / 2 - 0.1)), y, yaw: front + Math.PI / 2 }];
  const behind = lay.lanterns[2];
  if (behind) {
    const gy = groundY(shape, behind.x, behind.z);
    if (gy >= CELL_H * 0.99) posts.push({ x: behind.x, z: behind.z, y: gy, yaw: behind.yaw });
  }
  posts.forEach((p, i) => {
    st.things.push(st.stage.spawnMesh(footLanternMesh(), place(p.x, p.y, p.z, p.yaw, k, k, k, M)));
    st.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), x: p.x + Math.cos(p.yaw) * 0.2 * k, y: p.y + 0.73 * k, z: p.z - Math.sin(p.yaw) * 0.2 * k, size: k * 1.8, phase: i * 2.1 });
  });
  st.fire = { x: lay.fire.x, y, z: lay.fire.z };
  st.away = { x: Math.cos(front), z: -Math.sin(front) };
  st.glows.push({ h: st.stage.spawnMesh(lanternGlowMesh(), HIDDEN), ...st.fire, size: 2.4, phase: 0.7 });
  st.wisp = spawnWisp(st.stage);
}

/** Each boatload carried up is said over the tower once ("30 of 40 blocks carried up"); what it opens with is not. */
function sayCarried(st: State, seen: LighthouseSeen, blocks: number, up: number): void {
  const first = st.said < 0;
  if (blocks === st.said) return;
  st.said = blocks;
  if (first || seen.state !== 'contested' || blocks <= 0) return;
  const of = blocks + Math.max(0, Math.floor(seen.owed.blocks ?? 0));
  st.unsay?.();
  const { foot } = seen;
  st.unsay = sayAtSea({ ui: 'sea-carried', text: lines.line('fallen-tower.carried', { n: blocks, of }), x: foot.x, y: foot.y + TOWER.stump + up * TOWER.course + SCAFFOLD.over + SAY.over, z: foot.z, life: SAY.life }, st.stage);
}

export default defineSystem<State>({
  id: 'lights.lighthouses.fallen-tower',
  order: 45,
  create(ctx) {
    const st: State = { stage: ctx.stage, shape: null, seen: null, stale: false, things: [], glows: [], wisp: [], fire: { x: 0, y: 0, z: 0 }, away: { x: 0, z: 0 }, said: -1, unsay: null, off: () => {} };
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
  update(st, dt, signals) {
    if (st.stale) {
      st.stale = false;
      draw(st);
    }
    const seconds = signals.time.seconds;
    // The lanterns' lights waver a little, the watch fire's more (as at a plain foot).
    for (const g of st.glows) {
      const k = g.size * (1 + 0.07 * Math.sin(seconds * 7 + g.phase) + 0.04 * Math.sin(seconds * 13.1 + g.phase * 2));
      g.h.setMatrix(place(g.x, g.y, g.z, seconds * 0.3 + g.phase, k, k, k, M));
      g.h.setParams(1);
    }
    if (st.wisp.length > 0) driftWisp(st.wisp, st.fire, st.away, signals.wind(st.fire.x, st.fire.z), dt);
  },
  dispose(st) {
    st.off();
    st.unsay?.();
    clear(st);
  },
});
