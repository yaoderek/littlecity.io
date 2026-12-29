// The Great Lighthouse for the opening film, built once by its own recipe and drawn by the town's own generators, and written down small as
// ./tower.bin (tools/film/bake-tower.mjs, which is all that runs this: the page only reads the file, ./tower.ts). Bake it again when the
// Great Lighthouse (../../wonders/great-lighthouse.ts, src/parts/lights/great/pharos.ts) or anything here changes. Owner: Slice.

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
import { type Tower, TOWER, write } from './tower';

/** Where the film's eye ever stands while the tower is seen, with room to spare (./way.ts): what turns away from all of it is not kept. */
const EYES = { lo: [-15, 0, -30], hi: [85, 95, 75] } as const;
/** How far (the tower's own columns) its lit windows stand off the walls. */
const OFF = 0.14;
/** The sea's own sheet and its foam: the film has a sea of its own. */
const SEA = new Set([11, 24, 40]);

function draw(w: Wonder, to: (m: MeshData) => void): void {
  const terrain: Terrain = { seed: 1, height: w.height, material: w.material };
  const world: World = { ...emptyWorld(1, 2), blocks: new Map(w.blocks), floors: new Map(w.floors), edges: new Map(w.edges) } as World;
  const shape = resolveShape(world, terrain), gen = allGenerators(), parts = allParts();
  for (const s of shape.structures.values()) to(gen.build(s, shape, parts).mesh);
  for (const l of gen.layers()) for (const c of allChunks()) to(l.build(c, shape, parts).mesh);
}
/** How many pixels high the film is at its largest. */
const HIGH = 1440;
/** Corners are laid on a grid this fine (pixels of the film), and what that folds up is not kept. */
const GRID = 0.5;
/** The tower, as the file holds it. */
export function bake(): { bytes: Uint8Array; corners: number; was: number } {
  const high = HIGH;
  // (The film shows the island alone, not the last ring round it.)
  const w = makeGreatLighthouse(false), half = w.across / 2, foot = PLATEAU * CELL_H;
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
  const whole = packing.end(), packed = folded(whole, GRID / pixel);
  return { bytes: write({ packed, at: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -half, 0, -half, 1], outline: outlineOf(pharosMesh('dead')) }), corners: packed.corners, was: whole.corners };
}
/** The same drawing with its corners laid on a grid of `cell`: what comes to nothing there, and what then lies twice, is let go. */
function folded(p: Packed, cell: number): Packed {
  const from = new Uint8Array(p.bytes), u16 = new Uint16Array(p.bytes), step = p.size.map((s) => Math.max(1, (cell / s) * 65535)), out = new Uint8Array(from.length), seen = new Set<string>();
  for (let i = 0; i < p.corners; i++) for (let d = 0; d < 3; d++) u16[i * 8 + d] = Math.min(65535, Math.round(Math.round(u16[i * 8 + d]! / step[d]!) * step[d]!));
  let o = 0;
  for (let i = 0; i < p.corners; i += 3) {
    const at = [0, 1, 2].map((c) => [0, 1, 2].map((d) => u16[(i + c) * 8 + d]!)), [a, b, e] = at as [number[], number[], number[]];
    const u = b.map((v, d) => (v - a[d]!) * p.size[d]!), v = e.map((q, d) => (q - a[d]!) * p.size[d]!);
    if (Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) < 1e-3) continue;
    const key = `${at.map(String).sort().join()}|${from[i * 16 + 8]},${from[i * 16 + 9]},${from[i * 16 + 10]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.set(from.subarray(i * 16, (i + 3) * 16), o);
    o += 48;
  }
  return { ...p, bytes: out.slice(0, o).buffer, corners: o / 16 };
}
/** Every triangle of it laid flat against the sky. */
function outlineOf(m: MeshData): Tower['outline'] {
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
