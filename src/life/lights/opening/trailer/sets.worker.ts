// The Great Lighthouse for the opening film, built off the page's thread (Slice 07): by its own recipe, drawn by the town's own
// generators and packed small. The game's world is never touched: this worker has a map of its own. Owner: Slice.

import { allChunks, CELL_H } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { allGenerators, allParts } from '@/gen/discover';
import { transformMesh, type MeshData } from '@/gen/mesh';
import { translation } from '@/core/mat4';
import { PHAROS, pharosMesh } from '@/parts/lights/great/pharos';
import { resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import type { Wonder } from '@/world/big/wonders';
import { pack, type Packed } from '../../films/ink/pack';
import { makeGreatLighthouse, PLATEAU } from '../../wonders/great-lighthouse';
import { onOwnMap } from '../../wonders/kit';

export interface SetOut {
  name: string;
  parts: { packed: Packed; at: number[] }[];
  /** Its light, about its middle. */
  light: [number, number, number];
  /** The tower's own outline as the film's eye sees it, for the morning: `w` across and `h` high, a byte each (1: tower); `across`: its breadth for its height. */
  outline: { w: number; h: number; across: number; on: Uint8Array };
}

/** How it is turned in the film (./world.ts TOWER). */
export const TURN = 0.42;
/** The sea's own sheet and its foam: the film has a sea of its own. */
const SEA = new Set([11, 24, 40]);
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);

function draw(w: Wonder): MeshData[] {
  const terrain: Terrain = { seed: 1, height: w.height, material: w.material };
  const world: World = { ...emptyWorld(1, 2), blocks: new Map(w.blocks), floors: new Map(w.floors), edges: new Map(w.edges) } as World;
  const shape = resolveShape(world, terrain), gen = allGenerators(), parts = allParts(), out: MeshData[] = [];
  for (const s of shape.structures.values()) out.push(gen.build(s, shape, parts).mesh);
  for (const l of gen.layers()) for (const c of allChunks()) out.push(l.build(c, shape, parts).mesh);
  return out;
}
function great(): void {
  const w = makeGreatLighthouse(), half = w.across / 2, foot = PLATEAU * CELL_H;
  const tower = transformMesh(pharosMesh('lit'), translation(half, foot, half));
  const packed = pack([...onOwnMap(w.across, () => draw(w)), tower], SEA);
  const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -half, 0, -half, 1];
  send({ name: 'great', parts: [{ packed, at }], light: [0, foot + PHAROS.lamp, 0], outline: outlineOf(pharosMesh('dead')) });
}
/** Every triangle of it laid flat against the sky. */
function outlineOf(m: MeshData): SetOut['outline'] {
  const h = 420, tall = PHAROS.top, w = Math.ceil((h * 30) / tall), on = new Uint8Array(w * h), k = h / tall, c = Math.cos(TURN), s = Math.sin(TURN), at = (i: number): [number, number] => [w / 2 + (m.position[i * 3]! * c + m.position[i * 3 + 2]! * s) * k, h - m.position[i * 3 + 1]! * k];
  const n = m.position.length / 3;
  for (let i = 0; i < n; i += 3) {
    const a = at(i), b = at(i + 1), d = at(i + 2), area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))); y <= Math.min(h - 1, Math.max(a[1], b[1], d[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))); x <= Math.min(w - 1, Math.max(a[0], b[0], d[0])); x++) {
      const u = ((x - a[0]) * (d[1] - a[1]) - (y - a[1]) * (d[0] - a[0])) / area, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
      if (u >= -0.02 && v >= -0.02 && u + v <= 1.02) on[y * w + x] = 1;
    }
  }
  return { w, h, across: w / h, on };
}
const send = (o: SetOut): void => post(o, o.parts.map((p) => p.packed.bytes));

self.addEventListener('message', great);
