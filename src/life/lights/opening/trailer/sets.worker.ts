// The Great Lighthouse for the opening film, built off the page's thread (Slice 07): by its own recipe, drawn by the town's own
// generators and packed small. The game's world is never touched: this worker has a map of its own. Owner: Slice.

import { allChunks, CELL_H } from '@/core/grid';
import type { Terrain, World } from '@/core/world';
import { allGenerators, allParts } from '@/gen/discover';
import { PATTERN, transformMesh, type MeshData } from '@/gen/mesh';
import { translation } from '@/core/mat4';
import { PHAROS, pharosMesh } from '@/parts/lights/great/pharos';
import { resolveShape } from '@/resolve/index';
import { emptyWorld } from '@/world/world';
import type { Wonder } from '@/world/big/wonders';
import { type Packed, Packing } from '../../films/ink/pack';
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

/** The tower: where it stands in the film, how large, how it is turned. */
export const TOWER: { at: [number, number, number]; size: number; turn: number } = { at: [-330, -14, -1500], size: 13.5, turn: 0.42 };
/** Where the film's eye ever stands while the tower is seen, with room to spare (./way.ts): what turns away from all of it is not kept. */
const EYES = { lo: [-15, 0, -30], hi: [85, 95, 75] } as const;
/** How far (the tower's own columns) its lit windows stand off the walls. */
const OFF = 0.14;
/** The sea's own sheet and its foam: the film has a sea of its own. */
const SEA = new Set([11, 24, 40]);
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);

function draw(w: Wonder, to: (m: MeshData) => void): void {
  const terrain: Terrain = { seed: 1, height: w.height, material: w.material };
  const world: World = { ...emptyWorld(1, 2), blocks: new Map(w.blocks), floors: new Map(w.floors), edges: new Map(w.edges) } as World;
  const shape = resolveShape(world, terrain), gen = allGenerators(), parts = allParts();
  for (const s of shape.structures.values()) to(gen.build(s, shape, parts).mesh);
  for (const l of gen.layers()) for (const c of allChunks()) to(l.build(c, shape, parts).mesh);
}
/** `high`: how many pixels high the film is drawn. */
function great(high: number): void {
  const w = makeGreatLighthouse(), half = w.across / 2, foot = PLATEAU * CELL_H;
  const tower = transformMesh(pharosMesh('lit'), translation(half, foot, half));
  // (Packed a drawing at a time: all of them at once were a quarter of a gigabyte, at the start of the page.)
  const c = Math.cos(TOWER.turn), s = Math.sin(TOWER.turn), eyes: number[][] = [];
  for (const x of [EYES.lo[0], EYES.hi[0]]) for (const y of [EYES.lo[1], EYES.hi[1]]) for (const z of [EYES.lo[2], EYES.hi[2]]) {
    const dx = (x - TOWER.at[0]) / TOWER.size, dy = (y - TOWER.at[1]) / TOWER.size, dz = (z - TOWER.at[2]) / TOWER.size;
    eyes.push([dx * c - dz * s + half, dy, dx * s + dz * c + half]);
  }
  // (Nor what lies under the sea, nor what covers less than a seventh of a pixel: most of its grass, from so far off.)
  const pixel = (high / (2 * -TOWER.at[2] * Math.tan(0.44))) * TOWER.size, least = (2 * 0.14) / pixel ** 2, wet = -TOWER.at[1] / TOWER.size - 0.6;
  const packing = new Packing([-1, -2, -1], [w.across + 2, foot + PHAROS.top + 4, w.across + 2], SEA, (p, i) => {
    const j = i * 3, x = p[j]!, y = p[j + 1]!, z = p[j + 2]!, ax = p[j + 3]! - x, ay = p[j + 4]! - y, az = p[j + 5]! - z, bx = p[j + 6]! - x, by = p[j + 7]! - y, bz = p[j + 8]! - z;
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (Math.max(y, y + ay, y + by) < wet || Math.hypot(nx, ny, nz) < least) return false;
    return eyes.some((e) => (e[0]! - x) * nx + (e[1]! - y) * ny + (e[2]! - z) * nz > 0);
  });
  onOwnMap(w.across, () => draw(w, (m) => packing.add(m)));
  // (Its lit windows stand off its walls: at this distance the two lay in one plane and broke through each other.)
  for (let i = 0; i < tower.pattern.length; i++) if ((tower.pattern[i]! & 63) === PATTERN.glow && tower.position[i * 3 + 1]! < foot + PHAROS.lamp - 7) for (let d = 0; d < 3; d++) tower.position[i * 3 + d]! += tower.normal[i * 3 + d]! * OFF;
  packing.add(tower);
  const packed = packing.end();
  const at = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -half, 0, -half, 1];
  send({ name: 'great', parts: [{ packed, at }], light: [0, foot + PHAROS.lamp, 0], outline: outlineOf(pharosMesh('dead')) });
}
/** Every triangle of it laid flat against the sky. */
function outlineOf(m: MeshData): SetOut['outline'] {
  const h = 420, tall = PHAROS.top, w = Math.ceil((h * 30) / tall), on = new Uint8Array(w * h), k = h / tall, c = Math.cos(TOWER.turn), s = Math.sin(TOWER.turn), at = (i: number): [number, number] => [w / 2 + (m.position[i * 3]! * c + m.position[i * 3 + 2]! * s) * k, h - m.position[i * 3 + 1]! * k];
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

self.addEventListener('message', (e: MessageEvent<number>) => great(e.data));
