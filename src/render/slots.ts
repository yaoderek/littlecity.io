// The slot table (Look, Stage 1): one row per thing that can move. Pure
// data; the view uploads `data` as a float texture and the vertex shader
// reads a vertex's slot from it (see pool.ts for the `slot` attribute).
//
// A slot holds a 3 × 4 world matrix and the four free numbers of
// InstanceHandle.setParams. Slot 0 is the identity with default params and
// is what all baked, static geometry uses. Lifting a structure out of its
// chunk for a landing bounce is therefore just "point its vertices at a
// fresh slot": no geometry is rebuilt and no draw call is added.
//
// Texture layout: SLOT_COLS slots per row, 4 texels per slot:
//   texel 0–2  rows of the matrix: [m0 m4 m8 m12], [m1 m5 m9 m13], [m2 m6 m10 m14]
//   texel 3    params a, b, c, d

import type { Mat4Like } from '@/core/mat4';

export const SLOT_COLS = 64;
export const SLOT_TEXELS = 4;
/** Texture width in texels. */
export const SLOT_WIDTH = SLOT_COLS * SLOT_TEXELS;
const FLOATS = SLOT_TEXELS * 4;

/**
 * By convention a = glow (1 = lit as the time of day says, 0 = off), b = sway phase; c and d belong to the
 * part. A negative `a` is the view's own: it marks a ghost slot, drawn by the overlay pass.
 */
export const SLOT_GROUNDED = 0;
export const SLOT_AIR = 1;
export const SLOT_LIFTED = 2;
export type SlotKind = typeof SLOT_GROUNDED | typeof SLOT_AIR | typeof SLOT_LIFTED;

export const DEFAULT_PARAMS: readonly [number, number, number, number] = [1, 0, 0, 0];

export class SlotTable {
  rows = 4;
  data = new Float32Array(this.rows * SLOT_WIDTH * 4);
  /** (Fighting 57) How often what is drawn of each slot was moved, shown or hidden (./cull.ts keeps where a slot's things lie until it says so). */
  moves = new Uint32Array(this.rows * SLOT_COLS);
  /** Goes up when `data` is replaced by a larger array (the texture must be recreated). */
  generation = 0;
  /** Set whenever `data` changes; the view clears it after uploading. */
  dirty = true;
  /**
   * (Platform 31) Which slots changed since the view last uploaded, per texture row: the lowest and highest slot of
   * each row (-1: none), so only those spans go to the card (`takeRanges`), not the whole table every frame.
   */
  private rowLo = new Int32Array(this.rows).fill(-1);
  private rowHi = new Int32Array(this.rows).fill(-1);
  /** Rows with a change since the last upload. */
  private rowsDirty: number[] = [];
  /**
   * Set whenever something that stands in the grounding picture moved, appeared or vanished (not for
   * params, and not for slots allocated `aloof`); the view clears it.
   */
  moved = true;
  /** Set when a lifted structure moved (a landing bounce): its grounding must follow at once. */
  urgent = true;
  /** (Platform 33) The slots that set `moved` since the view last looked (./ground-patch.ts), for one that asks; null: nobody asks. */
  touched: Set<number> | null = null;
  private free: number[] = [];
  private next = 1;
  /** The true matrix of each slot (12 floats), kept while a slot is hidden. */
  private matrix = new Float32Array(this.rows * SLOT_COLS * 12);
  private hidden = new Uint8Array(this.rows * SLOT_COLS);
  /** Slots of things that are kept out of the grounding picture (actors, spawned things). */
  private aloof = new Uint8Array(this.rows * SLOT_COLS);
  /** What moving a slot means for the grounding picture: SLOT_GROUNDED, SLOT_AIR or SLOT_LIFTED. */
  private kind = new Uint8Array(this.rows * SLOT_COLS);

  constructor() {
    this.reset(0);
  }

  get capacity(): number {
    return this.rows * SLOT_COLS;
  }
  /** Slots handed out and not yet freed. */
  get used(): number {
    return this.next - 1 - this.free.length;
  }

  /** `aloof`: this slot's movements never mark the table `moved` (it is not in the grounding picture). */
  alloc(aloof = false): number {
    const slot = this.free.pop() ?? this.next++;
    if (slot >= this.capacity) this.grow();
    this.aloof[slot] = aloof ? 1 : 0;
    this.reset(slot);
    return slot;
  }

  release(slot: number): void {
    if (slot <= 0) return;
    this.reset(slot);
    this.free.push(slot);
  }

  /** The matrix a slot was last given. */
  matrixOf(slot: number): number[] {
    const k = slot * 12, t = this.matrix;
    return [t[k]!, t[k + 4]!, t[k + 8]!, 0, t[k + 1]!, t[k + 5]!, t[k + 9]!, 0, t[k + 2]!, t[k + 6]!, t[k + 10]!, 0, t[k + 3]!, t[k + 7]!, t[k + 11]!, 1];
  }

  setMatrix(slot: number, m: Mat4Like): void {
    const k = slot * 12;
    const t = this.matrix;
    // (Platform 31) The same matrix again (most things hold still most frames): nothing to send, nothing moved.
    if (t[k] === m[0] && t[k + 1] === m[4] && t[k + 2] === m[8] && t[k + 3] === m[12] && t[k + 4] === m[1] && t[k + 5] === m[5] && t[k + 6] === m[9] && t[k + 7] === m[13] && t[k + 8] === m[2] && t[k + 9] === m[6] && t[k + 10] === m[10] && t[k + 11] === m[14]) return;
    t[k] = m[0]!; t[k + 1] = m[4]!; t[k + 2] = m[8]!; t[k + 3] = m[12]!;
    t[k + 4] = m[1]!; t[k + 5] = m[5]!; t[k + 6] = m[9]!; t[k + 7] = m[13]!;
    t[k + 8] = m[2]!; t[k + 9] = m[6]!; t[k + 10] = m[10]!; t[k + 11] = m[14]!;
    if (!this.hidden[slot]) this.write(slot);
  }

  /**
   * SLOT_AIR: the slot draws only things the grounding picture leaves out (birds in flight, smoke):
   * moving it does not make the picture stale. SLOT_LIFTED: a structure out of its chunk, whose
   * shade must follow it frame by frame. Reset to SLOT_GROUNDED on alloc and release.
   */
  setKind(slot: number, kind: SlotKind): void {
    this.kind[slot] = kind;
  }

  setVisible(slot: number, visible: boolean): void {
    if (!!this.hidden[slot] === !visible) return;
    this.hidden[slot] = visible ? 0 : 1;
    if (visible) this.write(slot);
    else {
      // A zero matrix collapses every vertex of the slot to one point: nothing is drawn.
      this.data.fill(0, slot * FLOATS, slot * FLOATS + 12);
      this.moves[slot]!++;
      this.mark(slot);
      this.touch(slot);
    }
  }

  isVisible(slot: number): boolean {
    return !this.hidden[slot];
  }

  setParams(slot: number, a: number, b = 0, c = 0, d = 0): void {
    const k = slot * FLOATS + 12;
    const t = this.data;
    if (t[k] === a && t[k + 1] === b && t[k + 2] === c && t[k + 3] === d) return;
    t[k] = a; t[k + 1] = b; t[k + 2] = c; t[k + 3] = d;
    this.mark(slot);
  }

  private write(slot: number): void {
    // By hand: some hundreds a frame, and a subarray is an object each time.
    const from = this.matrix, to = this.data;
    for (let i = 0, a = slot * 12, b = slot * FLOATS; i < 12; i++) to[b + i] = from[a + i]!;
    this.moves[slot]!++;
    this.mark(slot);
    this.touch(slot);
  }

  /** `data` changed at this slot. */
  private mark(slot: number): void {
    this.dirty = true;
    const r = (slot / SLOT_COLS) | 0;
    if (r >= this.rowLo.length) return;
    if (this.rowLo[r] < 0) {
      this.rowLo[r] = this.rowHi[r] = slot;
      this.rowsDirty.push(r);
    } else if (slot < this.rowLo[r]!) this.rowLo[r] = slot;
    else if (slot > this.rowHi[r]!) this.rowHi[r] = slot;
  }

  /**
   * (Platform 31) The spans of `data` changed since the last call (start and count in floats, one or none a row), for
   * the texture's update ranges; or false when the whole table should go (it grew, or most rows changed). Clears them.
   */
  takeRanges(add: (start: number, count: number) => void): boolean {
    const rows = this.rowsDirty;
    const whole = rows.length * 2 > this.rows;
    for (const r of rows) {
      if (!whole) add(this.rowLo[r]! * FLOATS, (this.rowHi[r]! - this.rowLo[r]! + 1) * FLOATS);
      this.rowLo[r] = this.rowHi[r] = -1;
    }
    rows.length = 0;
    return !whole;
  }

  private touch(slot: number): void {
    if (this.aloof[slot]) return;
    const k = this.kind[slot];
    if (k === SLOT_AIR) return;
    this.moved = true;
    this.touched?.add(slot);
    if (k === SLOT_LIFTED) this.urgent = true;
  }

  private reset(slot: number): void {
    const k = slot * 12;
    this.matrix.fill(0, k, k + 12);
    this.matrix[k] = 1;
    this.matrix[k + 5] = 1;
    this.matrix[k + 10] = 1;
    this.hidden[slot] = 0;
    this.kind[slot] = SLOT_GROUNDED;
    this.write(slot);
    this.data.set(DEFAULT_PARAMS, slot * FLOATS + 12);
  }

  private grow(): void {
    this.rows *= 2;
    const data = new Float32Array(this.rows * SLOT_WIDTH * 4);
    data.set(this.data);
    this.data = data;
    const matrix = new Float32Array(this.capacity * 12);
    matrix.set(this.matrix);
    this.matrix = matrix;
    const hidden = new Uint8Array(this.capacity);
    hidden.set(this.hidden);
    this.hidden = hidden;
    const moves = new Uint32Array(this.capacity);
    moves.set(this.moves);
    this.moves = moves;
    const aloof = new Uint8Array(this.capacity);
    aloof.set(this.aloof);
    this.aloof = aloof;
    const kind = new Uint8Array(this.capacity);
    kind.set(this.kind);
    this.kind = kind;
    for (const r of this.rowsDirty) this.rowLo[r] = this.rowHi[r] = -1;
    this.rowsDirty.length = 0;
    this.rowLo = new Int32Array(this.rows).fill(-1);
    this.rowHi = new Int32Array(this.rows).fill(-1);
    this.generation++;
    this.dirty = true;
  }
}
