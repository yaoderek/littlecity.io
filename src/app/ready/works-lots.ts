// Lays a block works in a prepared scene as the build bar does (Home 18): the same stamp, on the best ground near a place,
// with the light's gate on. Shared by the scenes and the tests. Owner: Home.

import type { Stage } from '@/app/lights-ready';
import { columnIndex, key, keyX, keyZ, type CellKey } from '@/core/grid';
import { onWater, WATER_SIZE, type EarnerKind, type HarbourKind } from '@/core/whole';
import { goodSites, type Harbourside } from '@/empire/lights/home/great-sites';
import { builtColumns, cellsOfKind } from '@/world/standing';
import { mayBuild } from '@/empire/light';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import type { WorkKind } from '@/empire/lights/home/works';
import { beachKeepOff } from '@/life/lights/home/market/spot';
import { islandOf } from '@/terrain/land';
import { stampWorks, type Stamp } from '@/ui/lights/works/stamp';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { applyEdit, setBuildGate } from '@/world/world';

/** The nearest square to (x, z) where this works fits (on its best ground when `good`), `apart` columns or more from `off`. */
export function lotFor(st: Stage, kind: Exclude<WorkKind | 'marketpost' | 'runway' | EarnerKind, 'fishmarket'>, x: number, z: number, o: { good?: boolean; reach?: number; off?: readonly CellKey[]; apart?: number; bar?: (x: number, z: number) => boolean } = {}): Stamp | null {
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
      const s = stampWorks(kind, key(cx, height[cx + cz * EMPIRE_SIZE]!, cz), st.b.world, st.g.terrain, shape.facts, null, (c) => keyX(c) === Math.floor(st.fire.x) && keyZ(c) === Math.floor(st.fire.z));
      if (s.no === null && (!o.good || s.good)) return s;
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

function buy(st: Stage, kind: Stamp['kind']): void {
  if (st.e.specials().some((x) => x.piece === kind && x.held > 0) || st.e.buySpecial(kind)) return;
  st.grant({ gold: st.e.specials().find((x) => x.piece === kind)?.price ?? SPECIAL[kind].price });
  if (!st.e.buySpecial(kind)) throw new Error(`the ${kind} was not bought`);
}
function lay(st: Stage, s: Stamp): void {
  let w = st.b.world;
  for (const e of s.edits) w = applyEdit(w, st.g.terrain, e);
  st.b.world = w;
  st.look();
}

/** Lays it (bought first, the gold found for it), and gives its producer's key once the rules have seen it. */
export function layWorks(st: Stage, s: Stamp): string {
  buy(st, s.kind);
  lay(st, s);
  const key = `${s.kind}@${s.house}`;
  if (!st.e.producers().some((p) => p.key === key)) throw new Error(`layWorks: ${key} is not working (${st.e.producers().map((p) => p.key).join(' ')})`);
  return key;
}

/** (Home 30) Her harbour's water in a prepared scene, by its blocks: nothing right in front of a pier or a slip. */
export function harbourOf(st: Stage): Harbourside {
  const height = islandOf(st.b.world, st.g.terrain).height, columns = builtColumns(st.b.world);
  const at = (x: number, z: number): number => (x < 2 || z < 2 || x >= EMPIRE_SIZE - 2 || z >= EMPIRE_SIZE - 2 ? -1 : height[x + z * EMPIRE_SIZE]!);
  const ways = st.e.yards().flatMap((y) => (y.pieces ?? []).filter((p) => p.kind === 'slip').map((p) => ({ x: p.x + 0.5 + (-p.dz - p.dx) / 2, z: p.z + 0.5 + (p.dx - p.dz) / 2, dx: p.dx, dz: p.dz, n: p.n, w: 2 })));
  const docks = cellsOfKind(st.b.world, 'dock');
  return {
    water: (x, z) => at(x, z) === 0,
    land: (x, z) => at(x, z) > 0,
    free: (x, z) => !columns.has(columnIndex(x, z)) && st.field.clear(x, z) && !docks.some((c) => Math.abs(keyX(c) - x) < 3 && Math.abs(keyZ(c) - z) < 3),
    ways,
  };
}

/** (Home 30) Sets one of her harbour's buildings down near a place, bought as she buys it. Null: no room. */
export function setDown(st: Stage, kind: HarbourKind | EarnerKind | 'runway', near: { x: number; z: number }): CellKey | null {
  let lot: Stamp | null = null;
  if (onWater(kind)) {
    const h = harbourOf(st), s = goodSites(kind, h, near, 1)[0];
    if (s) {
      const { l } = WATER_SIZE[kind], x = Math.floor(s.x + (s.dx * l) / 2), z = Math.floor(s.z + (s.dz * l) / 2);
      lot = stampWorks(kind, key(x, 0, z), st.b.world, st.g.terrain, st.look().shape.facts, null, undefined, h);
    }
  } else {
    // (Clear of the landing's beach: its wreck, its cargo and its fire.)
    const beach = beachKeepOff(st.g.terrain, st.g.plan.landing, st.seed);
    lot = lotFor(st, kind, near.x, near.z, { bar: (x, z) => beach.some((o) => Math.hypot(x + 0.5 - o.x, z + 0.5 - o.z) < o.r + 1) });
  }
  if (!lot || lot.no) return null;
  buy(st, kind);
  lay(st, lot);
  return lot.house;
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
