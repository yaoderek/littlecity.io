// The Colossus's body as it is drawn (World 18): sculpted, not built. Owner: World.
//
// ./giant.bin is made by tools/colossus (figure.mjs shapes it, bake.mjs writes it; its README says how to change it).
// It is asked for once, unpacked part by part (a part a frame), and each part is one mesh that hangs from its joint
// (./bones.ts). Two of everything: near, and far (an eighth of the triangles) for when it is a shape in the mist.
// Until it is there, and if it never comes, the blocks inside it stand (../../../wonders/colossus.ts); once it is, they
// are lifted out of the world and not drawn (`Hollow`): they are only what stands there for the rest of the game.

import { columnKey, keyX, keyZ, type CellKey } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { noPostIn } from '@/life/water/water-ring.behaviour';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { PARTS, type Frames, type PartName } from './bones';
import url from './giant.bin?url';

/** One solid as packed: [part, name, hue, far, points, corners, its box's lowest and highest corners]. */
type Packed = [string, string, string, 0 | 1, number, number, number, number, number, number, number, number];

const INK = new MeshBuilder({ ink: 'colossus' });
/** What has a line of its own round it, else its stuff: two lengths of one arm are one skin, with no seam at the elbow. */
const inkOf = (name: string, hue: string): number => INK.inkOf(name === 'lids' || name === 'lower-lids' ? name : hue);

export interface Body {
  near: Map<PartName, MeshData>;
  far: Map<PartName, MeshData>;
}

/** Unpacks the file into `body`, a part a step (so a frame does one): what is seen from afar (1), or near (0). */
function* unpack(raw: Uint8Array, body: Body, far: 0 | 1): Generator<void, Body> {
  const size = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true);
  const list = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + size))) as Packed[];
  const starts: number[] = [];
  let end = 4 + size;
  for (const p of list) {
    starts.push(end);
    end += p[4] * 12 + p[5] * 2;
  }
  for (const part of PARTS) {
    const mine = list.map((p, i) => ({ p, at: starts[i]! })).filter(({ p }) => p[0] === part && p[3] === far);
    if (!mine.length) continue;
    const n = mine.reduce((a, { p }) => a + p[5], 0);
    const m: MeshData = {
      position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Uint8Array(n * 3), pattern: new Uint8Array(n).fill(airborne(PATTERN.none)),
      inkId: new Uint16Array(n), edge: new Float32Array(n).fill(EDGE_FAR), sway: new Float32Array(n),
    };
    let o = 0;
    for (const { p, at } of mine) {
      const [, name, hue, , points, corners] = p, nor = at + points * 6, col = at + points * 9, idx = at + points * 12;
      m.inkId.fill(inkOf(name, hue), o, o + corners);
      let top = 0;
      for (let i = 0; i < corners; i++, o++) {
        const v = top - (raw[idx + i]! | (raw[idx + corners + i]! << 8));
        if (v === top) top++;
        for (let d = 0; d < 3; d++) {
          const q = d * points + v, lo = p[6 + d] as number, hi = p[9 + d] as number;
          m.position[o * 3 + d] = lo + ((raw[at + q]! | (raw[at + points * 3 + q]! << 8)) / 4095) * (hi - lo);
          m.normal[o * 3 + d] = ((raw[nor + q]! << 24) >> 24) / 124;
          m.color[o * 3 + d] = raw[col + q]!;
        }
      }
    }
    (far ? body.far : body.near).set(part, m);
    yield;
  }
  return body;
}

let asked: Promise<Uint8Array | null> | null = null;
/** The file, asked for once a page. Null: it did not come. */
function fetched(): Promise<Uint8Array | null> {
  return (asked ??= (async () => {
    try {
      const r = await fetch(url);
      if (!r.ok || !r.body) return null;
      return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    } catch {
      return null;
    }
  })());
}
let whole: Body | null = null;
let steps: Generator<void, Body> | null = null;
/**
 * (Platform 35) Its near parts, 12 MB of them, are unpacked when it is first seen near, or asked for (every player held them
 * from the start, most of them never near it): the file, till then; and the work, while it goes on.
 */
let packed: Uint8Array | null = null, nearing: Generator<void, Body> | null = null;
/** One part more of them; true: they are all there. */
function nearer(): boolean {
  if (!packed) return whole !== null;
  if ((nearing ??= unpack(packed, whole!, 0)).next().done) packed = nearing = null;
  return packed === null;
}

/** Its body, once it is unpacked: asked every frame, it does one part of the work a frame. */
function bodyNow(): Body | null {
  if (whole) return whole;
  if (!asked) void fetched().then((raw) => {
    packed = raw;
    steps = raw ? unpack(raw, { near: new Map(), far: new Map() }, 1) : null;
  });
  const s = steps?.next();
  if (s?.done) {
    whole = s.value;
    steps = null;
  }
  return whole;
}

/** Its parts as shaped, once they are unpacked. */
export function nearBody(): ReadonlyMap<PartName, MeshData> | null {
  if (!whole) return null;
  while (!nearer());
  return whole.near;
}

export class Giant {
  private readonly near = new Map<PartName, InstanceHandle>();
  private readonly far = new Map<PartName, InstanceHandle>();
  private readonly m = new Array<number>(16).fill(0);
  private shows: 'near' | 'far' | null = null;

  /** `at`: its middle on the chart. */
  constructor(private readonly stage: LifeStage, private readonly at: Readonly<{ x: number; z: number }>) {}

  /** It is unpacked and can be drawn. */
  ready(): boolean {
    return bodyNow() !== null;
  }

  /** Draws it as its frames stand. `off`: the whole of it shaken aside. */
  draw(frames: Frames, near: boolean, off = 0): void {
    const body = bodyNow();
    if (!body) return;
    // (Its far shape stands for it till the near one is all there.)
    const close = near && nearer();
    const want = close ? 'near' : 'far', set = close ? this.near : this.far, from = close ? body.near : body.far;
    for (const [part, mesh] of from) {
      const f = frames[part], m = this.m;
      for (let i = 0; i < 16; i++) m[i] = f[i]!;
      m[12] = m[12]! + this.at.x + off;
      m[14] = m[14]! + this.at.z;
      const h = set.get(part);
      if (h) h.setMatrix(m);
      else set.set(part, this.stage.spawnMesh(mesh, m.slice()));
    }
    if (this.shows === want) return;
    this.shows = want;
    for (const h of this.near.values()) h.setVisible(close);
    for (const h of this.far.values()) h.setVisible(!close);
  }

  /** Not drawn, till it is drawn again. */
  hide(): void {
    if (this.shows === null) return;
    this.shows = null;
    for (const h of [...this.near.values(), ...this.far.values()]) h.setVisible(false);
  }

  release(): void {
    for (const h of [...this.near.values(), ...this.far.values()]) h.release();
    this.near.clear();
    this.far.clear();
    this.shows = null;
  }
}

/** The blocks inside it, lifted out of the baked world and not drawn. */
export class Hollow {
  private held: InstanceHandle[] = [];
  private of: ShapePlan | null = null;
  /** What stands there and is not drawn yet, so cannot be taken out yet. */
  private readonly left = new Set<StructureId>();
  private again = 0;

  constructor(private readonly stage: LifeStage, private readonly cells: readonly CellKey[]) {}

  /**
   * Asked every frame while it is drawn: takes out what stands there now (again after every new town, and each piece in the frame it
   * comes to be drawn). (Fighting 60) And all of it again every second: a chunk gone far off and come back is drawn anew, nothing lifted.
   */
  empty(shape: ShapePlan): void {
    const old = this.of === shape && ++this.again < 60 ? null : this.held;
    if (old) {
      this.of = shape;
      this.held = [];
      this.again = 0;
      this.left.clear();
      for (const c of this.cells) {
        noPostIn.add(columnKey(keyX(c), keyZ(c)));
        const id = shape.structureAt.get(c);
        if (id !== undefined) this.left.add(id);
      }
    }
    if (this.left.size) for (const id of this.left) {
      const h = this.stage.liftStructure(id);
      if (!h) continue;
      h.setVisible(false);
      this.held.push(h);
      this.left.delete(id);
    }
    if (old) for (const h of old) h.release();
  }

  release(): void {
    for (const h of this.held) h.release();
    this.held = [];
    this.of = null;
    this.left.clear();
    for (const c of this.cells) noPostIn.delete(columnKey(keyX(c), keyZ(c)));
  }
}
