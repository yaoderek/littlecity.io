// Which parts of the grounding picture are out of date (Platform 33): dirty rectangles. The picture of the world's
// heights from straight above and the shade baked from it (shaders/ground.ts) are 4096 and 2048 texels square on the big
// chart, and were drawn again whole, all the world's pools into them, each time a boat bobbed: 2.7 ms of the card's and
// up to 5 of the page's, every fourth frame. Now what changed says where (./pool.ts `changes`, ./slots.ts `touched`,
// a pool shown or hidden), here that is gathered on a grid of cells and given back as a few rectangles, and only those
// are drawn again (./index.ts). Everything outside them is as it was, texel for texel. Pure: no Three.js.

/** A rectangle of the world, columns: [x0, z0, x1, z1). */
export type Rect = [x0: number, z0: number, x1: number, z1: number];

/** Columns a cell of the grid spans. */
export const PATCH_CELL = 8;
/** The most rectangles drawn at once: each is a pass over the scene of its own. */
export const PATCH_MOST = 4;
/** Columns (squared) of picture that cost about what one more rectangle does: two nearer than that are drawn as one. */
export const PATCH_JOIN = 1024;
/** Past this share of the whole picture it is drawn whole. */
export const PATCH_WHOLE = 0.4;

export class GroundPatch {
  /** Everything is out of date. */
  all = true;
  private readonly n: number;
  private readonly at: Uint8Array;
  private cells: number[] = [];

  /** The picture covers `size` columns each way from (x0, z0). */
  constructor(
    private readonly x0: number,
    private readonly z0: number,
    private readonly size: number,
  ) {
    this.n = Math.ceil(size / PATCH_CELL);
    this.at = new Uint8Array(this.n * this.n);
  }

  /** Whatever stood in this box of the world (columns), or stands in it now, is out of date. */
  mark(x0: number, z0: number, x1: number, z1: number): void {
    if (this.all || !(x1 >= x0 && z1 >= z0)) return;
    const n = this.n, c = PATCH_CELL;
    const a = Math.floor((x0 - this.x0) / c), b = Math.floor((z0 - this.z0) / c), d = Math.floor((x1 - this.x0) / c), e = Math.floor((z1 - this.z0) / c);
    if (d < 0 || e < 0 || a >= n || b >= n) return;
    for (let z = Math.max(0, b); z <= Math.min(n - 1, e); z++) {
      for (let x = Math.max(0, a); x <= Math.min(n - 1, d); x++) {
        const i = z * n + x;
        if (this.at[i]) continue;
        this.at[i] = 1;
        this.cells.push(i);
      }
    }
  }
  /** As mark, for a ball round (x, z). */
  markBall(x: number, z: number, r: number): void {
    this.mark(x - r, z - r, x + r, z + r);
  }

  /** Whether nothing is out of date. */
  get clean(): boolean {
    return !this.all && this.cells.length === 0;
  }

  /** The rectangles to draw again, none out of date after; null: the whole picture. */
  take(): Rect[] | null {
    const { n, at, cells } = this;
    if (this.all) {
      this.all = false;
      for (const i of cells) at[i] = 0;
      this.cells = [];
      return null;
    }
    // Cells that touch (corners too) are one box; then boxes are joined while that costs less than drawing them apart.
    const boxes: Rect[] = [];
    const stack: number[] = [];
    for (const from of cells) {
      if (at[from] !== 1) continue;
      let x0 = n, z0 = n, x1 = 0, z1 = 0;
      at[from] = 2;
      stack.push(from);
      while (stack.length > 0) {
        const i = stack.pop()!, x = i % n, z = (i - x) / n;
        if (x < x0) x0 = x;
        if (x >= x1) x1 = x + 1;
        if (z < z0) z0 = z;
        if (z >= z1) z1 = z + 1;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, zz = z + dz;
            if (xx < 0 || zz < 0 || xx >= n || zz >= n || at[zz * n + xx] !== 1) continue;
            at[zz * n + xx] = 2;
            stack.push(zz * n + xx);
          }
        }
      }
      boxes.push([x0, z0, x1, z1]);
    }
    for (const i of cells) at[i] = 0;
    this.cells = [];
    const area = (b: Rect): number => (b[2] - b[0]) * (b[3] - b[1]) * PATCH_CELL * PATCH_CELL;
    const both = (a: Rect, b: Rect): Rect => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    for (;;) {
      let least = Infinity, p = -1, q = -1;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const more = area(both(boxes[i]!, boxes[j]!)) - area(boxes[i]!) - area(boxes[j]!);
          if (more < least) [least, p, q] = [more, i, j];
        }
      }
      if (p < 0 || (least > PATCH_JOIN && boxes.length <= PATCH_MOST)) break;
      boxes[p] = both(boxes[p]!, boxes[q]!);
      boxes.splice(q, 1);
    }
    if (boxes.reduce((s, b) => s + area(b), 0) > PATCH_WHOLE * this.size * this.size) return null;
    return boxes.map((b): Rect => [this.x0 + b[0] * PATCH_CELL, this.z0 + b[1] * PATCH_CELL, Math.min(this.x0 + this.size, this.x0 + b[2] * PATCH_CELL), Math.min(this.z0 + this.size, this.z0 + b[3] * PATCH_CELL)]);
  }
}

/**
 * A rectangle's texels in a square picture `texels` a side over `size` columns from (x0, z0), let out by `pad` columns and
 * to whole texels, inside the picture: [x, y, width, height].
 */
export function texelsOf(r: Rect, x0: number, z0: number, size: number, texels: number, pad: number): [number, number, number, number] {
  const k = texels / size, clamp = (v: number): number => Math.min(texels, Math.max(0, v));
  const a = clamp(Math.floor((r[0] - pad - x0) * k)), b = clamp(Math.floor((r[1] - pad - z0) * k));
  return [a, b, clamp(Math.ceil((r[2] + pad - x0) * k)) - a, clamp(Math.ceil((r[3] + pad - z0) * k)) - b];
}
