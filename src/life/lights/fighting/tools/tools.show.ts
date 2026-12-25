// Lightning, the bomb and the Big One on ships, seen (Fighting 37), on ./tools.rules.ts. The cloud, the bolt, the bomb's fall
// and the blasts are the Free game's own (src/life/mischief); here each is brought to the hull it was meant for and told to
// the rules as it comes down:
//
//   lightning   the cloud and the bolt keep over the ship as it sails; it burns, its mast gone
//   the bomb    every ship within its blast, and their boat or its men on their way to her gold
//   the Big One ship after ship as its wave comes to them
//
// `aimNow` is where the tool in hand would come down for a pointer: the interface's glow and mark are drawn by it, and the
// click lands there (the director's `aim`).

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { appView, facingCamera } from '@/life/lights/view';
import { mischiefOf, type Director, type Strike } from '@/life/mischief/director';
import { flameMesh, smokeMesh } from '@/life/mischief/meshes';
import { waveRadius } from '@/life/mischief/nuke-timing';
import { directionOf } from '@/empire/voyage/sailing';
import type { Foe } from '@/empire/lights/fighting/foes';
import { place } from '@/life/motion/pose';
import { hitAt, splashAt } from '../blast/hit';
import attack from '../town-attack/town-attack.rules';
import { aimAt, type Aimed, type AimTool } from './aim';
import rules, { TOOLS, type RaidTools, type Struck, type ToolPower } from './tools.rules';

interface State {
  stage: LifeStage;
  e: Empire | null;
  d: Director | null;
  off: () => void;
  fx: Fx;
  /** Bolts on their way, each over its ship. */
  bolts: Map<Strike, string>;
  /** Her bombs falling (others' blasts are not hers). */
  bombs: Set<number>;
  /** Ships a bolt set alight: seconds of fire left, and to the next flame. */
  alight: Map<string, { left: number; next: number; n: number }>;
  waves: { x: number; z: number; t: number; done: Set<string> }[];
  /** Each raider's way over the water, columns a second. */
  ways: Map<string, { x: number; z: number; vx: number; vz: number }>;
}
const states = new WeakMap<LifeStage, State>();
/** She is being shown how: the aim helps her more. */
const learning = new WeakSet<LifeStage>();
export function setLearning(stage: LifeStage, on: boolean): void {
  if (on) learning.add(stage);
  else learning.delete(stage);
}

export const toolsOf = (stage: LifeStage): RaidTools | null => {
  const e = empireOf(stage) as Empire | null;
  return e ? contentOf(e, rules) : null;
};

/** The ship the tool in hand is on with the pointer at (x, y) (CSS pixels of the canvas), and where it comes down; null: none, it goes where it is sent. */
export function aimNow(stage: LifeStage, tool: AimTool, x: number, y: number): Aimed | null {
  const view = appView(), st = states.get(stage), foes = toolsOf(stage)?.raiders();
  if (!view?.worldToScreen || !st || !foes?.length) return null;
  return aimAt(foes, (p) => view.worldToScreen!(p), tool, x, y, {
    taught: learning.has(stage),
    way: (id) => {
      const w = st.ways.get(id);
      return w ? [w.vx, w.vz] : [0, 0];
    },
  });
}

function strike(st: State, power: ToolPower, x: number, z: number, o: { on?: string | null; within?: number; done?: Set<string> } = {}): Struck[] {
  const api = st.e && contentOf(st.e, rules), sea = st.e && contentOf(st.e, attack);
  if (!api) return [];
  let hit: Struck[] = [];
  const go = (): void => void (hit = api.harm(power, x, z, o));
  if (sea) sea.sure(go);
  else go();
  for (const h of hit) {
    hitAt(st.fx, st.stage, h.x, SEA_Y + 0.7, h.z, { kill: h.sunk });
    if (power === 'lightning' && !h.sunk) {
      sea?.dismast(h.id);
      st.alight.set(h.id, { left: TOOLS.bolt.burns, next: 0, n: 0 });
    }
  }
  // (Their boat, or its men with her gold.)
  sea?.blown(x, z, o.within ?? TOOLS.reach[power]);
  return hit;
}

/** Flames along its deck, licking up, and its smoke. */
function burns(st: State, f: Foe, b: { next: number; n: number }): void {
  b.next = 0.11;
  const n = b.n++, [ux, uz] = directionOf(f.heading ?? 0), k = (n % 5) / 4 - 0.5, half = (f.long ?? 3) * 0.72, x = f.x + ux * half * k, z = f.z + uz * half * k;
  const look = n % 3, w = st.ways.get(f.id), tall = 1 + ((n * 7) % 5) * 0.14;
  st.fx.play(`tools-flame${look}`, () => flameMesh(look), 0.62, (t, m) => {
    const s = tall * (t < 0.25 ? 0.4 + 2.4 * t : 1 - ((t - 0.25) / 0.75) ** 2);
    facingCamera(x + (w?.vx ?? 0) * t * 0.62, SEA_Y + 0.55 + 0.5 * t, z + (w?.vz ?? 0) * t * 0.62, Math.max(0.01, s), m);
  });
  if (n % 4 === 0)
    st.fx.play('tools-smoke', () => smokeMesh(false, 1, 0), 2.2, (t, m) => {
      const s = 0.6 * (0.5 + t) * (1 - t);
      place(x + t * 0.9, SEA_Y + 1.8 + 3 * t, z, n, s, s, s, m);
    });
}

function attach(st: State, e: Empire | null): void {
  if (st.e === e) return;
  st.off();
  st.off = () => {};
  st.e = e;
  st.bolts.clear();
  st.bombs.clear();
  st.waves = [];
  const d = (st.d = e ? mischiefOf(st.stage) : null);
  if (!d || !e) return;
  d.aim = (tool, p) => {
    const at = appView()?.worldToScreen?.([p[0], p[1], p[2]]);
    return at ? (aimNow(st.stage, tool, at[0], at[1])?.at ?? null) : null;
  };
  const un = d.on((ev) => {
    if (ev.type === 'reset') {
      st.bolts.clear();
      st.bombs.clear();
      st.waves = [];
    } else if (ev.type === 'cloud') {
      const [x, , z] = ev.strike.point, near = toolsOf(st.stage)?.raiders().find((f) => Math.hypot(f.x - x, f.z - z) < 0.6);
      if (near) st.bolts.set(ev.strike, near.id);
    } else if (ev.type === 'strike') {
      const on = st.bolts.get(ev.strike) ?? null;
      st.bolts.delete(ev.strike);
      strike(st, 'lightning', ev.strike.point[0], ev.strike.point[2], { on });
    } else if (ev.type === 'drop') st.bombs.add(ev.bomb.id);
    else if (ev.type === 'blast' && st.bombs.delete(ev.bomb)) {
      const [x, , z] = ev.blast.point;
      if (ev.nuke) st.waves.push({ x, z, t: 0, done: new Set() });
      else {
        strike(st, 'bomb', x, z);
        if (ev.blast.water) splashAt(st.fx, st.stage, x, z, 1.5);
      }
    }
  });
  st.off = () => {
    un();
    d.aim = null;
  };
}

export default defineSystem<State>({
  id: 'lights.fighting.tools',
  // After the ships have moved (the attack 26.5, the landing 26).
  order: 26.8,
  create(ctx) {
    const st: State = { stage: ctx.stage, e: null, d: null, off: () => {}, fx: new Fx(ctx.stage), bolts: new Map(), bombs: new Set(), waves: [], ways: new Map(), alight: new Map() };
    states.set(ctx.stage, st);
    return st;
  },
  update(st, dt) {
    attach(st, empireOf(st.stage) as Empire | null);
    if (!st.e) return;
    st.fx.step(dt);
    const foes = contentOf(st.e, rules)?.raiders() ?? [];
    if (!foes.length) st.ways.clear();
    else if (dt > 0)
      for (const f of foes) {
        const w = st.ways.get(f.id);
        if (!w) st.ways.set(f.id, { x: f.x, z: f.z, vx: 0, vz: 0 });
        else {
          const k = Math.min(1, dt * 4), vx = (f.x - w.x) / dt, vz = (f.z - w.z) / dt;
          Object.assign(w, { x: f.x, z: f.z, vx: w.vx + (vx - w.vx) * k, vz: w.vz + (vz - w.vz) * k });
        }
      }
    for (const [s, id] of st.bolts) {
      const f = foes.find((q) => q.id === id);
      if (f) [s.point[0], s.point[2]] = [f.x, f.z];
    }
    for (const [id, b] of st.alight) {
      const f = foes.find((q) => q.id === id);
      b.left -= dt;
      if (!f || b.left <= 0) st.alight.delete(id);
      else if ((b.next -= dt) <= 0) burns(st, f, b);
    }
    for (const w of st.waves) {
      w.t += dt;
      strike(st, 'big-one', w.x, w.z, { within: Math.min(TOOLS.reach['big-one'], waveRadius(w.t)), done: w.done });
    }
    st.waves = st.waves.filter((w) => w.t < 3);
  },
  dispose(st) {
    st.off();
    st.fx.release();
    states.delete(st.stage);
  },
});
