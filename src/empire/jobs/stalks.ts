// Wheat you can mow (the harvest job only): the squares of the field near the mower's eye drawn as rows of
// stalks with their ears, swaying in the wind, that lean and fall in an arc as the blade passes, row by
// row, and lie as a swathe on the stubble. Farther off the town's own drawing of the field (one golden
// mass) is fine, and the harvest chain keeps drawing it; for the near squares it draws stubble
// (Field.drawAs) and this draws the wheat on it.
//
// Each half-row of a square (WHEAT_ROWS rows across, two halves along each) is one instance: a strip of
// a few tufts, one ink group, so it outlines as a mass of stalks and not as a smudge of lines. Its state
// is read from the field's real cut state each frame; a row newly cut falls, the half on the blade's
// leading side first. A cap on strips per device; the rough quality levels get a thinner strip.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, rotationY, rotationZ, translation, type Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { WHEAT_ROWS, type WheatState } from '@/gen/floor/gardens';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeIn } from '@/life/motion/ease';
import type { Field } from '@/life/town/chains/harvest';
import { mixColor } from '@/parts/ground/kit';
import { FLOOR } from '@/style/ground';
import { PALETTE } from '@/style/palette';

/** Squares within this distance of the eye (their middles) are drawn as stalks. */
export const NEAR = 6;
/** Strips (half-rows) at most: a desktop, a phone, the rough quality levels. */
export const STRIP_CAP = { desktop: 700, phone: 260, rough: 140 } as const;
/** Seconds a cut row takes to fall, and the delay of the half the blade reaches second. */
const FALL = 0.36;
const SECOND_HALF = 0.07;
/** The stalks' height (the town's wheat stands 0.25 to 0.32). */
const TALL = 0.28;
/** A fallen row lies at this angle (radians from upright). */
const LIE = 1.42;
/** What the town draws under the stalks: mown down to stubble. */
const STUBBLE: WheatState = Object.freeze({ growth: 1, cut: WHEAT_ROWS, from: 0 });

/**
 * A strip of wheat half a square long (x 0 to 0.5) on the line z = 0, rising up +Y. `thin`: the rough levels'
 * version. `stalkInk`: the stubble's own ink id (the field's), so the straw draws no seam against it.
 *
 * Each tuft is one sheaf of straw (two crossed blades of stalks, narrow at the foot and fanning out under the
 * ears), not a bundle of separate sticks: up close the eye then meets a few soft outlines, not a hatching of
 * black lines. Its ears are plump rounded heads nodding over the top, three to a tuft and overlapping, so
 * they read as wheat and not as spearheads.
 */
function stripMesh(variant: number, thin: boolean, stalkInk: number): MeshData {
  const b = new MeshBuilder({ ink: `job-stalks-${variant}${thin ? 't' : ''}` });
  const r = (...k: (string | number)[]): number => rand(9173, 'strip', variant, ...k);
  const straw = mixColor(PALETTE.yellow, PALETTE.dirt, 0.3);
  const ear = mixColor(PALETTE.yellow, PALETTE.wood, 0.28);
  const tufts = thin ? 2 : 3;
  b.setPattern(PATTERN.none).setSway((_x, y) => Math.max(0, y / TALL) * 0.9);
  for (let i = 0; i < tufts; i++) {
    const tx = (i + 0.5) / tufts * 0.5 + (r('tx', i) - 0.5) * 0.06;
    const tz = (r('tz', i) - 0.5) * 0.05;
    const lean = (r('lean', i) - 0.5) * 0.22;
    const h = TALL * (0.88 + r('h', i) * 0.2);
    const top = h * 0.8;
    const turn0 = r('turn', i) * Math.PI;
    b.setPattern(PATTERN.none);
    // The sheaf: two blades crossed at right angles, a hair wide at the foot, a hand wide under the ears.
    b.setInkId(stalkInk).setColor(straw);
    for (const turn of [turn0, turn0 + Math.PI / 2]) {
      const cx = Math.cos(turn), cz = Math.sin(turn);
      const foot = 0.004, spread = thin ? 0.03 : 0.022;
      const p0: [number, number, number] = [tx - cx * foot, 0, tz - cz * foot];
      const p1: [number, number, number] = [tx + cx * foot, 0, tz + cz * foot];
      const q1: [number, number, number] = [tx + lean * top + cx * spread, top, tz + cz * spread];
      const q0: [number, number, number] = [tx + lean * top - cx * spread, top, tz - cz * spread];
      b.quad(p0, p1, q1, q0);
      b.quad(p1, p0, q0, q1);
    }
    // The ears: rounded heads over the top of the sheaf, nodding outward, overlapping one another.
    b.setInkId(EARS_INK).setColor(ear).setPattern(PATTERN.thatch);
    const heads = thin ? 2 : 3;
    for (let k = 0; k < heads; k++) {
      const a = turn0 + (k / heads) * Math.PI * 2 + r('ea', i, k) * 0.6;
      const off = 0.012 + r('eo', i, k) * 0.01;
      const ex = tx + lean * top + Math.cos(a) * off, ez = tz + Math.sin(a) * off;
      const len = thin ? 0.08 : 0.07, w = thin ? 0.012 : 0.0095;
      // Tipped outward a little (the weight of the grain), round at both ends.
      const tilt = 0.25 + r('et', i, k) * 0.25;
      b.at(compose(translation(ex, top - 0.012, ez), rotationY(-a), rotationZ(-tilt)), () =>
        b.lathe([[0, 0], [w * 0.7, len * 0.12], [w, len * 0.45], [w * 0.75, len * 0.82], [0, len]], { segments: thin ? 4 : 6, smooth: true }),
      );
    }
  }
  return b.build();
}

/** One ink for every ear of every strip: ears touching never draw a seam between them. */
const EARS_INK = new MeshBuilder({ ink: 'job-wheat' }).inkOf('ears');

interface Strip {
  cell: CellKey;
  row: number;
  half: 0 | 1;
  h: InstanceHandle;
  /** Down (cut), how far through its fall (0 standing … 1 lying), and the wait before it starts. */
  down: boolean;
  t: number;
  wait: number;
  /** Which way it falls: along x (to the mower's left, as a scythe lays its swathe) or along z; −1 or 1 along it; and a little turn of its own as it lies. */
  along: 'x' | 'z';
  toward: number;
  twist: number;
}

export interface NearWheatHost {
  stage: LifeStage;
  /** Strips at most now (STRIP_CAP by device), and whether to draw the thin strips. */
  cap(): number;
  thin(): boolean;
}

export interface NearWheat {
  /** Once a frame: the eye (x, z), the right of the view (to know which half the blade reaches first), the field. */
  update(dt: number, eye: { x: number; z: number; rightX: number; rightZ: number }, field: Field, cells: ReadonlySet<CellKey>): void;
  /** How many strips are drawn now (for the tests and the pictures). */
  readonly drawn: number;
  /** Gives the field its own drawing back and lets every strip go. */
  dispose(field: Field | null): void;
}

const VARIANTS = 4;

export function createNearWheat(host: NearWheatHost): NearWheat {
  const strips = new Map<string, Strip>();
  let near = new Set<CellKey>();
  let at = { x: Infinity, z: Infinity };
  let meshes: { thin: boolean; ink: number; list: MeshData[] } | null = null;
  /** The ink of the stubble the stalks stand on (the field's, as the harvest chain draws it). */
  let stalkInk = 0;
  let inkFor = -1;
  const m: Mat4 = new Array<number>(16).fill(0);

  const meshFor = (variant: number): MeshData => {
    const thin = host.thin();
    if (!meshes || meshes.thin !== thin || meshes.ink !== stalkInk) meshes = { thin, ink: stalkInk, list: Array.from({ length: VARIANTS }, (_, v) => stripMesh(v, thin, stalkInk)) };
    return meshes.list[variant % VARIANTS]!;
  };

  /** The squares near the eye now, nearest first, as many as the cap allows. */
  const choose = (eye: { x: number; z: number }, cells: ReadonlySet<CellKey>): Set<CellKey> => {
    const perCell = WHEAT_ROWS * 2;
    const most = Math.max(1, Math.floor(host.cap() / perCell));
    const d = (c: CellKey): number => Math.hypot(keyX(c) + 0.5 - eye.x, keyZ(c) + 0.5 - eye.z);
    return new Set([...cells].filter((c) => d(c) <= NEAR).sort((a, b) => d(a) - d(b) || a - b).slice(0, most));
  };

  /** Is row `row` of a square cut now (rows count from the north edge)? */
  const isCut = (f: Field, cell: CellKey, row: number): boolean => {
    const cut = f.cut.get(cell) ?? 0;
    return (f.from.get(cell) ?? 0) === 0 ? row < cut : row >= WHEAT_ROWS - cut;
  };

  const place = (s: Strip): void => {
    const x0 = keyX(s.cell) + s.half * 0.5;
    const z = keyZ(s.cell) + (s.row + 0.5) / WHEAT_ROWS;
    const y = keyY(s.cell) * CELL_H + FLOOR.gardenLift;
    // Falling: easing in like a thing toppling, a small bounce as it lands.
    const k = s.t <= 0 ? 0 : s.t >= 1 ? 1 : easeIn(s.t);
    const th = (LIE + s.twist * 0.08) * k;
    const c = Math.cos(th), sn = Math.sin(th) * s.toward;
    if (s.along === 'x') {
      // Each stalk tips over about its own foot along the row (a shear: the foot of the row stays on the ground).
      const ly = (LIE + s.twist * 0.1) * k;
      m[0] = 1; m[1] = 0; m[2] = 0; m[3] = 0;
      m[4] = Math.sin(ly) * s.toward; m[5] = Math.cos(ly); m[6] = s.twist * 0.25 * Math.sin(ly); m[7] = 0;
      m[8] = 0; m[9] = 0; m[10] = 1; m[11] = 0;
    } else {
      // X along the row (a little turned when lying), Y up the stalks tipped over in z, Z = X × Y.
      const tw = s.twist * 0.12 * k;
      const cx = Math.cos(tw), sx = Math.sin(tw);
      const yx = -sx * sn, yy = c, yz = cx * sn;
      m[0] = cx; m[1] = 0; m[2] = sx; m[3] = 0;
      m[4] = yx; m[5] = yy; m[6] = yz; m[7] = 0;
      m[8] = -sx * yy; m[9] = sx * yx - cx * yz; m[10] = cx * yy; m[11] = 0;
    }
    m[12] = x0; m[13] = y + 0.004 * k; m[14] = z; m[15] = 1;
    s.h.setMatrix(m);
  };

  const api: NearWheat = {
    get drawn() {
      return strips.size;
    },
    update(dt, eye, field, cells) {
      if (field.structure !== inkFor) {
        inkFor = field.structure;
        stalkInk = new MeshBuilder({ ink: field.structure }).inkOf('stubble');
      }
      // The near squares, chosen again once the eye has moved a little (not every step).
      if (Math.hypot(eye.x - at.x, eye.z - at.z) > 0.6) {
        at = { x: eye.x, z: eye.z };
        const next = choose(eye, cells);
        const changed = next.size !== near.size || [...next].some((c) => !near.has(c));
        if (changed) {
          near = next;
          for (const [k, s] of strips) {
            if (near.has(s.cell)) continue;
            s.h.release();
            strips.delete(k);
          }
          for (const cell of near) {
            for (let row = 0; row < WHEAT_ROWS; row++) {
              for (const half of [0, 1] as const) {
                const k = `${cell}:${row}:${half}`;
                if (strips.has(k)) continue;
                const v = Math.floor(rand(cell, 'v', row, half) * VARIANTS);
                const down = isCut(field, cell, row);
                const s: Strip = { cell, row, half, h: host.stage.spawnMesh(meshFor(v), m), down, t: down ? 1 : 0, wait: 0, along: 'z', toward: (field.from.get(cell) ?? 0) === 0 ? -1 : 1, twist: rand(cell, 'tw', row, half) - 0.5 };
                strips.set(k, s);
                place(s);
              }
            }
          }
          const list = [...near].sort((a, b) => a - b);
          field.drawAs = (c) => (near.has(c) ? STUBBLE : null);
          field.drawKey = list.join(',');
        }
      }
      for (const s of strips.values()) {
        const down = isCut(field, s.cell, s.row);
        if (down && !s.down) {
          s.down = true;
          s.t = 0;
          // A scythe lays its swathe to the mower's left: along the row when the mower faces across the rows,
          // else back toward the side it was cut from.
          if (Math.abs(eye.rightX) >= 0.5) {
            s.along = 'x';
            s.toward = -Math.sign(eye.rightX);
          } else {
            s.along = 'z';
            s.toward = (field.from.get(s.cell) ?? 0) === 0 ? -1 : 1;
          }
          // The blade sweeps from the right of the view to the left: the right half goes first.
          const hx = keyX(s.cell) + s.half * 0.5 + 0.25 - eye.x, hz = keyZ(s.cell) - eye.z;
          s.wait = hx * eye.rightX + hz * eye.rightZ > 0 ? 0 : SECOND_HALF;
        } else if (!down && s.down) {
          // A new year: standing again.
          s.down = false;
          s.t = 0;
          place(s);
        }
        if (s.down && s.t < 1) {
          if (s.wait > 0) s.wait -= dt;
          else {
            s.t = Math.min(1, s.t + dt / FALL);
            place(s);
          }
        }
      }
    },
    dispose(field) {
      for (const s of strips.values()) s.h.release();
      strips.clear();
      near = new Set();
      at = { x: Infinity, z: Infinity };
      if (field) {
        field.drawAs = null;
        field.drawKey = '';
      }
    },
  };
  return api;
}
