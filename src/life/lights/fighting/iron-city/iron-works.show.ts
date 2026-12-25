// (World 13b) The Iron City's ironworks as they are seen: its works' chimney stacks, its wharves' cranes and the Iron
// Spire's clock (./iron-works.meshes.ts), stood where the city's plan says (../../wonders/iron-city.plan.ts).
//
//   near only    drawn while she is within NEAR columns of the city's middle and the mist is off the piece's own
//                column (far off, or under the mist, the city is its cheap silhouette: nothing crisp is drawn over
//                it); taken down again beyond FAR.
//   the gate     the sea gate's bridge between the gate towers; its portcullis hangs to the water while the boom holds
//                (the siege's rules, ./iron-city.rules.ts) and is gone with the boom when the gate towers' guns fall.
//   what breaks  each stands on a block of the city (a stack on its works' shed, a crane on its plinth, a clock on the
//                spire's stone behind it): when that block goes, it falls (Fighting 39, src/life/mischief/drops.ts): a
//                stack leans over and breaks into its bricks, a crane goes over the wharf into the water, and lies there
//                for as long as the ruin does.
//
// Nothing is saved, nothing said. The stacks' smoke is the siege's show's (./iron-city.show.ts).

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import type { World } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { place } from '@/life/motion/pose';
import { ruinStage } from '@/world/damage';
import { chimneys, CLOCK, cranes, MX, MZ, SEA_GATE } from '../../wonders/iron-city.plan';
import { empireOf } from '../../empire';
import { seaOf } from '../../sea/show';
import { lookingFrom } from '../sight';
import siege from './iron-city.rules';
import { clockMesh, craneMesh, gateBridgeMesh, gateGrilleMesh, stackMesh } from './iron-works.meshes';

/** Columns from the city's middle within which the ironworks are drawn, and beyond which they are taken down. */
const NEAR = 170, FAR = 190;
/** Seconds between looks at what stands. */
const LOOK = 0.5;
/** A crane's tower (world units). */
const CRANE_TALL = 8.4;
/** The sea gate's bridge: its girders this far either side of its middle line (columns). */
const GATE_HALF = 1.1;

interface Piece {
  mesh: () => MeshData;
  /** Its foot (own-map columns, world height) and yaw. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** The block it stands on (own-map cell), and any others it is built into: all must stand. */
  on: readonly [number, number, number];
  also?: readonly (readonly [number, number, number])[];
  /** Drawn only while the boom holds (the sea gate's portcullis: it is blown with the boom). */
  boom?: boolean;
  /** How it breaks as it strikes (drops.ts). */
  lengths: number;
  halves?: boolean;
  stood: Stood | null;
}

interface State {
  stage: LifeStage;
  world: World | null;
  pieces: Piece[];
  look: number;
  m: Mat4;
}

/** Every piece of the ironworks, on the city's own map. */
export function ironWorks(): Omit<Piece, 'stood'>[] {
  const out: Omit<Piece, 'stood'>[] = [];
  for (const c of chimneys()) {
    const h = (c.top - c.foot) * CELL_H;
    out.push({ mesh: () => stackMesh(h), x: c.x + 0.5, y: c.foot * CELL_H, z: c.z + 0.5, yaw: 0, on: [c.x, c.foot - 1, c.z], lengths: 1.1, halves: true });
  }
  for (const c of cranes()) {
    // Its jib out over the lagoon: +Z turned to its bearing.
    out.push({ mesh: () => craneMesh(CRANE_TALL), x: c.x + 0.5, y: c.foot * CELL_H, z: c.z + 0.5, yaw: Math.PI / 2 - (c.bearing * Math.PI) / 180, on: [c.x, c.foot - 1, c.z], lengths: 2.1 });
  }
  const y = CLOCK.level * CELL_H, off = CLOCK.half + 0.5, level = Math.floor(CLOCK.level);
  for (const [dx, dz, yaw] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]] as const) {
    out.push({ mesh: () => clockMesh(CLOCK.r), x: MX + 0.5 + dx * off, y, z: MZ + 0.5 + dz * off, yaw, on: [MX + dx * CLOCK.half, level, MZ + dz * CLOCK.half], lengths: 0 });
  }
  // The sea gate: its bridge between the gate towers, and the portcullis hung from it down to the water while the boom holds.
  const gy = SEA_GATE.level * CELL_H, [gn, gs] = SEA_GATE.on;
  out.push({ mesh: () => gateBridgeMesh(SEA_GATE.span, GATE_HALF), x: SEA_GATE.x, y: gy, z: SEA_GATE.z, yaw: 0, on: gn, also: [gs], lengths: 0.9, halves: true });
  out.push({ mesh: () => gateGrilleMesh(SEA_GATE.span, gy - 0.15 - SEA_Y), x: SEA_GATE.x, y: gy - 0.15, z: SEA_GATE.z, yaw: 0, on: gn, also: [gs], boom: true, lengths: 0 });
  return out;
}

export default defineSystem<State>({
  id: 'lights.fighting.iron-works',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, world: null, pieces: ironWorks().map((p) => ({ ...p, stood: null })), look: 0, m: new Array<number>(16).fill(0) }),
  update(st, dt) {
    st.look -= dt;
    if (st.look > 0) return;
    st.look = LOOK;
    const e = empireOf(st.stage);
    const city = e ? (contentOf(e, siege)?.city ?? null) : null;
    const from = lookingFrom(st.stage);
    const d = city && from ? Math.hypot(from.x - city.x, from.z - city.z) : Infinity;
    const w = st.world;
    const api = e ? contentOf(e, siege) : null;
    const sound = (c: readonly [number, number, number]): boolean => {
      const block = city && w ? w.blocks.get(key(city.x0 + c[0], c[1], city.z0 + c[2])) : undefined;
      return !!block && ruinStage(block.ruin) < 2;
    };
    const sea = seaOf(st.stage);
    const seen = (x: number, z: number): boolean => sea?.seen?.(x, z) !== false;
    for (const p of st.pieces) {
      const near = !!city && d <= (p.stood ? FAR : NEAR) && seen(city.x0 + p.x, city.z0 + p.z) && (!p.boom || !!api?.boomHolds());
      if (!near) {
        p.stood?.release();
        p.stood = null;
        continue;
      }
      const on = [p.on, ...(p.also ?? [])];
      p.stood ??= dropsOf(st.stage).stand({ mesh: p.mesh, at: place(city.x0 + p.x, p.y, city.z0 + p.z, p.yaw, 1, 1, 1, st.m), on: on.map((c) => key(city.x0 + c[0], c[1], city.z0 + c[2])), lengths: p.lengths, halves: p.halves });
      p.stood.look(on.every(sound));
    }
  },
  sync(st, next) {
    st.world = next.shape.world;
    // (What fell with its block falls with it, not half a second after.)
    st.look = 0;
  },
  dispose(st) {
    for (const p of st.pieces) p.stood?.release();
  },
});
