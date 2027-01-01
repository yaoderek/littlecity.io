// A VertexPool on the GPU (Look, Stage 1): one BufferGeometry and one Mesh
// per pool (plus a second Mesh on the same geometry for the overlay pass).
// `sync()` uploads only the spans the pool says changed.
//
// (Platform 25) Given the page's GL context, a pool keeps its own buffers on the card (three's GLBufferAttribute): when
// it grows or is compacted, new buffers are made empty, what the card held is copied into them on the card
// (copyBufferSubData, the pool's `plan`), and only what changed is sent; a pool made again otherwise sends what it holds,
// not its room. Three sent every array of a grown pool whole (the movers' pool, 18 + 3 × 6 MB in the frame she took the
// helm), and a compaction everything after the first gap. Without a context (tests in Node) three's own buffers, as before.

import * as THREE from 'three';
import { SIZE_X, SIZE_Z } from '@/core/grid';
import { CULL_MARGIN, cullPool, seenRuns, wholly, type Runs, type Sides } from './cull';
import { CardPool } from './card-pool';
import { VertexPool, type Packed, type PoolEntry, type Span } from './pool';

/**
 * (Platform 22) One slot array of zeros on the card, shared by every pool where nothing has a slot (./pool.ts
 * `slotted`): a chunk's land and pieces stand still, and each pool kept two bytes a vertex of zeros of its own (the
 * shaders read slot 0 as fixed in the world). Made again, longer, when a pool needs more than it holds; the shorter
 * one stays with the pools that have it, and goes with the last of them (counted in `users`).
 */
let zeroSlots: THREE.BufferAttribute | null = null;
const users = new Map<THREE.BufferAttribute, number>();
function takeZeroSlots(capacity: number): THREE.BufferAttribute {
  if (!zeroSlots || zeroSlots.count < capacity) zeroSlots = new THREE.BufferAttribute(new Uint16Array(Math.max(capacity, 1536, (zeroSlots?.count ?? 0) * 2)), 1, false);
  users.set(zeroSlots, (users.get(zeroSlots) ?? 0) + 1);
  return zeroSlots;
}
/** Takes a shared zero array off a geometry about to be disposed, unless it is the last one using it. */
function dropZeroSlots(g: THREE.BufferGeometry, zero: THREE.BufferAttribute): void {
  const n = (users.get(zero) ?? 1) - 1;
  if (n > 0 || zero === zeroSlots) g.deleteAttribute('slot');
  if (n > 0) users.set(zero, n);
  else users.delete(zero);
}

/** (Platform 25) Each array on the card: values a vertex, bytes a vertex, its GL type, normalised. */
const LAYOUT = {
  position: { size: 3, bytes: 12, type: 0x1406 /* FLOAT */, normalized: false },
  normal: { size: 4, bytes: 4, type: 0x1400 /* BYTE */, normalized: true },
  color: { size: 4, bytes: 4, type: 0x1401 /* UNSIGNED_BYTE */, normalized: true },
  ink: { size: 2, bytes: 4, type: 0x1403 /* UNSIGNED_SHORT */, normalized: false },
  slot: { size: 1, bytes: 2, type: 0x1403 /* UNSIGNED_SHORT */, normalized: false },
} as const;
type Name = keyof typeof LAYOUT;
/** three's types take only BufferAttributes on a geometry; it draws a GLBufferAttribute all the same. */
const onGeometry = (a: THREE.GLBufferAttribute): THREE.BufferAttribute => a as unknown as THREE.BufferAttribute;
/** (Platform 44) Told to the shaders as the whole numbers they are (./packed.ts `wholeInputs`; three asks an attribute's gpuType). */
const asWhole = <T extends object>(a: T): T => Object.assign(a, { gpuType: THREE.IntType });
const DATA: readonly Exclude<Name, 'slot'>[] = ['position', 'normal', 'color', 'ink'];

/** (Platform 25) The shared zeros on the card, a context's own: as zeroSlots, a buffer made empty (the card's are zeros). */
interface CardZeros {
  now: THREE.GLBufferAttribute | null;
  users: Map<THREE.GLBufferAttribute, number>;
}
const cardZeros = new WeakMap<WebGL2RenderingContext, CardZeros>();
function zerosOf(gl: WebGL2RenderingContext): CardZeros {
  let z = cardZeros.get(gl);
  if (!z) cardZeros.set(gl, (z = { now: null, users: new Map() }));
  return z;
}
function takeCardZeros(gl: WebGL2RenderingContext, capacity: number, wholes: boolean): THREE.GLBufferAttribute {
  const z = zerosOf(gl);
  if (!z.now || z.now.count < capacity) {
    const n = Math.max(capacity, 1536, (z.now?.count ?? 0) * 2);
    if (z.now && !z.users.has(z.now)) gl.deleteBuffer(z.now.buffer);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, b);
    gl.bufferData(gl.COPY_WRITE_BUFFER, n * LAYOUT.slot.bytes, gl.STATIC_DRAW);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    z.now = new THREE.GLBufferAttribute(b!, LAYOUT.slot.type, 1, LAYOUT.slot.bytes, n, false);
    if (wholes) asWhole(z.now);
  }
  z.users.set(z.now, (z.users.get(z.now) ?? 0) + 1);
  return z.now;
}
/** Takes the shared zeros off a geometry (three never deletes them); the last user of an old one deletes it. */
function dropCardZeros(gl: WebGL2RenderingContext, g: THREE.BufferGeometry, zero: THREE.GLBufferAttribute): void {
  const z = zerosOf(gl);
  g.deleteAttribute('slot');
  const n = (z.users.get(zero) ?? 1) - 1;
  if (n > 0) return void z.users.set(zero, n);
  z.users.delete(zero);
  if (zero !== z.now) gl.deleteBuffer(zero.buffer);
}

/**
 * (Fighting 38) Some of an array to the buffer bound to COPY_WRITE, `room` bytes long. On a Mac a write into a buffer the
 * card still draws from has the whole of it copied first: a town in ruins sent 2 MB a second in 60 pieces a frame into
 * buffers of 100 MB and more, and a frame took 150 ms and up. So what is small goes to a great buffer by a small one,
 * and is copied in by the card, in its turn.
 */
function put(gl: WebGL2RenderingContext, room: number, at: number, array: ArrayBufferView & { BYTES_PER_ELEMENT: number }, from: number, n: number): void {
  const bytes = n * array.BYTES_PER_ELEMENT;
  if (room < GREAT || bytes > room / 4) return gl.bufferSubData(gl.COPY_WRITE_BUFFER, at, array, from, n);
  let b = steps.get(gl);
  if (!b) steps.set(gl, (b = gl.createBuffer()!));
  gl.bindBuffer(gl.COPY_READ_BUFFER, b);
  gl.bufferData(gl.COPY_READ_BUFFER, array, gl.STREAM_DRAW, from, n);
  gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, at, bytes);
}
const GREAT = 4e6;
const steps = new WeakMap<WebGL2RenderingContext, WebGLBuffer>();

/** (Platform 33) The context's way to draw many runs in one call, or null where it has none. */
const multiDraws = new WeakMap<WebGL2RenderingContext, WEBGL_multi_draw | null>();
function multiDraw(gl: WebGL2RenderingContext): WEBGL_multi_draw | null {
  let m = multiDraws.get(gl);
  if (m === undefined) multiDraws.set(gl, (m = gl.getExtension('WEBGL_multi_draw')));
  return m;
}

/** (Platform 33) Zeros to collapse retired vertices with, and room to lay vertices side by side in before they go up. */
let zeros = new Float32Array(3 * 4096);
let side = new ArrayBuffer(1 << 18);
/** (Platform 33) Entries side by side go up together, up to this many vertices (one alone goes as it is, however big). */
const TOGETHER = 32768;
/** (Platform 33) How many more vertices may go to the card in this frame for what is out of sight. */
export type SendRoom = { left: number };
/** (Platform 33) Frames without a change after which a pool out of sight is taken to be whole for now. */
const QUIET = 8;

/** Dev (F8): a face standing over a point (`covers`): whose it is, its colour and corners, and where its slot puts it. */
export interface Covering {
  key: string;
  y: number;
  slot: number;
  pattern: number;
  colour: number[];
  vertices: number;
  face: number[];
  matrix: number[];
}

export class PoolMesh {
  readonly pool: VertexPool;
  readonly mesh: THREE.Mesh;
  /** The same geometry, drawn by the overlay pass (light beams). */
  readonly overlay: THREE.Mesh;
  private geometry = new THREE.BufferGeometry();
  private generation = -1;
  /** (Platform 33) What the view's eye sees of the pool (`see`), and whether the passes now draw only that. */
  private readonly seen = seenRuns();
  private culled = false;
  /** (Platform 33) Whether the page's pass and the overlay's drew it before `see` looked (`whole` puts them back). */
  private shown = false;
  private shownOver = false;
  /** (Platform 33) The box of the world it filled when the grounding picture last had it (x0, z0, x1, z1); null: not in it. */
  grounds: [number, number, number, number] | null = null;
  private readonly views: THREE.Mesh[] = [];
  /** (Platform 33) Among the pools looked at each frame (render/index.ts `inUse`): it holds something, or did until just now. */
  inUse = false;
  /** Kept out of sight while true (a big world's chunk still coming in, render/stream.ts). */
  held = false;
  /** (Platform 25) Out of sight while true: all of it lies under the mist nobody has seen through (render/index.ts). */
  veiled = false;
  /** (Tiles 1) Out of sight while true: the far tiles' cut does not draw it this frame (render/tiles/quadtree.ts). */
  off = false;
  /** (Platform 22) The shared zero slot array this pool's geometry has, while nothing in it has a slot. */
  private zero: THREE.BufferAttribute | null = null;
  /** (Platform 25) With a context: this pool's own buffers on the card (position, normal, color, ink; its own slots), the vertices they hold room for, and the shared zeros it has. */
  private readonly cardBufs: (WebGLBuffer | null)[] = [null, null, null, null];
  private cardSlot: WebGLBuffer | null = null;
  private cardRoom = 0;
  private cardZero: THREE.GLBufferAttribute | null = null;

  constructor(
    material: THREE.Material,
    overlayMaterial: THREE.Material,
    private readonly cull: boolean,
    /** (Platform 25) The page's context: the pool keeps its own buffers on the card. Left out: three's (tests). */
    private readonly gl: WebGL2RenderingContext | null = null,
    /** (Platform 33) Its vertices are kept on the card alone (./card-pool.ts); only with a context. */
    alone = false,
    /** (Platform 33) And what it is made of kept packed, for a lost context: nobody else can make it again. */
    keeps: boolean | ((key: string) => boolean) = false,
    /** (Platform 44) Its ink and slots read by the shaders as whole numbers (./packed.ts `wholeInputs`); only with a context. */
    private readonly wholes = false,
  ) {
    this.pool = alone && gl ? new CardPool(keeps) : new VertexPool();
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.overlay = new THREE.Mesh(this.geometry, overlayMaterial);
    for (const m of [this.mesh, this.overlay]) {
      m.matrixAutoUpdate = false;
      m.frustumCulled = cull;
      m.visible = false;
    }
    this.only(this.mesh, this.seen.solid);
    this.only(this.overlay, this.seen.beams);
  }

  /**
   * (Platform 33) Has a mesh draw only its runs while the pool is culled: three draws the first (its geometry's range,
   * set just before), and the others follow in one call with the same program, buffers and uniforms still bound.
   */
  private only(m: THREE.Mesh, runs: Runs): void {
    m.onBeforeRender = () => {
      if (this.culled) this.geometry.setDrawRange(runs.starts[0]!, runs.n > 0 ? runs.counts[0]! : 0);
    };
    m.onAfterRender = (renderer) => {
      if (!this.culled) return;
      this.geometry.setDrawRange(0, this.pool.count);
      if (runs.n < 2) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const many = multiDraw(gl);
      if (many) many.multiDrawArraysWEBGL(gl.TRIANGLES, runs.starts, 1, runs.counts, 1, runs.n - 1);
      else for (let i = 1; i < runs.n; i++) gl.drawArrays(gl.TRIANGLES, runs.starts[i]!, runs.counts[i]!);
      renderer.info.update(runs.total - runs.counts[0]!, gl.TRIANGLES, 1);
    };
  }

  /**
   * (Platform 33) The passes from here to `whole` draw only what the view with these sides sees of the pool (after `sync`).
   * `slots`: the slot table's numbers; `margin`: columns more than the usual every entry is let out by.
   */
  see(sides: Sides, slots: Float32Array, margin = 0, moves?: Uint32Array): void {
    if (!this.mesh.visible && !this.overlay.visible) return;
    const s = this.geometry.boundingSphere;
    // (All of a chunk in view, as most of those three draws are: drawn whole, its entries not looked at.)
    if (this.cull && s && this.pool.beamEntries === 0 && this.pool.garbage === 0 && wholly(sides, s.center.x, s.center.y, s.center.z, s.radius)) return;
    cullPool(this.pool, sides, slots, CULL_MARGIN + margin, this.seen, moves);
    this.culled = true;
    this.shown = this.mesh.visible;
    this.shownOver = this.overlay.visible;
    this.mesh.visible &&= this.seen.solid.n > 0;
    this.overlay.visible &&= this.seen.beams.n > 0;
  }

  /**
   * Dev (F8): what of this pool, as it truly lies on the card, covers the point (x, z) with a level face between the heights
   * `lo` and `hi`: each entry's key, or 'nobody' for vertices no entry owns. Slow: it reads the card back.
   */
  covers(x: number, z: number, lo: number, hi: number, slots: Float32Array): Covering[] {
    const gl = this.gl, n = this.pool.count, out: Covering[] = [];
    if (!gl || !this.cardBufs[0] || n === 0) return out;
    const pos = new Float32Array(n * 3), col = new Uint8Array(n * 4), own = new Uint16Array(this.cardSlot ? n : 0);
    for (const [b, to] of [[this.cardBufs[0], pos], [this.cardBufs[2]!, col], [this.cardSlot, own]] as const) {
      if (!b) continue;
      gl.bindBuffer(gl.COPY_READ_BUFFER, b);
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, to);
    }
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    const p = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let v = 0; v + 2 < n; v += 3) {
      for (let i = 0; i < 3; i++) {
        const k = (v + i) * 3, s = own.length ? own[v + i]! * 16 : 0, a = pos[k]!, b = pos[k + 1]!, c = pos[k + 2]!;
        for (let r = 0; r < 3; r++) p[i * 3 + r] = s > 0 ? slots[s + r * 4]! * a + slots[s + r * 4 + 1]! * b + slots[s + r * 4 + 2]! * c + slots[s + r * 4 + 3]! : pos[k + r]!;
      }
      const y = (p[1]! + p[4]! + p[7]!) / 3;
      if (!(y > lo && y < hi)) continue;
      const side = (i: number, j: number): number => (p[j]! - p[i]!) * (z - p[i + 2]!) - (p[j + 2]! - p[i + 2]!) * (x - p[i]!);
      const d = [side(0, 3), side(3, 6), side(6, 0)];
      if (!(d.every((q) => q > 0) || d.every((q) => q < 0))) continue;
      let key = 'nobody', vertices = 0;
      for (const e of this.pool.entries.values()) if (v >= e.offset && v < e.offset + e.count) [key, vertices] = [e.key, e.count];
      const slot = own.length ? own[v]! : 0;
      out.push({ key, y, slot, pattern: col[v * 4 + 3]! & 127, colour: [...col.subarray(v * 4, v * 4 + 3)], vertices, face: [...p], matrix: slot > 0 ? [...slots.subarray(slot * 16, slot * 16 + 12)] : [] });
      if (out.length > 40) break;
    }
    return out;
  }

  /** (Platform 33) It holds nothing, everything it did hold is let go on the card and in the grounding picture, and it is a chunk's or tile's: nothing to look at until something is put there. */
  get idle(): boolean {
    return this.cull && this.pool.count === 0 && !this.pool.hasDirty() && this.grounds === null && !this.pool.changes?.length;
  }

  /** (Platform 33) How many of its vertices are cut at the map's edge in view (after `see`). */
  get cutSeen(): number {
    return this.seen.cut.total;
  }

  /** (Platform 33) Every pass draws all of the pool again. */
  whole(): void {
    if (!this.culled) return;
    this.culled = false;
    this.mesh.visible = this.shown;
    this.overlay.visible = this.shownOver;
  }

  /** Another mesh on the same geometry, for a pass with its own material. The caller shows and hides it. `cut`: only what is cut at the map's edge (./cull.ts). */
  addView(material: THREE.Material, runs: 'whole' | 'cut' = 'whole'): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry, material);
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    if (runs === 'cut') this.only(m, this.seen.cut);
    this.views.push(m);
    return m;
  }

  /**
   * (Platform 33) `sync` for a pool out of sight that is kept on the card alone: what waits there goes up as the frame has
   * `room`, a big piece in parts (a wonder of a million vertices sent in the frame it came made that one 50 ms), and only
   * `when` nothing has been put here for QUIET frames ('quiet'), so that it is given its room once; 'now': it is whole;
   * 'later': more is coming.
   * Returns whether it went out of sight just now.
   */
  syncHeld(room: SendRoom, when: 'quiet' | 'now' | 'later'): boolean {
    const pool = this.pool, seen = this.mesh.visible || this.overlay.visible;
    if (!(pool instanceof CardPool) || pool.entries.size === 0) return this.sync() || seen;
    this.mesh.visible = this.overlay.visible = false;
    if (this.quietAt !== pool.edits) {
      this.quietAt = pool.edits;
      this.quiet = 0;
    } else this.quiet++;
    if (room.left <= 0 || when === 'later' || (when === 'quiet' && this.quiet < QUIET)) return seen;
    // (Its first buffers no bigger than what there is.)
    if (pool.lies.size === 0) pool.fit();
    this.sync(room);
    return seen;
  }
  private quiet = 0;
  private quietAt = -1;

  /** One of its buffers on the card, as its geometry has it. */
  private onCard(name: Name, buf: WebGLBuffer): THREE.BufferAttribute {
    const l = LAYOUT[name], a = new THREE.GLBufferAttribute(buf, l.type, l.size, (l.bytes / l.size) as 1 | 2 | 4, this.pool.capacity, l.normalized);
    return onGeometry(this.wholes && l.type === LAYOUT.slot.type ? asWhole(a) : a);
  }

  /** Brings the GPU buffers up to date with the pool. Call once per frame, before drawing. Returns whether anything changed. `room`: `syncHeld`. */
  sync(room: SendRoom | null = null): boolean {
    const pool = this.pool;
    let changed = true;
    if (this.gl) changed = pool instanceof CardPool ? this.syncAlone(this.gl, pool, room) : this.syncCard(this.gl);
    else if (pool.generation !== this.generation) {
      this.generation = pool.generation;
      if (this.zero) dropZeroSlots(this.geometry, this.zero);
      this.zero = null;
      this.geometry.dispose();
      const g = new THREE.BufferGeometry();
      const attr = (array: THREE.TypedArray, size: number, normalized: boolean): THREE.BufferAttribute => {
        const a = new THREE.BufferAttribute(array, size, normalized);
        a.setUsage(THREE.DynamicDrawUsage);
        return a;
      };
      g.setAttribute('position', attr(pool.position, 3, false));
      g.setAttribute('normal', attr(pool.normal, 4, true));
      g.setAttribute('color', attr(pool.color, 4, true));
      g.setAttribute('ink', attr(pool.ink, 2, false));
      // (Platform 22) The shared zeros while nothing in the pool has a slot; its own array the first time something takes one.
      if (pool.slotted > 0) g.setAttribute('slot', attr(pool.slot, 1, false));
      else g.setAttribute('slot', (this.zero = takeZeroSlots(pool.capacity)));
      // A pool that is never culled: three would still work out a sphere round every vertex of it, to sort
      // by (a 33 ms pause on a slow phone each time the pool grew). The middle of the town will do.
      if (!this.cull) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(SIZE_X / 2, 0, SIZE_Z / 2), SIZE_X);
      this.geometry = g;
      this.mesh.geometry = g;
      this.overlay.geometry = g;
      for (const v of this.views) v.geometry = g;
      pool.takeDirty();
    } else if (!pool.hasDirty() && !(this.zero && pool.slotted > 0)) {
      // (Platform 25) Nothing changed (most pools, most frames): nothing taken, nothing made.
      changed = false;
    } else {
      const { data, slots } = pool.takeDirty();
      changed = data.length > 0 || slots.length > 0;
      this.mark('position', 3, data);
      this.mark('normal', 4, data);
      this.mark('color', 4, data);
      this.mark('ink', 2, data);
      if (!this.zero) this.mark('slot', 1, slots);
      else if (pool.slotted > 0) {
        // Something took a slot: the pool's own array from now on (uploaded whole, as a new attribute is).
        dropZeroSlots(this.geometry, this.zero);
        this.zero = null;
        const a = new THREE.BufferAttribute(pool.slot, 1, false);
        a.setUsage(THREE.DynamicDrawUsage);
        this.geometry.setAttribute('slot', a);
        changed = true;
      }
    }
    this.geometry.setDrawRange(0, pool.count);
    const live = pool.count - pool.garbage > 0;
    this.mesh.visible = live && !this.held && !this.veiled && !this.off && pool.solidEntries > 0;
    this.overlay.visible = live && !this.held && !this.veiled && !this.off && pool.beamEntries > 0;
    if (this.cull && live) {
      // Generous: lifted structures bounce and trees sway a little outside their rest bounds.
      const { min, max } = pool;
      const b = this.bounds;
      let sphere = this.geometry.boundingSphere;
      // (Platform 25) Worked out again only when the pool's bounds moved (the same sphere as before, made less often).
      if (!sphere || sphere !== this.sphereOf || b[0] !== min[0] || b[1] !== min[1] || b[2] !== min[2] || b[3] !== max[0] || b[4] !== max[1] || b[5] !== max[2]) {
        sphere ??= this.geometry.boundingSphere = new THREE.Sphere();
        sphere.center.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
        sphere.radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 + 2;
        this.sphereOf = sphere;
        b[0] = min[0];
        b[1] = min[1];
        b[2] = min[2];
        b[3] = max[0];
        b[4] = max[1];
        b[5] = max[2];
      }
    }
    return changed;
  }

  /** The pool's bounds its sphere was last worked out from, and that sphere (a new geometry has none). */
  private readonly bounds = new Float64Array(6);
  private sphereOf: THREE.Sphere | null = null;

  /** Marks one attribute's changed spans to go to the card. */
  private mark(name: string, size: number, spans: Span[]): void {
    if (spans.length === 0) return;
    const a = this.geometry.getAttribute(name) as THREE.BufferAttribute;
    for (let i = 0; i < spans.length; i++) a.addUpdateRange(spans[i]![0] * size, (spans[i]![1] - spans[i]![0]) * size);
    a.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.overlay.removeFromParent();
    for (const v of this.views) v.removeFromParent();
    if (this.zero) dropZeroSlots(this.geometry, this.zero);
    this.zero = null;
    if (this.gl && this.cardZero) dropCardZeros(this.gl, this.geometry, this.cardZero);
    this.cardZero = null;
    this.geometry.dispose();
    if (this.gl) this.dropCard(this.cardBufs.slice(), this.cardSlot);
    this.cardBufs.fill(null);
    this.cardSlot = null;
    this.cardRoom = 0;
  }

  /**
   * (Platform 25) The context was lost and is back: every buffer of ours is gone with it. The next sync makes them
   * again and sends what the pool holds (three makes its own again by itself). (Platform 33) What a pool kept on the
   * card alone is gone: it is empty, and its owner fills it again (or it sends what it kept).
   */
  restored(): void {
    if (this.pool instanceof CardPool) this.pool.again();
    this.cardBufs.fill(null);
    this.cardSlot = null;
    this.cardRoom = 0;
    this.cardZero = null;
    if (this.gl) {
      cardZeros.delete(this.gl);
      steps.delete(this.gl);
      multiDraws.delete(this.gl); // (an extension asked for before the loss draws nothing after it)
    }
    this.generation = -1;
  }

  /** sync with this pool's own buffers on the card (see the header). Returns whether anything changed. */
  private syncCard(gl: WebGL2RenderingContext): boolean {
    const pool = this.pool;
    pool.cardPlans = true;
    if (pool.generation !== this.generation || pool.planned) {
      this.generation = pool.generation;
      // What the card's buffers hold that the new ones have too (grown, or compacted): copied there on the card, then
      // the marks sent. Nothing carried (new, fitted, given back): what the pool holds is sent.
      const plan = this.cardRoom > 0 && this.cardBufs[0] ? pool.plan : null;
      const carry = plan !== null && plan.length > 0;
      const { data, slots } = pool.takeDirty();
      const g = new THREE.BufferGeometry();
      const old = this.cardBufs.slice(), oldSlot = this.cardSlot;
      for (let i = 0; i < DATA.length; i++) {
        const name = DATA[i]!, l = LAYOUT[name];
        const buf = this.cardBuffer(gl, l.bytes, carry ? old[i]! : null, plan);
        if (carry) this.send(gl, pool[name], l.size, l.bytes, data);
        else this.sendWhole(gl, pool[name], l.size, pool.count);
        this.cardBufs[i] = buf;
        g.setAttribute(name, this.onCard(name, buf));
      }
      this.cardSlot = null;
      if (pool.slotted > 0) {
        const keep = carry && oldSlot !== null;
        this.cardSlot = this.cardBuffer(gl, LAYOUT.slot.bytes, keep ? oldSlot : null, plan);
        if (keep) this.send(gl, pool.slot, 1, LAYOUT.slot.bytes, slots);
        else this.sendWhole(gl, pool.slot, 1, pool.count);
        g.setAttribute('slot', this.onCard('slot', this.cardSlot));
      } else g.setAttribute('slot', onGeometry(takeCardZeros(gl, pool.capacity, this.wholes)));
      gl.bindBuffer(gl.COPY_READ_BUFFER, null);
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
      if (this.cardZero) dropCardZeros(gl, this.geometry, this.cardZero);
      this.cardZero = pool.slotted > 0 ? null : (g.getAttribute('slot') as unknown as THREE.GLBufferAttribute);
      this.geometry.dispose();
      this.dropCard(old, oldSlot);
      this.cardRoom = pool.capacity;
      if (!this.cull) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(SIZE_X / 2, 0, SIZE_Z / 2), SIZE_X);
      this.geometry = g;
      this.mesh.geometry = g;
      this.overlay.geometry = g;
      for (const v of this.views) v.geometry = g;
      return true;
    }
    if (!pool.hasDirty() && !(this.cardZero && pool.slotted > 0)) return false;
    const { data, slots } = pool.takeDirty();
    let changed = data.length > 0 || slots.length > 0;
    for (let i = 0; i < DATA.length; i++) {
      if (data.length === 0) break;
      const name = DATA[i]!, l = LAYOUT[name];
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.cardBufs[i]!);
      this.send(gl, pool[name], l.size, l.bytes, data);
    }
    if (!this.cardZero) {
      if (slots.length > 0 && this.cardSlot) {
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.cardSlot);
        this.send(gl, pool.slot, 1, LAYOUT.slot.bytes, slots);
      }
    } else if (pool.slotted > 0) {
      // Something took a slot: the pool's own slots from now on (sent whole, as a new attribute is).
      dropCardZeros(gl, this.geometry, this.cardZero);
      this.cardZero = null;
      this.cardSlot = this.cardBuffer(gl, LAYOUT.slot.bytes, null, null);
      this.sendWhole(gl, pool.slot, 1, pool.count);
      this.geometry.setAttribute('slot', this.onCard('slot', this.cardSlot));
      changed = true;
    }
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    return changed;
  }

  /** (Platform 33) sync for a pool kept on the card alone: what lies there moved there, what waits sent. Returns whether anything changed. */
  private syncAlone(gl: WebGL2RenderingContext, pool: CardPool, room: SendRoom | null): boolean {
    const fresh = this.cardBufs[0] === null;
    if (!fresh && !pool.hasDirty() && !(this.cardZero && pool.slotted > 0)) return false;
    // Where the card's vertices go, as runs of [from, to, count].
    const plan: number[] = [];
    let still = !fresh && pool.capacity === this.cardRoom;
    if (pool.moved || fresh) {
      for (const e of pool.inOrder()) {
        const from = pool.lies.get(e);
        if (from === undefined || fresh) continue;
        if (from !== e.offset) still = false;
        const n = plan.length;
        if (n > 0 && plan[n - 3]! + plan[n - 1]! === from && plan[n - 2]! + plan[n - 1]! === e.offset) plan[n - 1]! += e.count;
        else plan.push(from, e.offset, e.count);
        pool.lies.set(e, e.offset);
      }
    }
    const slotted = pool.slotted > 0;
    let slotsWhole = false;
    if (!still) {
      const g = new THREE.BufferGeometry();
      const old = this.cardBufs.slice(), oldSlot = this.cardSlot;
      const put = (name: Name, from: WebGLBuffer | null): WebGLBuffer => {
        const l = LAYOUT[name], buf = this.cardBuffer(gl, l.bytes, from, plan);
        g.setAttribute(name, this.onCard(name, buf));
        return buf;
      };
      for (let i = 0; i < DATA.length; i++) this.cardBufs[i] = put(DATA[i]!, old[i]!);
      slotsWhole = slotted && !oldSlot;
      this.cardSlot = slotted ? put('slot', oldSlot) : null;
      if (!slotted) g.setAttribute('slot', onGeometry(takeCardZeros(gl, pool.capacity, this.wholes)));
      if (this.cardZero) dropCardZeros(gl, this.geometry, this.cardZero);
      this.cardZero = slotted ? null : (g.getAttribute('slot') as unknown as THREE.GLBufferAttribute);
      this.geometry.dispose();
      this.dropCard(old, oldSlot);
      this.cardRoom = pool.capacity;
      if (!this.cull) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(SIZE_X / 2, 0, SIZE_Z / 2), SIZE_X);
      this.geometry = g;
      this.mesh.geometry = g;
      this.overlay.geometry = g;
      for (const v of this.views) v.geometry = g;
    } else {
      // (New buffers are zeros where nothing was put.)
      for (const [start, end] of pool.gone) {
        if (zeros.length < (end - start) * 3) zeros = new Float32Array((end - start) * 3);
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.cardBufs[0]!);
        put(gl, pool.capacity * LAYOUT.position.bytes, start * LAYOUT.position.bytes, zeros, 0, (end - start) * 3);
      }
      if (this.cardZero && slotted) {
        // Something took a slot: the pool's own slots from now on.
        dropCardZeros(gl, this.geometry, this.cardZero);
        this.cardZero = null;
        this.cardSlot = this.cardBuffer(gl, LAYOUT.slot.bytes, null, null);
        this.geometry.setAttribute('slot', this.onCard('slot', this.cardSlot));
        slotsWhole = true;
      }
    }
    if (this.cardSlot) {
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.cardSlot);
      const fill = (e: PoolEntry): void => {
        if (side.byteLength < e.count * 2) side = new ArrayBuffer(e.count * 2);
        if (e.count > 0) put(gl, pool.capacity * 2, e.offset * 2, new Uint16Array(side, 0, e.count).fill(e.slot), 0, e.count);
      };
      if (slotsWhole) {
        const all = new Uint16Array(pool.count);
        for (const e of pool.entries.values()) all.fill(e.slot, e.offset, e.offset + e.count);
        this.sendWhole(gl, all, 1, pool.count);
      } else {
        for (const e of pool.waiting.keys()) fill(e);
        for (const e of pool.turned) fill(e);
      }
    }
    this.sendWaiting(gl, pool, room);
    gl.bindBuffer(gl.COPY_READ_BUFFER, null);
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    pool.settled();
    return true;
  }

  /** The vertices of the entries that wait, each to its place: several small ones side by side as one. No more than `room`. */
  private sendWaiting(gl: WebGL2RenderingContext, pool: CardPool, room: SendRoom | null): void {
    const list = [...pool.waiting];
    for (let i = 0; i < list.length && !(room && room.left <= 0); ) {
      const [first, alone] = list[i]!;
      const at0 = pool.begun === first ? pool.begunTo : 0;
      let to = i + 1, n = first.count - at0;
      if (room && n > TOGETHER) n = Math.min(n, Math.max(TOGETHER, room.left));
      else while (at0 === 0 && to < list.length && list[to]![0].offset === first.offset + n && n + list[to]![0].count <= TOGETHER) n += list[to++]![0].count;
      if (room) room.left -= n;
      for (let a = 0; a < DATA.length; a++) {
        const name = DATA[a]!, l = LAYOUT[name];
        let from: Packed[typeof name] = alone[name];
        if (to > i + 1) {
          if (side.byteLength < n * l.bytes) side = new ArrayBuffer(n * l.bytes);
          from = new (from.constructor as new (b: ArrayBuffer, at: number, n: number) => Packed[typeof name])(side, 0, n * l.size);
          for (let k = i, at = 0; k < to; at += list[k++]![0].count) from.set(list[k]![1][name], at * l.size);
        }
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.cardBufs[a]!);
        put(gl, pool.capacity * l.bytes, (first.offset + at0) * l.bytes, from, at0 * l.size, n * l.size);
      }
      if (to > i + 1) for (let k = i; k < to; k++) pool.sent(list[k]![0]);
      else pool.sent(first, at0 + n);
      i = to;
    }
  }

  /** A new buffer of the pool's room, left bound to COPY_WRITE; the plan's runs of `from` copied into it on the card. */
  private cardBuffer(gl: WebGL2RenderingContext, bytes: number, from: WebGLBuffer | null, plan: readonly number[] | null): WebGLBuffer {
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, buf);
    gl.bufferData(gl.COPY_WRITE_BUFFER, this.pool.capacity * bytes, gl.DYNAMIC_DRAW);
    if (from && plan) {
      gl.bindBuffer(gl.COPY_READ_BUFFER, from);
      for (let i = 0; i < plan.length; i += 3) {
        // Never past what the old buffers hold, nor the new one's room (what is not copied is in the marks).
        const n = Math.min(plan[i + 2]!, this.cardRoom - plan[i]!, this.pool.capacity - plan[i + 1]!);
        if (n > 0) gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, plan[i]! * bytes, plan[i + 1]! * bytes, n * bytes);
      }
    }
    return buf;
  }

  /** The spans of an array to the buffer bound to COPY_WRITE (`size` values, `bytes` bytes a vertex). */
  private send(gl: WebGL2RenderingContext, array: Float32Array | Int8Array | Uint8Array | Uint16Array, size: number, bytes: number, spans: readonly Span[]): void {
    for (let i = 0; i < spans.length; i++) {
      const start = spans[i]![0], end = Math.min(spans[i]![1], this.pool.capacity);
      // (A length of 0 would send the rest of the array.)
      if (end > start) put(gl, this.pool.capacity * bytes, start * bytes, array, start * size, (end - start) * size);
    }
  }

  /** The first `count` vertices of an array to the buffer bound to COPY_WRITE. */
  private sendWhole(gl: WebGL2RenderingContext, array: ArrayBufferView, size: number, count: number): void {
    if (count > 0) gl.bufferSubData(gl.COPY_WRITE_BUFFER, 0, array, 0, count * size);
  }

  /** Our buffers of before, deleted (three deletes those it drew with as their geometry goes; twice is nothing). */
  private dropCard(bufs: readonly (WebGLBuffer | null)[], slot: WebGLBuffer | null): void {
    const gl = this.gl!;
    for (const b of bufs) if (b) gl.deleteBuffer(b);
    if (slot) gl.deleteBuffer(slot);
  }
}
