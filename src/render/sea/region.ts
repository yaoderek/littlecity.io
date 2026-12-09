// One region of the sea drawn beside the focus (design section 9.5), at one of four details:
//
//   full      what the focus would draw, through the same generators, layers and parts, into the same
//             16 × 16 chunk pools under the same keys, so that when the focus moves here the view
//             adopts these pools instead of drawing the town again; props (and anchored things: mill
//             sails, moored boats) baked into one more pool; nobody about
//   masses    the same ground (the terrain layer, in the same chunk pools) with every building a plain
//             mass (./masses.ts)
//   lite      the ground as square columns and the buildings as masses: a few thousand triangles
//   outline   the ground alone in a pencil wash, for the horizon
//
// Everything is drawn in the region's own space (its corner at 0) and put at its place on the sea by
// its materials (uOffset): moving the focus moves no vertex. The ground and the buildings are built a
// piece at a time (`step`, within the view's rebuild budget: a quarter of a chunk of ground, one
// structure, forty props), while the cheapest drawing stands in.

import type * as THREE from 'three';
import { allChunks, CHUNK, keyX, keyZ, type CellKey, type Chunk, type EdgeKey } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { RegionId, SeaRegion } from '@/empire/api';
import type { PartOutput } from '@/gen/api';
import { createLayout } from '@/gen/layout';
import { mergeMeshes, type MeshData } from '@/gen/mesh';
import { buildTerrainChunk } from '@/gen/terrain/terrain.gen';
import type { Actor, DressingPlan, Prop, ShapePlan, Structure, StructureId } from '@/resolve/plan';
import type { PoolMesh } from '../poolmesh';
import { registriesFor, type Registries } from '../registries';
import { guessFull, type Detail } from './plan';
import { massesMesh, trianglesOf } from './masses';

/** What the region is built with: made by the sea, which owns the materials and the scenes. */
export interface RegionKit {
  /** A pool at the region's place on the sea, in its materials, in the page's scenes. */
  pool(r: RegionDrawing, cull: boolean): PoolMesh;
  drop(p: PoolMesh): void;
}

/** A structure as drawn: what adoption hands to the focus (index.ts, DrawnStructure). */
export interface KeptStructure {
  hash: number;
  chunk: string;
  anchors: Record<string, Mat4Like>;
  cells: readonly CellKey[];
  edges: readonly EdgeKey[];
}

/** A full drawing: the focus's own form, ready to be adopted, or the focus's as it was handed over. */
export interface FullDrawing {
  shape: ShapePlan;
  dressing: DressingPlan | null;
  registries: Registries;
  /** Chunk pools by 'cx:cz', as the focus keeps them. */
  chunks: Map<string, PoolMesh>;
  /** The props and anchored things, baked: never adopted (the focus draws its own from the cached parts). */
  props: PoolMesh;
  structures: Map<StructureId, KeptStructure>;
  layers: Map<string, { anchors: Record<string, Mat4Like> }>;
  partOutputs: Map<string, PartOutput>;
  triangles: number;
}

/**
 * Things that are only there while life shows them (people, the plan's own walkers, the festival's
 * lights, birds and smoke): an asleep region has no life, so they are left out.
 */
const ASLEEP_SKIPS = new Set([
  'figure', 'resident', 'rider', 'cat', 'chicken', 'sheep', 'pigeon', 'gull', 'small-bird', 'swift', 'bird-wing', 'insect', 'leaf',
  'cloud', 'puff', 'smoke', 'sparkle', 'dust-ring', 'water-jet', 'water-ring', 'window-light', 'beam-glow', 'lighthouse-beam',
  'specimen', 'garrison', 'balloon', 'festival-lights', 'festival-tree', 'snowman', 'ship-call', 'rower',
]);

/** A copy of a mesh moved by a frame (column-major 4 × 4): props baked where they stand. */
export function placeMesh(m: MeshData, f: Mat4Like): MeshData {
  const n = m.position.length / 3;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = m.position[i * 3]!, y = m.position[i * 3 + 1]!, z = m.position[i * 3 + 2]!;
    position[i * 3] = f[0]! * x + f[4]! * y + f[8]! * z + f[12]!;
    position[i * 3 + 1] = f[1]! * x + f[5]! * y + f[9]! * z + f[13]!;
    position[i * 3 + 2] = f[2]! * x + f[6]! * y + f[10]! * z + f[14]!;
    const a = m.normal[i * 3]!, b = m.normal[i * 3 + 1]!, c = m.normal[i * 3 + 2]!;
    const nx = f[0]! * a + f[4]! * b + f[8]! * c, ny = f[1]! * a + f[5]! * b + f[9]! * c, nz = f[2]! * a + f[6]! * b + f[10]! * c;
    const l = Math.hypot(nx, ny, nz) || 1;
    normal[i * 3] = nx / l;
    normal[i * 3 + 1] = ny / l;
    normal[i * 3 + 2] = nz / l;
  }
  return { ...m, position, normal };
}

/** The four quarters of a chunk: its ground is built a quarter at a time (each a few milliseconds). */
export function quarters(c: Chunk): Chunk[] {
  const mx = Math.floor((c.x0 + c.x1) / 2), mz = Math.floor((c.z0 + c.z1) / 2);
  return [
    { ...c, x1: mx, z1: mz },
    { ...c, x0: mx + 1, z1: mz },
    { ...c, x1: mx, z0: mz + 1 },
    { ...c, x0: mx + 1, z0: mz + 1 },
  ];
}

const chunkKeyOf = (x: number, z: number): string => `${Math.floor(x / CHUNK)}:${Math.floor(z / CHUNK)}`;
const structureChunk = (s: Structure): string => {
  const c = s.cells[0] ?? s.edges[0]! >> 1;
  return chunkKeyOf(keyX(c), keyZ(c));
};

/** The steps that bake a drawing's props and anchored things into its props pool, in batches. */
function propSteps(out: FullDrawing, plan: ShapePlan, dressing: DressingPlan, parts: Registries['parts']): (() => void)[] {
  const steps: (() => void)[] = [];
  let items: { item: Prop | Actor; category: 'prop' | 'actor' }[] = [];
  let where: ReturnType<typeof createLayout> | null = null;
  const output = (item: Prop | Actor, category: 'prop' | 'actor', span: number): PartOutput => {
    const k = `${category}:${item.id}:${item.hash}:${span.toFixed(3)}`;
    let o = out.partOutputs.get(k);
    if (!o) {
      const env = { plan, span };
      o = category === 'prop' ? parts.prop(item as Prop, env) : parts.actor(item as Actor, env);
      out.partOutputs.set(k, o);
    }
    return o;
  };
  // Once every structure's anchors are known.
  steps.push(() => {
    const anchors = new Map<string, Mat4Like>();
    for (const s of out.structures.values()) for (const k in s.anchors) anchors.set(k, s.anchors[k]!);
    for (const l of out.layers.values()) for (const k in l.anchors) anchors.set(k, l.anchors[k]!);
    where = createLayout({ shape: plan, dressing, anchors, propOutput: (p, span) => output(p, 'prop', span) });
    items = [...dressing.props.map((item) => ({ item: item as Prop | Actor, category: 'prop' as const })), ...dressing.actors.map((item) => ({ item: item as Prop | Actor, category: 'actor' as const }))];
  });
  const BATCH = 40;
  const total = dressing.props.length + dressing.actors.length;
  for (let from = 0; from < total; from += BATCH) {
    steps.push(() => {
      for (const { item, category } of items.slice(from, from + BATCH)) {
        if (ASLEEP_SKIPS.has(item.type)) continue;
        const placed = where!.item(item.id);
        // Free-roaming actors have no place without life.
        if (!placed) continue;
        const mesh = output(item, category, placed.span ?? 0).mesh;
        if (mesh.position.length === 0) continue;
        const baked = placeMesh(mesh, placed.frame);
        out.props.pool.put(`i:${item.id}`, 0, baked, 0);
        out.triangles += trianglesOf(baked);
      }
    });
  }
  return steps;
}

type Job = { what: 'ground' | 'town' | 'props'; version: number; steps: (() => void)[]; at: number };

export class RegionDrawing {
  input: SeaRegion;
  /** What is on screen now, and what the budget asks for. */
  shown: Detail | null = null;
  want: Detail | null = null;
  /** The chunk pools, props and plans of the full and masses drawings (null until the ground is begun). */
  full: FullDrawing | null = null;
  /** The ground is in the chunk pools, for this version (masses and full both stand on it). */
  private groundAt = -1;
  /** The structures and props are in the pools, for this version. */
  private townAt = -1;
  private groundTris = 0;
  /** What the town (structures, layers, props) cost when last built, and for which version: kept when it is dropped, so the budget does not take it for cheaper and build it again. */
  private townCost: { version: number; triangles: number } | null = null;
  private boxes: { pool: PoolMesh; version: number; triangles: number } | null = null;
  private lite: { pool: PoolMesh; version: number; pencil: boolean; triangles: number } | null = null;
  /** Work under way. */
  private job: Job | null = null;
  /** The grounding picture must be redrawn (sea/index.ts). */
  groundStale = true;
  /** Set by the sea: the region's own uniforms (offset, grounding, wind). */
  uniforms: Record<string, THREE.IUniform> | null = null;
  /** While the region is awake (sea/stage.ts): its props and people, drawn in place of the baked props. */
  awake: PoolMesh | null = null;

  constructor(
    readonly kit: RegionKit,
    input: SeaRegion,
  ) {
    this.input = input;
  }

  get id(): RegionId {
    return this.input.id;
  }

  /** Triangles each detail costs: what it cost when built, or a guess. */
  costs(): Record<Detail, number> {
    const n = this.input.plans?.shape.structures.size ?? 0;
    const v = this.input.version;
    const ground = this.groundAt === v ? this.groundTris : 62_000;
    const town = this.townAt === v && this.full ? this.full.triangles - this.groundTris : this.townCost?.version === v ? this.townCost.triangles : guessFull(n) - 60_000;
    return {
      full: ground + town,
      masses: ground + (this.boxes?.triangles ?? n * 60),
      lite: this.lite && !this.lite.pencil ? this.lite.triangles : 3_000 + n * 60,
      outline: this.lite?.pencil ? this.lite.triangles : 2_800,
    };
  }

  /** New input for the region (its plans or terrain changed, or it moved on the sea). */
  setInput(input: SeaRegion): void {
    const same = input.terrain === this.input.terrain && input.plans?.shape === this.input.plans?.shape && input.plans?.dressing === this.input.plans?.dressing;
    // The same plans under a new number (the focus handed over before its number was known): still drawn.
    if (same && input.version !== this.input.version) {
      const was = this.input.version;
      if (this.groundAt === was) this.groundAt = input.version;
      if (this.townAt === was) this.townAt = input.version;
      if (this.job?.version === was) this.job.version = input.version;
      if (this.boxes?.version === was) this.boxes.version = input.version;
      if (this.lite?.version === was) this.lite.version = input.version;
    }
    const changed = !same;
    this.input = input;
    if (changed) {
      if (this.job?.what !== 'props') this.job = null;
      this.groundStale = true;
    }
  }

  /** True if what the budget wants is on screen, built from the region as it now is. */
  settled(): boolean {
    if (this.job) return false;
    if (this.want === null) return this.shown === null;
    const v = this.input.version;
    if (this.shown !== this.want) return false;
    if (this.want === 'full') return this.groundAt === v && this.townAt === v;
    if (this.want === 'masses') return this.groundAt === v && this.boxes?.version === v;
    return this.lite?.version === v && this.lite.pencil === (this.want === 'outline');
  }

  /** A full drawing the focus can adopt now: of exactly these plans, finished. */
  adoptable(shape: ShapePlan): FullDrawing | null {
    const v = this.input.version;
    return this.full && this.full.shape === shape && this.groundAt === v && this.townAt === v ? this.full : null;
  }

  /** Hands the full drawing over (adoption): the region forgets it. */
  give(): FullDrawing | null {
    const f = this.full;
    this.full = null;
    this.groundAt = this.townAt = -1;
    this.shown = null;
    return f;
  }

  /** Takes a full drawing over (the focus parked here): it shows at once, its props baked over the next frames. */
  take(f: FullDrawing): void {
    this.dropFull();
    this.full = f;
    this.groundAt = this.townAt = this.input.version;
    this.groundTris = 0;
    for (const [id, p] of f.chunks) {
      const e = p.pool.entries.get(`l:terrain:${id}`);
      if (e) this.groundTris += e.count / 3;
    }
    this.shown = 'full';
    this.groundStale = true;
    this.job = f.dressing ? { what: 'props', version: this.input.version, steps: propSteps(f, f.shape, f.dressing, f.registries.parts), at: 0 } : null;
  }

  /** Every pool on screen. */
  pools(): PoolMesh[] {
    if (this.shown === 'full' && this.full) return [...this.full.chunks.values(), this.awake ?? this.full.props];
    if (this.shown === 'masses' && this.full && this.boxes) return [...this.full.chunks.values(), this.boxes.pool];
    if ((this.shown === 'lite' || this.shown === 'outline') && this.lite) return [this.lite.pool];
    return [];
  }

  /** Triangles on screen. */
  triangles(): number {
    if (this.shown === 'full' && this.full) return this.full.triangles;
    if (this.shown === 'masses') return this.groundTris + (this.boxes?.triangles ?? 0);
    return this.shown ? (this.lite?.triangles ?? 0) : 0;
  }

  /** Changes what is on screen; the pools no longer on it are hidden (the sea syncs, so shows, only pools()). */
  private show(next: Detail | null): boolean {
    if (next === this.shown) return false;
    for (const p of this.pools()) p.mesh.visible = p.overlay.visible = false;
    this.shown = next;
    this.groundStale = true;
    return true;
  }

  /**
   * Moves the drawing toward what is wanted: the cheapest at once, the rest a piece at a time until
   * `deadline` (performance.now()). Returns true if anything on screen changed.
   */
  step(deadline: number): boolean {
    const want = this.want;
    const v = this.input.version;
    let changed = false;
    // Past the frame's budget nothing is built: this region waits for a later frame.
    if (performance.now() >= deadline) return want === null ? this.show(null) : false;
    // The props of a drawing taken over are finished first, whatever else is wanted.
    if (this.job?.what === 'props') {
      if (this.run(deadline)) {
        this.job = null;
        this.groundStale = true;
      }
      return false;
    }
    if (want === null) return this.show(null);
    const building = want === 'full' || want === 'masses';
    if (!building || !(this.shown === 'full' || this.shown === 'masses')) {
      // The cheap drawing: what is wanted, or what stands in while the ground is built.
      const pencil = want === 'outline';
      if (!this.lite || this.lite.version !== v || this.lite.pencil !== pencil) {
        const { terrain, plans, id } = this.input;
        const mesh = massesMesh(terrain, pencil ? null : (plans?.shape ?? null), `region-${id}`, pencil);
        const wasShown = this.shown === 'lite' || this.shown === 'outline';
        if (wasShown) this.show(null);
        const pool = this.lite?.pool ?? this.kit.pool(this, true);
        pool.pool.clear();
        pool.pool.put('m', v, mesh, 0);
        this.lite = { pool, version: v, pencil, triangles: trianglesOf(mesh) };
        changed = true;
      }
      if (!building) {
        this.job = null;
        if (this.shown === 'full' || this.shown === 'masses') {
          this.show(null);
          this.dropTown();
        }
        return this.show(want) || changed;
      }
      changed = this.show(this.lite.pencil ? 'outline' : 'lite') || changed;
      if (performance.now() >= deadline) return changed;
    }
    // Masses or full: the ground first, in the chunk pools.
    if (this.groundAt !== v) {
      if (this.job?.what !== 'ground' || this.job.version !== v) this.job = this.groundJob();
      if (!this.run(deadline)) return changed;
      this.job = null;
      this.groundAt = v;
    }
    if (want === 'masses' || !this.input.plans) {
      if (this.shown === 'full') {
        this.show(null);
        this.dropTown();
      }
      if (!this.boxes || this.boxes.version !== v) {
        const mesh = this.input.plans ? massesMesh(this.input.terrain, this.input.plans.shape, `region-${this.id}`, false, true) : null;
        const pool = this.boxes?.pool ?? this.kit.pool(this, true);
        pool.pool.clear();
        if (mesh) pool.pool.put('b', v, mesh, 0);
        this.boxes = { pool, version: v, triangles: mesh ? trianglesOf(mesh) : 0 };
      }
      return this.show('masses') || changed;
    }
    // Full: the structures, the other layers and the props.
    if (this.townAt !== v) {
      if (this.job?.what !== 'town' || this.job.version !== v) this.job = this.townJob();
      if (!this.run(deadline)) return changed;
      this.job = null;
      this.townAt = v;
      this.townCost = { version: v, triangles: this.full!.triangles - this.groundTris };
    }
    return this.show('full') || changed;
  }

  /** Runs the job's steps until the deadline (at least one); true when it is done. */
  private run(deadline: number): boolean {
    const job = this.job!;
    do job.steps[job.at++]!();
    while (job.at < job.steps.length && performance.now() < deadline);
    return job.at >= job.steps.length;
  }

  /** The ground: the terrain layer a quarter-chunk at a time, merged into each chunk's one entry as the focus keeps it. */
  private groundJob(): Job {
    const v = this.input.version;
    if (this.shown === 'full' || this.shown === 'masses') this.show(null);
    this.dropFull();
    const plan = this.input.plans?.shape ?? null;
    const chunks = new Map<string, PoolMesh>();
    for (const c of allChunks()) chunks.set(`${c.cx}:${c.cz}`, this.kit.pool(this, true));
    const out: FullDrawing = (this.full = {
      shape: plan!,
      dressing: this.input.plans?.dressing ?? null,
      registries: plan ? registriesFor(plan) : (null as unknown as Registries),
      chunks,
      props: this.kit.pool(this, true),
      structures: new Map(),
      layers: new Map(),
      partOutputs: new Map(),
      triangles: 0,
    });
    this.groundTris = 0;
    const ground = plan ?? bareplan(this.input);
    const steps: (() => void)[] = [];
    for (const chunk of allChunks()) {
      const k = `${chunk.cx}:${chunk.cz}`;
      const parts: MeshData[] = [];
      for (const q of quarters(chunk)) steps.push(() => void parts.push(buildTerrainChunk(q, ground).build()));
      steps.push(() => {
        const mesh = mergeMeshes(parts);
        out.chunks.get(k)!.pool.put(`l:terrain:${k}`, NaN, mesh, 0);
        out.layers.set(`l:terrain:${k}`, { anchors: {} });
        const t = trianglesOf(mesh);
        out.triangles += t;
        this.groundTris += t;
      });
    }
    return { what: 'ground', version: v, steps, at: 0 };
  }

  /** The structures, every other layer, then the props. */
  private townJob(): Job {
    const v = this.input.version;
    this.dropTown();
    const out = this.full!;
    const plan = this.input.plans!.shape;
    const dressing = this.input.plans!.dressing;
    out.shape = plan;
    out.dressing = dressing;
    out.registries = registriesFor(plan);
    const { generators, parts } = out.registries;
    const steps: (() => void)[] = [];
    for (const s of plan.structures.values()) {
      steps.push(() => {
        const g = generators.build(s, plan, parts);
        const chunk = structureChunk(s);
        out.chunks.get(chunk)!.pool.put(`s:${s.id}`, s.hash, g.mesh, 0);
        out.structures.set(s.id, { hash: s.hash, chunk, anchors: g.anchors, cells: s.cells, edges: s.edges });
        out.triangles += trianglesOf(g.mesh);
      });
    }
    for (const layer of generators.layers()) {
      if (layer.layer === 'terrain') continue;
      for (const chunk of allChunks()) {
        steps.push(() => {
          const k = `${chunk.cx}:${chunk.cz}`;
          const g = layer.build(chunk, plan, parts);
          out.chunks.get(k)!.pool.put(`l:${layer.layer}:${k}`, NaN, g.mesh, 0);
          out.layers.set(`l:${layer.layer}:${k}`, { anchors: g.anchors });
          out.triangles += trianglesOf(g.mesh);
        });
      }
    }
    if (dressing) steps.push(...propSteps(out, plan, dressing, parts));
    return { what: 'town', version: v, steps, at: 0 };
  }

  /** Takes the structures, other layers and props out of the pools, leaving the ground (full to masses). */
  private dropTown(): void {
    const f = this.full;
    if (!f) return;
    for (const [id, s] of f.structures) f.chunks.get(s.chunk)?.pool.remove(`s:${id}`);
    for (const id of [...f.layers.keys()]) {
      if (id.startsWith('l:terrain:')) continue;
      for (const p of f.chunks.values()) p.pool.remove(id);
      f.layers.delete(id);
    }
    f.structures.clear();
    f.props.pool.clear();
    f.triangles = this.groundTris;
    this.townAt = -1;
  }

  private dropFull(): void {
    if (!this.full) return;
    for (const p of this.full.chunks.values()) this.kit.drop(p);
    this.kit.drop(this.full.props);
    this.full = null;
    this.groundAt = this.townAt = -1;
    this.groundTris = 0;
  }

  dispose(): void {
    this.job = null;
    this.dropFull();
    if (this.boxes) this.kit.drop(this.boxes.pool);
    if (this.lite) this.kit.drop(this.lite.pool);
    this.boxes = this.lite = null;
    this.shown = null;
  }
}

/** A plan with nothing built, for the ground of a region whose plans are not worked out yet. */
function bareplan(input: SeaRegion): ShapePlan {
  return {
    world: { version: 1, seed: input.terrain.seed, nextSeq: 1, blocks: new Map(), floors: new Map(), edges: new Map() },
    terrain: input.terrain,
  } as unknown as ShapePlan;
}
