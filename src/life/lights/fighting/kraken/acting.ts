// (Slice 06) The kraken as an actor: its film (src/life/lights/films/kraken) hands its drawing a kraken of its own, what its
// head does and an arm laid over a ship's deck. Its rules know nothing of it. Owner: Fighting.

import type { LifeStage } from '@/life/api';
import type { Spine } from './arm';
import type { KrakenNow } from './kraken.rules';

export interface HeadActing {
  /** As ./kraken.body.ts `drawHead` means them: how high out of the water, leaning back, rolled, its beak open, its mantle swelled, its lids (1 wide, −0.35 shut), and how fast it gets there. */
  up: number;
  lean: number;
  roll: number;
  open: number;
  swell: number;
  lid: number;
  rate: number;
  damp: number;
  /** The dark of its body under the water. */
  shade: number;
  /** What its eyes are on (world), by how much (0 to 1), and which way they lie else (radians); its brows (0 none). */
  at: [number, number, number];
  gaze: number;
  away: number;
  glare: number;
}

export interface Acting {
  head: HeadActing;
  /** The arm that lies where `lay` says (its `i`), −1: none. */
  arm: number;
  lay(out: Spine, len: number): void;
  /** How far it lies there (0: as it moves by itself, 1: wholly). Left out: wholly. */
  hold?: number;
  /** Under the cloud: make its meshes as fast as may be. */
  hurry: boolean;
}

export interface Staged {
  k: KrakenNow;
  her: { x: number; z: number };
  act: Acting;
  /** The film's step. */
  dt: number;
  /** The water churns between it and her. */
  churns: boolean;
  /** Told back: all it shows is made. */
  made: boolean;
}

const staged = new WeakMap<LifeStage, Staged>();
export function stageKraken(stage: LifeStage, s: Staged | null): void {
  if (s) staged.set(stage, s);
  else staged.delete(stage);
}
export const stagedKraken = (stage: LifeStage): Staged | null => staged.get(stage) ?? null;

/** Where an arm over a deck lies: across her (+ the side it came from), up from the water, both columns. */
type P2 = readonly [number, number];
const FINE = 12;

/**
 * An arm lying over a ship: out of the sea on her near side, up, over her near rail, across her deck, over the far rail
 * and down. It leaves her as a rope is drawn off a rail: back along the way it lies, its tip last.
 */
export class Drape {
  private readonly pts: Float64Array;
  private readonly far: Float64Array;
  private n = 0;
  private readonly tight: P2[];
  private readonly slack: P2[];
  /**
   * `foot`: columns from her middle to where it rises; `half`, `rail`: her half beam and her rail over the water where
   * it lies; `r`: its thickness there.
   */
  constructor(foot: number, half: number, rail: number, r: number) {
    const s = r * 0.8;
    this.tight = [[foot, -0.9], [foot, 0.1], [foot * 0.95, rail + 0.35], [(foot + half) / 2 + 0.1, rail + 1.05], [half + 0.2, rail + 0.8], [half * 0.66, rail + s + 0.04], [0, rail + s * 0.6], [-half * 0.8, rail + s * 0.7], [-half - 0.24, rail * 0.75], [-half - 0.36, 0.1], [-half - 0.2, -0.7]];
    this.slack = [[foot, -1.2], [foot * 0.97, -0.5], [foot * 0.86, -0.05], [(foot + half) / 2 + 0.1, 0.05], [half + 0.34, rail * 0.6], [half * 0.8, rail + s], [0, rail + s * 0.55], [-half * 0.8, rail + s * 0.65], [-half - 0.2, rail * 0.7], [-half - 0.32, 0.05], [-half - 0.2, -0.8]];
    const n = (this.tight.length - 1) * FINE + 1;
    this.pts = new Float64Array(n * 2);
    this.far = new Float64Array(n);
  }

  /** Lays the way for this much slack (0: gripped, 1: limp). */
  set(k: number): void {
    const { tight: a, slack: b, pts, far } = this, m = a.length - 1;
    const at = (i: number, q: 0 | 1): number => {
      const j = Math.max(0, Math.min(m, i));
      return a[j]![q] + (b[j]![q] - a[j]![q]) * k;
    };
    this.n = m * FINE + 1;
    for (let i = 0; i < this.n; i++) {
      const s = i / FINE, j = Math.min(m - 1, Math.floor(s)), f = s - j, f2 = f * f, f3 = f2 * f;
      for (const q of [0, 1] as const) {
        const p0 = at(j - 1, q), p1 = at(j, q), p2 = at(j + 1, q), p3 = at(j + 2, q);
        pts[i * 2 + q] = 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (3 * p1 - p0 - 3 * p2 + p3) * f3);
      }
      far[i] = i === 0 ? 0 : far[i - 1]! + Math.hypot(pts[i * 2]! - pts[i * 2 - 2]!, pts[i * 2 + 1]! - pts[i * 2 - 1]!);
    }
  }

  /** The point `s` columns along it into `out` (across, up); before its foot, straight down. */
  at(s: number, out: Float64Array): void {
    const { pts, far, n } = this;
    if (s <= 0) {
      out[0] = pts[0]!;
      out[1] = pts[1]! + s;
      return;
    }
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (far[mid]! <= s) lo = mid;
      else hi = mid;
    }
    const u = Math.min(1, (s - far[lo]!) / Math.max(1e-6, far[hi]! - far[lo]!));
    out[0] = pts[lo * 2]! + (pts[hi * 2]! - pts[lo * 2]!) * u;
    out[1] = pts[lo * 2 + 1]! + (pts[hi * 2 + 1]! - pts[lo * 2 + 1]!) * u;
    if (s > far[n - 1]!) out[1] = pts[n * 2 - 1]! - (s - far[n - 1]!);
  }

  /** Its whole length. */
  get long(): number {
    return this.far[this.n - 1]!;
  }
}
