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
import type { Mat4 } from '@/core/mat4';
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

/** A strip of stalks half a square long (x 0 to 0.5) on the line z = 0, rising up +Y. `thin`: the rough levels' version. */
function stripMesh(variant: number, thin: boolean): MeshData {
  const b = new MeshBuilder({ ink: `job-stalks-${variant}${thin ? 't' : ''}` });
  const r = (...k: (string | number)[]): number => rand(9173, 'strip', variant, ...k);
  const straw = mixColor(PALETTE.yellow, PALETTE.dirt, 0.3);
  const ear = mixColor(PALETTE.yellow, PALETTE.wood, 0.4);
  const tufts = thin ? 2 : 3;
  const stalks = 2;
  b.setInk('wheat').setPattern(PATTERN.none);
  for (let i = 0; i < tufts; i++) {
    const tx = (i + 0.5) / tufts * 0.5 + (r('tx', i) - 0.5) * 0.06;
    for (let k = 0; k < stalks; k++) {
      const lean = (r('lean', i, k) - 0.5) * 0.25;
      const ang = r('a', i, k) * Math.PI * 2;
      const h = TALL * (0.86 + r('h', i, k) * 0.24);
      const bx = tx + Math.cos(ang) * 0.018, bz = Math.sin(ang) * 0.018;
      const topx = bx + lean * h * 0.5, topz = bz + (r('lz', i, k) - 0.5) * 0.04;
      // The stalk: a thin three-sided blade from the ground to the ear, swaying more the higher it is.
      b.setColor(straw).setSway((_x, y) => Math.max(0, y / TALL) * 0.9);
      const w = thin ? 0.006 : 0.0045;
      const base: [number, number, number][] = [0, 1, 2].map((j) => [bx + Math.cos(j * 2.094) * w, 0, bz + Math.sin(j * 2.094) * w]);
      const top: [number, number, number][] = [0, 1, 2].map((j) => [topx + Math.cos(j * 2.094) * w * 0.5, h * 0.8, topz + Math.sin(j * 2.094) * w * 0.5]);
      for (let j = 0; j < 3; j++) {
        const n = (j + 1) % 3;
        b.quad(base[j]!, base[n]!, top[n]!, top[j]!);
      }
      // The ear: a little spindle at the top, nodding.
      b.setColor(ear);
      const ex = topx, ey = h * 0.8, ez = topz;
      const ew = thin ? 0.01 : 0.0075;
      b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ex, ey, ez, 1], () => b.lathe([[0, -0.004], [ew, 0.012], [ew, 0.04], [0, 0.06]], { segments: 4, smooth: false }));
    }
  }
  return b.build();
}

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
  let meshes: { thin: boolean; list: MeshData[] } | null = null;
  const m: Mat4 = new Array<number>(16).fill(0);

  const meshFor = (variant: number): MeshData => {
    const thin = host.thin();
    if (!meshes || meshes.thin !== thin) meshes = { thin, list: Array.from({ length: VARIANTS }, (_, v) => stripMesh(v, thin)) };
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
