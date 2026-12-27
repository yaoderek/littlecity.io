// The World Tree's body (World 20): what is drawn of it, part by part, how each part moves, and what of it stands. Owner: World.
//
//   parts    each is made when it is wanted and not kept (its drawing is worked out anew from ./shape.ts): near, or in the plainer
//            shape for afar and on a phone (./leaves.ts FINE), a few ms a frame, all shown at once
//   stands   each face goes with a bone (./bones.ts): where bones are broken (`shape`, or what a fall has claimed: `lose`), the
//            parts they carry are made again without them, and shown in one frame; as bones mend, what they carry grows out
//   moves    a heap of leaves breathes: the wind goes through the tree in long slow waves; what hangs swings from where it is tied

import { key, keyX, keyY, keyZ, SIZE_Y, type CellKey } from '@/core/grid';
import { slice } from '@/core/slices';
import type { MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { easeOut } from '@/life/motion/ease';
import { workTill } from '@/render/frame-work';
import type { ShapePlan } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import { Owners, sift } from './bones';
import { doorsMesh, galleryMesh, homeLights, homesAhead, lightMesh, podMesh, pods, ropeMesh, ropes, stairMesh } from './homes';
import { crownLamps, gardenLamps, hollowsMesh, lampAt, ledgeMesh, vinesMesh } from './hung';
import { crownLeaves, crownParts, FINE, gardenLeaves, gardenMasses, type Fine } from './leaves';
import { C, deckOf, ledgeCells, LEDGES, LIMBS, ROOTS, T, trunkR, type P3 } from './shape';
import { shineMesh, type Shine } from './shine';
import { boughMesh, rootMesh, trunkMesh } from './wood';

export type Look = 'near' | 'phone' | 'far';
interface Part {
  make(fine: Fine): MeshData;
  /** Its own place about the foot: what it turns about. */
  at: P3;
  /** How it moves: a heap on the wind (how far), a thing that hangs (how far), or not (0). */
  sways: number;
  swings: number;
  leaves?: boolean;
  /** Seen from afar too. */
  far: boolean;
  /** Not of the tree's stuff: a light in the air. */
  shine?: number;
  /** It hangs by these places about the foot: gone with any of them, whole. */
  tied?: readonly P3[];
}

/** The parts of the tree whose limbs stand so. */
function* partsOf(stands: readonly boolean[], ledges: readonly boolean[]): Generator<void, Part[]> {
  yield* homesAhead(stands);
  const O: P3 = [0, 0, 0], out: Part[] = [], still = { at: O, sways: 0, swings: 0 };
  out.push({ ...still, make: trunkMesh, far: true });
  ROOTS.forEach((_, k) => out.push({ ...still, make: (f) => rootMesh(k, f), far: true }));
  out.push({ ...still, make: hollowsMesh, far: false }, { ...still, make: stairMesh, far: false }, { ...still, make: doorsMesh, far: false }, { ...still, make: galleryMesh, far: true }, { ...still, make: lightMesh, far: true });
  LEDGES.forEach((l, k) => { if (ledges[k]) out.push({ ...still, make: () => ledgeMesh(l, k), far: true }); });
  const lit: Shine[] = homeLights(stands).map((q) => ({ ...q, k: 0.8 }));
  LIMBS.forEach((l, k) => {
    if (!stands[k]) return;
    const [x, y, z] = deckOf(l), at = T(x, y, z), lamps = gardenLamps(l, k), tuft = l.r >= 3;
    out.push({ ...still, make: (f) => boughMesh(l, k, f), far: true });
    // (Homes stand on it: it hardly goes from under them.)
    out.push({ at, sways: tuft ? 0.1 : 0.14, swings: 0, make: (f) => about(gardenLeaves(l, k, f), at), leaves: true, far: true });
    out.push({ at, sways: 0.1, swings: 0, make: () => about(vinesMesh(gardenMasses(l, k), at[0], at[2], l.r, [0, 0, 1, 3, 5, 7][l.r]!, lamps, k), at), far: false });
    lit.push(...lamps.map((h) => ({ at: lampAt(h), r: 2 })));
  });
  yield;
  crownParts().forEach((list, k) => {
    const m = list[0]!, at: P3 = [m.x, m.y - m.h, m.z], lamps = crownLamps(list, k);
    out.push({ at, sways: 0.34, swings: 0, make: (f) => about(crownLeaves(list, k, f), at), leaves: true, far: true });
    out.push({ at, sways: 0.34, swings: 0, make: () => about(vinesMesh(list, m.x, m.z, m.w, 3, lamps, 200 + k), at), far: false });
    lit.push(...lamps.map((h) => ({ at: lampAt(h), r: 2.2 })));
    // (The warmth that gathers under the leaves.)
    lit.push({ at: [m.x * 0.94, m.y - m.h * 1.05, m.z * 0.94], r: m.w * 1.25, k: 0.34 });
  });
  yield;
  for (const r of ropes(stands)) out.push({ ...still, make: () => ropeMesh(r), far: false, tied: [r.a, r.b] });
  for (const o of pods(stands)) {
    const c = Math.cos(o.turn), s = Math.sin(o.turn);
    out.push({ at: o.at, sways: 0, swings: 0.045, make: () => turned(podMesh(o), c, s), far: false, tied: [o.at] });
    lit.push({ at: [o.at[0], o.at[1] - o.rope - o.size * 1.3, o.at[2]], r: 2.4 });
  }
  out.push({ ...still, make: () => shineMesh(lit), far: false, shine: 1 });
  return out;
}
const about = (m: MeshData, [x, y, z]: P3): MeshData => {
  for (let i = 0; i < m.position.length; i += 3) {
    m.position[i]! -= x;
    m.position[i + 1]! -= y;
    m.position[i + 2]! -= z;
  }
  return m;
};
const turned = (m: MeshData, c: number, s: number): MeshData => {
  for (const a of [m.position, m.normal]) for (let i = 0; i < a.length; i += 3) {
    const x = a[i]!, z = a[i + 2]!;
    a[i] = x * c - z * s;
    a[i + 2] = x * s + z * c;
  }
  return m;
};

interface Drawn { h: InstanceHandle | null; bones: ReadonlySet<number> }
interface Work {
  look: Look;
  dead: ReadonlySet<number>;
  left: number[];
  /** Made and on the card, hidden. */
  ready: Map<number, Drawn>;
  /** What is new of a part that grows out before the whole of it is shown. */
  shoots: { h: InstanceHandle; at: P3 }[];
  t: number;
}
/** Milliseconds a frame of making it; seconds what mends takes to grow out. */
const WORK = 4, GROWS = 0.9;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

export class Body {
  private parts: Part[] = [];
  /** Its parts and whose each place is, still being found. */
  private finding: Generator<void, void> | null;
  private readonly owners: Owners;
  private readonly number = new Map<CellKey, number>();
  private drawn: Drawn[] = [];
  private look: Look | null = null;
  private dead: ReadonlySet<number> = new Set();
  private want: Set<number> = new Set();
  private claimed = new Set<number>();
  /** What is claimed waits to be shown gone till its lumps are cut (`commit`). */
  private waits = false;
  /** Seconds till it is made ready without them: the blast's own first frames are full. */
  private rest = 0;
  private work: Work | null = null;
  private of: ShapePlan | null = null;
  private readonly m = new Array<number>(16).fill(0);

  /** `cells`: its bones; `x`, `z`: its foot. */
  constructor(private readonly stage: LifeStage, private readonly cells: readonly CellKey[], shape: ShapePlan, x0: number, z0: number) {
    this.x = x0 + C + 0.5;
    this.z = z0 + C + 0.5;
    const has = (p: readonly [number, number, number]): boolean => shape.world.blocks.has(key(x0 + p[0], p[1], z0 + p[2]));
    const stands = [LIMBS.map((l) => has(l.nodes[l.nodes.length - 1]!) && has(deckOf(l))), LEDGES.map((l) => ledgeCells(l).every(has))] as const, owners = (this.owners = new Owners(cells, x0, z0));
    const find = function* (this: Body): Generator<void, void> {
      this.parts = yield* partsOf(...stands);
      yield* owners.find();
    };
    this.finding = find.call(this);
    cells.forEach((c, i) => this.number.set(c, i));
  }
  readonly x: number;
  readonly z: number;

  get made(): boolean {
    return this.look !== null;
  }
  isBone(c: CellKey): boolean {
    return this.number.has(c);
  }
  /** All that is broken is drawn so, and all that stands. */
  get settled(): boolean {
    return !this.work && same(this.want, this.dead);
  }

  /** The town as it is now. */
  sync(shape: ShapePlan): void {
    if (this.of === shape) return;
    this.of = shape;
    this.wants();
  }
  private wants(): void {
    const w = new Set(this.claimed);
    this.cells.forEach((c, i) => {
      const b = this.of?.world.blocks.get(c);
      if (!b || ruinStage(b.ruin) >= 3) w.add(i);
    });
    this.want = w;
  }

  /** These bones are about to fall: it is made ready without them, and stays as it stands till `commit`. */
  lose(cells: readonly CellKey[]): void {
    for (const c of cells) {
      const i = this.number.get(c);
      if (i !== undefined) this.claimed.add(i);
    }
    this.waits = true;
    this.rest = 1;
    this.wants();
  }
  /** It can be shown without them now. */
  get cut(): boolean {
    return !this.waits || !this.work ? same(this.want, this.dead) : !this.work.left.length && same(this.work.dead, this.want);
  }
  /** Now. */
  commit(): void {
    this.waits = false;
    if (this.work && this.cut) this.swap(this.work);
  }
  /** What fell is back in its place: it stands as the town says. */
  give(cells: readonly CellKey[]): void {
    for (const c of cells) this.claimed.delete(this.number.get(c) ?? -1);
    this.wants();
  }

  /** Finds its parts for so many milliseconds; whether all are found. */
  private found(ms: number): boolean {
    for (const till = performance.now() + ms; this.finding; ) {
      if (this.finding.next().done) this.finding = null;
      else if (performance.now() >= till) return false;
    }
    return true;
  }
  /** What falls with these bones, each part of it in the world's own place. */
  falls(cells: ReadonlySet<CellKey>): (() => MeshData)[] {
    this.found(Infinity);
    const go = new Set([...cells].flatMap((c) => this.number.get(c) ?? []));
    if (!go.size) return [];
    const fine = FINE[this.look ?? 'far'], none = empty();
    return this.parts.flatMap((p, i) => {
      if (p.shine || !this.drawn[i] || ![...this.drawn[i]!.bones].some((b) => go.has(b))) return [];
      return [(): MeshData => {
        const all = [...this.drawn[i]!.bones].every((b) => go.has(b)), m = all ? p.make(fine) : sift(p.make(fine), p.at, this.owners, p.tied ? () => go.has(this.tie(p, go)) : (b) => go.has(b), null, false);
        return m ? about(m, [-this.x - p.at[0], -p.at[1], -this.z - p.at[2]]) : none;
      }];
    });
  }
  /** The bone a hung thing goes with: one of those it is tied to that is gone, if any is. */
  private tie(p: Part, gone: ReadonlySet<number>): number {
    const by = p.tied!.map((q) => this.owners.at(q[0], q[1], q[2]));
    return by.find((b) => gone.has(b)) ?? by[0]!;
  }

  /** A frame: `look` as it is to be seen from here; `moves`: near enough to see it move. */
  step(dt: number, look: Look, signals: Signals, moves: boolean): void {
    if (!this.of || !this.found(slice(WORK))) return;
    const stale = this.work && (!same(this.work.dead, this.want) || (this.work.look !== look && this.work.t === 0));
    if (stale && (this.work!.t === 0 || this.waits)) this.drop();
    if (!this.work && (this.look !== look || !same(this.want, this.dead))) this.begin(look);
    this.rest -= dt;
    if (this.work && !(this.waits && this.rest > 0)) this.go(this.work, dt);
    this.pose(signals, moves);
  }

  private begin(look: Look): void {
    const dead = new Set(this.want), all = look !== this.look, left: number[] = [];
    this.parts.forEach((_, i) => {
      if (all) return void left.push(i);
      const b = this.drawn[i]!.bones;
      for (const q of b) if (dead.has(q) !== this.dead.has(q)) return void left.push(i);
    });
    this.work = { look, dead, left, ready: new Map(), shoots: [], t: 0 };
  }

  private go(w: Work, dt: number): void {
    const till = this.look === null ? performance.now() + slice(WORK) : workTill('tree', this.waits ? WORK / 2 : WORK, WORK / 2), fine = FINE[w.look], torn = this.edge(w.dead);
    while (w.left.length && performance.now() < till) {
      const i = w.left.pop()!, p = this.parts[i]!;
      if (w.look === 'far' && !p.far) {
        w.ready.set(i, { h: null, bones: new Set() });
        continue;
      }
      // (Wholly gone: there is nothing to make of it.)
      const had = this.look === w.look ? this.drawn[i]!.bones : null;
      if (had?.size && (p.tied ? [...had].some((b) => w.dead.has(b)) : [...had].every((b) => w.dead.has(b)))) {
        w.ready.set(i, { h: null, bones: had });
        continue;
      }
      const mesh = p.make(fine), bones = p.tied ? new Set(p.tied.map((q) => this.owners.at(q[0], q[1], q[2]))) : this.bonesOf(mesh, p.at), hit = [...bones].some((b) => w.dead.has(b));
      const grows = this.look === w.look && !this.waits && !p.shine && [...bones].some((b) => this.dead.has(b) && !w.dead.has(b));
      if (grows) {
        const back = (b: number): boolean => this.dead.has(b) && !w.dead.has(b), m = p.tied ? (hit ? null : mesh) : sift(mesh, p.at, this.owners, back, null, false);
        if (m) {
          const at = p.tied ? p.at : this.joint(m, p.at, w.dead);
          w.shoots.push({ h: this.stage.spawnMesh(about(m === mesh ? copyOf(m) : m, [at[0] - p.at[0], at[1] - p.at[1], at[2] - p.at[2]]), HIDDEN), at });
        }
      }
      const left = !hit ? mesh : p.tied ? null : sift(mesh, p.at, this.owners, (b) => !w.dead.has(b), torn, !!p.leaves);
      w.ready.set(i, { h: left?.position.length ? this.stage.spawnMesh(left, HIDDEN) : null, bones });
    }
    if (w.left.length || this.waits) return;
    if (w.shoots.length && w.t < GROWS) {
      w.t += dt;
      const k = Math.max(0.01, easeOut(Math.min(1, w.t / GROWS)));
      for (const s of w.shoots) this.put(s.h, s.at[0], s.at[1], s.at[2], k);
      return;
    }
    this.swap(w);
  }
  private put(h: InstanceHandle, x: number, y: number, z: number, k = 1): void {
    const m = this.m;
    m.fill(0);
    m[0] = m[5] = m[10] = k;
    m[12] = this.x + x;
    m[13] = y;
    m[14] = this.z + z;
    m[15] = 1;
    h.setMatrix(m);
  }

  private swap(w: Work): void {
    for (const [i, d] of w.ready) {
      this.drawn[i]?.h?.release();
      this.drawn[i] = d;
      const p = this.parts[i]!;
      if (d.h) this.put(d.h, p.at[0], p.at[1], p.at[2]);
    }
    for (const s of w.shoots) s.h.release();
    this.look = w.look;
    this.dead = w.dead;
    this.work = null;
    this.lit = -1;
  }
  private drop(): void {
    for (const d of this.work!.ready.values()) d.h?.release();
    for (const s of this.work!.shoots) s.h.release();
    this.work = null;
  }

  private bonesOf(mesh: MeshData, at: P3): Set<number> {
    const p = mesh.position, out = new Set<number>();
    for (let i = 0; i < p.length; i += 9) out.add(this.owners.at((p[i]! + p[i + 3]! + p[i + 6]!) / 3 + at[0], (p[i + 1]! + p[i + 4]! + p[i + 7]!) / 3 + at[1], (p[i + 2]! + p[i + 5]! + p[i + 8]!) / 3 + at[2]));
    return out;
  }
  /** The bones by a broken place. */
  private edge(dead: ReadonlySet<number>): (b: number) => boolean {
    if (!dead.size) return () => false;
    if (this.edged?.dead !== dead) {
      const by = new Set<number>();
      for (const i of dead) {
        const c = this.cells[i]!, x = keyX(c), y = keyY(c), z = keyZ(c);
        for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++) {
          const n = y + dy < 0 || y + dy >= SIZE_Y ? undefined : this.number.get(key(x + dx, y + dy, z + dz));
          if (n !== undefined && !dead.has(n)) by.add(n);
        }
      }
      this.edged = { dead, by };
    }
    const { by } = this.edged;
    return (b) => by.has(b);
  }
  private edged: { dead: ReadonlySet<number>; by: Set<number> } | null = null;
  /** Where what grows back leaves what stands: its place nearest the trunk's middle, low down. */
  private joint(m: MeshData, at: P3, _dead: ReadonlySet<number>): P3 {
    const p = m.position, best: P3 = [0, 0, 0];
    let near = Infinity;
    for (let i = 0; i < p.length; i += 27) {
      const x = p[i]! + at[0], y = p[i + 1]! + at[1], z = p[i + 2]! + at[2], d = Math.hypot(x, z) + y * 0.6;
      if (d < near) {
        near = d;
        [best[0], best[1], best[2]] = [x, y, z];
      }
    }
    return best;
  }

  private lit = -1;
  private pose(signals: Signals, moves: boolean): void {
    if (!this.look || this.look === 'far') return;
    const t = signals.time.seconds, light = signals.time.light, lit = Math.round(Math.max(0, Math.min(1, (0.92 - light) * 1.6)) * 50) / 50;
    const w = signals.wind(this.x, this.z), gust = 0.55 + 0.9 * w.strength, m = this.m;
    this.parts.forEach((p, i) => {
      const h = this.drawn[i]?.h;
      if (!h) return;
      if (p.shine) {
        if (lit !== this.lit) h.setParams(lit * 0.4, 0, -5);
        return;
      }
      if (!moves || (!p.sways && !p.swings)) return;
      const [x, y, z] = p.at, along = x * w.dirX + z * w.dirZ, ph = t * 0.62 - along * 0.11, wave = Math.sin(ph) + 0.35 * Math.sin(ph * 1.7 + x * 0.3);
      m.fill(0);
      m[15] = 1;
      if (p.sways) {
        // (Leaning with the wave, and filling: a breath.)
        const a = p.sways * gust, k = 1 + 0.03 * p.sways * Math.sin(ph + 0.9), lean = a * 0.06 * wave;
        m[0] = m[5] = m[10] = k;
        m[4] = w.dirX * lean;
        m[6] = w.dirZ * lean;
        m[12] = this.x + x + w.dirX * a * wave;
        m[13] = y + a * 0.25 * Math.sin(ph + 1.4);
        m[14] = this.z + z + w.dirZ * a * wave;
      } else {
        // (It hangs from its own place, and turns a little about its rope.)
        const q = t * 1.05 + x * 1.7 + z, rx = p.swings * gust * Math.sin(q), rz = p.swings * gust * Math.sin(q * 0.83 + 1), yaw = 0.12 * Math.sin(t * 0.37 + x), c = Math.cos(yaw), s = Math.sin(yaw);
        m[0] = c;
        m[2] = -s;
        m[1] = rx * c - rz * s;
        m[8] = s;
        m[10] = c;
        m[9] = rx * s + rz * c;
        m[4] = -rx;
        m[6] = -rz;
        m[5] = 1;
        m[12] = this.x + x;
        m[13] = y;
        m[14] = this.z + z;
      }
      h.setMatrix(m);
    });
    this.lit = lit;
  }

  /** Is this place (in the world) in its wood or its leaves, as it stands? */
  holds(x: number, y: number, z: number): boolean {
    const px = x - this.x, pz = z - this.z;
    if (Math.abs(px) > 24 || Math.abs(pz) > 24 || y > 47 || y < 7) return false;
    const b = this.owners.at(px, y, pz);
    if (b >= 0 && this.dead.has(b)) return false;
    if (y < 45.4 && Math.hypot(px, pz) < trunkR(y)) return true;
    const solid = (this.solid ??= [...LIMBS.flatMap((l, k) => (this.standing(k) ? gardenMasses(l, k) : [])), ...crownParts().flat()]);
    return solid.some((m) => ((px - m.x) / m.w) ** 2 + ((y - m.y) / m.h) ** 2 + ((pz - m.z) / m.w) ** 2 < 0.8);
  }
  private solid: ReturnType<typeof gardenMasses> | null = null;
  private standing(k: number): boolean {
    const [x, y, z] = deckOf(LIMBS[k]!), o = T(x, y, z);
    return this.number.has(key(Math.round(this.x + o[0] - 0.5), y, Math.round(this.z + o[2] - 0.5)));
  }

  /** For the tools: what is drawn. */
  get tells(): { look: Look | null; parts: number; dead: number; settled: boolean } {
    return { look: this.look, parts: this.drawn.filter((d) => d.h).length, dead: this.dead.size, settled: this.settled };
  }
  release(): void {
    if (this.work) this.drop();
    for (const d of this.drawn) d.h?.release();
    this.drawn = [];
    this.look = null;
  }
}
const same = (a: ReadonlySet<number>, b: ReadonlySet<number>): boolean => a.size === b.size && [...a].every((v) => b.has(v));
const empty = (): MeshData => ({ position: new Float32Array(0), normal: new Float32Array(0), color: new Uint8Array(0), pattern: new Uint8Array(0), inkId: new Uint16Array(0), edge: new Float32Array(0), sway: new Float32Array(0) });
const copyOf = (m: MeshData): MeshData => ({ ...m, position: m.position.slice() });

const bodies = new WeakMap<LifeStage, Body>();
/** The tree as it is drawn here (null: it is not). */
export const treeOn = (stage: LifeStage): Body | null => bodies.get(stage) ?? null;
export const tellTree = (stage: LifeStage, b: Body | null): void => void (b ? bodies.set(stage, b) : bodies.delete(stage));
