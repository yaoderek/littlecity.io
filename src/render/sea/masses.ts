// Cheap drawings of a region far off on the sea (design section 9.5): its ground and its buildings as
// plain masses, and, past five regions, a pencilled outline of the island on the horizon. Pure: no
// Three.js, so it is tested in Node.
//
//   masses    the ground column by column (tops in the ground's own colours, banks in earth and
//             rock) and every building as a box per cell in its own colour, its top in a roof's
//             colour; a tree a little ball of leaves. A few thousand triangles where the full drawing
//             of a grown town is several hundred thousand.
//   outline   the ground alone, in a pale pencil wash: what the eye makes of an island on the horizon.
//
// Each region is one ink namespace (`ink`), so the pen draws round its shapes and not into its
// neighbour's.

import { CELL_H, columnIndex, keyX, keyY, keyZ, SEA_Y, SIZE_X, SIZE_Z } from '@/core/grid';
import { translation } from '@/core/mat4';
import { MAT, type Terrain } from '@/core/world';
import { EDGE_FAR, MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE, RAMPS, rampColor } from '@/style/palette';
import { terraceGrass } from '@/style/terrain';

/** The banks of a mass end this far under the water, as the terrain's do. */
const UNDER = 0.12;
/** A building mass stands this far inside its cell (the walls' 0.07). */
const INSET = 0.07;

const hAt = (t: Terrain, x: number, z: number): number => (x < 0 || z < 0 || x >= SIZE_X || z >= SIZE_Z ? 0 : t.height[columnIndex(x, z)]!);

/** Mixes two '#rrggbb' colours. */
export function mixHex(a: string, b: string, t: number): [number, number, number] {
  const p = (h: string): number[] => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return [0, 1, 2].map((i) => Math.round(x[i]! + (y[i]! - x[i]!) * t)) as [number, number, number];
}

/** The ground of a region as square columns: tops, and banks down to just under the water. */
function ground(b: MeshBuilder, t: Terrain, pencil: boolean): void {
  const wash = mixHex(PALETTE.paper, PALETTE.ink, 0.16);
  const side = mixHex(PALETTE.paper, PALETTE.ink, 0.26);
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const h = hAt(t, x, z);
      if (h < 1) continue;
      const mat = t.material[columnIndex(x, z)]!;
      const y1 = h * CELL_H;
      if (pencil) b.setColor(wash).setPattern(PATTERN.none);
      else if (mat === MAT.sand) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
      else if (mat === MAT.rock) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
      else b.setColor(terraceGrass(h)).setPattern(PATTERN.grass);
      b.setInk('top').setEdge(EDGE_FAR);
      b.quad([x, y1, z + 1], [x + 1, y1, z + 1], [x + 1, y1, z], [x, y1, z]);
      // Banks: wherever the neighbour is lower, down to its top (or under the water).
      const sides: [number, number, 'n' | 's' | 'e' | 'w'][] = [[0, -1, 'n'], [0, 1, 's'], [1, 0, 'e'], [-1, 0, 'w']];
      for (const [dx, dz, face] of sides) {
        const h2 = hAt(t, x + dx, z + dz);
        if (h2 >= h) continue;
        const y0 = h2 < 1 ? SEA_Y - UNDER : h2 * CELL_H;
        if (pencil) b.setColor(side).setPattern(PATTERN.none);
        else if (h - h2 >= 2 || mat === MAT.rock) b.setColor(PALETTE.rock).setPattern(PATTERN.rock);
        else if (mat === MAT.sand && h2 < 1) b.setColor(PALETTE.sand).setPattern(PATTERN.sand);
        else b.setColor(PALETTE.dirt).setPattern(PATTERN.earth);
        b.box([x, y0, z], [x + 1, y1, z + 1], { only: [face] });
      }
    }
  }
}

/** Plain masses of a plan's buildings: a box per cell, faces between cells of one building left out. */
function buildings(b: MeshBuilder, plan: ShapePlan): void {
  const roofs = RAMPS.roof;
  for (const s of plan.structures.values()) {
    if (s.cells.length === 0) continue;
    const kind = s.kind;
    if (kind === 'path' || kind === 'plaza' || kind === 'garden' || kind === 'field') {
      // A floor: a flat of its colour, a hair over the ground it lies on.
      const color = kind === 'field' ? PALETTE.dirt : rampColor(kind, 0);
      b.setColor(color).setPattern(PATTERN.none).setInk(`f${s.id}`);
      for (const c of s.cells) {
        const x = keyX(c), y = keyY(c) * CELL_H + 0.02, z = keyZ(c);
        b.quad([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y, z], [x, y, z]);
      }
      continue;
    }
    if (kind === 'fence' || kind === 'wall') continue;
    if (kind === 'tree') {
      b.setColor(PALETTE.leaf).setPattern(PATTERN.leaves).setInk(`t${s.id}`);
      for (const c of s.cells) {
        const x = keyX(c) + 0.5, y = keyY(c) * CELL_H, z = keyZ(c) + 0.5;
        b.at(translation(x, y, z), () => b.lathe([[0, 0.15], [0.32, 0.45], [0.26, 0.85], [0, 1.05]], { segments: 6, smooth: true }));
      }
      continue;
    }
    const cells = new Set(s.cells);
    const wall = rampColor(kind, s.color);
    const roof = roofs[Math.abs(s.seed) % roofs.length]!;
    const ink = `b${s.id}`;
    for (const c of s.cells) {
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      const has = (dx: number, dy: number, dz: number): boolean => cells.has(c + dx + dz * 64 + dy * 4096);
      const skip: ('top' | 'bottom' | 'n' | 's' | 'e' | 'w')[] = ['bottom'];
      const x0 = has(-1, 0, 0) ? x : x + INSET, x1 = has(1, 0, 0) ? x + 1 : x + 1 - INSET;
      const z0 = has(0, 0, -1) ? z : z + INSET, z1 = has(0, 0, 1) ? z + 1 : z + 1 - INSET;
      if (has(-1, 0, 0)) skip.push('w');
      if (has(1, 0, 0)) skip.push('e');
      if (has(0, 0, -1)) skip.push('n');
      if (has(0, 0, 1)) skip.push('s');
      const top = !has(0, 1, 0);
      if (!top) skip.push('top');
      b.setColor(wall).setPattern(kind === 'house' ? PATTERN.plaster : PATTERN.stone).setInk(ink);
      b.box([x0, y * CELL_H, z0], [x1, (y + 1) * CELL_H, z1], { skip: top ? [...skip, 'top'] : skip });
      if (top) {
        b.setColor(kind === 'house' ? roof : wall).setPattern(kind === 'house' ? PATTERN.shingles : PATTERN.none).setInk(`${ink}r`);
        b.box([x0, (y + 1) * CELL_H - 0.001, z0], [x1, (y + 1) * CELL_H + 0.001, z1], { only: ['top'] });
      }
    }
  }
}

/**
 * A region drawn cheaply: its ground as square columns and (with `plan`) its buildings as masses; or,
 * with `pencil`, the ground alone in a pale wash; or, `buildingsOnly`, the masses alone (to stand on the
 * terrain layer's own ground). In the region's own space (its corner at 0).
 */
export function massesMesh(terrain: Terrain, plan: ShapePlan | null, ink: string, pencil = false, buildingsOnly = false): MeshData {
  const b = new MeshBuilder({ ink });
  if (!buildingsOnly) ground(b, terrain, pencil);
  if (plan && !pencil) buildings(b, plan);
  return b.build();
}

/** Triangles in a mesh. */
export const trianglesOf = (m: MeshData): number => m.position.length / 9;
