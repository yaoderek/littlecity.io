// Her roads, lit up (Home 39): with a House or a road in hand, or the pointer on a building that sells, the roads that serve it
// glow softly on the ground and each house they bring shows a small light over its roof. What is lit: ./shown.ts (the interface's);
// here it is only drawn, coming up and going out softly. Nothing of it stands while nothing is lit. Owner: Home.

import { CELL_H, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { capFor, facingCamera, MeshPool, rough, zoomScale } from '../../view';
import { lightRoads, roadsLit, squaresOf, type RoadsShown } from './shown';

/** Seconds to come up and to go out; the glow's strength on the road and round a house's light. */
const UP = 0.22, OUT = 0.35, NEW = 0.5, ROAD = 1.9, HALO = 1.3;
/** (Look 09) By night they are lights among lights: this much of the day's strength, or road and houses burn white. */
const BY_NIGHT = { road: 0.4, halo: 0.4 } as const;
/** How far the light runs out past the road's own squares (columns), and how high it lies over them. */
const SPILL = 0.75, LIFT = 0.05;
/** The renderer's warm light by day and night (render/shaders/surface.ts: a beam with param c below -1.5). */
const LAMP = -2;

/**
 * The light on these squares of road as one sheet: even over the road, gone to nothing just past its sides. Each square is a middle
 * and four corners with a skirt where no road goes on; the light at a point is what its `edge` says (0 full, 1 none).
 */
export function roadLightMesh(cells: readonly CellKey[]): MeshData {
  const b = new MeshBuilder({ ink: 'road-light' }), has = new Set(cells);
  b.setPattern(PATTERN.beam).setInk('road-light').setColor('#ffffff');
  const on = (x: number, y: number, z: number): boolean => has.has(key(x, y, z)) || (y > 0 && has.has(key(x, y - 1, z))) || has.has(key(x, y + 1, z));
  const IN = 0.32;
  for (const c of cells) {
    const x = keyX(c), z = keyZ(c), level = keyY(c), y = level * CELL_H + LIFT;
    // Three by three pieces, the outer ones reaching past the square where the road ends.
    const w = on(x - 1, level, z), e = on(x + 1, level, z), n = on(x, level, z - 1), s = on(x, level, z + 1);
    const xs = [w ? x : x - SPILL, x + 0.28, x + 0.72, e ? x + 1 : x + 1 + SPILL], zs = [n ? z : z - SPILL, z + 0.28, z + 0.72, s ? z + 1 : z + 1 + SPILL];
    // (Going straight on along x or z, one piece does along it.)
    const alongX = w && e && !(n || s), alongZ = n && s && !(w || e);
    const dimX = [w ? IN : 1, IN, IN, e ? IN : 1], dimZ = [n ? IN : 1, IN, IN, s ? IN : 1];
    for (let j = 0; j < (alongZ ? 1 : 3); j++)
      for (let i = 0; i < (alongX ? 1 : 3); i++) {
        const i1 = alongX ? 3 : i + 1, j1 = alongZ ? 3 : j + 1, at = (p: number, q: number): [number, number, number] => [xs[p]!, y, zs[q]!];
        const dim = (p: number, q: number): number => {
          // (An inner corner of a bend: no road across the corner, so it dims there a little.)
          const far = Math.max(dimX[p]!, dimZ[q]!);
          const cx = p === 0 ? -1 : p === 3 ? 1 : 0, cz = q === 0 ? -1 : q === 3 ? 1 : 0;
          return cx && cz && far < 1 && !on(x + cx, level, z + cz) ? 0.7 : far;
        };
        b.quad(at(i, j), at(i, j1), at(i1, j1), at(i1, j), { edge: [dim(i, j), dim(i, j1), dim(i1, j1), dim(i1, j)] });
      }
  }
  return b.build();
}

let halo: MeshData | null = null, bulb: MeshData | null = null;
/** The soft round light, turned to the eye: radius 1. */
function haloMesh(): MeshData {
  if (halo) return halo;
  const b = new MeshBuilder({ ink: 'house-light-halo' }), N = 20;
  b.setPattern(PATTERN.beam).setInk('halo').setColor('#ffffff');
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = ((i + 1) / N) * Math.PI * 2;
    b.tri([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [Math.cos(c), Math.sin(c), 0], { edge: [0.24, 1, 1] });
  }
  return (halo = b.build());
}
/** The small light itself, turned to the eye too: a round of the town's lamp light with its pen line, no more. Radius 1. */
function bulbMesh(): MeshData {
  if (bulb) return bulb;
  const b = new MeshBuilder({ ink: 'house-light' }), N = 20;
  b.setPattern(PATTERN.glow).setInk('bulb').setColor('#ffdf86');
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, c = ((i + 1) / N) * Math.PI * 2;
    b.tri([0, 0, 0], [Math.cos(a), Math.sin(a), 0], [Math.cos(c), Math.sin(c), 0]);
  }
  return (bulb = b.build());
}

interface Light {
  x: number;
  y: number;
  z: number;
  /** How far it has come up. */
  k: number;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  of: RoadsShown | null;
  /** The sheet of light now, and one going out. */
  sheet: { mesh: InstanceHandle; cells: readonly CellKey[]; k: number; lights: Map<number, Light>; going: boolean }[];
  pool: MeshPool;
}
const M = new Array<number>(16).fill(0);

/** Over the roof of a house of hers: the middle of its highest squares. */
function overRoof(shape: ShapePlan, id: number): Light | null {
  const st = shape.structures.get(id);
  if (!st) return null;
  let top = -1, x = 0, z = 0, n = 0;
  for (const c of st.cells) {
    const y = keyY(c);
    if (y > top) [top, x, z, n] = [y, 0, 0, 0];
    if (y === top) [x, z, n] = [x + keyX(c) + 0.5, z + keyZ(c) + 0.5, n + 1];
  }
  return { x: x / n, y: (top + 1) * CELL_H + 0.95, z: z / n, k: 0 };
}

export default defineSystem<State>({
  id: 'lights.roads',
  order: 41,
  create: (ctx) => ({ stage: ctx.stage, shape: null, of: null, sheet: [], pool: new MeshPool(ctx.stage) }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals, ctx) {
    const lit = roadsLit(ctx.stage);
    if (lit !== st.of && st.shape) {
      const was = st.of;
      st.of = lit;
      const cells = squaresOf(lit.served), old = st.sheet.find((s) => !s.going), goesOn = !!old && !!was?.served.length;
      const lights = new Map<number, Light>();
      for (const s of lit.served)
        for (const id of s.houses) {
          const l = lights.has(id) ? null : (old?.lights.get(id) ?? overRoof(st.shape, id));
          if (l) lights.set(id, l);
        }
      // (The same road, a house more: only its light comes up.)
      if (goesOn && cells.length === old.cells.length && cells.every((c, i) => c === old.cells[i])) old.lights = lights;
      else {
        for (const s of st.sheet) s.going = true;
        if (cells.length) {
          const mesh = ctx.stage.spawnMesh(roadLightMesh(cells), place(0, 0, 0, 0, 1, 1, 1, M));
          // (The same roads a square longer: no dip between the two.)
          st.sheet.push({ mesh, cells, k: goesOn ? old.k : 0, lights, going: false });
          if (goesOn) old.k = 0;
        }
      }
    }
    if (!st.sheet.length && !st.pool.live) return;
    st.pool.begin();
    const day = Math.max(0, Math.min(1, signals.time.light)), road = ROAD * (BY_NIGHT.road + (1 - BY_NIGHT.road) * day), ring = HALO * (BY_NIGHT.halo + (1 - BY_NIGHT.halo) * day);
    const cap = capFor(60, 30, 16), r = zoomScale(0.085, 0.19);
    for (const s of [...st.sheet]) {
      s.k = s.going ? s.k - dt / OUT : Math.min(1, s.k + dt / UP);
      if (s.k <= 0 && s.going) {
        s.mesh.release();
        st.sheet.splice(st.sheet.indexOf(s), 1);
        continue;
      }
      const k = Math.max(0, s.k * s.k * (3 - 2 * s.k));
      s.mesh.setParams(road * k, 0, LAMP, 0);
      let n = 0;
      for (const l of s.lights.values()) {
        if (n++ >= cap) break;
        l.k = Math.min(1, l.k + dt / NEW);
        // (One just joined comes up a little past its size and settles.)
        const own = l.k >= 1 ? 1 : l.k * (1 + 0.9 * Math.sin(l.k * Math.PI)), q = k * own, y = l.y + (1 - k) * -0.18;
        st.pool.draw('bulb', bulbMesh, facingCamera(l.x, y, l.z, r * q, M)).setParams(1);
        if (!rough()) st.pool.draw('halo', haloMesh, facingCamera(l.x, y, l.z, r * 5.5 * q, M)).setParams(ring * k, 0, LAMP, 0);
      }
    }
    st.pool.end();
  },
  dispose(st) {
    for (const s of st.sheet) s.mesh.release();
    st.pool.release();
    lightRoads(st.stage, null);
  },
});
