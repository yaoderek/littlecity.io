// Fishing (design 9): from the rocks at the landing (a settler fishing from the shore, chapter 2's first
// act), from a pier in the fisher's own eyes, or from a boat's deck at a shoal. The rules are ./angler.ts;
// this file draws them through the stage, plays their sounds, and pays each catch through the empire's
// `jobPaid('fishing', quality, at)` (the quality is the fish's worth; what comes back is shown as it is).
//
// No meters: the rod bends with the pull on the line and shakes in a run, the line darkens to red as it
// strains (and sings higher), the float bobs, dips at a nibble and goes under at the bite. The fish are
// dark shapes in the water, bigger fish bigger shapes. A catch is swung up in front of the eye with its
// name and length, then dropped into the basket below.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, type CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { addDrag, addLook, applyLook, newLook } from '@/fly/look';
import { flyFov } from '@/fly/lens';
import { t } from '@/i18n';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { fxOf } from '@/life/fx/fx';
import { place } from '@/life/motion/pose';
import type { Person } from '@/life/people/crowd';
import { livingTownOf, setAside } from '@/life/people/reach';
import { keepBerthsClear, shipsAt } from '@/life/ships/visit';
import { seasonOf, weatherOf } from '@/life/season';
import { eyeFrame, eyeProject } from '@/render/eyecam';
import type { ShapePlan } from '@/resolve/plan';
import type { Job, JobContext, JobsEmpire } from './types';
import { ANGLE, createAngler, readyAgain, shadowLength, stepAngler, type Angler, type AnglerEvent, type AnglerWorld } from './angler';
import { FLOAT_TIE, fishMesh, held, jobMeshes, stretch } from './art';
import { catchName, catchQuality, isFish, lengthOf, specOf, worthOf, type CatchKind, type FishKind, type Waters } from './catch';
import type { FrameInput } from './input';
import { createJobSound, type JobSound } from './sound';

/**
 * Where to fish from (`heading` as a person's, 0 along +z): the fisher at their pier; a column of shore rock
 * (whoever fishes there now, if anyone, steps aside); or a boat's deck (world units).
 */
export type FishingTarget =
  | { at: 'pier'; person: Person }
  | { at: 'rocks'; x: number; z: number; heading: number; person?: Person | null }
  | { at: 'deck'; x: number; y: number; z: number; heading: number; shoal?: boolean };

/** Somebody closer than this (world units) to the eye is put out of the way while fishing from a pier. */
const ELBOW = 1.1;
/** How far (degrees) a running fish may draw the eye from where it looked when the fish took. */
const FIGHT_YAW = 14;
/** The eye above the deck or the pier, world units (a person is 0.42 tall). */
const EYE_HEIGHT = 0.36;
/** How far the eye may look up and down (degrees). */
const PITCH = { least: -55, most: 25, start: -9 } as const;
/** The rod: segments, length, where its butt is held (eye frame: right, up, forward). */
const ROD = { segments: 6, length: 0.62, butt: [0.065, -0.09, 0.1] as const, rest: [-0.12, 0.3, 1] as const };
/** The line: segments from the rod's tip to the float. */
const LINE_SEGMENTS = 12;
/** Fish about in the water (fewer on a phone). */
const SHADOWS = { desktop: 5, phone: 3 } as const;
/** Seconds a catch is held up to look at before it goes in the basket, and the drop. */
const SHOW_FOR = 2.4;
const DROP_FOR = 0.35;

type V3 = [number, number, number];
const add = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0]! + b[0]! * k, a[1]! + b[1]! * k, a[2]! + b[2]! * k];
const norm = (a: readonly number[]): V3 => {
  const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1;
  return [a[0]! / l, a[1]! / l, a[2]! / l];
};
const DEG = Math.PI / 180;

export interface FishingHost {
  stage: LifeStage;
  /** A small window (a phone): fewer fish in the water. */
  phone?(): boolean;
  /** The canvas's size in CSS pixels (for the lens). */
  size(): { w: number; h: number };
  /** The view draws the open sea round the town: casts may go off the map. */
  openSea?(): boolean;
  /** The world's seed (where the fish are, how long they are). */
  seed(): number;
}

export function createFishing(host: FishingHost): Job<FishingTarget> & { debug(): unknown } {
  const { stage } = host;
  let ctx: JobContext | null = null;
  let empire: JobsEmpire | null = null;
  let person: Person | null = null;
  let angler: Angler | null = null;
  let world: (AnglerWorld & { x: number; z: number; bearing: number; waters: Waters }) | null = null;
  let sound: JobSound | null = null;
  let signals: Signals | null = null;
  let shape: ShapePlan | null = null;
  /** The cell the catch is paid at: the pier's, the rock's, or none (a deck). */
  let pierCell: CellKey | null = null;
  let atSea = false;
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: PITCH.start as number, shake: 0 };
  /** Where the eye looked when the fish took (degrees), while a fish is on. */
  let fightYaw: number | null = null;
  /** Others standing where the eye is (a second angler come to the pier's end): not drawn while the job runs. */
  const elbowed = new Set<Person>();
  let elbowAt = 0;
  const look = newLook();
  let clock = 0;
  let seed = 0;
  /** The drawn things. */
  let rod: InstanceHandle[] = [];
  let grip: InstanceHandle | null = null;
  let lines: InstanceHandle[][] = [];
  let float: InstanceHandle | null = null;
  const shadows = new Map<number, InstanceHandle>();
  let shown: { h: InstanceHandle; kind: CatchKind; cm: number; t: number; drop: number } | null = null;
  /** The float's dip (a nibble, the bite) and when the last ring was. */
  let dip = 0;
  let ring = 0;
  let tickAt = 0;
  let lastHint = '';
  let note: { text: string; until: number } | null = null;
  const m: Mat4 = new Array<number>(16).fill(0);
  let lastRod: V3[] = [];
  /** Where the line ties to the catch held up (null when none is). */
  let shownAt: V3 | null = null;

  const hint = (text: string | null): void => {
    const s = text ?? '';
    if (s === lastHint) return;
    lastHint = s;
    ctx?.hint(text);
  };
  const say = (text: string, seconds = 2.2): void => {
    note = { text, until: clock + seconds };
  };

  /** Past the edge of the map where the view draws no open sea (yet): the paper. */
  const edge = (x: number, z: number): boolean => !host.openSea?.() && !inColumnBounds(Math.floor(x), Math.floor(z));
  /** Open water: the sea, with nothing built over it. Off the region is the open sea. */
  const water = (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!shape || !inColumnBounds(cx, cz)) return !edge(x, z);
    const h = shape.facts.terrain.height;
    for (const [dx, dz] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]] as const) {
      const ax = Math.floor(x + dx), az = Math.floor(z + dz);
      if (inColumnBounds(ax, az) && h[columnIndex(ax, az)] !== 0) return false;
    }
    for (let y = 0; y < 3; y++) if (shape.facts.kinds.has(key(cx, y, cz))) return false;
    return true;
  };

  /**
   * The way to face from a pier: the one asked for, unless open water lies mostly elsewhere (somebody taken over
   * while still turned toward the land, or standing at the pier's foot): then the nearest way with the most water
   * in front, so the first cast lands in the sea, not on the planks.
   */
  const seaward = (x: number, z: number, h: number): number => {
    // A ship lying at the pier is no water to cast into: the open side is the other one.
    const hulls = shipsAt(stage).filter((q) => Math.hypot(q.x - x, q.z - z) < 12);
    const wet = (a: number): number => {
      let n = 0;
      // Out to twelve squares: a stream or a narrow cove with a bank beyond is not open water.
      for (let d = 1.5; d <= 12.5; d += 1) {
        const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
        if (water(px, pz) && !hulls.some((q) => Math.hypot(q.x - px, q.z - pz) < 2.6)) n++;
      }
      return n;
    };
    // Open water in front and to either side of it (a bank or a cliff close at one side is no view).
    const open = (a: number): number => wet(a) + 0.5 * (wet(a - 0.4) + wet(a + 0.4));
    if (open(h) >= 20) return h;
    let best = h, most = open(h);
    for (let k = 1; k <= 16; k++) {
      for (const a of [h + (k * Math.PI) / 16, h - (k * Math.PI) / 16]) {
        const n = open(a);
        if (n > most) [best, most] = [a, n];
      }
    }
    return best;
  };

  const groundY = (x: number, z: number): number => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!shape || !inColumnBounds(cx, cz)) return SEA_Y;
    const h = shape.facts.terrain.height[columnIndex(cx, cz)] ?? 0;
    let top = h * CELL_H;
    for (let y = h; y < h + 4; y++) if (shape.facts.kinds.has(key(cx, y, cz))) top = (y + 1) * CELL_H;
    return Math.max(SEA_Y, top);
  };

  const watersNow = (): Waters => {
    const s = signals ? seasonOf(signals).season : 'summer';
    const part = signals?.time.part ?? 'day';
    return { atSea, season: s, part, rain: signals ? weatherOf(signals).rain : 0 };
  };

  const release = (): void => {
    for (const h of rod) h.release();
    rod = [];
    grip?.release();
    grip = null;
    for (const set of lines) for (const h of set) h.release();
    lines = [];
    float?.release();
    float = null;
    for (const h of shadows.values()) h.release();
    shadows.clear();
    shown?.h.release();
    shown = null;
  };

  const pose = (): void => {
    const { w, h } = host.size();
    ctx?.eye({ eye: [eye.x, eye.y + Math.sin(clock * 47) * eye.shake, eye.z], yaw: eye.yaw, pitch: eye.pitch, fov: flyFov(w / h) });
  };

  /** Where the rod's tip is now, drawing the rod (and returning the tip). */
  const drawRod = (tension: number, pullTo: V3 | null): V3 => {
    const f = eyeFrame({ eye: [eye.x, eye.y, eye.z], yaw: eye.yaw, pitch: eye.pitch, fov: 60 }, 1, 1);
    const toWorld = (c: readonly number[]): V3 => [
      f.right[0] * c[0]! + f.up[0] * c[1]! + f.forward[0] * c[2]!,
      f.right[1] * c[0]! + f.up[1] * c[1]! + f.forward[1] * c[2]!,
      f.right[2] * c[0]! + f.up[2] * c[1]! + f.forward[2] * c[2]!,
    ];
    const butt = add([eye.x, eye.y, eye.z], toWorld(ROD.butt));
    // The rod's line at rest, swung back while a cast is held, whipped forward as it goes.
    let dirCam: V3 = norm(ROD.rest);
    const a = angler!;
    if (a.phase === 'swing') {
      const s = Math.min(1, a.hold / ANGLE.holdLong);
      dirCam = norm(add(dirCam, [-0.15, 1.2, -0.55], s * 1.6));
    } else if (a.phase === 'flight' && a.t < 0.22) {
      const k = Math.sin((a.t / 0.22) * Math.PI);
      dirCam = norm(add(dirCam, [0, -0.45, 0.2], k));
    } else if (a.phase === 'landed') {
      // Lifted, to hold the catch up.
      dirCam = norm(add(dirCam, [0.05, 0.55, -0.1], 1));
    }
    const dir = toWorld(dirCam);
    const pull = pullTo ? norm(add(pullTo, butt, -1)) : ([0, -1, 0] as V3);
    const seg = ROD.length / ROD.segments;
    lastRod = [butt];
    let p = butt;
    const jitter = tension > 0.8 ? Math.sin(clock * 38) * 0.06 : 0;
    for (let i = 0; i < ROD.segments; i++) {
      const k = Math.min(0.92, tension * 0.95 * ((i + 1) / ROD.segments) ** 2 + jitter * ((i + 1) / ROD.segments));
      const d = norm(add(dir.map((v) => v * (1 - k)), pull, k));
      const q = add(p, d, seg);
      // Thick at the butt, a hair at the tip.
      const w = 0.0075 - (0.0062 * i) / (ROD.segments - 1);
      rod[i]!.setMatrix(stretch(p, q, w, m));
      if (i === 0 && grip) grip.setMatrix(stretch(add(p, d, -0.03), add(p, d, seg * 0.45), 0.0088, m));
      p = q;
      lastRod.push(p);
    }
    return p;
  };

  /** The line from the tip to `end`, hanging by `slack`; its colour by `strain` (0 to 1). */
  const drawLine = (tip: V3, end: V3, slack: number, strain: number): void => {
    const which = strain < 0.34 ? 0 : strain < 0.67 ? 1 : 2;
    const d = Math.hypot(end[0] - tip[0], end[2] - tip[2]);
    const sag = slack * Math.min(0.5, 0.06 + d * 0.05);
    let prev = tip;
    for (let s = 0; s < 3; s++) {
      const set = lines[s]!;
      for (let i = 0; i < LINE_SEGMENTS; i++) set[i]!.setVisible(s === which);
    }
    const set = lines[which]!;
    for (let i = 1; i <= LINE_SEGMENTS; i++) {
      const k = i / LINE_SEGMENTS;
      const p: V3 = [tip[0] + (end[0] - tip[0]) * k, tip[1] + (end[1] - tip[1]) * k - sag * 4 * k * (1 - k), tip[2] + (end[2] - tip[2]) * k];
      p[1] = Math.max(p[1], Math.min(end[1], SEA_Y + 0.002));
      const far = Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z);
      // About two pixels wide wherever it is; a little thicker as it strains.
      set[i - 1]!.setMatrix(stretch(prev, p, Math.max(0.0009, far * 0.0021 * (1 + strain * 0.5)), m));
      prev = p;
    }
  };

  /** The float is drawn bigger the farther off it is, so it still reads at nine squares (and is not a buoy in the hand). */
  const floatScale = (p: readonly number[]): number => Math.max(0.3, Math.min(1.3, Math.hypot(p[0]! - eye.x, p[1]! - eye.y, p[2]! - eye.z) * 0.2));

  const hideLine = (): void => {
    for (const set of lines) for (const h of set) h.setVisible(false);
  };

  const drawShadows = (): void => {
    const a = angler!;
    const live = new Set<number>();
    for (const s of a.shadows) {
      live.add(s.id);
      let h = shadows.get(s.id);
      if (!h) {
        h = stage.spawnMesh(jobMeshes().shadow, place(s.x, SEA_Y + 0.004, s.z, s.heading));
        shadows.set(s.id, h);
      }
      // A tail's wag as it swims, a thrash when it is on the line.
      const wag = Math.sin(clock * (s.mode === 'hooked' ? 22 : 7) + s.id) * (s.mode === 'hooked' ? 0.35 : 0.12);
      const len = shadowLength(s.kind);
      h.setMatrix(place(s.x, SEA_Y + 0.004, s.z, s.heading + wag, len * 0.9, 1, len));
    }
    for (const [id, h] of shadows) {
      if (live.has(id)) continue;
      h.release();
      shadows.delete(id);
    }
  };

  const splash = (x: number, z: number, big: number): void => {
    wakeRing(stage, x, z, 0.04 + big * 0.05, 3 + big * 2, 1.2 + big * 0.6);
    const n = 3 + Math.round(big * 5);
    for (let i = 0; i < n; i++) {
      const r = (w: string): number => rand(seed, 'drop', w, i, Math.floor(clock * 10));
      const ang = r('a') * Math.PI * 2, out = 0.4 + r('o') * 0.7, up = 0.5 + r('u') * 0.6 + big * 0.4;
      fxOf(stage).play({ actor: 'water-jet', variant: 'bead' }, 0.55, (tt, mm) => {
        const s = tt * 0.55;
        place(x + Math.cos(ang) * out * s * 0.5, SEA_Y + up * s - 2.4 * s * s, z + Math.sin(ang) * out * s * 0.5, 0, 0.9, 0.9, 0.9, mm);
      }, { smooth: true });
    }
  };

  /** Pays a catch of this quality where it was landed (a deck at sea: the eye's column); returns the gold. */
  const pay = (quality: number): number => {
    const at = pierCell ?? key(Math.floor(eye.x), 0, Math.floor(eye.z));
    return empire!.jobPaid('fishing', quality, at).gold;
  };

  const landed = (kind: CatchKind): void => {
    const n = angler!.n++;
    let cm = 0;
    let detail: string;
    if (isFish(kind)) {
      cm = lengthOf(kind, seed, n);
      // What the empire paid, as it is (less after a few goes in a town day: the rules' taper).
      const gold = pay(catchQuality(worthOf(kind, cm, false)));
      detail = gold > 0 ? t('{cm} cm · {gold} gold', { cm, gold }) : t('{cm} cm · nothing more for it today', { cm });
      sound?.note(Math.min(7, 2 + Math.round(specOf(kind).power * 5)), 1);
    } else if (kind === 'chest') {
      const gold = pay(1);
      detail = gold > 0 ? t('{gold} gold inside', { gold }) : t('Empty');
      sound?.note(7, 1);
      sound?.note(5, 0.8);
    } else if (kind === 'bottle') {
      // A chart fragment (design 8) once the map has them; for now a find to hold up.
      detail = t('A message from somewhere far off');
      sound?.note(4, 0.8);
    } else {
      detail = t('Not worth a coin');
      sound?.thump(0.8);
    }
    ctx?.show({ title: catchName(kind), detail }, SHOW_FOR);
    const mesh = isFish(kind) ? fishMesh(kind, specOf(kind).look) : jobMeshes()[kind]!;
    shown = { h: stage.spawnMesh(mesh, place(eye.x, eye.y, eye.z, 0, 0.001)), kind, cm, t: 0, drop: 0 };
  };

  /** The catch hung from the line in front of the eye, swinging, then let fall into the basket below. */
  const drawShown = (dt: number): void => {
    const s = shown!;
    s.t += dt;
    if (s.t > SHOW_FOR) s.drop += dt;
    const f = eyeFrame({ eye: [eye.x, eye.y, eye.z], yaw: eye.yaw, pitch: eye.pitch, fov: 60 }, 1, 1);
    // Held up close, a small fish is drawn a little bigger than life (it is the prize) and a big one stands off.
    const len = isFish(s.kind) ? s.cm / 400 : 0.08;
    const size = Math.min(0.17, Math.max(0.1, len * 1.5));
    const away = 0.36 * Math.max(1, len / 0.2);
    const swingA = Math.sin(s.t * 4.2) * 0.5 * Math.exp(-s.t * 1.1);
    const fall = (s.drop / DROP_FOR) ** 2 * 0.5;
    const c = add(add(add([eye.x, eye.y, eye.z], f.forward, away), f.up, 0.015 - fall), f.right, Math.sin(swingA) * 0.04);
    // Hung by the nose, its side to the eye: a fish's length (+Z) up, its depth (+Y) across to the right,
    // its width (+X) toward the eye. An oddity hangs upright, smaller (it is drawn at its own size).
    const yaw = eye.yaw * DEG + swingA * 0.6;
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    if (isFish(s.kind)) {
      const k = size;
      m[0] = sy * k; m[1] = 0; m[2] = cy * k; m[3] = 0;
      m[4] = cy * k; m[5] = 0; m[6] = -sy * k; m[7] = 0;
      m[8] = 0; m[9] = k; m[10] = 0; m[11] = 0;
      m[12] = c[0]; m[13] = c[1] - k * 0.5; m[14] = c[2]; m[15] = 1;
    } else {
      const k = 0.45;
      m[0] = cy * k; m[1] = 0; m[2] = -sy * k; m[3] = 0;
      m[4] = 0; m[5] = k; m[6] = 0; m[7] = 0;
      m[8] = sy * k; m[9] = 0; m[10] = cy * k; m[11] = 0;
      m[12] = c[0]; m[13] = c[1] - 0.05; m[14] = c[2]; m[15] = 1;
    }
    s.h.setMatrix(held(m));
    // The line from the rod's tip down to its mouth (an oddity: its middle).
    shownAt = [c[0], c[1] + (isFish(s.kind) ? 0.01 : 0.02), c[2]];
    if (s.drop >= DROP_FOR) {
      s.h.release();
      shown = null;
      shownAt = null;
      readyAgain(angler!);
      sound?.thump(0.5);
    }
  };

  const job: Job<FishingTarget> & { debug(): unknown } = {
    id: 'fishing',
    start(c, target) {
      const life = livingTownOf(stage);
      shape = life?.town.board.shape ?? null;
      signals = life?.signals ?? null;
      empire = c.empire;
      ctx = c;
      clock = 0;
      fightYaw = null;
      elbowAt = 0;
      let heading: number;
      if (target.at === 'pier') {
        const p = target.person;
        if (!isFishing(p)) return false;
        person = p;
        // At their fishing spot: where they stand, or (on their way to it) where they are going.
        const g = p.goal;
        const going = p.mode !== 'linger' && g?.spot && g.errand && life;
        const at = going ? { x: g!.spot!.x, z: g!.spot!.z, y: life!.town.board.centre(g!.errand!.cell).y, h: Number.isNaN(g!.face) ? p.heading : g!.face } : { x: p.x, z: p.z, y: p.y, h: p.heading };
        heading = seaward(at.x, at.z, at.h);
        // No ship comes alongside while the player fishes here.
        keepBerthsClear(stage, { x: at.x, z: at.z });
        eye.x = at.x + Math.sin(heading) * 0.22;
        eye.z = at.z + Math.cos(heading) * 0.22;
        eye.y = at.y + EYE_HEIGHT;
        pierCell = p.cell;
        atSea = false;
      } else if (target.at === 'rocks') {
        // On the shore rock, at its seaward edge, looking out over the most water.
        person = target.person ?? null;
        const cx = Math.floor(target.x), cz = Math.floor(target.z);
        const top = groundY(cx + 0.5, cz + 0.5);
        heading = seaward(cx + 0.5, cz + 0.5, target.heading);
        // At the very edge of the rock, clear of what stands beside it.
        eye.x = cx + 0.5 + Math.sin(heading) * 0.42;
        eye.z = cz + 0.5 + Math.cos(heading) * 0.42;
        eye.y = top + EYE_HEIGHT;
        pierCell = key(cx, Math.max(0, Math.round(top / CELL_H)), cz);
        atSea = false;
      } else {
        person = null;
        heading = target.heading;
        eye.x = target.x;
        eye.z = target.z;
        eye.y = target.y + EYE_HEIGHT;
        pierCell = null;
        atSea = target.shoal ?? true;
      }
      eye.yaw = (heading / DEG + 180 + 540) % 360 - 180;
      eye.pitch = PITCH.start;
      eye.shake = 0;
      seed = (host.seed() ^ Math.floor(eye.x * 131 + eye.z * 977)) | 0;
      const bearing = (): number => (eye.yaw + 180) * DEG;
      world = {
        get x() {
          return eye.x;
        },
        get z() {
          return eye.z;
        },
        get bearing() {
          return bearing();
        },
        waters: watersNow(),
        water,
        edge,
      };
      angler = createAngler(seed + Math.floor((signals?.time.seconds ?? 0) * 10), world, host.phone?.() ? SHADOWS.phone : SHADOWS.desktop);
      if (person) setAside(stage, person, true);
      const ms = jobMeshes();
      rod = Array.from({ length: ROD.segments }, () => stage.spawnMesh(ms.rod, place(0, -50, 0)));
      grip = stage.spawnMesh(ms.grip, place(0, -50, 0));
      lines = [ms.line, ms.lineWarm, ms.lineHot].map((mesh) => Array.from({ length: LINE_SEGMENTS }, () => stage.spawnMesh(mesh, place(0, -50, 0))));
      float = stage.spawnMesh(ms.float, place(0, -50, 0));
      float.setVisible(false);
      sound = createJobSound(seed);
      lastHint = '';
      note = null;
      pose();
      return true;
    },
    step(dt, input) {
      const a = angler, w = world;
      if (!a || !w || !ctx) return;
      clock += dt;
      const fi = input as FrameInput;
      // Look round: the mouse one to one, a finger farther (fly mode's rates), but not while a swing is held.
      if (fi.touch) addDrag(look, input.dx, input.dy);
      else addLook(look, input.dx, input.dy);
      applyLook(eye, look);
      eye.pitch = Math.max(PITCH.least, Math.min(PITCH.most, eye.pitch));
      w.waters = watersNow();
      const events = stepAngler(a, w, { held: input.held, pressed: input.pressed, released: input.released, dx: input.dx, dy: input.dy, touch: fi.touch === true }, dt);
      for (const e of events) react(e);
      // Nobody stands in the eye: anyone come within a step of it (another angler at the pier's end, whose rod and
      // line would hang across the view) is not drawn until the job ends. Looked at twice a second.
      if (person && (elbowAt -= dt) <= 0) {
        elbowAt = 0.5;
        for (const q of livingTownOf(stage)?.town.board.crowd.people ?? []) {
          if (q === person || elbowed.has(q) || !q.visible) continue;
          if (Math.hypot(q.x - eye.x, q.z - eye.z) < ELBOW) {
            elbowed.add(q);
            setAside(stage, q, true);
          }
        }
      }
      // The eye shakes a little while a fish runs; and is drawn toward it.
      const f = a.fight;
      eye.shake += ((f && f.run > 0 ? 0.0016 : 0) - eye.shake) * Math.min(1, dt * 8);
      // Drawn only a little way from where the eye looked when the fish took, so it stays on the water: a fish
      // running along the pier no longer turns the view onto the post at its end.
      if (!f) fightYaw = null;
      else fightYaw ??= eye.yaw;
      if (f && f.run > 0 && fightYaw !== null) {
        const off = (y: number): number => ((y - fightYaw! + 540) % 360) - 180;
        const want = fightYaw + Math.max(-FIGHT_YAW, Math.min(FIGHT_YAW, off(f.bearing / DEG - 180)));
        const dy = ((want - eye.yaw + 540) % 360) - 180;
        eye.yaw += dy * Math.min(1, dt * 0.6);
      }
      // The reel ticks while line goes out or comes in.
      if (f && (input.held || f.run > 0)) {
        tickAt -= dt * (f.run > 0 && !input.held ? 26 : 12);
        if (tickAt <= 0) {
          tickAt = 1;
          sound?.tick(f.run > 0 && !input.held ? 1 : 0.6);
        }
      } else if (a.phase === 'reel') {
        tickAt -= dt * 14;
        if (tickAt <= 0) {
          tickAt = 1;
          sound?.tick(0.5);
        }
      }
      sound?.sing(f && f.run > 0 && input.held ? Math.min(1, f.strain / ANGLE.strainBreak + 0.2) : 0);
      pose();
      draw(dt);
      // What to do now, in one line.
      if (note && clock < note.until) hint(note.text);
      else {
        note = null;
        hint(hintFor(a, fi.touch === true));
      }
    },
    end() {
      keepBerthsClear(stage, null);
      if (person) setAside(stage, person, false);
      for (const q of elbowed) setAside(stage, q, false);
      elbowed.clear();
      person = null;
      release();
      sound?.dispose();
      sound = null;
      angler = null;
      world = null;
      ctx = null;
      empire = null;
    },
    debug() {
      const { w, h } = host.size();
      const fr = eyeFrame({ eye: [eye.x, eye.y, eye.z], yaw: eye.yaw, pitch: eye.pitch, fov: flyFov(w / h) }, w, h);
      const rodOnScreen = lastRod.map((p) => eyeProject(fr, p, w, h).map((v) => Math.round(v * 1000) / 1000));
      return angler ? { rodOnScreen, phase: angler.phase, t: angler.t, float: angler.float, fight: angler.fight, waiting: angler.waiting, shadows: angler.shadows.length, eye: { ...eye } } : null;
    },
  };

  const hintFor = (a: Angler, touch: boolean): string => {
    switch (a.phase) {
      case 'ready':
        return touch ? t('Hold to swing the rod back, let go to cast') : t('Hold the mouse button to swing the rod back, let go to cast');
      case 'swing':
        return t('Let go to cast');
      case 'flight':
        return '';
      case 'wait':
        return a.float?.water === false ? t('On dry land. Hold to reel in.') : t('Wait for the float to go under. Hold to reel in.');
      case 'reel':
        return t('Reeling in');
      case 'bite':
        return t('Strike!');
      case 'fight':
        return t('Hold to reel in. Let go when it runs.');
      case 'landed':
        return '';
    }
  };

  const react = (e: AnglerEvent): void => {
    const a = angler!;
    switch (e.type) {
      case 'swing':
        sound?.swish(0.2, 0.4, 0.3);
        break;
      case 'cast':
        sound?.swish(0.75, 0.6 + e.d / 18, 0.35);
        break;
      case 'plop':
        if (e.water) {
          splash(e.x, e.z, 0);
          sound?.plop(1);
        } else sound?.thump(0.5);
        break;
      case 'nibble':
        dip = 1;
        sound?.plop(0.35);
        if (a.float) wakeRing(stage, a.float.x, a.float.z, 0.025, 2.2, 1.0);
        break;
      case 'bite':
        dip = 3;
        if (a.float) splash(a.float.x, a.float.z, 0.4);
        sound?.splash(0.7);
        break;
      case 'scared':
        say(t('Too soon: it took fright.'));
        if (a.float) splash(a.float.x, a.float.z, 0.2);
        sound?.splash(0.3);
        break;
      case 'missed':
        say(t('Missed it.'));
        break;
      case 'hooked':
        sound?.splash(0.6);
        break;
      case 'run': {
        const s = a.shadows.find((x) => x.mode === 'hooked');
        if (s) splash(s.x, s.z, 0.4 + (a.fight?.power ?? 0) * 0.6);
        sound?.splash(0.5);
        break;
      }
      case 'runEnd':
        break;
      case 'snap':
        say(t('The line broke.'), 2.6);
        sound?.snap();
        break;
      case 'lost':
        say(t('It took all your line.'), 2.6);
        sound?.snap();
        break;
      case 'landed': {
        landed(e.kind);
        sound?.splash(0.4);
        break;
      }
      case 'retrieved':
        break;
    }
  };

  const draw = (dt: number): void => {
    const a = angler!;
    drawShadows();
    dip = Math.max(0, dip - dt * (dip > 1 ? 1.2 : 4));
    const fight = a.fight;
    // Where the line goes: the float in the air or on the water, the fish on it, or nowhere.
    let end: V3 | null = null;
    let slack = 1;
    let strain = 0;
    let tension = 0.05;
    if (a.phase === 'flight' && a.cast) {
      const c = a.cast;
      const k = Math.min(1, a.t / c.flight);
      const tx = c.x + Math.sin(c.bearing) * c.d, tz = c.z + Math.cos(c.bearing) * c.d;
      const arc = Math.sin(Math.PI * k) * (0.35 + c.d * 0.09);
      end = [eye.x + (tx - eye.x) * k, eye.y + (SEA_Y - eye.y) * k + arc, eye.z + (tz - eye.z) * k];
      slack = 0.15;
    } else if (fight) {
      const s = a.shadows.find((x) => x.mode === 'hooked');
      end = s ? [s.x, SEA_Y - 0.01, s.z] : null;
      slack = 1 - Math.min(1, fight.tension * 1.6);
      strain = fight.strain / ANGLE.strainBreak;
      tension = fight.tension;
    } else if (a.float) {
      const fl = a.float;
      const y = fl.water ? SEA_Y + Math.sin(clock * 2.1) * 0.003 - (a.phase === 'bite' ? 0.09 : dip * 0.018) : groundY(fl.x, fl.z);
      end = [fl.x, y, fl.z];
      slack = a.phase === 'reel' ? 0.2 : 0.8;
      tension = a.phase === 'reel' ? 0.2 : a.phase === 'bite' ? 0.45 : 0.04 + dip * 0.05;
      // A ring now and then while it sits.
      if (fl.water && a.phase === 'wait' && Math.floor(clock / 4.5) !== ring) {
        ring = Math.floor(clock / 4.5);
        wakeRing(stage, fl.x, fl.z, 0.022, 2.4, 1.8);
      }
    }
    const tip = drawRod(tension, end);
    // The float: on the line's end (pulled under by a fish on it: not seen).
    if (float) {
      const on = end !== null && !fight && a.phase !== 'landed';
      float.setVisible(on);
      if (on) float.setMatrix(place(end![0], end![1], end![2], 0, floatScale(end!)));
    }
    if (end) drawLine(tip, a.phase === 'flight' || !fight ? [end[0], end[1] + (fight ? 0 : FLOAT_TIE * floatScale(end)), end[2]] : end, slack, strain);
    else if (a.phase === 'ready' || a.phase === 'swing' || a.phase === 'landed') {
      // The float hangs a little below the tip, ready.
      const hang: V3 = [tip[0], tip[1] - 0.09, tip[2]];
      if (a.phase === 'landed') {
        if (shownAt) drawLine(tip, shownAt, 0, 0);
        else hideLine();
      } else drawLine(tip, [hang[0], hang[1] + FLOAT_TIE * floatScale(hang), hang[2]], 0, 0);
      if (float) {
        float.setVisible(a.phase !== 'landed');
        float.setMatrix(place(hang[0], hang[1], hang[2], 0, floatScale(hang)));
      }
    } else hideLine();
    if (shown) drawShown(dt);
  };

  return job;
}

/**
 * Somebody whose rod the player can take (the hand button's test): the fisher of a pier, fishing for the stall
 * or on their way to (their errand has this job), or anybody standing at a pier's end with a rod out (the
 * pier's own fisher with no fish stall to sell to, an angler, the night fisher). A new town's first pier has
 * no fish stall, and the lesson asks for the fisher's job there.
 */
export function isFishing(p: Person): boolean {
  if (!p.visible || !p.goal) return false;
  if (p.goal.errand?.tag === 'fish:fishing') return p.mode === 'linger' || p.mode === 'walk';
  return p.mode === 'linger' && !p.goal.errand && p.goal.pose === 'fish';
}

/** For the hand button: what kind of fish a pier is good for is not shown; just whether the person fishes. */
export type { FishKind };
