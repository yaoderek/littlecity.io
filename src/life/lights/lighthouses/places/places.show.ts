// The small lights' islands as they live (World 22). Asleep while the light is dark: the cottage's windows are out and its
// chimney cold, no washing on the line, the lamps unlit. Lit: the windows go on, the chimney smokes, the washing is out, the lamps
// burn at dusk, and the keeper comes out at the door, goes to look at the sea, and stands there. An ordinary light, and an
// island in view of one, was never dark. In a world without such islands nothing is drawn. Owner: World.
//
// Drawn while her boat is within SHOW columns of an island, let go past HIDE. What stood on ground since blown away is gone.
// Caps an island: one still mesh, one of lamps, one of washing, one keeper; the lamps' glows, none at the rough levels.

import { CELL_H, key, keyX, keyZ, SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { setAsleep } from '@/life/dusk/occupancy';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { lampGlowMesh } from '@/parts/lights/lighthouse';
import { cloth, pole } from '@/parts/props/kit';
import type { ShapePlan } from '@/resolve/plan';
import { structuresOf } from '@/resolve/parts';
import { laidYaw, type LightPlace } from '@/world/big/near-lights';
import { laidPoint, nearPlace, type NearThing } from '@/world/big/near-places';
import { empireOf } from '../../empire';
import { seaOf } from '../../sea/show';
import { sheepMesh, thingsMesh } from '../../towns/dress/things';
import { facingCamera, MeshPool, rough } from '../../view';
import { Walker } from '../../walker';
import { LIGHTING } from '../towers';
import { lampOf } from '../towers.show';
import type { KeptIsle } from './recipes';

/** Columns from her boat within which an island's things are drawn, and past which they are let go; seconds between two looks. */
const SHOW = 95, HIDE = 120, LOOK = 0.4;
/** The lamps: how dark it is when they begin to show and when they burn full, how wide a lantern's glow is and how strong. */
const LAMPS = { from: 0.28, full: 0.62, halo: 0.95, round: 0.6 } as const;
/** Seconds after the lamp has caught that the house wakes, and that its keeper is at the door. */
const WAKE = 0.5, OUT = 1.6;
/** The floors laid over water or ground that a thing may stand on. */
const FLOORS = new Set(['marble', 'dock', 'arch']);

interface Isle {
  at: LightPlace;
  of: KeptIsle;
  sig: string;
  still: InstanceHandle | null;
  lamps: InstanceHandle | null;
  washing: InstanceHandle | null;
  sheep: InstanceHandle[];
  lanterns: { x: number; y: number; z: number }[];
  keeper: Walker | null;
  /** Its light lit, as last drawn. */
  awake: boolean;
  /** The keeper has set off. */
  gone: boolean;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  stale: boolean;
  out: Map<LightPlace, Isle>;
  in: number;
  halos: MeshPool;
  m: Mat4;
}

const STILL = place(0, 0, 0);

/** The line between its posts, sheets and shirts on it, blowing. From y 0, along x. */
function washingMesh(): MeshData {
  return cached('keepers-washing', () => {
    const b = new MeshBuilder({ ink: 'keepers-washing' }), half = 1.25, high = 0.98;
    b.setPattern(PATTERN.planks).setInk('posts').setColor('#8a6a4c');
    for (const x of [-half, half]) b.at(place(x, 0, 0), () => pole(b, 0.05, 0.04, 0, high + 0.08));
    const line = (x: number): number => high - 0.09 * (1 - (x / half) ** 2);
    b.setPattern(PATTERN.none).setInk('line').setColor('#d9c39a');
    for (let i = 0; i < 6; i++) {
      const x0 = -half + (i * half) / 3, x1 = x0 + half / 3;
      b.box([x0, Math.min(line(x0), line(x1)) - 0.008, -0.012], [x1, Math.max(line(x0), line(x1)) + 0.008, 0.012]);
    }
    const sheet = (x0: number, x1: number, long: number, colour: string, k: string): void => {
      b.setInk(k).setColor(colour);
      const y0 = line(x0) - 0.01, y1 = line(x1) - 0.01;
      cloth(b, [[x0, y0 - long], [x1, y1 - long * 0.95], [x1, y1], [x0, y0]], 0, 0.02);
    };
    sheet(-1.08, -0.5, 0.62, '#fdf8ec', 'sheet');
    sheet(0.62, 1.08, 0.5, '#f3c9bd', 'cloth');
    // A shirt by its tail, arms down.
    b.setInk('shirt').setColor('#8fb4cf');
    const y = line(-0.1) - 0.01;
    cloth(b, [[-0.27, y - 0.5], [0.05, y - 0.5], [0.05, y], [-0.27, y]], 0, 0.02);
    cloth(b, [[-0.37, y - 0.34], [-0.27, y - 0.34], [-0.27, y - 0.06], [-0.37, y - 0.12]], 0, 0.02);
    cloth(b, [[0.05, y - 0.34], [0.15, y - 0.34], [0.15, y - 0.12], [0.05, y - 0.06]], 0, 0.02);
    sheet(0.26, 0.5, 0.34, '#e8a35c', 'scarf');
    return b.build();
  });
}

/** The level a recipe's point lies at in the world (world units), or null: what it stood on is gone. */
function standing(shape: ShapePlan, d: { at: LightPlace; of: KeptIsle }, x: number, z: number): { x: number; y: number; z: number } | null {
  const mx = Math.floor(x), mz = Math.floor(z), told = d.of.height[mx + mz * d.of.across] ?? 0;
  const p = laidPoint(d.at, x, z), wx = Math.floor(p.x), wz = Math.floor(p.z), size = Math.round(Math.sqrt(shape.terrain.height.length));
  if ((shape.terrain.height[wx + wz * size] ?? 0) !== told) return null;
  let y = told;
  while (y < told + 3 && FLOORS.has(shape.world.blocks.get(key(wx, y, wz))?.kind ?? '')) y++;
  // (Over water with no dock left under it: only what floats is there.)
  return { x: p.x, y: y > 0 ? y * CELL_H : SEA_Y, z: p.z };
}

function lit(st: State, at: LightPlace): boolean {
  if (at.n === undefined) return true;
  const e = empireOf(st.stage) as unknown as Empire | null, l = e?.lighthouses().find((q) => q.n === at.n);
  if (!l || (l.kind !== 'headland' && l.kind !== 'rock')) return true;
  if (l.state !== 'lit') return false;
  // (As its lamp catches, not before.)
  const lamp = lampOf(st.stage, l.id);
  return !lamp || lamp.t >= LIGHTING.catch + WAKE;
}

function redraw(st: State, d: Isle): void {
  const shape = st.shape!, home = d.of.home;
  // Its cottage asleep, or awake.
  const cells = new Set((home?.cottage ?? []).map(([x, z]) => {
    const p = laidPoint(d.at, x + 0.5, z + 0.5);
    return Math.floor(p.x) + Math.floor(p.z) * 4096;
  }));
  if (cells.size) for (const s of structuresOf(shape, 'house')) if (s.cells.some((c) => cells.has(keyX(c) + keyZ(c) * 4096))) setAsleep(st.stage, s.id, !d.awake);
  const up = (d.of.things ?? []).flatMap((t): (NearThing & { y: number })[] => {
    const p = standing(shape, d, t.x, t.z);
    return p && (p.y > SEA_Y || t.kind === 'afloat' || t.kind === 'stack') ? [{ ...t, ...p, yaw: laidYaw(d.at, t.yaw ?? 0) }] : [];
  });
  const w = home?.washing, line = w && d.awake ? standing(shape, d, w.x, w.z) : null;
  const sig = `${up.map((t) => `${t.x},${t.y}`).join()}|${d.awake}|${line?.y ?? ''}`;
  if (sig === d.sig) return;
  d.sig = sig;
  for (const h of [d.still, d.lamps, d.washing]) h?.release();
  const still = up.filter((t) => t.kind !== 'lamp'), lamps = up.filter((t) => t.kind === 'lamp');
  d.still = still.length ? st.stage.spawnMesh(thingsMesh(still), STILL) : null;
  d.lamps = lamps.length ? st.stage.spawnMesh(thingsMesh(lamps), STILL) : null;
  d.lamps?.setParams(d.awake ? 1 : 0);
  d.lanterns = d.awake ? lamps.map((t) => ({ x: t.x, y: t.y + 1.16, z: t.z })) : [];
  d.washing = line && w ? st.stage.spawnMesh(washingMesh(), place(line.x, line.y, line.z, laidYaw(d.at, w.yaw))) : null;
}

function wake(st: State, d: Isle, now: boolean): void {
  const walk = d.of.home?.walk;
  if (!walk?.length || !st.shape) return;
  const way = walk.map(([x, z]) => standing(st.shape!, d, x, z)).filter((p) => p !== null);
  if (way.length < 2) return;
  const sea = laidPoint(d.at, walk[walk.length - 1]![0], walk[walk.length - 1]![1] - 1), first = way[0]!, last = way[way.length - 1]!;
  d.keeper = new Walker(st.stage, 1 + (d.at.n ?? 0) * 7919, 0);
  d.gone = now;
  // (Lit before she came: he is there already.)
  if (now) d.keeper.at(last, Math.atan2(sea.x - last.x, sea.z - last.z));
  else {
    d.keeper.at(first, Math.atan2(way[1]!.x - first.x, way[1]!.z - first.z));
    d.keeper.walk([first, ...way.slice(1)]);
  }
}

function open(st: State, at: LightPlace): Isle {
  const of = nearPlace(at.kind) as KeptIsle;
  const d: Isle = { at, of, sig: '-', still: null, lamps: null, washing: null, sheep: [], lanterns: [], keeper: null, awake: lit(st, at), gone: false };
  redraw(st, d);
  if (d.awake) wake(st, d, true);
  for (const [i, [x, z]] of (of.flock ?? []).entries()) {
    const p = standing(st.shape!, d, x, z);
    if (p) d.sheep.push(st.stage.spawnMesh(sheepMesh(), place(p.x, p.y, p.z, i * 2.4)));
  }
  return d;
}

function close(d: Isle): void {
  for (const h of [d.still, d.lamps, d.washing, ...d.sheep]) h?.release();
  d.keeper?.release();
}

export default defineSystem<State>({
  id: 'lights.lighthouses.places',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, shape: null, stale: false, out: new Map(), in: 0, halos: new MeshPool(ctx.stage), m: new Array<number>(16).fill(0) }),
  sync(st, next) {
    if (st.shape?.world !== next.shape.world) st.stale = true;
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const sea = seaOf(st.stage), places = sea?.lightPlaces;
    if (!st.shape || !places?.length || !empireOf(st.stage)) return;
    if ((st.in -= dt) <= 0) {
      st.in = LOOK;
      const boat = sea!.voyage.boat;
      for (const at of places) {
        const half = nearPlace(at.kind).across / 2, had = st.out.get(at);
        const far = Math.hypot(at.x + half - boat.x, at.z + half - boat.z);
        if (far < SHOW && !had) st.out.set(at, open(st, at));
        else if (far > HIDE && had) {
          close(had);
          st.out.delete(at);
        } else if (had && !had.awake && lit(st, at)) {
          had.awake = true;
          redraw(st, had);
          st.in = OUT;
        } else if (had?.awake && !had.keeper) wake(st, had, false);
      }
    }
    if (st.stale) {
      st.stale = false;
      for (const d of st.out.values()) redraw(st, d);
    }
    for (const d of st.out.values()) {
      if (!d.keeper) continue;
      d.keeper.update(dt);
      if (!d.gone && d.keeper.arrived) {
        d.gone = true;
        const [x, z] = d.of.home!.walk[d.of.home!.walk.length - 1]!, to = laidPoint(d.at, x, z - 1);
        d.keeper.face(to.x, to.z);
      }
    }
    const k = Math.max(0, Math.min(1, (1 - signals.time.light - LAMPS.from) / (LAMPS.full - LAMPS.from))), glow = k * k * (3 - 2 * k);
    if (!st.halos.live && glow <= 0) return;
    st.halos.begin();
    if (glow > 0 && !rough()) for (const d of st.out.values()) for (const l of d.lanterns) st.halos.draw('halo', lampGlowMesh, facingCamera(l.x, l.y, l.z, LAMPS.halo, st.m as number[])).setParams(LAMPS.round * glow, 0, -2);
    st.halos.end();
  },
  dispose(st) {
    for (const d of st.out.values()) close(d);
    st.out.clear();
    st.halos.release();
  },
});
