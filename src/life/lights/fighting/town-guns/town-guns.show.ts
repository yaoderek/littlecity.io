// A gun of hers grows, as it is seen (Fighting 40): a tripod of spars goes up over it, the old barrel is hoisted off and laid
// down behind, the new carriage stands in a puff of dust, the new barrel comes down on it, the spars go, and it fires one
// proving shot out to sea. About four seconds; the town goes on meanwhile. And how far a gun reaches (./reach.ts).
//
// The new gun is baked already, and hidden till the shot: its parts are the drawing's own (src/gen/cannon/parts.ts). A raid
// begun in the middle of it, or the town changed about it, ends it at once with the gun as it is.

import type { Empire } from '@/empire/lights-api';
import { CELL_H, columnIndex, inColumnBounds, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { isMortar, type GunPiece } from '@/core/guns';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Mat4 } from '@/core/mat4';
import { GUN_PARTS } from '@/gen/cannon/parts';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { cannonBallMesh } from '@/life/cannon/art';
import { gunsOf, type Gun } from '@/life/cannon/fire';
import { cannonsOf, sound, type CannonBattery } from '@/life/cannon/guns';
import { empireOf } from '@/life/lights/empire';
import { dustPuffMesh } from '@/parts/lights/battle';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { readySmall } from '@/life/lights/fighting/blast/small/small.show';
import { smallNuke } from '@/life/lights/sea/mortar/mortar.show';
import { easeIn, easeInOut, pop, span } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import type { ShapePlan } from '@/resolve/plan';
import { PALETTE, RAMPS } from '@/style/palette';
import { soundAt } from '../../sound/hooks';
import { arcAt } from '../blast/arc';
import { splashAt } from '../blast/hit';
import { GUNS, PAIR, SHELL_FLIGHT } from '../town-attack/town-attack.rules';
import { ReachRing } from './reach';

/** Something heavy set down: small puffs of dust roll out round its foot, never over the gun. */
function settle(fx: Fx, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.3 * (i % 2)) / n) * Math.PI * 2, big = 0.24 + 0.08 * (i % 3);
    fx.play('dust', dustPuffMesh, 0.75, (t, m) => {
      const out = 0.42 + 0.34 * (1 - (1 - t) ** 2), s = big * (0.7 + t) * (1 - t * t);
      place(x + Math.cos(a) * out, y + 0.02 + t * 0.1, z + Math.sin(a) * out, a, s, s * 0.8, s, m);
    });
  }
}

/** Seconds: the spars up; the old barrel off, aside and down; the carriage changed; the new barrel down; the spars away; the shot. */
const T = { spars: 0.45, off: [0.4, 1.25], aside: [1.2, 1.85], swap: 1.55, down: [1.95, 2.8], away: [2.8, 3.15], shot: 3.45, over: 3.7 } as const;
/** Where the spars meet, over the gun's floor; how far out their feet stand. */
const APEX = 1.75, FEET = 0.62;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

interface Asked {
  cell: CellKey;
  from: GunPiece;
  to: GunPiece;
}
const asked = new WeakMap<LifeStage, Asked[]>();
const busy = new WeakMap<LifeStage, Set<CellKey>>();
/** A gun of hers was changed for the next one: told as it is done. */
export function gunGrown(stage: LifeStage, a: Asked): void {
  const list = asked.get(stage);
  if (!list) return; // (Nobody draws it: the gun is simply there.)
  list.push(a);
  busyOf(stage).add(a.cell);
}
function busyOf(stage: LifeStage): Set<CellKey> {
  let s = busy.get(stage);
  if (!s) busy.set(stage, (s = new Set()));
  return s;
}
/** The new gun at this cell is still being set down. */
export const growing = (stage: LifeStage, cell: CellKey): boolean => busy.get(stage)?.has(cell) ?? false;

interface Moment extends Asked {
  t: number;
  gun: Gun;
  baked: InstanceHandle;
  /** In the gun's frame: what stands of each, their barrels, the spars, the rope. */
  old: InstanceHandle;
  oldBarrel: InstanceHandle;
  stand: InstanceHandle;
  barrel: InstanceHandle;
  spars: InstanceHandle[];
  rope: InstanceHandle;
  frame: Mat4;
  said: number;
}
interface Proof {
  kind: GunPiece;
  h: InstanceHandle;
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  t: number;
  flight: number;
}
interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  now: Moment[];
  proofs: Proof[];
  /** A Great gun's second shot, waiting. */
  second: { cell: CellKey; to: { x: number; z: number }; in: number }[];
  fx: Fx;
  reach: ReachRing;
  waited: number;
}

const part = (stage: LifeStage, name: string, draw: (b: MeshBuilder) => void): InstanceHandle => {
  const b = new MeshBuilder({ ink: name });
  draw(b);
  return stage.spawnMesh(b.build(), HIDDEN);
};
/** A spar one long, up its own +Y. */
const spar = (b: MeshBuilder): void => void b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'spar' }, () => b.lathe([[0.034, 0], [0.026, 1]], { segments: 6, capTop: true }));
const line = (b: MeshBuilder): void => {
  b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'rope' }, () => b.box([-0.011, -1, -0.011], [0.011, 0, 0.011]));
};

function begin(st: State, a: Asked): boolean {
  const gun = st.shape && gunsOf(st.shape).find((g) => g.cell === a.cell && g.kind === a.to);
  const baked = gun && st.stage.liftStructure(gun.id);
  if (!gun || !baked) return false;
  baked.setVisible(false);
  const look = { seed: 0, color: st.shape!.structures.get(gun.id)?.color ?? 0 }, was = GUN_PARTS[a.from], is = GUN_PARTS[a.to], s = st.stage;
  st.now.push({
    ...a, t: 0, gun, baked, said: 0,
    frame: compose(translation(keyX(a.cell) + 0.5, keyY(a.cell) * CELL_H, keyZ(a.cell) + 0.5), rotationY(Math.PI - gun.rest)),
    old: part(s, 'grown-old', (b) => (was.base(b, look), was.carriage(b, look))),
    oldBarrel: part(s, 'grown-old-barrel', (b) => was.barrel(b)),
    stand: part(s, 'grown-stand', (b) => (is.base(b, look), is.carriage(b, look))),
    barrel: part(s, 'grown-barrel', (b) => is.barrel(b)),
    spars: [0, 1, 2].map((i) => part(s, `grown-spar${i}`, spar)),
    rope: part(s, 'grown-rope', line),
  });
  soundAt(s, 'raise', gun, { gain: 0.8 });
  return true;
}
function drop(st: State, m: Moment): void {
  for (const h of [m.old, m.oldBarrel, m.stand, m.barrel, ...m.spars, m.rope]) h.release();
  m.baked.setVisible(true);
  m.baked.release();
  busyOf(st.stage).delete(m.cell);
}

/** The gun at `m` as it stands at its second `t`. */
function pose(st: State, m: Moment): void {
  const was = GUN_PARTS[m.from], is = GUN_PARTS[m.to], t = m.t;
  // The spars: up with a little overshoot, away again into the ground.
  const up = t < T.away[0] ? pop(Math.min(1, t / T.spars)) : 1 - easeIn(span(t, ...T.away));
  m.spars.forEach((h, i) => {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * FEET, z = Math.sin(a) * FEET, long = Math.hypot(FEET, APEX);
    // From its foot to the apex: turned to the middle, leant in.
    h.setMatrix(up < 0.02 ? HIDDEN : compose(m.frame, translation(x, 0, z), rotationY(-a), rotationZ(Math.atan2(FEET, APEX)), scaling(1, long * up * 1.04, 1)));
  });
  // What hangs, and how high: the old barrel up and aside, then the new one down.
  const swapped = t >= T.swap;
  const lift = easeInOut(span(t, ...T.off)), side = easeInOut(span(t, ...T.aside)), down = easeInOut(span(t, ...T.down));
  const [ox, oy, oz] = was.pivot, [nx, ny, nz] = is.pivot, high = Math.max(APEX - 0.62, ny + 0.3);
  const gone = 1 - easeIn(span(t, T.aside[1], T.aside[1] + 0.25));
  const hang = { x: ox - side * 0.95, y: oy + (high - oy) * lift - (high - 0.12) * side, z: oz - side * 0.35 };
  m.oldBarrel.setMatrix(gone <= 0.02 ? HIDDEN : compose(m.frame, translation(hang.x, hang.y, hang.z), rotationY(side * 1.2 + Math.sin(t * 5) * 0.06 * lift), rotationX(-was.rise * (1 - lift)), scaling(gone)));
  m.old.setMatrix(swapped ? HIDDEN : m.frame);
  const grow = swapped ? Math.max(0.05, pop(Math.min(1, (t - T.swap) / 0.32))) : 0;
  m.stand.setMatrix(swapped ? compose(m.frame, scaling(0.9 + 0.1 * grow, grow, 0.9 + 0.1 * grow)) : HIDDEN);
  const comes = t >= T.down[0] - 0.15, y = high + 0.12 - (high + 0.12 - ny) * down;
  m.barrel.setMatrix(comes ? compose(m.frame, translation(nx, y, nz), rotationY(Math.sin(t * 4) * 0.1 * (1 - down)), rotationX(-is.rise * down), scaling(Math.min(1, 0.4 + span(t, T.down[0] - 0.15, T.down[0] + 0.05) * 0.6))) : HIDDEN);
  const holds = t < T.aside[0] + 0.25 ? hang.y + 0.08 : comes && t < T.away[0] ? y + 0.1 : null;
  m.rope.setMatrix(holds === null || up < 0.9 ? HIDDEN : compose(m.frame, translation(t < T.swap ? (hang.x + ox) / 2 : nx, APEX - 0.03, t < T.swap ? oz * 0.5 : nz * 0.5), scaling(1, Math.max(0.05, APEX - holds), 1)));
  const { x, z } = m.gun, floor = keyY(m.cell) * CELL_H;
  const once = (n: number, at: number, run: () => void): void => {
    if (m.said === n && t >= at) {
      m.said = n + 1;
      run();
    }
  };
  once(0, T.off[0], () => soundAt(st.stage, 'chain', m.gun, { gain: 0.35, rate: 1.3 }));
  once(1, T.swap, () => (settle(st.fx, x, floor, z, 7), soundAt(st.stage, 'set', m.gun, { gain: 1.2, rate: 0.75 })));
  once(2, T.down[1], () => (settle(st.fx, x, floor, z, 4), soundAt(st.stage, 'lock', m.gun, { gain: 1.1, rate: 0.85 })));
}

/** Open water the way it points, some way out: null, nothing but land there. */
function outToSea(shape: ShapePlan, g: Gun): { x: number; z: number } | null {
  const spec = GUNS[g.kind], ux = Math.sin(g.rest), uz = -Math.cos(g.rest);
  for (let d = Math.min(24, spec.reach * 0.72); d >= Math.max(7, spec.shell?.least ?? 0); d--) {
    const x = g.x + ux * d, z = g.z + uz * d, cx = Math.floor(x), cz = Math.floor(z);
    if (inColumnBounds(cx, cz) && !(shape.terrain.height[columnIndex(cx, cz)]! > 0)) return { x, z };
  }
  return null;
}
function fires(st: State, cell: CellKey, kind: GunPiece, to: { x: number; z: number } | null, g: Gun): void {
  const battery = cannonsOf(st.stage) as CannonBattery | null, at = to ?? { x: g.x + Math.sin(g.rest) * 10, z: g.z - Math.cos(g.rest) * 10 };
  const from = battery?.fired(cell, at);
  if (!from) return;
  // (Loaded with powder alone where there is no sea before it.)
  if (!to) return;
  const d = Math.hypot(to.x - from[0], to.z - from[2]);
  st.proofs.push({ kind, h: st.stage.spawnMesh(cannonBallMesh(), HIDDEN), from: { x: from[0], y: from[1], z: from[2] }, to: { ...to, y: SEA_Y + 0.05 }, t: 0, flight: isMortar(kind) ? SHELL_FLIGHT.least + d * SHELL_FLIGHT.by : 0.7 + d / 16 });
}
function flies(st: State, dt: number): void {
  st.proofs = st.proofs.filter((p) => {
    p.t += dt;
    const u = p.t / p.flight, shell = isMortar(p.kind), d = Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z);
    if (shell) readySmall(st.stage);
    if (u < 1) {
      const q = arcAt({ from: p.from, to: p.to, lob: shell ? 2 + d * 0.14 : 0 }, u), k = shell ? 2.6 : p.kind === 'greatgun' ? 1.5 : 1.1;
      p.h.setMatrix(place(q.x, q.y, q.z, 0, k, k, k));
      return true;
    }
    p.h.release();
    sound(st.stage, { type: 'splash', x: p.to.x, y: SEA_Y, z: p.to.z });
    const e = empireOf(st.stage);
    if (shell && e) smallNuke(st, { x: p.to.x, z: p.to.z, foes: [], radius: GUNS[p.kind].shell!.radius }, e as Partial<Pick<Empire, 'foes'>>);
    else splashAt(st.fx, st.stage, p.to.x, p.to.z, p.kind === 'greatgun' ? 1.5 : 1.15);
    return false;
  });
}

export default defineSystem<State>({
  id: 'lights.fighting.town-guns',
  // After the battery (27): its guns stand as they are before one is hidden.
  order: 27.5,
  create: (ctx) => {
    asked.set(ctx.stage, []);
    return { stage: ctx.stage, shape: null, now: [], proofs: [], second: [], fx: new Fx(ctx.stage), reach: new ReachRing(ctx.stage), waited: 0 };
  },
  sync(st, next) {
    st.shape = next.shape;
    // (The town drawn anew: a gun hidden stays so by its new drawing, or its moment is over.)
    st.now = st.now.filter((m) => {
      const gun = gunsOf(next.shape).find((g) => g.cell === m.cell && g.kind === m.to), baked = gun && st.stage.liftStructure(gun.id);
      if (!gun || !baked) return drop(st, m), false;
      m.baked.release();
      baked.setVisible(false);
      [m.gun, m.baked] = [gun, baked];
      return true;
    });
  },
  update(st, dt) {
    st.fx.step(dt);
    st.reach.step(dt, st.shape);
    const list = asked.get(st.stage);
    if (list?.length) {
      // (A big town works out what is new a few frames later; never told of, the gun simply stands.)
      st.waited += dt;
      const left = list.filter((a) => !begin(st, a) && st.waited < 4);
      for (const a of list) if (!left.includes(a) && !st.now.some((m) => m.cell === a.cell)) busyOf(st.stage).delete(a.cell);
      asked.set(st.stage, left);
    } else st.waited = 0;
    const raid = (empireOf(st.stage) as { raiding?: number | null } | null)?.raiding ?? null;
    st.now = st.now.filter((m) => {
      m.t += dt;
      if (raid !== null || m.t >= T.shot) {
        drop(st, m);
        if (raid === null && st.shape) {
          const to = outToSea(st.shape, m.gun);
          fires(st, m.cell, m.to, to, m.gun);
          if (GUNS[m.to].balls > 1 && to) st.second.push({ cell: m.cell, to: { x: to.x + 1.6, z: to.z + 1.2 }, in: PAIR });
        }
        return false;
      }
      pose(st, m);
      return true;
    });
    st.second = st.second.filter((s) => {
      s.in -= dt;
      const g = s.in <= 0 && st.shape ? gunsOf(st.shape).find((q) => q.cell === s.cell) : null;
      if (g) fires(st, s.cell, g.kind, s.to, g);
      return s.in > 0;
    });
    flies(st, dt);
  },
  dispose(st) {
    for (const m of st.now) drop(st, m);
    for (const p of st.proofs) p.h.release();
    st.reach.dispose();
    st.fx.release();
    asked.delete(st.stage);
    busy.delete(st.stage);
  },
});
