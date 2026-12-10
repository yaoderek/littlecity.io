// Felling (design 9: "an axe: swing on the beat, call timber"): any tree in the player's light, from your
// own eyes at its foot. The rules are ./axe.ts; this file draws them through the stage, plays their sounds
// and pays through the empire's `jobPaid('felling', quality, at)` (blocks; what comes back is shown).
//
// No meters. The axe is held over the right shoulder; a press brings it down into the trunk with a chock
// (deep and solid on the beat, a bright tick when it glances), chips fly, and the notch opens on the
// trunk. A beat after each bite the tree creaks and sways away; as it sways back is the moment for the
// next. With the notch deep enough it groans, the eye is drawn up to the crown, and it leans your way:
// step aside (A or D, the arrows, the stick, a swipe) and it comes down past you with a crash, leaves
// burst and birds go up. Sawn timbers lift off the fallen trunk, one for each block paid. The stump stays
// and the tree grows back (./felled.ts, ./woods.ts).

import { CELL_H, columnIndex, inColumnBounds, key, type CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { addDrag, addLook, applyLook, newLook } from '@/fly/look';
import { flyFov } from '@/fly/lens';
import { t } from '@/i18n';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fxOf } from '@/life/fx/fx';
import { place } from '@/life/motion/pose';
import { eyeFrame } from '@/render/eyecam';
import type { ShapePlan } from '@/resolve/plan';
import { AXE, createAxe, fellQuality, stepAxe, treeTilt, type Axe, type AxeEvent } from './axe';
import { held, jobMeshes } from './art';
import type { FrameInput } from './input';
import { createJobSound, type JobSound } from './sound';
import type { Job, JobContext, JobsEmpire } from './types';
import { NOTCH_Y, stumpAt, tipToward, treeAt, treeHeight, trunkRadius, type TreeAt } from './woods';

/** Where to fell: a tree's cell, and the way the player was looking at it (CameraPose.yaw, degrees). */
export interface FellingTarget {
  cell: CellKey;
  yaw?: number;
}

export interface FellingHost {
  stage: LifeStage;
  shape(): ShapePlan | null;
  size(): { w: number; h: number };
  phone?(): boolean;
  /** Clock ms (when the tree was felled, for its regrowth). */
  now(): number;
  /** The tree is down: keep it felled (saved), and let the woods draw it once the job lets it go. */
  felled(cell: CellKey): void;
  /** The job holds this tree (null: none): the woods leave it to the job. */
  hold(cell: CellKey | null): void;
  /** Seeds chance (where chips fly, which way it falls when stood under). */
  seed(): number;
}

/** The eye above the ground, and how far from the trunk's middle it stands (world units; a person is 0.42 tall). */
const EYE_HEIGHT = 0.27;
/**
 * From the trunk's bark to the eye: a long step back, so the trunk, the notch and the axe are the picture and
 * the crown (about 0.4 round) sits above them rather than filling the view (art-1 fix 6).
 */
const REACH = 0.8;
/** How far the eye may look away from the trunk (degrees either way), and up and down. */
const YAW_FREE = 45;
const PITCH = { least: -60, most: 40, start: -10 } as const;
/** Where the hands hold the axe at rest, and where its head is then (eye frame: right, up, forward): raised over the right shoulder. */
const HANDS: readonly [number, number, number] = [0.07, -0.15, 0.17];
const HEAD_UP: readonly [number, number, number] = [0.13, 0.02, 0.24];
/** The haft, hands to head (the axe mesh's own length). */
const HAFT = 0.23;
/** The tree falls this far off the line from the trunk to where the cutter stood: away from the way they stepped (radians). */
const FALL_OFF = 42 * (Math.PI / 180);
/** Leaves, chips and birds at most (fewer on a phone). */
const CAP = { leaves: [26, 12], chips: [24, 10], birds: [5, 3] } as const;
/** The step aside: how far the eye moves (world units) and how long it takes (seconds). */
const STEP = { far: 0.75, for: 0.45 };
/** A finger's sideways swipe this far (CSS pixels) while the tree leans is a step aside. */
const SWIPE = 36;
/** The crash, framed: the eye backs off to the side of the fallen trunk's middle, this far and this high, over this long (seconds). */
const CRASH = { off: 1.7, up: 0.8, for: 0.9 } as const;
/** Seconds after the crash before the job ends by itself (the timbers have gone by then). */
const AFTER = 4.6;
/** How long each timber takes to rise off the trunk and fly up out of sight, and the gap between them. */
const TIMBER = { rise: 0.6, fly: 1.2, gap: 0.18, most: 8 } as const;

type V3 = [number, number, number];
const DEG = Math.PI / 180;
const add = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0]! + b[0]! * k, a[1]! + b[1]! * k, a[2]! + b[2]! * k];
const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];
const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const norm = (a: readonly number[]): V3 => {
  const l = Math.hypot(a[0]!, a[1]!, a[2]!) || 1;
  return [a[0]! / l, a[1]! / l, a[2]! / l];
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const smooth = (k: number): number => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * (3 - 2 * x);
};
/** Shortest turn from one yaw to another, degrees. */
const turn = (from: number, to: number): number => ((to - from + 540) % 360) - 180;

interface Bit {
  h: InstanceHandle;
  p: V3;
  v: V3;
  spin: number;
  yaw: number;
  /** Lying on the ground. */
  still: boolean;
  t: number;
}
interface Bird {
  a: InstanceHandle;
  b: InstanceHandle;
  p: V3;
  v: V3;
  t: number;
}
interface Timber {
  h: InstanceHandle;
  from: V3;
  yaw: number;
  t: number;
  gone: boolean;
}

export function createFelling(host: FellingHost): Job<FellingTarget> & { debug(): unknown } {
  const { stage } = host;
  let ctx: JobContext | null = null;
  let empire: JobsEmpire | null = null;
  let tree: TreeAt | null = null;
  let axe: Axe | null = null;
  let sound: JobSound | null = null;
  let lift: InstanceHandle | null = null;
  let axeH: InstanceHandle | null = null;
  let notchH: InstanceHandle | null = null;
  let stumpH: InstanceHandle | null = null;
  const leaves: Bit[] = [];
  const chips: Bit[] = [];
  const birds: Bird[] = [];
  const timbers: Timber[] = [];
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: PITCH.start as number, shake: 0, duck: 0 };
  /** The yaw that looks straight at the trunk from where the eye first stood. */
  let baseYaw = 0;
  /** Where the eye first stood, and the way from the trunk to it (level, unit). */
  let home: V3 = [0, 0, 0];
  let toEye: [number, number] = [0, 1];
  /** The way the tree falls (level, unit), set as it leans. */
  let fallDir: [number, number] = [0, 1];
  /** The step aside under way: from where, which side, how far through. */
  let step: { side: -1 | 1; k: number } | null = null;
  const look = newLook();
  let swipe = 0;
  let clock = 0;
  let crashAt = -1;
  let paid: { gold: number; blocks: number } | null = null;
  let seed = 0;
  let lastHint = '';
  let note: { text: string; until: number } | null = null;
  let glances = 0;
  /** How far the eye has been drawn up to the crown (0 to 1) as it groans and leans. */
  let lookUp = 0;
  /** The kick of the last bite: the eye and the axe jolt. */
  let kick = 0;
  let recoil = 0;
  const m: Mat4 = new Array<number>(16).fill(0);

  const phone = (): boolean => host.phone?.() === true;
  const hint = (text: string | null): void => {
    const s = text ?? '';
    if (s === lastHint) return;
    lastHint = s;
    ctx?.hint(text);
  };
  const say = (text: string, seconds = 2): void => {
    note = { text, until: clock + seconds };
  };

  const groundY = (shape: ShapePlan, x: number, z: number): number | null => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!inColumnBounds(cx, cz)) return null;
    const h = shape.facts.terrain.height[columnIndex(cx, cz)] ?? 0;
    if (h === 0) return null;
    let top = h * CELL_H;
    for (let y = h; y < h + 4; y++) {
      const k = shape.kinds.get(key(cx, y, cz));
      // Trees and greenery are stood beside, not on.
      if (k && k !== 'tree') top = (y + 1) * CELL_H;
    }
    return top;
  };

  /** The way to stand: from the side the player looked from, or the nearest side with level ground. */
  const standing = (shape: ShapePlan, tr: TreeAt, yaw: number): [number, number] => {
    // The orbit camera looks along (−sin, −cos): it stands on the other side, (sin, cos) from the tree.
    const a0 = yaw * DEG;
    const stand = trunkRadius(tr) + REACH;
    for (let k = 0; k < 12; k++) {
      for (const a of k === 0 ? [a0] : [a0 + (k * Math.PI) / 12, a0 - (k * Math.PI) / 12]) {
        const dx = Math.sin(a), dz = Math.cos(a);
        const g = groundY(shape, tr.x + dx * stand, tr.z + dz * stand);
        if (g === null || Math.abs(g - tr.y) >= CELL_H * 0.6) continue;
        // Not with the plant at its foot between the eye and the trunk.
        if (tr.companion) {
          const cx = tr.companion[0] - tr.x, cz = tr.companion[1] - tr.z;
          const along = cx * dx + cz * dz, across = Math.abs(cx * dz - cz * dx);
          if (along > -0.05 && along < stand + 0.15 && across < 0.2) continue;
        }
        return [dx, dz];
      }
    }
    return [Math.sin(a0), Math.cos(a0)];
  };

  const release = (): void => {
    axeH?.release();
    notchH?.release();
    stumpH?.release();
    axeH = notchH = stumpH = null;
    for (const list of [leaves, chips]) {
      for (const b of list) b.h.release();
      list.length = 0;
    }
    for (const b of birds) {
      b.a.release();
      b.b.release();
    }
    birds.length = 0;
    for (const tb of timbers) tb.h.release();
    timbers.length = 0;
    lift?.release();
    lift = null;
  };

  const notchAt = (): V3 => [tree!.x + toEye[0] * trunkRadius(tree!), tree!.y + NOTCH_Y, tree!.z + toEye[1] * trunkRadius(tree!)];

  // ── the bits that fly ──────────────────────────────────────────────────
  const r = (...p: (string | number)[]): number => rand(seed, ...p);
  const chipsOff = (n: number): void => {
    const at = notchAt();
    for (let i = 0; i < n; i++) {
      if (chips.length >= CAP.chips[phone() ? 1 : 0]) {
        const old = chips.shift()!;
        old.h.release();
      }
      const k = chips.length + Math.floor(clock * 100);
      // Out of the cut toward the cutter's side, a little up, scattering.
      const side = (r('chip-s', k) - 0.5) * 1.6;
      const out = 0.5 + r('chip-o', k) * 0.7;
      const v: V3 = [toEye[0] * out - toEye[1] * side, 0.5 + r('chip-u', k) * 0.7, toEye[1] * out + toEye[0] * side];
      chips.push({ h: stage.spawnMesh(jobMeshes().chip, place(at[0], at[1], at[2])), p: [...at], v, spin: 8 + r('chip-r', k) * 14, yaw: r('chip-y', k) * 6, still: false, t: 0 });
    }
  };
  const leavesOff = (centre: V3, n: number, burst: number): void => {
    const cap = CAP.leaves[phone() ? 1 : 0];
    for (let i = 0; i < n && leaves.length < cap; i++) {
      const k = leaves.length;
      const a = r('leaf-a', k) * Math.PI * 2, out = r('leaf-o', k) * burst;
      const p: V3 = [centre[0] + Math.cos(a) * 0.18 * r('leaf-r', k), centre[1] + (r('leaf-h', k) - 0.3) * 0.25, centre[2] + Math.sin(a) * 0.18 * r('leaf-q', k)];
      const mesh = r('leaf-c', k) < 0.4 ? jobMeshes().leafDark : jobMeshes().leaf;
      leaves.push({ h: stage.spawnMesh(mesh, place(p[0], p[1], p[2])), p, v: [Math.cos(a) * out, 0.2 + r('leaf-u', k) * burst * 0.8, Math.sin(a) * out], spin: 3 + r('leaf-s', k) * 5, yaw: a, still: false, t: 0 });
    }
  };
  const birdsUp = (from: V3): void => {
    const n = CAP.birds[phone() ? 1 : 0];
    for (let i = 0; i < n; i++) {
      const a = r('bird', i) * Math.PI * 2;
      const p: V3 = [from[0] + Math.cos(a) * 0.15, from[1] + 0.05, from[2] + Math.sin(a) * 0.15];
      const v: V3 = [Math.cos(a) * (0.5 + r('bird-o', i) * 0.5), 0.9 + r('bird-u', i) * 0.5, Math.sin(a) * (0.5 + r('bird-o', i) * 0.5)];
      birds.push({ a: stage.spawnMesh(jobMeshes().larkUp, place(p[0], p[1], p[2])), b: stage.spawnMesh(jobMeshes().larkDown, place(p[0], p[1], p[2])), p, v, t: -i * 0.06 });
      sound?.trill(0.6);
    }
  };
  const timbersOff = (n: number): void => {
    const tr = tree!;
    const len = treeHeight(tr) * 0.55;
    for (let i = 0; i < Math.min(n, TIMBER.most); i++) {
      // Along the fallen trunk, from the hinge out toward the crown.
      const k = (i + 0.5) / Math.min(n, TIMBER.most);
      const from: V3 = [tr.x + fallDir[0] * (0.1 + k * len), tr.y + NOTCH_Y + 0.05, tr.z + fallDir[1] * (0.1 + k * len)];
      timbers.push({ h: stage.spawnMesh(jobMeshes().timber, place(from[0], from[1], from[2], Math.atan2(fallDir[0], fallDir[1]))), from, yaw: Math.atan2(fallDir[0], fallDir[1]), t: -i * TIMBER.gap, gone: false });
    }
  };

  const drawBits = (dt: number): void => {
    const ground = tree!.y + 0.003;
    for (const list of [chips, leaves] as const) {
      const leaf = list === leaves;
      for (const b of list) {
        b.t += dt;
        if (!b.still) {
          // Chips fall; leaves flutter down, slowed by the air and swaying.
          if (leaf) {
            b.v[0] *= 1 - dt * 1.6;
            b.v[2] *= 1 - dt * 1.6;
            b.v[1] = Math.max(-0.22, b.v[1] - dt * 0.9);
            b.p[0] += Math.sin(b.t * 5 + b.yaw) * dt * 0.08;
          } else b.v[1] -= dt * 3.2;
          b.p[0] += b.v[0] * dt;
          b.p[1] += b.v[1] * dt;
          b.p[2] += b.v[2] * dt;
          b.yaw += b.spin * dt;
          if (b.p[1] <= ground) {
            b.p[1] = ground;
            b.still = true;
          }
        }
        const tilt = b.still ? 0 : Math.sin(b.t * b.spin) * 0.6;
        b.h.setMatrix(place(b.p[0], b.p[1], b.p[2], b.yaw, 1, 1 - Math.abs(tilt) * 0.5, 1, m));
      }
    }
    for (const b of birds) {
      b.t += dt;
      if (b.t < 0) continue;
      b.p[0] += b.v[0] * dt;
      b.p[1] += b.v[1] * dt;
      b.p[2] += b.v[2] * dt;
      b.v[1] = Math.max(0.25, b.v[1] - dt * 0.4);
      const yaw = Math.atan2(b.v[0], b.v[2]);
      // Wings up and down on twos.
      const up = Math.floor(b.t * 14) % 2 === 0;
      b.a.setVisible(up);
      b.b.setVisible(!up);
      (up ? b.a : b.b).setMatrix(place(b.p[0], b.p[1], b.p[2], yaw, 1.5, 1.5, 1.5, m));
    }
    for (const tb of timbers) {
      tb.t += dt;
      if (tb.gone) continue;
      if (tb.t < 0) {
        tb.h.setVisible(false);
        continue;
      }
      tb.h.setVisible(true);
      // Lifted off the trunk, turning level to the eye; then away up past the top of the picture.
      const rise = smooth(tb.t / TIMBER.rise);
      const fly = Math.max(0, (tb.t - TIMBER.rise) / TIMBER.fly);
      // Up off the trunk and a little toward the eye (in front of the fallen crown), then away up.
      const up = 0.3 * rise + fly * fly * 2.4;
      const near = 0.3 * rise + fly * 0.2;
      const p: V3 = [lerp(tb.from[0], eye.x, near), tb.from[1] + up, lerp(tb.from[2], eye.z, near)];
      tb.h.setMatrix(place(p[0], p[1], p[2], tb.yaw + rise * 0.6 + fly * 1.2, 1, 1, 1, m));
      if (fly >= 1) {
        tb.gone = true;
        tb.h.setVisible(false);
      }
    }
  };

  // ── the tree, the notch, the axe ──────────────────────────────────────
  const drawTree = (dt: number): void => {
    const a = axe!, tr = tree!;
    const tilt = treeTilt(a);
    const foot: V3 = [tr.x, tr.y, tr.z];
    if (a.phase === 'chop') {
      // Sways away from the cutter and back.
      lift?.setMatrix(tipToward(foot, -toEye[0], -toEye[1], tilt.sway, m));
    } else {
      // Leans and falls about the hinge at the notch, with a shudder as it groans and a bounce at the end.
      const hinge: V3 = [tr.x, tr.y + NOTCH_Y, tr.z];
      const shudder = a.phase === 'groan' || a.phase === 'lean' ? Math.sin(clock * 31) * 0.004 : 0;
      const since = crashAt >= 0 ? clock - crashAt : -1;
      const bounce = since >= 0 ? Math.sin(Math.min(1, since / 0.35) * Math.PI) * 0.06 * Math.exp(-since * 3) : 0;
      lift?.setMatrix(tipToward(hinge, fallDir[0], fallDir[1], tilt.fall * (Math.PI / 2) * 0.97 + shudder - bounce, m));
    }
    // The notch opens with the cuts.
    const k = Math.min(1, a.notch / AXE.need);
    if (notchH) {
      notchH.setVisible(a.notch > 0);
      // On the flats of the six-sided trunk (its faces lie at 0.87 of its radius), just proud of the bark.
      const rad = trunkRadius(tr) * 0.9 + 0.002;
      const yaw = Math.atan2(toEye[0], toEye[1]);
      notchH.setMatrix(place(tr.x, tr.y + NOTCH_Y - 0.002, tr.z, yaw, rad, (0.2 + 0.8 * k) * rad * 1.1, rad, m));
    }
    kick = Math.max(0, kick - dt * 6);
    recoil = Math.max(0, recoil - dt * 3.5);
  };

  const drawAxe = (): void => {
    const a = axe!;
    const { w, h } = host.size();
    const f = eyeFrame({ eye: [eye.x, eye.y, eye.z], yaw: eye.yaw, pitch: eye.pitch, fov: flyFov(w / h) }, w, h);
    const inEye = (c: readonly number[]): V3 => add(add(add([eye.x, eye.y, eye.z], f.right, c[0]!), f.up, c[1]!), f.forward, c[2]!);
    // At rest: raised over the right shoulder. At the bite: the head in the notch, the hands a haft's length back
    // toward the eye (the arms go out with the swing).
    const restHands = inEye(HANDS);
    const restHead = inEye(HEAD_UP);
    const target = notchAt();
    const back = norm(sub([eye.x, eye.y - 0.12, eye.z], target));
    const hitHands = add(target, back, HAFT);
    let s = 0;
    if (a.phase === 'chop' && Number.isFinite(a.sinceSwing)) {
      if (a.sinceSwing < AXE.impact) s = (a.sinceSwing / AXE.impact) ** 1.8;
      else s = 1 - smooth((a.sinceSwing - AXE.impact) / (AXE.recover - AXE.impact));
    }
    // The head swings on an arc (up and over, then down into the wood); a glance kicks it back up and out.
    const lift = Math.sin(s * Math.PI) * 0.06 + recoil * 0.07;
    const grip = add(restHands, sub(hitHands, restHands), s);
    const head = add(add(restHead, sub(target, restHead), s), add(f.up, f.right, 0.35), lift);
    const Y = norm(sub(head, grip));
    // The edge leads: square to the haft, in the plane the swing goes through.
    let Z = norm(cross(Y, f.right));
    if (dot(Z, sub(target, restHead)) < 0) Z = [-Z[0], -Z[1], -Z[2]];
    const X = cross(Y, Z);
    const k = 1;
    m[0] = X[0] * k; m[1] = X[1] * k; m[2] = X[2] * k; m[3] = 0;
    m[4] = Y[0] * k; m[5] = Y[1] * k; m[6] = Y[2] * k; m[7] = 0;
    m[8] = Z[0] * k; m[9] = Z[1] * k; m[10] = Z[2] * k; m[11] = 0;
    m[12] = grip[0]; m[13] = grip[1]; m[14] = grip[2]; m[15] = 1;
    axeH?.setMatrix(held(m));
    // Put away once the tree is going: the hands are busy getting out of the way.
    axeH?.setVisible(a.phase === 'chop');
  };

  const pose = (): void => {
    const { w, h } = host.size();
    const jolt = kick * 0.006;
    ctx?.eye({ eye: [eye.x, eye.y - eye.duck + Math.sin(clock * 47) * eye.shake - jolt, eye.z], yaw: eye.yaw, pitch: eye.pitch - kick * 1.6, fov: flyFov(w / h) });
  };

  const react = (e: AxeEvent): void => {
    const a = axe!, tr = tree!;
    switch (e.type) {
      case 'swing':
        sound?.swish(0.3, 0.5, 0.18);
        break;
      case 'cut': {
        const deep = e.cut === 'deep' ? 1 : e.cut === 'fair' ? 0.55 : 0;
        sound?.chop(deep);
        kick = 0.4 + deep * 0.6;
        if (e.cut === 'glance') {
          recoil = 1;
          chipsOff(1);
          if (glances++ < 2) say(t('It glanced off. Strike as it sways back.'));
        } else chipsOff(e.cut === 'deep' ? 5 : 3);
        if (e.cut === 'deep') sound?.note(1 + Math.min(4, Math.floor(a.notch)), 0.35);
        break;
      }
      case 'creak':
        sound?.creak(0.5 + 0.5 * Math.min(1, a.notch / AXE.need));
        break;
      case 'back':
        // The crown settles: a leaf lets go.
        leavesOff([tr.x - toEye[0] * 0.05, tr.y + treeHeight(tr) * 0.75, tr.z - toEye[1] * 0.05], 1, 0.1);
        break;
      case 'groan':
        sound?.creak(1, 1);
        sound?.crack();
        // It is going: the fall is toward the notch, the cutter's side; stood under, it would come down right by them.
        fallDir = [toEye[0], toEye[1]];
        leavesOff([tr.x, tr.y + treeHeight(tr) * 0.8, tr.z], 4, 0.25);
        say(t('Timber!'), 1.2);
        break;
      case 'lean':
        sound?.creak(1, 1);
        break;
      case 'stepped':
        step = { side: e.side, k: 0 };
        sound?.swish(0.15, 0.4, 0.25);
        break;
      case 'fall': {
        sound?.crack();
        sound?.swish(0.1, 0.9, 1.2);
        // It comes down past the cutter, off to the side away from their step (stood under it: just beside them).
        {
          const side = a.stepped !== 0 ? a.stepped : r('fall-side') < 0.5 ? -1 : 1;
          const off = (a.stepped !== 0 ? FALL_OFF : 24 * DEG) * side;
          const c = Math.cos(off), s = Math.sin(off);
          fallDir = [toEye[0] * c - toEye[1] * s, toEye[0] * s + toEye[1] * c];
        }
        stumpH = stage.spawnMesh(jobMeshes().stump, stumpAt(tr));
        break;
      }
      case 'crash': {
        crashAt = clock;
        sound?.crash();
        eye.shake = e.stood ? 0.012 : 0.005;
        const h = treeHeight(tr);
        const crown: V3 = [tr.x + fallDir[0] * h * 0.72, tr.y + 0.12, tr.z + fallDir[1] * h * 0.72];
        leavesOff(crown, 40, 1.1);
        birdsUp(crown);
        // Dust along the trunk: small soft puffs that swell a little, rise and thin away (never boulders the size of the crown).
        for (let i = 0; i < 6; i++) {
          const d = 0.12 + i * h * 0.15;
          const x = tr.x + fallDir[0] * d + (r('dust', i, 0) - 0.5) * 0.08, z = tr.z + fallDir[1] * d + (r('dust', i, 1) - 0.5) * 0.08;
          const size = (k: number): number => (0.12 + 0.2 * k) * (1 - k * k);
          fxOf(stage).play({ actor: 'puff', variant: 'dust' }, 1.1, (k, mm) => place(x, tr.y + 0.03 + k * 0.22, z, 0, size(k), size(k), size(k), mm), { delay: i * 0.04, smooth: true });
        }
        // The pay, as the empire gives it.
        paid = empire!.jobPaid('felling', fellQuality(a), tr.cell);
        host.felled(tr.cell);
        const n = paid.blocks;
        ctx?.show({ title: t('Timber!'), detail: n > 0 ? t({ one: '{n} block of timber', other: '{n} blocks of timber' }, { n }) : t('Nothing more from the woods today') }, 3.2);
        if (n > 0) {
          timbersOff(n);
          sound?.note(5, 0.7);
        }
        if (e.stood) say(t('Too close! It came down right beside you.'), 2.6);
        break;
      }
    }
  };

  const hintFor = (a: Axe, touch: boolean): string => {
    switch (a.phase) {
      case 'chop':
        return a.cuts.length === 0 ? (touch ? t('Tap to swing the axe') : t('Click to swing the axe')) : t('Strike as it sways back');
      case 'groan':
      case 'lean':
      case 'fall':
        if (a.stepped !== 0) return '';
        return touch ? t('It is coming down! Swipe sideways to step aside') : t('It is coming down! Step aside: A or D');
      case 'down':
        return '';
    }
  };

  const job: Job<FellingTarget> & { debug(): unknown } = {
    id: 'felling',
    start(c, target) {
      const shape = host.shape();
      const tr = shape ? treeAt(shape, target.cell) : null;
      if (!shape || !tr) return false;
      ctx = c;
      empire = c.empire;
      tree = tr;
      seed = (host.seed() ^ (target.cell * 2654435761)) | 0;
      clock = 0;
      crashAt = -1;
      paid = null;
      step = null;
      swipe = 0;
      glances = 0;
      lookUp = 0;
      kick = recoil = 0;
      note = null;
      lastHint = '';
      const camYaw = target.yaw ?? 0;
      toEye = standing(shape, tr, camYaw);
      const stand = trunkRadius(tr) + REACH;
      home = [tr.x + toEye[0] * stand, tr.y + EYE_HEIGHT, tr.z + toEye[1] * stand];
      [eye.x, eye.y, eye.z] = home;
      // Looking at the trunk: forward is (−sin yaw, −cos yaw), the way from the eye to the trunk.
      baseYaw = Math.atan2(toEye[0], toEye[1]) / DEG;
      eye.yaw = baseYaw;
      eye.pitch = PITCH.start;
      eye.shake = eye.duck = 0;
      fallDir = [toEye[0], toEye[1]];
      axe = createAxe();
      host.hold(tr.cell);
      lift = stage.liftStructure(tr.id);
      const ms = jobMeshes();
      axeH = stage.spawnMesh(ms.axe, place(0, -50, 0));
      notchH = stage.spawnMesh(ms.notch, place(0, -50, 0));
      notchH.setVisible(false);
      sound = createJobSound(seed);
      pose();
      return true;
    },
    step(dt, input) {
      const a = axe;
      if (!a || !ctx || !tree) return;
      clock += dt;
      const fi = input as FrameInput;
      const touch = fi.touch === true;
      // Looking about a little (the mouse; a finger's drag), always back toward the tree.
      const busy = a.phase !== 'chop';
      if (!busy || !touch) {
        if (touch) addDrag(look, input.dx, input.dy);
        else addLook(look, input.dx, input.dy);
        applyLook(eye, look);
      }
      // A sideways swipe of a finger is a step aside while it comes down.
      let moveX = input.moveX;
      if (touch && (a.phase === 'lean' || a.phase === 'fall')) {
        swipe += input.dx;
        if (Math.abs(swipe) > SWIPE) moveX = Math.sign(swipe);
      } else swipe = 0;
      const events = stepAxe(a, { ...input, moveX }, dt);
      for (const e of events) react(e);
      // The eye: drawn up to the crown as it groans and leans, then after the falling tree.
      const going = a.phase === 'groan' || a.phase === 'lean';
      lookUp += ((going ? 1 : 0) - lookUp) * Math.min(1, dt * 2.5);
      if (step) {
        step.k = Math.min(1, step.k + dt / STEP.for);
        // Square to the way it falls, to the side stepped (seen from the cutter: left is −).
        const k = smooth(step.k) * STEP.far;
        // The cutter faces the tree (along −toEye): their right is (toEye.z, −toEye.x).
        const sx = toEye[1] * step.side, sz = -toEye[0] * step.side;
        eye.x = home[0] + sx * k;
        eye.z = home[2] + sz * k;
      }
      if (a.phase === 'down' && crashAt >= 0) {
        // Stood back to the side of it: the trunk lying along the ground and the timbers rising off it.
        const len = treeHeight(tree);
        const mx = tree.x + fallDir[0] * len * 0.45, mz = tree.z + fallDir[1] * len * 0.45;
        // From where the cutter stands now (stepped aside, or at home).
        const bx = step ? eye.x : home[0], bz = step ? eye.z : home[2];
        const side = Math.sign((bx - tree.x) * fallDir[1] - (bz - tree.z) * fallDir[0]) || 1;
        const wx = mx + fallDir[1] * side * CRASH.off, wz = mz - fallDir[0] * side * CRASH.off;
        const shape = host.shape();
        const g = (shape ? groundY(shape, wx, wz) : null) ?? tree.y;
        const k = smooth(Math.min(1, (clock - crashAt) / CRASH.for));
        eye.x = bx + (wx - bx) * k;
        eye.z = bz + (wz - bz) * k;
        eye.y = home[1] + (Math.max(g, tree.y) + CRASH.up - home[1]) * k;
      }
      if (a.phase === 'chop') {
        const off = turn(baseYaw, eye.yaw);
        if (Math.abs(off) > YAW_FREE) eye.yaw = baseYaw + Math.sign(off) * YAW_FREE;
        eye.pitch = Math.max(PITCH.least, Math.min(PITCH.most, eye.pitch));
      } else {
        // Follow the tree: look at its crown (where it is now).
        const tr = tree;
        const tilt = treeTilt(a).fall * (Math.PI / 2);
        // The crown while it stands and falls; once down, the trunk's middle (where the timbers rise).
        const hgt = treeHeight(tr) * (a.phase === 'down' ? 0.45 : 0.55);
        const cx = tr.x + fallDir[0] * Math.sin(tilt) * hgt, cz = tr.z + fallDir[1] * Math.sin(tilt) * hgt;
        const cy = tr.y + Math.cos(tilt) * hgt * (0.4 + 0.6 * lookUp);
        const dx = cx - eye.x, dz = cz - eye.z, dy = cy - eye.y;
        const wantYaw = Math.atan2(-dx, -dz) / DEG;
        const wantPitch = Math.max(PITCH.least, Math.min(PITCH.most, Math.atan2(dy, Math.hypot(dx, dz)) / DEG));
        const ease = Math.min(1, dt * (a.phase === 'fall' ? 5 : 2.2));
        eye.yaw += turn(eye.yaw, wantYaw) * ease;
        eye.pitch += (wantPitch - eye.pitch) * ease;
      }
      // Stood under it: a duck as it comes down.
      eye.duck += ((a.phase === 'fall' && a.stepped === 0 ? 0.08 : 0) - eye.duck) * Math.min(1, dt * 6);
      eye.shake = Math.max(0, eye.shake - dt * 0.012);
      drawTree(dt);
      drawAxe();
      drawBits(dt);
      pose();
      if (note && clock < note.until) hint(note.text);
      else {
        note = null;
        hint(hintFor(a, touch));
      }
      if (crashAt >= 0 && clock - crashAt > AFTER) ctx.leave();
    },
    end() {
      // A tree not yet down stands as it was; one down is the woods' to draw from now on.
      release();
      sound?.dispose();
      sound = null;
      host.hold(null);
      axe = null;
      tree = null;
      ctx = null;
      empire = null;
    },
    debug() {
      return axe && tree ? { phase: axe.phase, sinceCut: axe.sinceCut, sinceSwing: axe.sinceSwing, pending: axe.pending, notch: axe.notch, cuts: [...axe.cuts], stepped: axe.stepped, quality: fellQuality(axe), paid, eye: { ...eye }, tree: { cell: tree.cell, x: tree.x, z: tree.z } } : null;
    },
  };
  return job;
}
