// What is set out at her Boatyards (Sea 43): on the Docks built onto one, boats bottom up on trestles, sails hung to dry, spars
// and buoys, more of them the more Docks she builds; at the paint shop a staff with a pennant for each level. The house is a
// building's (src/gen/boatyard); the hull on the slip and her launch are the shipyards' own (../../ships/yard.system.ts).
// Owner: Sea. Nothing here moves: placed when a yard changes, never touched again.

import { CELL_H, keyX, keyZ, type CellKey } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { isBoathouse, type Boatyard } from '@/empire/lights-api';
import { slipCells } from '@/empire/lights/sea/boatyard';
import { defineSystem, type LifeStage } from '@/life/api';
import { dropsOf, type Stood } from '@/life/mischief/drops';
import { place } from '@/life/motion/pose';
import { boatyardStaff, boatyardThing, STAFF_AT } from '@/parts/lights/boatyard';
import { wholeFrame } from '@/parts/lights/whole-works';
import { shipsOf } from '../../ships/show';

/** One thing to this many Docks. */
const EVERY = 2;

interface State {
  yards: Map<string, { k: string; made: Stood[] }>;
  read: unknown;
}

const release = (y: { made: Stood[] }): void => y.made.forEach((h) => h.release());

/** The Docks things stand on: none against the slip's own sides while there are others (the wrights walk there), none beside another thing. */
export function thingSpots(y: Pick<Boatyard, 'house' | 'rot' | 'onto'>): CellKey[] {
  const slip = slipCells(y.house, y.rot);
  const near = (a: CellKey, b: CellKey): boolean => Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b)) <= 1;
  const want = Math.floor(y.onto.length / EVERY), out: CellKey[] = [];
  for (const mayTouch of [false, true])
    for (const c of y.onto) if (out.length < want && !out.some((o) => near(o, c)) && (mayTouch || !slip.some((s) => near(s, c)))) out.push(c);
  return out;
}

function make(stage: LifeStage, y: Boatyard): Stood[] {
  const f = wholeFrame(y.house, y.rot), cos = Math.cos(f.yaw), sin = Math.sin(f.yaw);
  const made: Stood[] = [], drops = dropsOf(stage);
  const put = (mesh: MeshData, at: Mat4Like): void => {
    const s = drops.stand({ mesh: () => mesh, at, on: drops.foot(at[12]!, at[13]!, at[14]!) });
    s.look(drops.sound(s.on));
    made.push(s);
  };
  const [sx, , sz] = STAFF_AT;
  if (y.slip > 0) put(boatyardStaff(y.slip), place(f.x + sx * cos + sz * sin, f.y, f.z - sx * sin + sz * cos, f.yaw));
  thingSpots(y).forEach((c, i) => {
    put(boatyardThing(i), place(keyX(c) + 0.5, CELL_H, keyZ(c) + 0.5, f.yaw + (i % 2 ? Math.PI / 2 : 0)));
  });
  return made;
}

export default defineSystem<State>({
  id: 'lights.sea.boatyard',
  order: 45,
  create: () => ({ yards: new Map(), read: null }),
  sync(st, _next, _prev, ctx) {
    // (Fighting 39: a Dock gone, what stood on it falls.)
    const drops = dropsOf(ctx.stage);
    for (const y of st.yards.values()) for (const s of y.made) s.look(drops.sound(s.on));
  },
  update(st, _dt, _signals, ctx) {
    const all = shipsOf(ctx.stage)?.director.yards ?? null;
    if (all === st.read) return;
    st.read = all;
    const seen = new Set<string>();
    for (const y of all ?? []) {
      if (!isBoathouse(y)) continue;
      seen.add(y.key);
      const k = `${y.slip}|${y.onto.join()}`, was = st.yards.get(y.key);
      if (was?.k === k) continue;
      if (was) release(was);
      st.yards.set(y.key, { k, made: make(ctx.stage, y) });
    }
    for (const [k, y] of st.yards)
      if (!seen.has(k)) {
        release(y);
        st.yards.delete(k);
      }
  },
  dispose(st) {
    for (const y of st.yards.values()) release(y);
    st.yards.clear();
  },
});
