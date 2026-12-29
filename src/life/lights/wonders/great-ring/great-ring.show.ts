// The last ring as it stands (World 24): its drawn walls, gatehouses, citadels and ruins (./great-ring.meshes.ts) over the
// land and the blocks its recipe laid (../great-lighthouse.ts), and what a ball strikes of them. Owner: World.
//
// Drawn by distance: a stretch is made when the eye comes within its reach, and let go past it. A town of hers from before
// the ring stands where it stood: the wall is open there, so nothing of hers is ever walled in or built over.

import { CELL_H, columnIndex, SIZE_X } from '@/core/grid';
import { translation } from '@/core/mat4';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import type { ShapePlan } from '@/resolve/plan';
import { CHART_SIZE } from '@/world/big/chart';
import { standSolid } from '../../fighting/blast/solid';
import { lookingFrom } from '../../fighting/sight';
import { CITADELS, GATES, MID, OUTER, placeOf, ringLand, RUINS } from '../great-lighthouse.plan';
import { RINGS, ruinsMesh, SLICE, stretches, stretchMesh, type Stretch } from './great-ring.meshes';

/** Columns from the eye to the middle within which it is drawn, and past which it is let go. */
const NEAR = 640, FAR = 670;
const LOOK = 0.5;

interface State {
  stage: LifeStage;
  /** Slices (by ring and bearing) her own pieces stand in; null: this world has no ring. */
  hers: Set<string> | null;
  asked: boolean;
  drawn: InstanceHandle[];
  solids: string[];
  look: number;
}

const slice = (ring: number, bearing: number): string => `${ring}:${Math.floor((((bearing % 360) + 360) % 360) / SLICE)}`;

/** The slices whose ground is not the ring's own: hers was kept there (src/world/big/relay.ts). */
function hersOn(shape: ShapePlan): Set<string> | null {
  if (SIZE_X !== CHART_SIZE) return null;
  const h = shape.terrain.height, land = (x: number, z: number): number => h[columnIndex(Math.floor(x), Math.floor(z))]!;
  const open = new Set<string>();
  let same = 0, all = 0;
  RINGS.forEach((w, k) => {
    for (let b = 0; b < 360; b += SLICE / 4) for (let r = w.in + 2; r < w.out - 1.5; r += 1) {
      const p = placeOf({ bearing: b, r }), want = ringLand(Math.floor(p.x) + 0.5, Math.floor(p.z) + 0.5);
      all++;
      if (land(p.x, p.z) === want) same++;
      else open.add(slice(k, b));
    }
  });
  // (A world with no ring in it: a map of a test, a chart of before.)
  return same > all / 2 ? open : null;
}

function solidsOf(st: State): void {
  const say = (id: string, s: Parameters<typeof standSolid>[1]): void => {
    standSolid(id, s);
    if (s) st.solids.push(id);
  };
  RINGS.forEach((w, k) => {
    const stands = (b: number): boolean => !st.hers!.has(slice(k, b));
    stretches(w).forEach((s, i) => {
      const top = w.crest * CELL_H, whole = [0, 0.25, 0.5, 0.75, 1].every((t) => stands(s.from + (s.to - s.from) * t));
      const shape = { x: MID.x, z: MID.z, foot: 0, outline: [[w.out, 0], [w.out - w.lean, top]] as const, inner: [[w.in, 0], [w.in + w.lean, top]] as const };
      if (whole && ![...st.hers!].some((q) => q.startsWith(`${k}:`))) return say(`ring-${k}-${i}`, { ...shape, arc: { bearing: (s.from + s.to) / 2, half: (s.to - s.from) / 2 } });
      for (let b = s.from + SLICE / 2, n = 0; b < s.to; b += SLICE, n++) if (stands(b)) say(`ring-${k}-${i}-${n}`, { ...shape, arc: { bearing: b, half: SLICE / 2 } });
    });
    for (const g of GATES) {
      if ((g.ring === 'outer') !== (w === OUTER)) continue;
      const mid = (w.in + w.out) / 2, deg = 180 / Math.PI / mid, wide = w === OUTER ? 9 : 4;
      for (const side of [-1, 1]) say(`ring-${g.id}-${side}`, { x: MID.x, z: MID.z, foot: 0, outline: [[w.out + 1.5, 0], [w.out - 1, (g.top + 5) * CELL_H]], inner: [[w.in - 1.5, 0], [w.in + 1, (g.top + 5) * CELL_H]], arc: { bearing: g.bearing + side * (g.half + wide / 2) * deg, half: (wide / 2) * deg } });
    }
  });
  for (const c of CITADELS) say(`ring-${c.id}`, { x: MID.x, z: MID.z, foot: 0, outline: [[102.5, 0], [99.5, (c.peak - 16) * CELL_H]], inner: [[86.5, 0], [89, (c.peak - 16) * CELL_H]], arc: { bearing: c.bearing, half: ((c.wide / 2 / 95) * 180) / Math.PI } });
  for (const u of RUINS) {
    const p = placeOf(u);
    say(`ring-${u.id}`, { x: p.x, z: p.z, foot: 0, outline: [[u.rad, 0], [u.rad * 0.85, u.top * CELL_H]] });
  }
}

const drop = (st: State): void => void st.drawn.splice(0).forEach((h) => h.release());

export default defineSystem<State>({
  id: 'lights.wonders.great-ring',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, hers: null, asked: false, drawn: [], solids: [], look: 0 }),
  sync(st, next) {
    if (st.asked) return;
    st.asked = true;
    st.hers = hersOn(next.shape);
    if (st.hers) solidsOf(st);
  },
  update(st, dt) {
    if (!st.hers || (st.look -= dt) > 0) return;
    st.look = LOOK;
    const from = lookingFrom(st.stage), d = from ? Math.hypot(from.x - MID.x, from.z - MID.z) : Infinity;
    if (d > (st.drawn.length ? FAR : NEAR)) return drop(st);
    if (st.drawn.length) return;
    const m = translation(MID.x, 0, MID.z), stands = (k: number) => (b: number): boolean => !st.hers!.has(slice(k, b));
    RINGS.forEach((w, k) => stretches(w).forEach((s: Stretch) => st.drawn.push(st.stage.spawnMesh(stretchMesh(s, stands(k)), m))));
    st.drawn.push(st.stage.spawnMesh(ruinsMesh(), m));
  },
  dispose(st) {
    drop(st);
    for (const id of st.solids.splice(0)) standSolid(id, null);
  },
});
