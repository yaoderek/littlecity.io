// Lays a block works in a prepared scene as the build bar does (Home 18): the same stamp, on the best ground near a place,
// with the light's gate on. Shared by the scenes and the tests. Owner: Home.

import type { Stage } from '@/app/lights-ready';
import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import type { WorkKind } from '@/empire/lights/home/works';
import { isWhole } from '@/core/whole';
import { beachKeepOff } from '@/life/lights/home/market/spot';
import { islandOf } from '@/terrain/land';
import { stampWorks, type Stamp } from '@/ui/lights/works/stamp';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { applyEdit, setBuildGate } from '@/world/world';

/** The nearest square to (x, z) where this works fits (on its best ground when `good`), `apart` columns or more from `off`. */
export function lotFor(st: Stage, kind: WorkKind, x: number, z: number, o: { good?: boolean; reach?: number; off?: readonly CellKey[]; apart?: number; bar?: (x: number, z: number) => boolean } = {}): Stamp | null {
  const { shape } = st.look();
  const height = islandOf(st.b.world, st.g.terrain).height;
  const r = o.reach ?? 24, apart = o.apart ?? 5;
  const near: [number, number][] = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) near.push([dx, dz]);
  near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[0] - b[0] || a[1] - b[1]);
  // (Only near rock is a quarry worth trying: land two levels up within four columns.)
  const at = (x: number, z: number): number => height[x + z * EMPIRE_SIZE] ?? 0;
  const rock = (x: number, z: number): boolean => {
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (at(x + dx, z + dz) >= at(x, z) + 2) return true;
    return false;
  };
  setBuildGate((e) => mayBuild(st.field, e));
  try {
    for (const [dx, dz] of near) {
      const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz;
      if (cx < 1 || cz < 1 || cx >= EMPIRE_SIZE - 1 || cz >= EMPIRE_SIZE - 1) continue;
      if (o.off?.some((c) => Math.max(Math.abs(keyX(c) - cx), Math.abs(keyZ(c) - cz)) < apart)) continue;
      if (at(cx, cz) <= 0 || o.bar?.(cx, cz) || !st.field.clear(cx, cz) || (kind === 'quarry' && !rock(cx, cz))) continue;
      const s = stampWorks(kind, key(cx, height[cx + cz * EMPIRE_SIZE]!, cz), st.b.world, st.g.terrain, shape.facts, undefined, null, (c) => keyX(c) === Math.floor(st.fire.x) && keyZ(c) === Math.floor(st.fire.z));
      if (s.no === null && (!o.good || s.good)) return s;
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/** Lays it (a Brickworks or a Factory bought first, the gold found for it), and gives its producer's key once the rules have seen it. */
export function layWorks(st: Stage, s: Stamp): string {
  if (isWhole(s.kind) && !st.e.specials().some((x) => x.piece === s.kind && x.held > 0) && !st.e.buySpecial(s.kind)) {
    st.grant({ gold: SPECIAL[s.kind].price });
    if (!st.e.buySpecial(s.kind)) throw new Error(`layWorks: the ${s.kind} was not bought`);
  }
  let w = st.b.world;
  for (const e of s.edits) w = applyEdit(w, st.g.terrain, e);
  st.b.world = w;
  st.look();
  const key = `${s.kind}@${s.house}`;
  if (!st.e.producers().some((p) => p.key === key)) throw new Error(`layWorks: ${key} is not working (${st.e.producers().map((p) => p.key).join(' ')})`);
  return key;
}

/** Lays one works of the kind for each of `levels` near the fire, each built up to its level, `apart` columns between (Home 19's scenes). */
export function row(st: Stage, kind: WorkKind, levels: readonly number[], apart: number, off: readonly CellKey[] = []): { x: number; z: number; cells: CellKey[]; round: [number, number, number][] } {
  const cells: CellKey[] = [];
  // (Clear of the landing's fire, so neither stands before the other.)
  const fire = key(Math.floor(st.fire.x), 0, Math.floor(st.fire.z));
  // (And of the beach's wreck and cargo.)
  const beach = beachKeepOff(st.g.terrain, st.g.plan.landing, st.seed);
  // (And with open ground round it, so no house hides it.)
  const crowded = (x: number, z: number): boolean => {
    for (let dz = -4; dz <= 5; dz++) for (let dx = -4; dx <= 5; dx++) if (!cells.some((c) => keyX(c) === x + dx && keyZ(c) === z + dz) && st.b.onTerrain(x + dx, z + dz) > st.b.ground(x + dx, z + dz) + 1) return true;
    return false;
  };
  const bar = (x: number, z: number): boolean => crowded(x, z) || beach.some((o) => Math.hypot(x + 0.5 - o.x, z + 0.5 - o.z) < o.r + 3);
  let near = { x: st.fire.x, z: st.fire.z };
  for (const level of levels) {
    const lot = lotFor(st, kind, near.x, near.z, { off: [...off, ...cells, fire], apart, bar });
    if (!lot) throw new Error(`row: no room for a ${kind}`);
    const at = layWorks(st, lot);
    for (let l = 1; l < level; l++) if (!st.e.growWork(at)) throw new Error(`row: the ${kind} was not built up to ${level}`);
    cells.push(lot.house, ...lot.yard);
    near = { x: keyX(lot.house), z: keyZ(lot.house) };
  }
  const mid = (v: number[]): number => (Math.min(...v) + Math.max(...v)) / 2 + 0.5;
  const round = cells.flatMap((c) => [[keyX(c) - 0.5, 0.6, keyZ(c) - 0.5], [keyX(c) + 1.5, 0.6, keyZ(c) + 1.5], [keyX(c) + 0.5, 4.4, keyZ(c) + 0.5]] as [number, number, number][]);
  return { x: mid(cells.map(keyX)), z: mid(cells.map(keyZ)), cells, round };
}
