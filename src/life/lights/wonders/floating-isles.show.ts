// The Floating Isles' falls and rope bridges, as they are seen (World 04). Owner: World.
//
// The isles are built of blocks (./floating-isles.ts); what the game has no blocks for is drawn here. From the
// edge of every isle's green its brook pours over and falls all the way to the sea: a sheet of water-blue
// curling out over the lip and dropping straight, paler streaks sliding down it, a ring of foam where it meets
// the sea. Between the isles rope bridges sag from edge to edge: planks on a curve, a rope rail either side.
// Nothing here is touched or tapped. A fall shows while the brook's last square and the rock under it stand, a
// bridge while the rock at both its ends stands: knock the edge away and the water stops (World 04 order).

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { World } from '@/core/world';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { place } from '@/life/motion/pose';
import { PALETTE } from '@/style/palette';
import { slotBox, slotOf } from '@/world/big/chart';
import { ruinStage } from '@/world/damage';
import { islesBridges, islesFalls, SPANS, type Fall, type RopeBridge } from './floating-isles';
import { isleMoved } from './isles-moved';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** The falling water, its streaks, the rope. */
const WATER = '#8cc6f0', STREAK = '#e6f4fd', ROPE = '#a5835c';
/** Streaks a fall, how fast they slide (world units a second), how long each is. */
const STREAKS = 9, SPEED = 9, STREAK_LONG = 2.4;

/** A fall in the world: the lip's middle (world units), where the sheet drops, which way it faces. */
interface Drop {
  cells: number[];
  x: number;
  z: number;
  top: number;
  yaw: number;
  sheet: InstanceHandle | null;
  streaks: InstanceHandle[];
}
interface Span {
  cells: number[];
  mesh: MeshData;
  at: number[];
  long: number;
  shown: InstanceHandle | null;
  /** Down: hanging from the end that holds, or fallen. */
  fell: Stood | null;
  held: number;
  seen: boolean;
}
interface State {
  stage: LifeStage;
  world: World | null;
  drops: Drop[] | null;
  spans: Span[] | null;
  on: boolean;
}

/** The sheet of a fall, in its own frame: the lip at the origin, facing +x, the top of the water at y 0, `h` down. */
function sheetMesh(h: number): MeshData {
  const b = new MeshBuilder({ ink: 'isles-fall' });
  b.with({ color: WATER }, () => {
    // Over the lip and curling out: three short steps, then the drop.
    b.box([-0.5, -0.08, -0.48], [0.05, 0.06, 0.48]);
    b.box([0.0, -0.4, -0.58], [0.3, 0.02, 0.58]);
    b.box([0.2, -h, -0.72], [0.55, -0.3, 0.72]);
  });
  // The foam where it meets the sea: two flat rings of white, a little wider than the sheet.
  b.with({ color: PALETTE.foam }, () => {
    b.box([-0.45, -h - 0.02, -1.3], [1.25, -h + 0.12, 1.3]);
    b.box([-0.95, -h - 0.04, -0.8], [1.75, -h + 0.06, 0.8]);
  });
  return b.build();
}
let streakMesh: MeshData | null = null;
function streak(): MeshData {
  if (streakMesh) return streakMesh;
  const b = new MeshBuilder({ ink: 'isles-fall' });
  b.with({ color: STREAK }, () => b.box([-0.04, -STREAK_LONG, -0.09], [0.04, 0, 0.09]));
  return (streakMesh = b.build());
}

/** A rope bridge in the world: planks on a sagging curve from end to end, a rope rail either side on posts. */
function bridgeMesh(a: [number, number, number], b: [number, number, number]): MeshData {
  const m = new MeshBuilder({ ink: 'isles-bridge' });
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const run = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dz, dx);
  const sag = 0.14 * run;
  const at = (t: number): [number, number, number] => [a[0] + dx * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + dz * t];
  const n = Math.max(4, Math.round(run / 0.42));
  const side = (s: number): [number, number] => [(-dz / run) * s, (dx / run) * s];
  // The planks: across the way, a little gap between each.
  m.with({ color: PALETTE.wood }, () => {
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = at(i / n);
      m.push().translate(x, y, z).rotateY(yaw);
      m.box([-0.15, -0.07, -0.42], [0.15, 0, 0.42]);
      m.pop();
    }
  });
  // The rails: a rope from post to post either side, and the posts at the ends.
  m.with({ color: ROPE }, () => {
    for (const s of [-0.42, 0.42]) {
      const [ox, oz] = side(s);
      for (let i = 0; i < n; i++) {
        const p = at(i / n), q = at((i + 1) / n);
        const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        const pitch = Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2]));
        m.push().translate(p[0] + ox, p[1] + 0.55, p[2] + oz).rotateY(yaw).rotateZ(pitch);
        m.box([0, -0.025, -0.025], [len, 0.025, 0.025]);
        m.pop();
      }
      for (const e of [a, b]) m.box([e[0] + ox - 0.05, e[1] - 0.05, e[2] + oz - 0.05], [e[0] + ox + 0.05, e[1] + 0.75, e[2] + oz + 0.05]);
    }
  });
  return m.build();
}

/** A bridge in its own frame: the first end at the origin, the other along +X, so that it can swing from either. */
function spanOf(a: [number, number, number], b: [number, number, number]): { mesh: MeshData; at: number[]; long: number } {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], long = Math.hypot(dx, dy, dz), run = Math.hypot(dx, dz);
  const [x, y, z] = [dx / long, dy / long, dz / long], zx = -dz / run, zz = dx / run;
  // (y = z × x.)
  return { mesh: bridgeMesh([0, 0, 0], [long, 0, 0]), long, at: [x, y, z, 0, -zz * y, zz * x - zx * z, zx * y, 0, zx, 0, zz, 0, a[0], a[1], a[2], 1] };
}

/** Where they are in the world (the slot's box on the chart), null if the isles are not on this chart. */
function lay(): { drops: Drop[]; spans: Span[] } | null {
  const slot = slotOf('floating-isles');
  if (!slot) return null;
  const [x0, z0] = slotBox(slot);
  const drops = islesFalls().map((f: Fall): Drop => ({
    cells: [key(x0 + f.x, f.y, z0 + f.z), key(x0 + f.x, f.y - 1, z0 + f.z)],
    x: x0 + f.x + 0.5 + f.dx * 0.5,
    z: z0 + f.z + 0.5 + f.dz * 0.5,
    top: f.y * CELL_H + 0.2,
    yaw: Math.atan2(-f.dz, f.dx),
    sheet: null,
    streaks: [],
  }));
  const spans = islesBridges().map(({ a, b }: RopeBridge): Span => {
    const ax = x0 + a.x + 0.5, az = z0 + a.z + 0.5, bx = x0 + b.x + 0.5, bz = z0 + b.z + 0.5;
    const run = Math.hypot(bx - ax, bz - az);
    // From the edge of the end square, not its middle.
    const ux = (bx - ax) / run, uz = (bz - az) / run;
    return {
      cells: [key(x0 + a.x, a.y - 1, z0 + a.z), key(x0 + b.x, b.y - 1, z0 + b.z)],
      ...spanOf([ax + ux * 0.5, a.y * CELL_H, az + uz * 0.5], [bx - ux * 0.5, b.y * CELL_H, bz - uz * 0.5]),
      shown: null, fell: null, held: 3, seen: false,
    };
  });
  return { drops, spans };
}

/** Half destroyed or worse: its edge has gone. */
const broken = (w: World, c: number): boolean => ruinStage(w.blocks.get(c)?.ruin) >= 2;
const stands = (w: World | null, cells: number[]): boolean => !!w && cells.every((c) => w.blocks.has(c) && !broken(w, c));
/** (Fighting 39) Which of a bridge's ends hold: 3 both, 1 the first alone, 2 the other, 0 neither. */
const holds = (w: World, cells: number[]): number => (broken(w, cells[0]!) ? 0 : 1) + (broken(w, cells[1]!) ? 0 : 2);

export default defineSystem<State>({
  id: 'lights.floating-isles',
  create: (ctx) => ({ stage: ctx.stage, world: null, drops: null, spans: null, on: false }),
  sync(st, next) {
    st.world = next.shape.world;
  },
  update(st, _dt, signals) {
    const on = !!empireOf(st.stage);
    if (on && !st.drops) {
      const laid = lay();
      st.drops = laid?.drops ?? [];
      st.spans = laid?.spans ?? [];
    }
    const t = signals.time.seconds;
    for (const [i, d] of (st.drops ?? []).entries()) {
      const show = on && stands(st.world, d.cells) && !isleMoved(st.stage, i);
      const h = d.top - SEA_Y;
      if (show && !d.sheet) {
        d.sheet = st.stage.spawnMesh(sheetMesh(h), place(d.x, d.top, d.z, d.yaw, 1, 1, 1, new Array<number>(16)));
        for (let i = 0; i < STREAKS; i++) d.streaks.push(st.stage.spawnMesh(streak(), HIDDEN));
      }
      if (!show) {
        d.sheet?.release();
        d.sheet = null;
        for (const s of d.streaks) s.release();
        d.streaks = [];
        continue;
      }
      // The streaks slide down the face of the sheet, each from the top again when it reaches the sea.
      d.streaks.forEach((s, i) => {
        const fall = h - 0.3 - STREAK_LONG;
        const k = (t * SPEED + (i * fall) / STREAKS + i * 1.7) % fall;
        const across = ((i * 0.53) % 1.1) - 0.55;
        const out = 0.57;
        const cx = d.x + Math.cos(d.yaw) * out + Math.sin(d.yaw) * across;
        const cz = d.z - Math.sin(d.yaw) * out + Math.cos(d.yaw) * across;
        s.setMatrix(place(cx, d.top - 0.3 - k, cz, d.yaw, 1, 1, 1, M));
      });
    }
    for (const [i, s] of (st.spans ?? []).entries()) {
      const here = on && !!st.world && s.cells.every((c) => st.world!.blocks.has(c));
      const held = here ? holds(st.world!, s.cells) : 3;
      if (held !== s.held || !here) {
        const at = s.fell?.frame() ?? s.at, drops = dropsOf(st.stage);
        s.fell?.release();
        s.fell = null;
        if (here && held < 3) {
          const on = s.cells.filter((c) => broken(st.world!, c));
          s.fell = drops.fall({ mesh: () => s.mesh, at, on, ...(held > 0 ? { line: { span: s.long, end: held === 1 ? 0 : 1 } } : {}) }, null, !s.seen);
        }
        s.held = held;
      }
      s.seen ||= here;
      const show = here && held === 3 && !SPANS[i]!.some((isle) => isleMoved(st.stage, isle));
      if (show && !s.shown) s.shown = st.stage.spawnMesh(s.mesh, s.at);
      if (!show && s.shown) {
        s.shown.release();
        s.shown = null;
      }
    }
  },
  dispose(st) {
    for (const d of st.drops ?? []) {
      d.sheet?.release();
      for (const s of d.streaks) s.release();
    }
    for (const s of st.spans ?? []) {
      s.shown?.release();
      s.fell?.release();
    }
  },
});
