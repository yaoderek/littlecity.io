// The Floating Isles' falls and rope bridges, as they are seen (World 04). Owner: World.
//
// The isles are built of blocks (./floating-isles.ts); what the game has no blocks for is drawn here. From the
// edge of every isle's green its brook pours over and falls all the way to the sea: a sheet of water-blue
// curling out over the lip and dropping straight, paler streaks sliding down it, a ring of foam where it meets
// the sea. Between the isles rope bridges sag from edge to edge: planks on a curve, a rope rail either side.
// Nothing here is touched or tapped. A fall shows while the brook's last square and the rock under it stand, a
// bridge while the rock at both its ends stands: knock the edge away and the water stops (World 04 order).

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { Mat4Like, Vec3 } from '@/core/mat4';
import type { World } from '@/core/world';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { place } from '@/life/motion/pose';
import { mound } from '@/parts/ground/kit';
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

type Rgb = [number, number, number];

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

/** The sheet's own way: past the lip it comes off the edge (`x`) and widens a little (`half`) as it drops. `down` 0 to 1. */
const leanOf = (down: number): number => 0.42 + 0.2 * down;
const halfOf = (down: number): number => 0.56 + 0.26 * down;
/** How far its middle stands out before its two edges. */
const BULGE = 0.16;
/** Water lit as water is, wherever the sun stands: its faces look half to the sky. */
const lit = (z: number, out: number): Vec3 => [0.5 * out, 0.82, z * 0.28];
const mixed = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/**
 * The sheet of a fall, in its own frame: the lip at the origin, facing +x, the top of the water at y 0, `h` down. (Look 09:
 * one rounded sheet, its strands paler and bluer beside each other and wandering as they drop, white where it breaks; it
 * was three blue boxes.)
 */
function sheetMesh(h: number): MeshData {
  const b = new MeshBuilder({ ink: 'isles-fall' });
  const water = rgb(WATER), pale = rgb(STREAK), foam = rgb(PALETTE.foam);
  const ACROSS = 10, long = Math.max(6, Math.round(h / 2.2));
  // Over the lip and curling out, then the drop: how far out, how high, half how wide.
  const way: [number, number, number][] = [[-0.5, 0.05, 0.46], [-0.08, 0.05, 0.47], [0.17, -0.03, 0.5], [0.34, -0.22, 0.53]];
  for (let i = 0; i <= long; i++) {
    const down = i / long;
    way.push([leanOf(down), -0.55 - (h - 0.55) * down, halfOf(down)]);
  }
  const at = (i: number, j: number, front: boolean): Vec3 => {
    const [x, y, half] = way[i]!, v = (j / ACROSS) * 2 - 1, k = Math.cos((v * Math.PI) / 2) * Math.min(1, i / 4);
    return [x + k * (front ? BULGE : -0.07), y, v * half];
  };
  const tone = (i: number, j: number): Rgb => {
    const y = way[i]![1], strand = Math.sin(j * 2.3 + Math.sin(i * 0.8 + j) * 0.8) * 0.5 + 0.5;
    const c = mixed(water, pale, (0.12 + 0.75 * strand * strand) * Math.min(1, 0.3 + i / 6));
    return mixed(c, foam, Math.max(0, 1 - (h + y) / 3.2) * 0.85);
  };
  for (let i = 0; i + 1 < way.length; i++) {
    for (let j = 0; j < ACROSS; j++) {
      for (const front of [true, false]) {
        // (Seen from in front its left hand is +z.)
        const [l, r] = front ? [j + 1, j] : [j, j + 1], out = front ? 1 : -1;
        const n = [l, l, r, r].map((q) => lit((q / ACROSS) * 2 - 1, out));
        b.quad(at(i, l, front), at(i + 1, l, front), at(i + 1, r, front), at(i, r, front), { colors: [tone(i, l), tone(i + 1, l), tone(i + 1, r), tone(i, r)], normals: n });
      }
    }
  }
  // Where it meets the sea: white water heaped at its foot and lying round it.
  b.with({ color: PALETTE.foam, pattern: PATTERN.foam }, () => {
    for (const [x, z, r, up] of [[0.62, 0, 0.62, 0.5], [0.72, 0.62, 0.46, 0.34], [0.7, -0.6, 0.5, 0.38], [1.18, 0.28, 0.44, 0.2], [1.12, -0.4, 0.4, 0.18], [0.25, 0.9, 0.34, 0.16], [0.2, -0.95, 0.36, 0.17]] as const) mound(b, x, -h, z, r, up, r, { seg: 8, rings: 2, twist: x * 5 + z });
    mound(b, 0.6, -h - 0.02, 0, 1.55, 0.07, 1.75, { seg: 14, rings: 1 });
  });
  return b.build();
}
let streakMesh: MeshData | null = null;
/** A pale strand of it, pointed at both ends. */
function streak(): MeshData {
  if (streakMesh) return streakMesh;
  const b = new MeshBuilder({ ink: 'isles-fall' });
  b.with({ color: PALETTE.foam }, () => b.quad([0, 0, 0], [0, -STREAK_LONG * 0.6, 0.055], [0, -STREAK_LONG, 0], [0, -STREAK_LONG * 0.6, -0.055], { normals: [lit(0, 1), lit(0, 1), lit(0, 1), lit(0, 1)] }));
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
        const down = Math.max(0, k - 0.25) / (h - 0.55);
        const out = leanOf(down) + BULGE * Math.cos((across / halfOf(down)) * (Math.PI / 2)) + 0.025;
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
