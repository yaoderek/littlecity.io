// The Floating Isles moved (Fighting 25): an isle, all that stands on it and its chain, whole, wherever the fight has it. Owner: Fighting.
//
// While any isle is off its place, the brackets under all of them (one mesh a chunk, which isles share) are lifted out of
// the baked world and drawn isle by isle instead. What the dressing put on a moved isle goes with it (a lamp, a barrel); what
// has a life of its own up there (sails, smoke) waits out of sight until it hangs again.

import { CHUNK, chunkAt, key, keyX, keyY, keyZ, type CellKey, type Chunk } from '@/core/grid';
import { identity, type Mat4Like } from '@/core/mat4';
import { allGenerators, allParts } from '@/gen/discover';
import { mergeMeshes, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, Town } from '@/life/api';
import type { ShapePlan, Support } from '@/resolve/plan';
import { wonderOf } from '@/world/big/wonders';
import { setIslesMoved } from '../../../wonders/isles-moved';
import { Cut, STEP } from '../stone';
import { HUNG, isleOf, X0, X1, Z0, Z1 } from './place';

/** Every cell of an isle and of its chain. */
function cellsOf(): { rock: CellKey[][]; chain: CellKey[][] } {
  const rock: CellKey[][] = HUNG.map(() => []), chain: CellKey[][] = HUNG.map(() => []);
  for (const [c] of wonderOf('floating-isles')?.blocks ?? []) {
    const x = X0 + keyX(c as CellKey), y = keyY(c as CellKey), z = Z0 + keyZ(c as CellKey), i = isleOf(x + 0.5, z + 0.5);
    (y >= HUNG[i]!.from ? rock : chain)[i]!.push(key(x, y, z));
  }
  return { rock, chain };
}

/** The brackets under each isle, by the town. */
function supportsOf(shape: ShapePlan): Support[][] {
  const out: Support[][] = HUNG.map(() => []);
  for (const s of shape.supports) {
    const x = keyX(s.carries), z = keyZ(s.carries);
    if (x >= X0 && x < X1 && z >= Z0 && z < Z1) out[isleOf(x + 0.5, z + 0.5)]!.push(s);
  }
  return out;
}
/** Drawn as the town draws them. */
function bracketsOf(shape: ShapePlan, supports: readonly Support[]): MeshData {
  const plan = { ...shape, supports } as ShapePlan, parts = allParts(), out: MeshData[] = [];
  const over = new Set(supports.map((s) => `${Math.floor(keyX(s.carries) / CHUNK)},${Math.floor(keyZ(s.carries) / CHUNK)}`));
  for (const l of allGenerators().layers()) if (l.layer === 'supports') for (const c of slotChunks()) if (over.has(`${c.cx},${c.cz}`)) out.push(l.build(c, plan, parts).mesh);
  return mergeMeshes(out);
}

/** The chunks over the slot. */
function slotChunks(): Chunk[] {
  const out: Chunk[] = [];
  for (let cz = Math.floor(Z0 / CHUNK); cz * CHUNK < Z1; cz++) for (let cx = Math.floor(X0 / CHUNK); cx * CHUNK < X1; cx++) out.push(chunkAt(cx, cz));
  return out;
}

interface Riding {
  h: InstanceHandle;
  /** It stands still up there: it is moved with its isle; else hidden. */
  still: boolean;
  at: number[];
}

export class Isles {
  private town: Town | null = null;
  private rock: Cut[] = [];
  private chain: Cut[] = [];
  private layers: InstanceHandle[] = [];
  private under: InstanceHandle[] = [];
  private riding: (Riding[] | null)[] = HUNG.map(() => null);
  private readonly by = HUNG.map(() => 0);
  private open = false;
  /** What is under each isle in this town, and the mesh last built of it: a new town that left it as it was builds nothing
   *  (the world comes in piece by piece, each piece a new town). */
  private hung: { of: ShapePlan; by: Support[][] } | null = null;
  private readonly brackets: ({ of: string; mesh: MeshData } | null)[] = HUNG.map(() => null);
  private readonly m = new Array<number>(16).fill(0);

  constructor(private readonly stage: LifeStage) {}

  /** The town changed: what it left as it was stands on where it is, the rest is cut again at the next `pose`. */
  sync(town: Town): void {
    this.town = town;
    if (!this.rock.length) return;
    const shape = town.shape;
    // (The props are new ones: found again as the isle is next posed.)
    for (const h of HUNG) this.alight(h.i);
    for (const c of [...this.rock, ...this.chain]) c.sync(shape);
    if (!this.open) return;
    this.hung = { of: shape, by: supportsOf(shape) };
    this.liftLayers();
    for (const h of HUNG) {
      if (!this.bracketsAt(shape, h.i)) continue;
      this.under[h.i]!.release();
      this.under[h.i] = this.stage.spawnMesh(this.brackets[h.i]!.mesh, identity());
    }
  }

  /**
   * Isle `i` hangs `down` world units under its place, leaning by `tilt` (radians) toward `way`; its chain shaken aside by
   * `shake`. At nothing it is the baked world again.
   */
  pose(i: number, down: number, tilt = 0, way = 0, shake = 0): void {
    this.by[i] = down;
    const off = Math.abs(down) > 1e-3 || Math.abs(tilt) > 1e-4;
    if (off) this.leaning = true;
    if (off && !this.open && !this.ready()) return;
    if (off && !this.open) this.lay();
    if (!this.open && Math.abs(shake) < 1e-3) {
      this.chain[i]?.release();
      return;
    }
    if (!this.rock.length) this.cut();
    const shape = this.town?.shape ?? null, h = HUNG[i]!;
    // Leaning about its point.
    const m = this.m, ax = Math.sin(way), az = Math.cos(way), s = Math.sin(tilt);
    for (let k = 0; k < 16; k++) m[k] = k % 5 === 0 ? 1 : 0;
    m[1] = -ax * s;
    m[9] = -az * s;
    m[4] = ax * s;
    m[6] = az * s;
    m[12] = -ax * s * h.point;
    m[13] = (ax * h.x + az * h.z) * s - down;
    m[14] = -az * s * h.point;
    if (off) {
      this.rock[i]!.pose(shape, m);
      this.under[i]?.setMatrix(m);
      this.ride(i, m);
    } else {
      this.rock[i]!.release();
      this.under[i]?.setMatrix(identity());
      this.alight(i);
    }
    if (off || Math.abs(shake) > 1e-3) {
      m[12] = m[12]! + shake;
      this.chain[i]!.pose(shape, m);
    } else this.chain[i]!.release();
  }

  /** Once a frame, after every `pose`: all home again, the baked world is whole. */
  end(): void {
    setIslesMoved(this.stage, this.open ? this.by : null);
    if (this.open && this.by.every((d) => Math.abs(d) < 1e-3) && !this.leaning) this.shut();
    this.leaning = false;
  }
  /** One is off its place this frame, if only leaning. */
  private leaning = false;

  /**
   * Builds one thing more of what moving them takes; true: all is built. Asked once a frame as the fight begins, so that no
   * isle's fall waits for it.
   */
  ready(): boolean {
    const shape = this.town?.shape;
    if (!shape) return false;
    // (Platform 36: once built it is, for this shape. Asked again every frame it was a millisecond on a slow machine.)
    if (this.readyFor === shape) return true;
    if (!this.rock.length) this.cut();
    if (this.hung?.of !== shape) this.hung = { of: shape, by: supportsOf(shape) };
    for (const h of HUNG) if (this.bracketsAt(shape, h.i)) return false;
    for (const c of this.rock) if (c.build(shape, STEP)) return false;
    for (const c of this.chain) if (c.build(shape, STEP)) return false;
    this.readyFor = shape;
    return true;
  }
  private readyFor: ShapePlan | null = null;
  /** One isle's brackets built, if they are not as they were. */
  private bracketsAt(shape: ShapePlan, i: number): boolean {
    const under = this.hung!.by[i]!, of = JSON.stringify(under);
    if (this.brackets[i]?.of === of) return false;
    this.brackets[i] = { of, mesh: bracketsOf(shape, under) };
    return true;
  }

  private cut(): void {
    this.readyFor = null;
    const { rock, chain } = cellsOf();
    this.rock = rock.map((c) => new Cut(this.stage, c));
    this.chain = chain.map((c) => new Cut(this.stage, c));
  }
  private lay(): void {
    const shape = this.town?.shape;
    if (!shape || !this.stage.liftLayer) return;
    this.open = true;
    if (this.hung?.of !== shape) this.hung = { of: shape, by: supportsOf(shape) };
    this.liftLayers();
    this.under = HUNG.map((h) => {
      this.bracketsAt(shape, h.i);
      return this.stage.spawnMesh(this.brackets[h.i]!.mesh, identity());
    });
  }
  /** The world's own brackets over the slot, out of sight. */
  private liftLayers(): void {
    for (const h of this.layers) h.release();
    this.layers = [];
    for (const c of slotChunks()) {
      const h = this.stage.liftLayer?.('supports', c.cx, c.cz);
      if (!h) continue;
      h.setVisible(false);
      this.layers.push(h);
    }
  }
  private shut(): void {
    this.open = false;
    for (const h of this.layers) h.release();
    for (const h of this.under) h.release();
    this.layers = [];
    this.under = [];
  }

  /** What the dressing put on an isle. */
  private ridersOf(i: number): Riding[] {
    const had = this.riding[i];
    if (had) return had;
    const d = this.town?.dressing, h = HUNG[i]!, out: Riding[] = [];
    if (!d) return out;
    const take = (id: string, still: boolean): void => {
      const o = this.stage.instance(id);
      if (!o) return;
      const at = Array.from(o.base as ArrayLike<number>), x = at[12]!, y = at[13]!, z = at[14]!;
      if (x < X0 || x > X1 || z < Z0 || z > Z1 || y < h.point || isleOf(x, z) !== i) return;
      out.push({ h: o, still, at });
    };
    for (const p of d.props) take(p.id, true);
    for (const a of d.actors) take(a.id, false);
    return (this.riding[i] = out);
  }
  private ride(i: number, m: readonly number[]): void {
    const o = this.o;
    for (const r of this.ridersOf(i)) {
      if (!r.still) {
        r.h.setVisible(false);
        continue;
      }
      // (m × its own place.)
      for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) o[c * 4 + q] = m[q]! * r.at[c * 4]! + m[4 + q]! * r.at[c * 4 + 1]! + m[8 + q]! * r.at[c * 4 + 2]! + m[12 + q]! * r.at[c * 4 + 3]!;
      r.h.setMatrix(o as unknown as Mat4Like);
    }
  }
  private readonly o = new Array<number>(16).fill(0);
  private alight(i: number): void {
    const list = this.riding[i];
    if (!list) return;
    this.riding[i] = null;
    for (const r of list) {
      if (r.still) r.h.setMatrix(r.at as unknown as Mat4Like);
      else r.h.setVisible(true);
    }
  }

  release(): void {
    for (const h of HUNG) this.alight(h.i);
    for (const c of [...this.rock, ...this.chain]) c.release();
    this.shut();
    this.by.fill(0);
    setIslesMoved(this.stage, null);
  }
}
