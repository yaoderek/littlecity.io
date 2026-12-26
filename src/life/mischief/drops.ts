// What stood on it falls (Fighting 39: "flags and other objects dont drop when the building below them is destroyed").
// Owner: Mischief.
//
// The one place a drawer hands its mesh to when what it stands on goes: a stack, a crane, a flag, a brazier, a sign.
//
//   const stood = dropsOf(stage).stand({ mesh, at, on: [cell], ... });   // draws it; ask it every look:
//   stood.look(stands);                                                 // true: it stands; false: it falls, once
//   stood.release();                                                    // out of sight, or gone for good
//
// It goes as its blocks do: a tall thing leans over the way the blast blew, slowly and then faster, and breaks where it
// strikes (a chimney into its bricks, a crane into its braces); a small one drops and tumbles; cloth comes down
// swaying. Each piece lies on what is there, with a little dust, or goes under with a splash; it lies for as long as
// the ruin does, and goes when the ruin is mended (the drawer's thing stands again). Come upon later, it lies there
// already. When what it lies on goes, it falls on.
//
// Many at once: the pieces of one mesh are cut once and shared; a frame spends FRAME_MS working falls out, the nearest
// and biggest first (the rest stand a moment longer, shuddering); past MOST pieces, or WAIT, they go into dust.

import { CELL_H, columnIndex, inColumnBounds, key, SEA_Y, type CellKey } from '@/core/grid';
import { multiply, rotationZ, translation, type Mat4, type Mat4Like } from '@/core/mat4';
import { hash, rand } from '@/core/rand';
import { slice } from '@/core/slices';
import type { ShapePlan } from '@/resolve/plan';
import { GRAVITY, pathAt, pathOf, restsAt, sectionAt, sectionOf, type Path, type Section } from '@/gen/damage/fall';
import { backOf, bounds, clip, polysOf, Soup, type Poly } from '@/gen/damage/poly';
import { Ground, middleOf, placed, pointsOf } from '@/gen/damage/settle';
import { about, multiplyRot, NO_TURN, type Rot } from '@/gen/damage/turn';
import { PATTERN, type MeshData } from '@/gen/mesh';
import { frameLeft } from '@/render/frame-work';
import { ruinStage } from '@/world/damage';
import { liesOn } from '@/world/stands';
import type { InstanceHandle, LifeStage, SpawnSpec } from '../api';
import { fxOf } from '../fx/fx';
import { fewerThanDesk } from '../quality';

/** Pieces lying or falling at once, at most; milliseconds a frame spent working falls out; seconds one waits its turn. */
const MOST = 320, FRAME_MS = 3, WAIT = 0.7;
/** Pieces there may be before the small things go into dust; seconds a line swings. */
const SMALL = 130, SWING = 4;
/** Seconds a thing takes to go under. */
const SINKS = 1.8;
/** A thing this tall (world units) goes over like a tower; a lower one drops and tumbles. */
const TALL = 1.5;

export interface StandSpec {
  mesh: () => MeshData;
  /** Its world frame (turned about up, scaled as it likes); copied. */
  at: Mat4Like;
  /** The blocks it stands on, or is fixed to: its wreck lies for as long as one of them is in ruins. */
  on: readonly CellKey[];
  /** Cloth: it comes down swaying. */
  cloth?: boolean;
  /** How it breaks where it strikes: into lengths this long (world units; 0: whole), and each down the middle. */
  lengths?: number;
  halves?: boolean;
  seed?: number;
  /** Hung between two ends, along its +X, this long, and one still holds (`end`: 0 the first, 1 the other): it swings down from there. */
  line?: { span: number; end: 0 | 1 };
  /** One of many small ones (a street's signs and pots): the big ones go before it, and only so many fall in pieces. */
  small?: boolean;
  /** Its glow and sway, for the drawn thing while it stands. */
  params?: readonly [number, number?, number?, number?];
}

export interface Stood {
  /** Asked as often as the drawer looks: whether what it stands on still stands. */
  look(stands: boolean): void;
  /** The blocks it stands on. */
  readonly on: readonly CellKey[];
  /** Its frame now. */
  frame(): Mat4;
  /** The drawn thing while it stands (null once it has gone): to turn it, hide it, light it. */
  readonly handle: InstanceHandle | null;
  release(): void;
}

/** One piece of a mesh cut to fall, in the mesh's own space. */
interface Bit {
  mesh: MeshData;
  mid: [number, number, number];
  pts: Float32Array;
}
interface Piece {
  h: InstanceHandle;
  path: Path;
  /** Its middle as it stood, in the world. */
  from: [number, number, number];
  still: number;
  landed: boolean;
  done: boolean;
  /** Turned to dust, or gone under, at the end. */
  gone: 'dust' | 'sunk' | null;
  size: number;
  /** Cloth: it sways on the way down, and takes its time (`slow` times as long). */
  sway: number;
  slow: number;
  /** What it lies on (world y), to know when that goes. */
  under: number;
}
interface Wreck {
  base: Mat4;
  /** One of its blocks was in ruins when it fell (it goes when they are mended; else when its drawer says). */
  hurt: boolean;
  on: readonly CellKey[];
  body: Section | null;
  pieces: Piece[];
  age: number;
  /** A line swinging from the end that holds, and how far down it comes (radians). */
  line?: { span: number; end: 0 | 1 };
  swing: { h: InstanceHandle; rest: number; m: Mat4 } | null;
  /** Nobody asks after it: it goes when its ruin is mended or cleared away. */
  loose: boolean;
  /** Every piece lies still. */
  lies: boolean;
}

const cuts = new WeakMap<MeshData, Map<string, Bit[]>>();
/** A mesh's pieces: its lengths from the foot up, each closed with its own dark inside. Cut once. */
function bitsOf(mesh: MeshData, lengths: number, halves: boolean): Bit[] {
  let by = cuts.get(mesh);
  if (!by) cuts.set(mesh, (by = new Map()));
  const k = `${lengths}:${halves}`;
  const had = by.get(k);
  if (had) return had;
  const all = polysOf(mesh);
  let lo = Infinity, hi = -Infinity;
  for (const p of all) {
    const b = bounds(p);
    lo = Math.min(lo, b[1]);
    hi = Math.max(hi, b[4]);
  }
  const n = lengths > 0 ? Math.max(1, Math.round((hi - lo) / lengths)) : 1;
  const groups: Poly[][] = Array.from({ length: n * (halves ? 2 : 1) }, () => []);
  for (const q of all) {
    // (No lamp or clock face glows in a wreck.)
    const p = q.pattern === PATTERN.glow || q.pattern === PATTERN.glass ? { ...q, pattern: PATTERN.none } : q;
    const b = bounds(p);
    for (let i = 0; i < n; i++) {
      const y0 = lo + ((hi - lo) * i) / n, y1 = lo + ((hi - lo) * (i + 1)) / n;
      if (b[4] < y0 - 1e-6 || b[1] > y1 + 1e-6) continue;
      let c: Poly | null = p;
      if (i > 0) c = clip(c, 0, -1, 0, y0);
      if (c && i < n - 1) c = clip(c, 0, 1, 0, -y1);
      if (!c) continue;
      if (!halves) {
        groups[i]!.push(c);
        continue;
      }
      // Down the middle, each length another way.
      const a = i * 1.9 + 0.4, ax = Math.cos(a), az = Math.sin(a);
      const l = clip(c, ax, 0, az, 0), r = clip(c, -ax, 0, -az, 0);
      if (l) groups[i * 2]!.push(l);
      if (r) groups[i * 2 + 1]!.push(r);
    }
  }
  const out: Bit[] = [];
  for (const g of groups) {
    if (g.length === 0) continue;
    const mid = middleOf(g);
    const soup = new Soup();
    for (const p of g) {
      soup.add(p);
      if (n > 1 || halves) {
        const v = p.v[0]!;
        soup.add(backOf(p, 0.05, [v[6]! * 0.6, v[7]! * 0.6, v[8]! * 0.6]));
      }
    }
    out.push({ mesh: soup.build(), mid, pts: pointsOf(g, mid) });
  }
  by.set(k, out);
  return out;
}

const wholes = new WeakMap<MeshData, Bit[]>();
/** A small thing that falls whole: its own mesh, and points enough of it to lie by. */
function wholeBit(mesh: MeshData): Bit[] {
  const had = wholes.get(mesh);
  if (had) return had;
  const p = mesh.position, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], ends = new Set<number>();
  for (let a = 0; a < 3; a++) {
    let i0 = 0, i1 = 0;
    for (let i = a; i < p.length; i += 3) {
      if (p[i]! < lo[a]!) [lo[a], i0] = [p[i]!, i - a];
      if (p[i]! > hi[a]!) [hi[a], i1] = [p[i]!, i - a];
    }
    ends.add(i0).add(i1);
  }
  const step = Math.max(1, Math.ceil(p.length / 3 / 40)) * 3;
  for (let i = 0; i < p.length; i += step) ends.add(i);
  const mid: [number, number, number] = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
  const pts = new Float32Array(ends.size * 3);
  let n = 0;
  for (const i of ends) for (let a = 0; a < 3; a++) pts[n++] = p[i + a]! - mid[a]!;
  const out = [{ mesh, mid, pts }];
  wholes.set(mesh, out);
  return out;
}

const DUST: SpawnSpec = { actor: 'puff', variant: 'dust' };
const MIST: SpawnSpec = { actor: 'puff', variant: 'mist' };
const apply = (m: Mat4Like, p: readonly number[]): [number, number, number] => [
  m[0]! * p[0]! + m[4]! * p[1]! + m[8]! * p[2]! + m[12]!,
  m[1]! * p[0]! + m[5]! * p[1]! + m[9]! * p[2]! + m[13]!,
  m[2]! * p[0]! + m[6]! * p[1]! + m[10]! * p[2]! + m[14]!,
];

class Standing implements Stood {
  h: InstanceHandle | null;
  wreck: Wreck | null = null;
  /** Waiting its turn to fall, seconds; −1: not. */
  waits = -1;
  /** Seen standing since it was drawn: only then does it fall; else it lies there already. */
  private seen = false;
  gone = false;
  loose = false;
  readonly at: Mat4;
  readonly seed: number;
  constructor(private readonly all: Drops, readonly spec: StandSpec) {
    this.at = Array.from(spec.at) as Mat4;
    this.seed = spec.seed ?? hash(Math.round(this.at[12]! * 16), Math.round(this.at[13]! * 16), Math.round(this.at[14]! * 16));
    this.h = null;
  }
  get on(): readonly CellKey[] {
    return this.spec.on;
  }
  get handle(): InstanceHandle | null {
    return this.waits < 0 ? this.h : null;
  }
  look(stands: boolean): void {
    if (this.gone) return;
    if (stands) {
      if (this.waits >= 0) this.all.forget(this);
      this.waits = -1;
      this.all.clear(this);
      this.seen = true;
      if (!this.h) {
        this.h = this.all.stage.spawnMesh(this.spec.mesh(), this.at);
        const p = this.spec.params;
        if (p) this.h.setParams(p[0], p[1], p[2], p[3]);
      }
      return;
    }
    if (this.wreck || this.waits >= 0) return;
    this.waits = 0;
    this.all.ask(this, !this.seen);
  }
  frame(): Mat4 {
    return this.wreck?.swing?.m ?? this.at;
  }
  /** Its handle's frame, if the drawer moved it since. */
  moved(m: Mat4Like): void {
    for (let i = 0; i < 16; i++) this.at[i] = m[i]!;
  }
  release(): void {
    this.gone = true;
    this.h?.release();
    this.h = null;
    this.all.forget(this);
    this.all.clear(this);
  }
}

export class Drops {
  private shape: ShapePlan | null = null;
  private readonly waiting: { s: Standing; rest: boolean }[] = [];
  private readonly down = new Set<Standing>();
  private pieces = 0;
  /** Where the last blast was, and when. */
  private blast: { x: number; z: number; at: number } | null = null;
  private time = 0;
  private readonly m: Mat4 = new Array<number>(16).fill(0);

  constructor(readonly stage: LifeStage) {}

  stand(spec: StandSpec): Stood & { moved(m: Mat4Like): void } {
    return new Standing(this, spec);
  }
  /** A thing drawn already, whose blocks have just gone: falls now. Its `handle` is let go when it does. */
  fall(spec: StandSpec, handle: InstanceHandle | null = null, rest = false): Stood {
    const s = new Standing(this, spec);
    s.loose = true;
    if (!rest) s.look(true);
    handle?.release();
    s.look(false);
    return s;
  }
  /** How many pieces are down or on their way (the film's count). */
  get live(): number {
    return this.pieces;
  }

  /** The block a point stands on (or in, or, over a drop, beside), as things that stand there are asked after: none on the ground. */
  foot(x: number, y: number, z: number): CellKey[] {
    const s = this.shape, cx = Math.floor(x), cz = Math.floor(z);
    if (!s || !inColumnBounds(cx, cz)) return [];
    const top = Math.floor((y + 0.12) / CELL_H);
    const at = (px: number, pz: number): CellKey | null => {
      if (!inColumnBounds(px, pz)) return null;
      for (let l = top; l >= Math.max(0, top - 1); l--) if (s.world.blocks.has(key(px, l, pz))) return key(px, l, pz);
      return null;
    };
    const own = at(cx, cz);
    if (own !== null) return [own];
    if (s.terrain.height[columnIndex(cx, cz)]! >= top) return [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const by = at(cx + dx, cz + dz);
      if (by !== null) return [by];
    }
    return [];
  }
  /** Whether these blocks stand yet, all of them: none gone, none half destroyed or worse. */
  sound(on: readonly CellKey[]): boolean {
    const w = this.shape?.world;
    return !w || on.every((c) => { const b = w.blocks.get(c); return !!b && ruinStage(b.ruin) < 2; });
  }
  bang(x: number, z: number): void {
    this.blast = { x, z, at: this.time };
  }
  ask(s: Standing, rest: boolean): void {
    if (s.spec.small) this.waiting.push({ s, rest });
    else {
      const i = this.waiting.findIndex((w) => w.s.spec.small);
      this.waiting.splice(i < 0 ? this.waiting.length : i, 0, { s, rest });
    }
  }
  forget(s: Standing): void {
    const i = this.waiting.findIndex((w) => w.s === s);
    if (i >= 0) this.waiting.splice(i, 1);
  }
  clear(s: Standing): void {
    if (!s.wreck) return;
    for (const p of s.wreck.pieces) p.h.release();
    s.wreck.swing?.h.release();
    this.pieces -= s.wreck.pieces.length;
    s.wreck = null;
    this.down.delete(s);
  }

  /** The town changed: what lies on something that has gone falls on; a wreck whose ruin is mended or cleared goes. */
  town(shape: ShapePlan): void {
    this.shape = shape;
    const w = shape.world;
    for (const s of [...this.down]) {
      const k = s.wreck!;
      if (k.hurt && k.on.every((c) => ruinStage(w.blocks.get(c)?.ruin) === 0 && (k.loose || w.blocks.has(c)))) {
        // (Its drawer puts it up again; a wreck nobody looks at any more goes by itself.)
        this.clear(s);
        continue;
      }
      for (const p of k.pieces) {
        if (p.gone || k.age < p.still) continue;
        const [x, y, z] = p.path.to;
        const now = this.under(x, z, y + 0.4);
        if (now > p.under - 0.2) {
          p.under = Math.min(p.under, now);
          continue;
        }
        const wet = now <= SEA_Y + 1e-6;
        p.slow = 1;
        p.sway = 0;
        p.path = pathOf({ loose: k.age + rand(p.from[0], p.from[2], 'on') * 0.25, p0: p.path.to, r0: p.path.r1, up: 0, to: [x, y - (p.under - now), z], r1: multiplyRot(about([rand(x, z, 'a') - 0.5, 0, rand(z, x, 'b') - 0.5], 0.3), p.path.r1), hop: 0.02, sunk: wet });
        p.path.held = true;
        p.under = now;
        p.gone = wet ? 'sunk' : null;
        p.landed = p.done = false;
        p.still = restsAt(p.path);
        k.lies = false;
      }
    }
  }
  private hurt(s: Standing): boolean {
    return s.spec.on.some((c) => ruinStage(this.shape?.world.blocks.get(c)?.ruin) > 0);
  }
  /** World y of what a thing at height `below` in this column lies on. */
  private under(x: number, z: number, below: number): number {
    const s = this.shape, cx = Math.floor(x), cz = Math.floor(z);
    if (!s || !inColumnBounds(cx, cz)) return SEA_Y;
    return liesOn(s.world, s.terrain, cx, cz, Math.max(s.terrain.height[columnIndex(cx, cz)]!, Math.ceil(below / CELL_H)))?.y ?? below - 0.4;
  }

  step(dt: number): void {
    this.time += dt;
    if (this.waiting.length > 0) {
      const from = performance.now(), till = from + Math.min(slice(FRAME_MS), Math.max(1, frameLeft(from)));
      let n = 0;
      while (this.waiting.length > 0 && (n === 0 || performance.now() < till)) {
        const { s, rest } = this.waiting.shift()!;
        this.start(s, rest);
        n++;
      }
      for (const { s, rest } of [...this.waiting]) {
        s.waits += dt;
        if (rest) continue;
        if (s.waits > WAIT) {
          // Too many at once: into dust.
          this.forget(s);
          s.h?.release();
          s.h = null;
          s.waits = -1;
          s.wreck = { base: s.at, hurt: this.hurt(s), on: s.spec.on, body: null, pieces: [], swing: null, loose: s.loose, age: 0, lies: true };
          this.down.add(s);
          this.puff(s.at[12]!, s.at[13]!, s.at[14]!, 0.6);
        } else if (s.h) {
          const j = Math.sin((this.time + (s.seed % 7)) * 60) * 0.012;
          for (let i = 0; i < 16; i++) this.m[i] = s.at[i]!;
          this.m[12]! += j;
          this.m[14]! -= j;
          s.h.setMatrix(this.m);
        }
      }
    }
    for (const s of this.down) if (!s.wreck!.lies) this.move(s.wreck!, dt);
  }

  private puff(x: number, y: number, z: number, size: number, wet = false): void {
    const fx = fxOf(this.stage);
    if (fx.live > 260) return;
    for (let i = 0; i < (size > 0.8 ? 3 : 2); i++) {
      const a = rand(x, z, i) * 6.3, r = size * 0.5;
      fx.play(wet ? MIST : DUST, wet ? 0.8 : 1.1, (t, m) => {
        const s = size * (0.5 + t * 0.9) * (t > 0.6 ? 1 - (t - 0.6) * 2.4 : 1);
        m.fill(0);
        m[0] = m[5] = m[10] = Math.max(0.01, s);
        m[12] = x + Math.cos(a) * r * t;
        m[13] = y + 0.1 + t * (wet ? 0.5 * Math.sin(t * Math.PI) + 0.1 : 0.35);
        m[14] = z + Math.sin(a) * r * t;
        m[15] = 1;
      }, { glow: (t) => 0.8 * (1 - t) });
    }
  }

  private move(k: Wreck, dt: number): void {
    k.age += dt;
    let all = true;
    for (const p of k.pieces) {
      if (p.done) continue;
      const lands = (p.path.loose + p.path.t1) * p.slow;
      // (What goes into the sea goes under, however long it is.)
      const still = p.gone === 'sunk' ? Math.max(p.still, lands + SINKS) : p.still;
      if (!p.landed && k.age >= lands) {
        p.landed = true;
        const wet = p.gone === 'sunk';
        if (p.size > 0.35 || wet) this.puff(p.path.p1[0], wet ? SEA_Y : p.path.p1[1], p.path.p1[2], Math.min(1.3, 0.3 + p.size * 0.5), wet);
      }
      const f = pathAt(p.path, k.body, p.from, k.age / p.slow);
      if (p.sway > 0 && k.age < lands) {
        // Cloth on the air: from side to side, less as it comes down.
        const u = k.age / lands, a = Math.sin(k.age * 5 + p.from[0]) * p.sway * Math.min(1, u * 4) * (1 - u * u);
        f[12]! += a * 0.35;
        f[14]! += Math.cos(k.age * 4.1 + p.from[2]) * p.sway * Math.min(1, u * 4) * (1 - u * u) * 0.25;
      }
      if (p.gone === 'sunk' && k.age > lands) f[13] = f[13]! - ((k.age - lands) / SINKS) ** 1.4 * (p.size + 0.4);
      p.h.setMatrix(multiply(f, k.base));
      p.done = k.age >= still;
      if (p.done && p.gone) p.h.setVisible(false);
      if (!p.done) all = false;
    }
    if (k.swing) {
      this.pose(k, k.age);
      all &&= k.age > SWING;
    }
    k.lies = all;
  }

  /** A line come loose at one end, `age` seconds after: down it swings, knocks and settles. */
  private pose(k: Wreck, age: number): void {
    const line = k.line!, w = k.swing!;
    const a = age >= SWING ? w.rest : w.rest * (1 - Math.exp(-1.5 * age) * Math.abs(Math.cos(age * Math.sqrt((1.2 * GRAVITY) / Math.max(0.5, line.span)))));
    const at = line.end === 0 ? 0 : line.span;
    w.m = multiply(k.base, multiply(translation(at, 0, 0), multiply(rotationZ(line.end === 0 ? -a : a), translation(-at, 0, 0))));
    w.h.setMatrix(w.m);
  }

  /** Works out how it falls, and lets it go. `rest`: it fell before anyone came: it lies there. */
  private start(s: Standing, rest: boolean): void {
    s.waits = -1;
    const shape = this.shape;
    s.h?.release();
    s.h = null;
    const k: Wreck = { base: s.at, hurt: this.hurt(s), on: s.spec.on, body: null, pieces: [], swing: null, loose: s.loose, age: 0, lies: true };
    s.wreck = k;
    this.down.add(s);
    if (!shape) return;
    const { line } = s.spec;
    if (line) {
      const e = line.end === 0 ? 0 : line.span, [, py] = apply(s.at, [e, 0, 0]);
      // (How far down there is room to hang: just off the wall or the edge it is tied to, not on it.)
      const [fx, , fz] = apply(s.at, [Math.abs(e - Math.min(1, line.span * 0.4)), 0, 0]);
      const h = py - this.under(fx, fz, py) - 0.05;
      k.line = line;
      k.swing = { h: this.stage.spawnMesh(s.spec.mesh(), s.at), rest: h >= line.span ? 1.52 : Math.asin(Math.max(0.05, h / line.span)), m: s.at };
      k.lies = false;
      if (rest) k.age = 1e6;
      this.move(k, 0);
      return;
    }
    const room = (s.spec.small ? SMALL : MOST) * (fewerThanDesk() ? 0.35 : 1) - this.pieces;
    if (room <= 0) {
      if (!rest) this.puff(s.at[12]!, s.at[13]!, s.at[14]!, 0.8);
      return;
    }
    const { cloth = false } = s.spec, m = s.at;
    const lengths = s.spec.lengths ?? 0;
    const own = s.spec.small ? s.spec.mesh() : null, lit = own?.pattern.some((q) => q === PATTERN.glow || q === PATTERN.glass);
    let bits = own && !lit ? wholeBit(own) : bitsOf(s.spec.mesh(), lengths, s.spec.halves ?? false);
    if (bits.length > room) bits = bitsOf(s.spec.mesh(), 0, false);
    // The way it was drawn (its turn and size), and its points as they stood round their middles.
    let lo = Infinity, hi = -Infinity, wide = 0;
    const made = bits.map((b) => {
      const from = apply(m, b.mid), pts = new Float32Array(b.pts.length);
      let size = 0;
      for (let i = 0; i < pts.length; i += 3) {
        const [x, y, z] = [b.pts[i]!, b.pts[i + 1]!, b.pts[i + 2]!];
        pts[i] = m[0]! * x + m[4]! * y + m[8]! * z;
        pts[i + 1] = m[1]! * x + m[5]! * y + m[9]! * z;
        pts[i + 2] = m[2]! * x + m[6]! * y + m[10]! * z;
        lo = Math.min(lo, from[1] + pts[i + 1]!);
        hi = Math.max(hi, from[1] + pts[i + 1]!);
        const far = Math.hypot(pts[i]!, pts[i + 1]!, pts[i + 2]!);
        size = Math.max(size, far * 2);
        wide = Math.max(wide, Math.hypot(from[0] + pts[i]! - m[12]!, from[2] + pts[i + 2]! - m[14]!));
      }
      return { b, from, pts, size };
    });
    const x0 = m[12]!, z0 = m[14]!, tall = hi - lo;
    const tips = tall > TALL && tall > wide * 0.9 && !cloth;
    const reach = Math.min(10, Math.ceil(tips ? tall + 1.5 : 2.5));
    const cx = Math.floor(x0), cz = Math.floor(z0), level = Math.max(0, Math.round(lo / CELL_H));
    const ground = new Ground(cx - reach, cz - reach, cx + reach + 1, cz + reach + 1);
    const wet = new Set<number>();
    for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
      const on = liesOn(shape.world, shape.terrain, cx + dx, cz + dz, level);
      if (!on) continue;
      if (on.sea) wet.add(cx + dx + (cz + dz) * 4096);
      ground.column(cx + dx, cz + dz, () => on.y);
    }
    const r = (...n: (string | number)[]): number => rand(s.seed, ...n);
    // Away from the blast, where there is room to lie.
    const b = this.blast && this.time - this.blast.at < 12 ? this.blast : null;
    const bl = b ? Math.hypot(x0 - b.x, z0 - b.z) || 1 : 1;
    const bx = b ? (x0 - b.x) / bl : Math.cos(r('dir') * 6.3), bz = b ? (z0 - b.z) / bl : Math.sin(r('dir') * 6.3);
    let dir: readonly [number, number] = [bx, bz];
    if (tips) {
      let best = -Infinity;
      const a0 = Math.atan2(bz, bx);
      for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, Math.PI]) {
        const dx = Math.cos(a0 + off), dz = Math.sin(a0 + off);
        let clear = 0;
        while (clear < tall && !Number.isNaN(ground.bareAt(x0 + dx * (clear + 0.6), z0 + dz * (clear + 0.6)))) clear += 0.5;
        const score = (clear / tall) * 1.4 - Math.abs(off) * 0.35;
        if (score > best) [best, dir] = [score, [dx, dz]];
      }
    }
    const [dx, dz] = dir;
    const here = ground.bareAt(x0, z0), floor = Number.isNaN(here) ? lo - CELL_H : here;
    if (tips) k.body = sectionOf({
      dir, x: x0, z: z0, break: lo, top: hi, crumble: 0, over: true,
      ground: (u) => {
        const g = ground.bareAt(x0 + dx * u, z0 + dz * u);
        return Number.isNaN(g) ? floor : g;
      },
    });
    // The biggest lie down first.
    made.sort((p, q) => q.size - p.size);
    for (const [i, { b: bit, from, pts, size }] of made.entries()) {
      const loose = k.body ? k.body.strike : 0.05 + r('late', i) * 0.12;
      const at = k.body ? sectionAt(k.body, loose, from) : { at: from, turn: NO_TURN as Rot };
      const places: [number, number][] = [];
      for (let j = 0; j < 6; j++) {
        const far = k.body ? 0.15 + j * 0.15 : cloth ? 0.5 + j * 0.2 : 0.35 + j * 0.2;
        places.push([at.at[0] + (r('px', i, j) - 0.5) * 2 * far + (k.body ? 0 : dx * 0.35), at.at[2] + (r('pz', i, j) - 0.5) * 2 * far + (k.body ? 0 : dz * 0.35)]);
      }
      places.push([x0, z0]);
      const lie = k.body ? multiplyRot(about([0, 1, 0], (r('yaw', i) - 0.5) * 0.7), at.turn) : multiplyRot(about([0, 1, 0], (r('yaw', i) - 0.5) * 2), about([dz, 0, -dx], cloth ? 1.45 : 1.1 + r('over', i) * 0.8));
      const laid = ground.lay(pts, lie, places, 2.2);
      const to: [number, number, number] = laid ? laid.at : [at.at[0], floor + 0.1, at.at[2]];
      const sea = !!laid && wet.has(Math.floor(to[0]) + Math.floor(to[2]) * 4096);
      const path = pathOf({ loose, p0: at.at, r0: at.turn, up: k.body ? 0.3 + r('up', i) * 0.9 : cloth ? 0 : 0.4 + r('up', i) * 0.8, to, r1: laid ? laid.turn : lie, hop: cloth ? 0 : 0.03 + r('hop', i) * 0.05, sunk: sea });
      const gone = sea ? 'sunk' : laid ? null : 'dust';
      if (rest && gone) continue;
      const p: Piece = { h: this.stage.spawnMesh(bit.mesh, m), path, from, still: restsAt(path) * (cloth ? 1.8 : 1), landed: rest, done: rest, gone, size, sway: cloth ? 1 : 0, slow: cloth ? 1.8 : 1, under: Number.isNaN(ground.bareAt(to[0], to[2])) ? floor : ground.bareAt(to[0], to[2]) };
      k.pieces.push(p);
      if (rest) p.h.setMatrix(multiply(placed(path.r1, from, to), k.base));
    }
    this.pieces += k.pieces.length;
    k.age = rest ? 1e6 : 0;
    k.lies = rest;
    if (!rest) this.move(k, 0);
  }

  dispose(): void {
    for (const s of [...this.down]) this.clear(s);
    this.waiting.length = 0;
  }
}

/**
 * What a show draws on one foot with handles of its own (a pole and the banner that turns on it, a brazier): asked every
 * frame whether to go on drawing them. When the foot goes they fall together; when it is mended the show draws them anew.
 */
export class Footing {
  readonly on: readonly CellKey[];
  private down: Stood[] | null = null;
  private seen = false;
  constructor(private readonly stage: LifeStage, at: readonly [number, number, number]) {
    this.on = dropsOf(stage).foot(...at);
  }
  /** `things`: what stands there now, as it stands. `let` lets the show's own handles go; both only as it falls. */
  stands(things: () => Omit<StandSpec, 'on'>[], letGo: () => void): boolean {
    const all = dropsOf(this.stage);
    if (all.sound(this.on)) {
      this.lift();
      return (this.seen = true);
    }
    if (!this.down) {
      const rest = !this.seen;
      this.down = things().map((t) => all.fall({ ...t, on: this.on }, null, rest));
      letGo();
    }
    return false;
  }
  private lift(): void {
    if (this.down) for (const s of this.down) s.release();
    this.down = null;
  }
  release(): void {
    this.lift();
  }
}

/** (For a drawer with a fall of its own: how long a drop of `h` world units takes.) */
export const dropSeconds = (h: number): number => Math.sqrt((2 * Math.max(0, h)) / GRAVITY);

const byStage = new WeakMap<LifeStage, Drops>();
/** What falls on this stage (made on first use). */
export function dropsOf(stage: LifeStage): Drops {
  let d = byStage.get(stage);
  if (!d) byStage.set(stage, (d = new Drops(stage)));
  return d;
}
