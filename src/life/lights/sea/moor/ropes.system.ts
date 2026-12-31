// The ropes of her moored ships (Sea 37): as one lies alongside, a rope goes over from her bow and one from her stern
// to the dock, and they hang there, a little slack, while she lies. They are off the moment she sails.
//
// Worked out once as she comes to lie; drawn again only while they go over.

import { CELL_H, SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { directionOf, hullOf, type HullBox } from '@/empire/voyage/sailing';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { easeInOut } from '@/life/motion/ease';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { RAMPS } from '@/style/palette';
import { seaOf } from '../show';
import { ropesOf, type RopeEnd } from './ropes';

/** Seconds a rope takes to go over; how high it flies; its slack. */
const OVER = 0.55, HIGH = 0.5;
/** Her rail over the water, by her kind. */
const RAIL: Record<string, number> = { first: 0.36, skiff: 0.42, cog: 0.62, galleon: 0.95, ironclad: 1, sloop: 0.42, catamaran: 0.45, explorer: 0.75, smack: 0.48, whaler: 0.35, steamer: 0.44, towboat: 0.45, salvager: 0.44, fireship: 0.44, submersible: 0.5, firecracker: 0.55, carrier: 1.1, freighter: 0.6 };
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** A rope 1 long along +X, hanging in the middle by 1 (scaled by its slack). */
function ropeMesh(): MeshData {
  return cached('moor-rope', () => {
    const b = new MeshBuilder({ ink: 'moor-rope' });
    b.with({ color: '#d9bf8c', pattern: PATTERN.none, ink: 'rope' }, () => tube(b, [[0, 0, 0], [1, 0, 0]], [0.02, 0.02], { seg: 5, capStart: true, capEnd: true }));
    return b.build();
  });
}
/** The rope's turns round the post it is made fast to. */
function postMesh(): MeshData {
  return cached('moor-post', () => {
    const b = new MeshBuilder({ ink: 'moor-post' });
    b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.bark, ink: 'post' }, () => tube(b, [[0, -0.02, 0], [0, 0.26, 0]], [0.075, 0.07], { seg: 8, capEnd: true }));
    b.with({ color: '#d9bf8c', pattern: PATTERN.none, ink: 'rope' }, () => tube(b, [[0, 0.1, 0], [0, 0.18, 0]], [0.09, 0.09], { seg: 8, capStart: true, capEnd: true }));
    return b.build();
  });
}

/** Lengths each rope is drawn in, so it hangs in a curve. */
const LINKS = 4;

interface Tied {
  x: number;
  z: number;
  heading: number;
  kind: CraftKind;
  ends: [RopeEnd, RopeEnd] | null;
  /** Seconds since they began to go over. */
  t: number;
  h: InstanceHandle[];
  drawn: boolean;
}
interface State {
  stage: LifeStage;
  tied: Map<string, Tied>;
  /** Seconds since the stage was made: ships lying moored as it opens have their ropes over already. */
  age: number;
  m: number[];
  docks: unknown;
  /** (Sea 47) Every ship lying moored as last looked at (a sum of where they lie): one come or gone, her neighbours' ropes are looked at again. */
  lay: number;
}

/** Stretches the unit rope from a to b. */
function span(ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: number[]): number[] {
  const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || 1e-6;
  const flat = Math.hypot(dx, dz);
  const zx = flat < 1e-6 ? 0 : -dz / flat, zz = flat < 1e-6 ? 1 : dx / flat;
  const ux = dx / len, uy = dy / len, uz = dz / len;
  out[0] = dx; out[1] = dy; out[2] = dz; out[3] = 0;
  out[4] = -zz * uy; out[5] = zz * ux - zx * uz; out[6] = zx * uy; out[7] = 0;
  out[8] = zx; out[9] = 0; out[10] = zz; out[11] = 0;
  out[12] = ax; out[13] = ay; out[14] = az; out[15] = 1;
  return out;
}

function draw(st: State, t: Tied): void {
  if (!t.ends) return;
  const over = Math.min(1, t.t / OVER);
  while (t.h.length < 2 * (LINKS + 1)) t.h.push(st.stage.spawnMesh(t.h.length < 2 * LINKS ? ropeMesh() : postMesh(), HIDDEN));
  const y0 = SEA_Y + (RAIL[t.kind] ?? 0.6), y1 = CELL_H + 0.14;
  t.ends.forEach((e, i) => {
    // (The stern's goes a moment after the bow's.)
    const k = easeInOut(Math.max(0, Math.min(1, over * 1.25 - i * 0.25)));
    const tx = e.from.x + (e.to.x - e.from.x) * k, tz = e.from.z + (e.to.z - e.from.z) * k;
    const up = e.aboard ? y0 : y1;
    const ty = y0 + (up - y0) * k + Math.sin(Math.PI * k) * HIGH;
    const slack = 0.05 + 0.07 * Math.hypot(e.to.x - e.from.x, e.to.z - e.from.z);
    const p = (u: number): [number, number, number] => [e.from.x + (tx - e.from.x) * u, y0 + (ty - y0) * u - 4 * slack * k * u * (1 - u), e.from.z + (tz - e.from.z) * u];
    for (let j = 0; j < LINKS; j++) t.h[i * LINKS + j]!.setMatrix(k <= 0 ? HIDDEN : span(...p(j / LINKS), ...p((j + 1) / LINKS), st.m));
    const post = st.m;
    post.fill(0);
    [post[0], post[5], post[10], post[15], post[12], post[13], post[14]] = [1, 1, 1, 1, e.to.x, CELL_H, e.to.z];
    t.h[2 * LINKS + i]!.setMatrix(e.aboard ? HIDDEN : post);
  });
  t.drawn = over >= 1;
}

const drop = (t: Tied): void => {
  for (const h of t.h) h.release();
  t.h = [];
};

/** A point over a hull. */
const within = (b: HullBox, x: number, z: number): boolean => {
  const [fx, fz] = directionOf(b.heading), dx = x - b.x, dz = z - b.z;
  return Math.abs(dx * fx + dz * fz) <= b.long / 2 && Math.abs(dz * fx - dx * fz) <= b.beam / 2;
};

/** The ropes on this stage (tests, checks). */
const states = new WeakMap<LifeStage, State>();
export const ropesOn = (stage: LifeStage): { key: string; over: boolean }[] => [...(states.get(stage)?.tied ?? [])].filter(([, t]) => t.ends).map(([key, t]) => ({ key, over: t.drawn }));

export default defineSystem<State>({
  id: 'lights.sea.ropes',
  order: 48,
  create(ctx) {
    const st: State = { stage: ctx.stage, tied: new Map(), age: 0, m: new Array<number>(16).fill(0), docks: null, lay: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  update(st, dt) {
    const v = seaOf(st.stage)?.voyage, e = empireOf(st.stage);
    const seen = new Set<string>();
    st.age += dt;
    if (v?.repaired && e && !v.launching) {
      // (A dock built or taken down: every rope is looked at again.)
      if (st.docks !== v.solid) {
        st.docks = v.solid;
        for (const t of st.tied.values()) [t.x, t.t] = [NaN, OVER];
      }
      const lying: { key: string; kind: CraftKind; box: HullBox }[] = [];
      const moored = (key: string, kind: CraftKind, x: number, z: number, heading: number): void => void lying.push({ key, kind, box: { x, z, heading, long: hullOf(kind)[0], beam: hullOf(kind)[1] } });
      const at = (key: string, kind: CraftKind, x: number, z: number, heading: number): void => {
        const had = st.tied.get(key);
        seen.add(key);
        if (had && Math.abs(had.x - x) + Math.abs(had.z - z) < 1e-4) {
          if (!had.drawn && had.ends) {
            had.t += dt;
            draw(st, had);
          }
          return;
        }
        const ends = ropesOf({ x, z, heading }, hullOf(kind), v.isDock, (px, pz) => lying.some((o) => o.key !== key && within(o.box, px, pz)));
        const t: Tied = had ?? { x, z, heading, kind, ends, t: st.age < 3 ? OVER : 0, h: [], drawn: false };
        Object.assign(t, { x, z, heading, ends, drawn: false });
        if (!ends) drop(t);
        st.tied.set(key, t);
        draw(st, t);
      };
      const mine = v.craft.ship ?? 'first', held = v.helm && !v.tying;
      const lies = new Map((contentOf(e, fleet)?.ships() ?? []).map((s) => [s.ship, s]));
      for (const d of fleetOf(st.stage)) {
        const s = lies.get(d.id);
        const tied = d.id === mine && v.helm ? !held : d.doing === 'lying' || (d.doing === 'plying' && (s?.lies === 'moored' || (s?.lies === 'home' && s.out)));
        if (tied) moored(`ship:${d.id}`, d.kind, d.x, d.z, (d.yaw * 180) / Math.PI - 180);
      }
      const f = lies.get('first');
      if (f && (mine === 'first' && v.helm ? !held : !v.coming && (!f.out || f.lies === 'moored' || f.lies === 'home'))) {
        const b = f.out && mine !== 'first' ? f : v.first;
        moored('first', 'first', b.x, b.z, b.heading);
      }
      const lay = lying.reduce((n, o, i) => n + (i + 1) * (o.box.x * 1.3 + o.box.z * 1.7) + o.key.length * 97, 0);
      if (Math.abs(lay - st.lay) > 1e-3) {
        st.lay = lay;
        for (const t of st.tied.values()) if (!t.ends || t.ends.some((e) => e.aboard)) t.x = NaN;
      }
      for (const o of lying) at(o.key, o.kind, o.box.x, o.box.z, o.box.heading);
    }
    for (const [k, t] of st.tied) {
      if (seen.has(k)) continue;
      drop(t);
      st.tied.delete(k);
    }
  },
  dispose(st) {
    for (const t of st.tied.values()) drop(t);
    st.tied.clear();
  },
});
