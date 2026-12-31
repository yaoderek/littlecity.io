// The lights as they stand in the world (Lighthouses 10). Owner: Lighthouses.
//
//   dark     a proper lighthouse gone to ruin, solid, seen over the mist from far off as a wonder is (render/mist.ts
//            `setTowerBoxes`), gulls wheeling round its dead lamp
//   lighting ./towers.ts LIGHTING: the spark, the lamp catching in a flare, the paint and the windows with it, the birds
//            going up, the beam reaching out and sweeping right round
//   lit      its lamp's glow and a great warm beam turning slowly, by day too, over the mist, seen from very far
//
// A wonder is its own tower: lit, its topmost lantern burns and turns a beam as they do. The Great Lighthouse wears a
// crown of rays, one for each wonder it needs, each burning once a wonder is lit: how far she is, seen from the sea.
//
// It also tells each light's own things (./slot.ts: the keeper's hut, the wreckers' false light, the Fallen Tower in its
// pieces) what to draw. Nothing here is saved.
// Caps: a tower's gulls 3/2/0 while dark, 1/1/0 lit, 7/4/0 more as it is lit; at the rough levels no night pool.

import type { Mat4Like } from '@/core/mat4';
import { CELL_H, key } from '@/core/grid';
import { hash } from '@/core/rand';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire, Lighthouse } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { findsOf, tellFinds } from '@/life/lights/finds/finds';
import { beaconLay } from '@/life/lights/finds/layout';
import { SeaGull } from '@/life/lights/sea/life/seabirds';
import { seaOf } from '@/life/lights/sea/show';
import { appView, capFor, rough } from '@/life/lights/view';
import { firelightMesh } from '@/life/mischief/meshes';
import { easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { glintMesh } from '@/parts/lights/art';
import { PIECES } from '@/parts/lights/great/chain';
import { lampGlowMesh, rayMesh, towerBeamMesh, towerCut, towerMesh, towerOutline, towerSize, type TowerLook } from '@/parts/lights/lighthouse';
import { lightRing, litBy } from '@/render/light-ring';
import { setTowerBoxes } from '@/render/mist';
import type { ShapePlan } from '@/resolve/plan';
import { slotOf } from '@/world/big/chart';
import { ruinStage } from '@/world/damage';
import { cellsOfKind } from '@/world/standing';
import gun from '../sea/acts/gun.rules';
import { noseOf } from '../sea/missile/flight';
import { missileOn } from '../sea/missile/pilot';
import { standSolid } from '../fighting/blast/solid';
import { PLATEAU } from '../wonders/great-lighthouse';
import { greatOnWonder } from './chain';
import { crushOn, landFrom } from './fall/land';
import { Falling, UP } from './fall/falling';
import { blowAt, takeBlows, tellDown } from './fall/falls';
import { drawingOf, tell, type LighthouseSeen } from './slot';
import fallen, { N as FALLEN } from './fallen-tower/fallen-tower.rules';
import { beamAt, lampAt, LIGHTING, towerLook, wonderLamps } from './towers';
import { canWait } from '../late';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** Seconds between looks at the lights (a change in the rules is looked at at once). */
const LOOK = 0.5;
/** How near (columns) a landing's steps must lie to be this tower's. */
const STEPS = 10;
/** Columns round a dark tower's foot that stand over the mist with it: its rock. */
const BOX = 3.5;
/**
 * The lit lamp: the beam's seconds for a turn, its strength by day and by night, how it fades while it points at the eye
 * (radians); the glow's size (columns) and the least share of its distance it is seen at, its strength; a wonder's and
 * the Great one's beam, and the chain's near towers', that many times a tower's; the Great Lighthouse's glow (columns), and how far toward the eye it lies
 * (clear of its lantern house).
 */
/** The Great Lighthouse's first gate looks toward home, up the street from its harbour (radians). */
const GATE = Math.PI * 1.25;
const LAMP = { turn: 24, day: 0.8, night: 1, gone: 0.22, full: 0.5, glow: 1.5, least: 0.016, strong: 0.85, wonder: 3.6, great: 4, chain: 1.7, vast: 11, out: 7 } as const;
/** The Great Lighthouse's crown: its rays' length (columns), how far they rise from level (radians), a burning one's strength and a dark one's. */
const CROWN = { long: 34, rise: 0.5, lit: 1.15, dark: 0.13, slow: 90 } as const;

interface Tower {
  l: Lighthouse;
  look: TowerLook | null;
  foot: { x: number; y: number; z: number; yaw: number };
  lamp: { x: number; y: number; z: number };
  mesh: InstanceHandle | null;
  /** What `mesh` is drawn as. */
  drawn: 'dead' | 'lit' | null;
  /** Seconds since it was lit; -1 dark; Infinity lit before it was drawn. */
  t: number;
  gulls: SeaGull[];
  startled: { g: SeaGull; from: number }[];
  glow: InstanceHandle | null;
  spark: InstanceHandle | null;
  beam: InstanceHandle | null;
  pool: InstanceHandle | null;
  rays: InstanceHandle[];
  seed: number;
  /** (Fighting 38) Cut and ready to break, broken, or going up again; how far its lamp is back since (0 to 1). */
  fall: Falling | null;
  lampBack: number;
  /** Its whole drawing is hidden. */
  gone: boolean;
  /** (Fighting 38) Her balls on it since it last broke, and the seconds since the last. */
  balls: { n: number; since: number };
}

interface State {
  stage: LifeStage;
  seed: number;
  shape: ShapePlan | null;
  empire: Empire | null;
  offs: (() => void)[];
  towers: Map<string, Tower>;
  told: Map<number, string>;
  /** The wonders' own lanterns (./towers.ts `wonderLamps`), once asked. */
  lamps: ReturnType<typeof wonderLamps> | null;
  again: number;
  /** Her balls already counted. */
  counted: WeakSet<object>;
}

const states = new WeakMap<LifeStage, State>();

/** Where a light's lamp hangs (world units), its foot, and how many seconds ago it was lit (Infinity: long since; -1: dark), or null: not drawn. */
export function lampOf(stage: LifeStage, id: string): { x: number; y: number; z: number; foot: number; t: number } | null {
  const w = states.get(stage)?.towers.get(id);
  return w ? { ...w.lamp, foot: w.foot.y, t: w.t } : null;
}

/** (Look 12) A light whose lighting is told by a film's clock: the seconds into it (./towers.ts LIGHTING). Null: over, it burns. */
const clocks = new Map<string, number>();
export function lampClock(id: string, t: number | null): void {
  if (t !== null) return void clocks.set(id, t);
  if (clocks.delete(id)) done.add(id);
}
const done = new Set<string>();

/** For tests and pictures: the lights drawn. */
export function towersOn(stage: LifeStage): { id: string; look: TowerLook | null; drawn: 'dead' | 'lit' | null; t: number }[] {
  return [...(states.get(stage)?.towers.values() ?? [])].map((w) => ({ id: w.l.id, look: w.look, drawn: w.drawn, t: w.t }));
}

function release(w: Tower): void {
  for (const h of [w.mesh, w.glow, w.spark, w.beam, w.pool, ...w.rays]) h?.release();
  w.fall?.release();
  for (const g of [...w.gulls, ...w.startled.map((q) => q.g)]) g.release();
}

function clear(st: State): void {
  for (const id of st.towers.keys()) {
    standSolid(id, null);
    tellDown(st.stage, id, null);
  }
  for (const w of st.towers.values()) release(w);
  st.towers.clear();
  for (const n of st.told.keys()) drawingOf(n)?.show(null, st.stage);
  st.told.clear();
  setTowerBoxes([]);
}

/** Where a light's lamp and foot are in this world. Null: a wonder with no lantern of its own. */
function stand(st: State, l: Lighthouse): Pick<Tower, 'look' | 'foot' | 'lamp'> | null {
  const shape = st.shape!;
  const slot = l.id.startsWith('wonder-') ? l.id.slice(7) : l.step === 'great' && greatOnWonder(l.x, l.z) ? 'great-lighthouse' : null;
  // (Lighthouses 11) The Great Lighthouse's tower is drawn on its island's plateau.
  if (slot === 'great-lighthouse') {
    const at = slotOf(slot)!, foot = { x: at.x, y: PLATEAU * CELL_H, z: at.z, yaw: GATE };
    return { look: 'pharos', foot, lamp: { x: foot.x, y: foot.y + towerSize('pharos').lamp, z: foot.z } };
  }
  if (slot) {
    st.lamps ??= wonderLamps(cellsOfKind(shape.world, 'lighthouse').map((c) => [c, { kind: 'lighthouse' }] as const));
    const lamp = st.lamps.get(slot);
    return lamp ? { look: null, foot: { x: lamp.x, y: 0, z: lamp.z, yaw: 0 }, lamp } : null;
  }
  const look = towerLook(l);
  if (!look) return null;
  const foot = beaconLay(shape, { x: Math.floor(l.x), z: Math.floor(l.z) }).foot;
  return { look, foot, lamp: { x: foot.x, y: foot.y + towerSize(look).lamp, z: foot.z } };
}

/** Every light looked at afresh: those new to the world stood up, a lit one's lamp set going, each one's own things told. */
function look(st: State): void {
  const e = st.empire!;
  const status = findsOf(st.stage)?.rules.status;
  const boxes: [number, number, number, number][] = [];
  for (const l of e.lighthouses()) {
    if (l.kind === 'fort') continue;
    let w = st.towers.get(l.id);
    if (!w) {
      const at = stand(st, l);
      if (!at) continue;
      w = { l, ...at, mesh: null, drawn: null, t: l.state === 'lit' ? Infinity : -1, gulls: [], startled: [], glow: null, spark: null, beam: null, pool: null, rays: [], seed: hash(st.seed, 'light', l.id), fall: null, lampBack: 1, gone: false, balls: { n: 0, since: 0 } };
      st.towers.set(l.id, w);
    }
    w.l = l;
    if (l.state === 'lit' && w.t < 0) w.t = 0;
    // (Lighthouses 11) No ball passes it. (The Fallen Tower: its stump only, till it is raised.)
    if (w.look) {
      const outline = towerOutline(w.look, l.n !== FALLEN || w.t >= 0 || (contentOf(e, fallen)?.up() ?? 0) > 0);
      standSolid(l.id, { x: w.foot.x, z: w.foot.z, foot: w.foot.y, outline: w.fall && !w.fall.whole ? w.fall.outline(outline) : outline });
    }
    if (w.look && w.look !== 'pharos' && w.t < 0) boxes.push([w.foot.x - BOX, w.foot.z - BOX, w.foot.x + BOX, w.foot.z + BOX]);
    if (w.look) tell(st.told, l.n, status?.(l.id).found || l.state === 'lit' ? { n: l.n, id: l.id, state: l.state, foot: { x: w.foot.x, y: w.foot.y, z: w.foot.z }, front: frontOf(st, w.foot) } : null, st.stage);
  }
  setTowerBoxes(boxes);
}

/** The side a light is come to from: the landing's steps nearest its foot; with none in sight, the side of her berth. */
function frontOf(st: State, foot: { x: number; z: number }): LighthouseSeen['front'] {
  let to: { x: number; z: number } | null = null, best = STEPS;
  for (const p of seaOf(st.stage)?.steps ?? []) {
    const d = Math.hypot(p.x - foot.x, p.z - foot.z);
    if (d < best) [best, to] = [d, p];
  }
  to ??= seaOf(st.stage)?.voyage.berth ?? null;
  return to ? Math.atan2(to.x - foot.x, to.z - foot.z) : 0;
}

/** The way from a point to the eye: what a flat glow turns to, and how far the eye is (columns; the builder's view: 0). */
function eyeFrom(p: { x: number; y: number; z: number }): { yaw: number; pitch: number; far: number } {
  const view = appView();
  const eye = view?.getEyeCamera?.() as { eye: readonly number[] } | null | undefined;
  if (eye) {
    const dx = eye.eye[0]! - p.x, dy = eye.eye[1]! - p.y, dz = eye.eye[2]! - p.z, flat = Math.hypot(dx, dz);
    return { yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, flat), far: Math.hypot(flat, dy) };
  }
  const cam = view?.getCamera?.();
  return cam ? { yaw: (cam.yaw * Math.PI) / 180, pitch: (cam.pitch * Math.PI) / 180, far: 0 } : { yaw: Math.PI / 4, pitch: 0.6, far: 0 };
}

function drawLamp(st: State, w: Tower, signals: Signals): void {
  const { x, y, z } = w.lamp;
  const s = signals.time.seconds, night = 1 - signals.time.light;
  const lamp = (w.fall && !w.fall.whole) || (!w.look && w.gone) ? { glow: 0, spark: 0, lit: false } : w.t < 0 ? { glow: 0, spark: 0, lit: false } : w.t === Infinity ? { glow: w.lampBack, spark: 0, lit: true } : lampAt(w.t);
  const by = litBy(x, z);
  // (Led by the ending it takes as a lamp does, without the flare that would fill the picture.)
  lamp.glow = Math.min(lamp.glow, w.look === 'pharos' && clocks.has(w.l.id) ? 1.15 : 9) * by;
  const eye = eyeFrom(w.lamp);
  const vast = w.look === 'pharos';
  const chain = w.look === 'stripes' || w.look === 'stone' || w.look === 'rock';
  const big = chain ? LAMP.chain : w.look === 'harbour' ? 1 : w.l.step === 'great' ? LAMP.great : LAMP.wonder;
  if (lamp.spark > 0.01) {
    w.spark ??= st.stage.spawnMesh(glintMesh(), HIDDEN);
    const k = 3.4 * lamp.spark * Math.sqrt(big);
    w.spark.setMatrix(place(x, y, z, s * 3, k, k, k, M));
  } else w.spark?.setMatrix(HIDDEN);
  if (lamp.glow <= 0.01) {
    w.glow?.setMatrix(HIDDEN);
    w.beam?.setMatrix(HIDDEN);
    w.pool?.setMatrix(HIDDEN);
    return;
  }
  w.glow ??= st.stage.spawnMesh(lampGlowMesh(), HIDDEN);
  const breath = 1 + 0.03 * Math.sin(s * 1.7 + w.seed % 7);
  const size = Math.max(vast ? LAMP.vast : LAMP.glow * Math.sqrt(big), eye.far * LAMP.least) * lamp.glow * breath;
  // (A little toward the eye, so it lies over the lantern's bars and roof.)
  const off = vast ? LAMP.out : 0.75 * Math.min(1.7, big), c = Math.cos(eye.pitch);
  w.glow.setMatrix(fly(x + Math.sin(eye.yaw) * c * off, y + Math.sin(eye.pitch) * off, z + Math.cos(eye.yaw) * c * off, eye.yaw, eye.pitch, 0, size, M));
  w.glow.setParams(LAMP.strong * Math.min(1.1, lamp.glow), 0, -2);
  // The beam: never pointing straight at the eye (it would lie over the whole picture).
  const { out, ahead } = w.t === Infinity ? { out: 1, ahead: 0 } : beamAt(w.t);
  const yaw = ((s / LAMP.turn) % 1) * Math.PI * 2 + (w.seed % 628) / 100 + ahead;
  const turned = Math.abs(Math.atan2(Math.sin(yaw - eye.yaw), Math.cos(yaw - eye.yaw)));
  const away = Math.max(0, Math.min(1, (turned - LAMP.gone) / (LAMP.full - LAMP.gone)));
  const strong = (LAMP.day + (LAMP.night - LAMP.day) * night) * away * (w.t === Infinity ? w.lampBack : 1 + 0.5 * Math.max(0, 1 - w.t / LIGHTING.over)) * by;
  if (out > 0.01 && strong > 0.01) {
    w.beam ??= st.stage.spawnMesh(towerBeamMesh(), HIDDEN);
    w.beam.setMatrix(place(x, y, z, yaw, big, big, big * out, M));
    w.beam.setParams(strong, 0, -1);
  } else w.beam?.setMatrix(HIDDEN);
  // By night a warm pool at a tower's foot.
  if (w.look && !vast && night > 0.05 && !rough()) {
    w.pool ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
    w.pool.setMatrix(place(x, w.foot.y - 0.1, z, 0, 4.4, 1.2, 4.4, M));
    w.pool.setParams(0.12 * night * Math.min(1, lamp.glow));
  } else w.pool?.setMatrix(HIDDEN);
}

/** The Great Lighthouse's crown: one ray for each wonder it needs, those lit burning; awake and lit, they turn. */
function drawCrown(st: State, w: Tower, signals: Signals): void {
  if (w.fall && !w.fall.whole) return void w.rays.forEach((h) => h.setMatrix(HIDDEN));
  const { lit, need, awake } = st.empire!.lightsLit();
  // (Lit, but its lamp not yet caught: as it was.)
  const burns = w.l.state === 'lit' && (clocks.get(w.l.id) ?? Infinity) >= LIGHTING.catch;
  const on = burns ? need : Math.min(lit, need);
  const turn = burns ? (signals.time.seconds / CROWN.slow) * Math.PI * 2 : 0;
  const pulse = awake && w.l.state !== 'lit' ? 1 + 0.18 * Math.sin(signals.time.seconds * 2.2) : 1;
  // (In the dark before it takes, they are out with every other light.)
  const seen = burns ? 1 : 1 - (lightRing()?.held ?? 0);
  while (w.rays.length < need) w.rays.push(st.stage.spawnMesh(rayMesh(), HIDDEN));
  for (let i = 0; i < w.rays.length; i++) {
    const h = w.rays[i]!;
    // (The newest ray reaches out as its wonder is lit.)
    const now = (raysOut.get(h) ?? (i < on ? 1 : 0));
    const next = now + ((i < on ? 1 : 0) - now) * 0.03;
    raysOut.set(h, next);
    const long = CROWN.long * (0.55 + 0.45 * next) * pulse, wide = long * 1.25;
    fly(w.lamp.x, w.lamp.y, w.lamp.z, turn + ((i + 0.5) / need) * Math.PI * 2, CROWN.rise, 0, 1, M);
    for (const k of [0, 1, 2, 4, 5, 6]) M[k]! *= wide;
    for (const k of [8, 9, 10]) M[k]! *= long;
    h.setMatrix(M);
    h.setParams((CROWN.dark + (CROWN.lit - CROWN.dark) * next) * seen, 0, -1);
  }
}
const raysOut = new WeakMap<InstanceHandle, number>();

function drawGulls(st: State, w: Tower, dt: number): void {
  if (!w.look) return;
  const dark = w.t < 0;
  if (w.fall && !w.fall.whole) return void w.gulls.splice(0).forEach((g) => g.release());
  const want = dark ? capFor(3, 2, 0) : capFor(1, 1, 0);
  const tall = towerSize(w.look).top;
  while (w.gulls.length < want) w.gulls.push(new SeaGull(st.stage, hash(w.seed, 'gull', w.gulls.length), w.gulls.length, 3));
  // Lit: they go up in a flock, crying, wider and higher, and are gone; one stays.
  if (w.t >= LIGHTING.catch && w.t < LIGHTING.catch + 1 && w.startled.length === 0 && w.gulls.length > want) {
    for (const g of w.gulls.splice(want)) w.startled.push({ g, from: 1 });
    for (let i = 0; i < capFor(7, 4, 0); i++) w.startled.push({ g: new SeaGull(st.stage, hash(w.seed, 'up', i), i, 7), from: 0.15 });
    for (const q of w.startled) q.g.flurry = 5;
  }
  const { x, y, z } = w.lamp;
  w.gulls.forEach((g, i) => g.wheel(x, z, dt, { sits: false, wide: 0.75 + 0.3 * i, lift: y - tall * 0.12 + i * 0.7 }, rough()));
  if (w.startled.length === 0) return;
  const k = (w.t - LIGHTING.catch) / 9;
  if (k >= 1) {
    for (const q of w.startled) q.g.release();
    w.startled = [];
    return;
  }
  w.startled.forEach((q, i) => q.g.wheel(x + k * 14, z - k * 10, dt, { sits: false, wide: q.from + easeOut(k) * (3 + (i % 3)), lift: y - 1.5 + easeOut(k) * (6 + (i % 4) * 1.3) }, rough()));
}

/** A missile's tower is made ready to break from this far (columns), and this near its nose (its cosine). */
const AIMED = { far: 420, nose: 0.86 } as const;
/** Her cannon's balls that bring down what they hit (a galleon's broadside and a bit; the Great Lighthouse two), forgotten after so many seconds with none; the stones one last ball bursts. */
const BALLS = { small: 8, great: 12, forgot: 90, near: 1.5, reach: 2.4 } as const;

/** A bomb from above bursts at this share of the height still standing. */
const THROUGH = 0.62;

/** How far a point is from a tower's wall as it stood whole (columns). */
function offWall(w: Tower, look: TowerLook, b: { x: number; y: number; z: number }): number {
  const h = Math.max(0, b.y - w.foot.y), out = towerOutline(look, true), end = out[out.length - 1]!;
  const r = (out.find(([, top]) => top >= h) ?? end)[0];
  return Math.hypot(Math.max(0, Math.hypot(b.x - w.foot.x, b.z - w.foot.z) - r), Math.max(0, h - end[1]), Math.min(0, b.y - w.foot.y + 6));
}

/** Her balls on a tower: each chips it (../sea/acts/gun.show.ts), and enough of them are a blow where the last one struck. */
function countBalls(st: State, dt: number): void {
  for (const w of st.towers.values()) if (w.balls.n && (w.balls.since += dt) > BALLS.forgot) w.balls.n = 0;
  for (const f of contentOf(st.empire!, gun)?.falls ?? []) {
    if (!f.stone || f.y === undefined || st.counted.has(f)) continue;
    st.counted.add(f);
    const at = { x: f.x, y: f.y, z: f.z };
    for (const w of st.towers.values()) {
      if (!w.look || offWall(w, w.look, at) > BALLS.near) continue;
      const most = w.look === 'pharos' ? BALLS.great : BALLS.small;
      w.balls = { n: w.balls.n + 1, since: 0 };
      if (w.balls.n < most) continue;
      w.balls.n = 0;
      blowAt(st.stage, { ...at, dir: [-f.stone.nx, -f.stone.nz], near: BALLS.near, reach: BALLS.reach });
    }
  }
}

function fallingOf(st: State, w: Tower): Falling | null {
  if (!w.look) return null;
  if (w.fall) return w.fall;
  // (The Fallen Tower, raised and not yet lit, is drawn by its own; in its pieces there is nothing to fell.)
  const drawn = w.drawn ?? (w.l.n === FALLEN && (contentOf(st.empire!, fallen)?.up() ?? 0) >= PIECES ? 'dead' : null);
  if (!drawn) return null;
  return (w.fall = new Falling(st.stage, towerMesh(w.look, drawn), towerCut(w.look), w.foot, landFrom(st.shape!, w.foot), w.seed, (x, z, r) => crushOn(st.stage, st.shape!, x, z, r)));
}

/** (Fighting 38) What was struck breaks; the tower a missile flies at is made ready; what is down is told, and goes up again. */
function breakTowers(st: State, dt: number): void {
  const o = missileOn(st.stage), f = o && o.phase !== 'blast' ? o.f : null;
  countBalls(st, dt);
  for (const b of takeBlows(st.stage)) {
    for (const w of st.towers.values()) {
      if (!w.look || Math.hypot(b.x - w.foot.x, b.z - w.foot.z) > 60) continue;
      if (offWall(w, w.look, b) > b.near) continue;
      const y = b.above ? w.foot.y + THROUGH * Math.min(b.y - w.foot.y, towerSize(w.look).top, w.fall?.broke ?? Infinity) : b.y;
      fallingOf(st, w)?.blow({ ...b, y, reach: Math.min(b.reach, 1.2 + towerSize(w.look).top * 0.07) });
    }
  }
  for (const w of st.towers.values()) {
    if (!w.look) {
      // (A wonder's own lantern burns while its block stands: felled with the wonder, it is out, and comes back with it.)
      const { x, y, z } = w.lamp;
      w.gone = ruinStage(st.shape!.world.blocks.get(key(Math.floor(x), Math.floor(y / CELL_H), Math.floor(z)))?.ruin) === 3;
      w.lampBack = w.gone ? 0 : Math.min(1, w.lampBack + dt / UP.lamp);
      continue;
    }
    if (f && !w.fall) {
      const n = noseOf(f), dx = w.foot.x - f.x, dz = w.foot.z - f.z, d = Math.hypot(dx, dz);
      if (d < AIMED.far && (dx * n[0] + dz * n[2]) / Math.max(1, d * Math.hypot(n[0], n[2])) > AIMED.nose) fallingOf(st, w);
    }
    // (And one her guns have half broken.)
    if (!w.fall && w.balls.n >= 4) fallingOf(st, w);
    const q = w.fall;
    if (w.lampBack < 1 && !(q && !q.whole)) w.lampBack = Math.min(1, w.lampBack + dt / UP.lamp);
    if (!q) continue;
    const was = q.phase, up = q.step(dt, !o);
    if (q.phase !== was) {
      st.again = 0;
      w.lampBack = 0;
    }
    // (Up again; or made ready, and the missile went elsewhere.)
    if (up || (q.whole && !o && !w.balls.n && !q.struck)) {
      q.release();
      w.fall = null;
      st.again = 0;
    }
    tellDown(st.stage, w.l.id, w.fall && !q.whole ? { id: w.l.id, foot: w.foot, tall: towerSize(w.look).top, broke: q.broke, dir: q.dir, since: q.since, middle: q.middle, shake: q.shake } : null);
  }
}

function drawTower(st: State, w: Tower, dt: number, signals: Signals): void {
  const was = w.t, told = clocks.get(w.l.id);
  if (told !== undefined) w.t = told;
  else if (done.delete(w.l.id) && w.t >= 0) w.t = Infinity;
  if (w.t >= 0 && w.t !== Infinity) {
    if (told === undefined) w.t += dt;
    if (was < LIGHTING.catch && w.t >= LIGHTING.catch) {
      const find = findsOf(st.stage)?.finds.find((f) => f.id === w.l.id);
      if (find) tellFinds(st.stage, { type: 'lit', find });
    }
    if (w.t > 60) w.t = Infinity;
  }
  if (w.look) {
    const want = w.t >= 0 && (w.t === Infinity || lampAt(w.t).lit) ? 'lit' : drawingOf(w.l.n)?.dark && w.t < 0 ? null : 'dead';
    if (want !== w.drawn && (w.mesh || !want || !canWait(w.foot.x, w.foot.z))) {
      w.drawn = want;
      w.mesh?.release();
      const { x, y, z, yaw } = w.foot;
      w.mesh = want ? st.stage.spawnMesh(towerMesh(w.look, want), place(x, y, z, yaw, 1, 1, 1, M)) : null;
      w.gone = false;
      // (Its stones are of the old drawing: its light is lit, and it stands.)
      if (w.fall) w.fall.release();
      w.fall = null;
    }
    // (Fighting 38) Broken, its stones are drawn in its place.
    const { x, y, z, yaw } = w.foot, gone = !!w.fall && !w.fall.whole;
    if (gone !== w.gone) w.mesh?.setMatrix(gone ? HIDDEN : place(x, y, z, yaw, 1, 1, 1, M));
    w.gone = gone;
    // (World 22) A dark one's windows and lamp stay dark by night too: it is asleep till she lights it.
    w.mesh?.setParams(want === 'lit' ? 1 : 0);
  }
  drawLamp(st, w, signals);
  if (w.l.step === 'great') drawCrown(st, w, signals);
  drawGulls(st, w, dt);
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  clear(st);
  st.empire = e;
  st.again = 0;
  if (e) st.offs.push(e.on('relit', () => (st.again = 0)));
}

export default defineSystem<State>({
  id: 'lights.lighthouses.towers',
  order: 44,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, shape: null, empire: null, offs: [], towers: new Map(), told: new Map(), lamps: null, again: 0, counted: new WeakSet() };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) listen(st, e);
    if (!e || !st.shape) return;
    if ((st.again -= dt) <= 0) {
      st.again = LOOK;
      look(st);
    }
    breakTowers(st, dt);
    for (const w of st.towers.values()) drawTower(st, w, dt, signals);
  },
  dispose(st) {
    listen(st, null);
    states.delete(st.stage);
  },
});
