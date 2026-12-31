// Her town as an attack from the sea sees it (Fighting 30). Pure.
//
//   targets   what can be broken: what earns, the houses, the shipyards; each by the cell its damage is told by
//   guns      what fires back by itself: a Cannon, what it grows into, a Mortar (Fighting 40: src/core/guns.ts); a Tower's lookouts and a castle's garrison with a light gun on top (one a
//             tower, however wide); (Home 46) a Sea fort's heavy guns, a ring of water off her shore. (Her armed ships in harbour fire by the fleet's own rules: ../fleet, at any foe in their reach.)
//   walls     columns of Wall: a ball whose way to a building crosses one comes down on the wall instead
//   stations  open water off the harbour where a ship can lie and reach her buildings, each with its way in from the sea

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { GUN_KINDS, isGun, type GunPiece } from '@/core/guns';
import type { Kind } from '@/core/kinds';
import type { World } from '@/core/world';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import type { Ctx } from '@/empire/lights/shared/context';
import { craftSea } from '@/empire/voyage/solid';
import { cellsOfKind } from '@/world/standing';
import { ruinUninhabitable } from '@/world/damage';

/** Columns round the middle of her town that are the town; past it a building is an outpost no attack here is after. */
export const TOWN_R = 44;

export interface Target {
  cell: CellKey;
  kind: string;
  x: number;
  y: number;
  z: number;
  /** Gold a second it earns. */
  rate: number;
}
/** A Sea fort's guns: the height they fire from, how far out of its middle they stand, columns past the town's edge it still guards. */
export const FORT = { y: 2.6, out: 2.5, past: 12 } as const;
export type GunKind = GunPiece | 'tower' | 'keep' | 'seafort';
export interface TownGun {
  key: string;
  kind: GunKind;
  cell: CellKey;
  x: number;
  y: number;
  z: number;
}
export interface TownSeen {
  at: { x: number; z: number };
  targets: Target[];
  guns: TownGun[];
  walls: Map<number, CellKey>;
}

export const colOf = (x: number, z: number): number => Math.floor(x) * 4096 + Math.floor(z);
const mid = (c: CellKey): { x: number; z: number } => ({ x: keyX(c) + 0.5, z: keyZ(c) + 0.5 });
/** The top of a cell, its middle. */
export const topOf = (c: CellKey): { x: number; y: number; z: number } => ({ ...mid(c), y: (keyY(c) + 0.8) * CELL_H });
const sound = (w: World, c: CellKey): boolean => !ruinUninhabitable(w.blocks.get(c)?.ruin);

/** The highest cell of each clump of touching columns of a kind of hers, with how many blocks it has. */
function clumps(ctx: Ctx, w: World, kind: Kind, near: (x: number, z: number) => boolean): { top: CellKey; n: number }[] {
  const cols = new Map<number, { top: CellKey; n: number }>();
  for (const c of cellsOfKind(w, kind)) {
    if (!near(keyX(c), keyZ(c)) || !sound(w, c) || !ctx.owner?.mine([c])) continue;
    const k = colOf(keyX(c), keyZ(c)), was = cols.get(k);
    if (!was) cols.set(k, { top: c, n: 1 });
    else {
      was.n++;
      if (keyY(c) > keyY(was.top)) was.top = c;
    }
  }
  const out: { top: CellKey; n: number }[] = [];
  while (cols.size) {
    const [first] = cols.keys();
    const open = [first!], got: { top: CellKey; n: number }[] = [];
    while (open.length) {
      const k = open.pop()!, c = cols.get(k);
      if (!c) continue;
      cols.delete(k);
      got.push(c);
      open.push(k + 1, k - 1, k + 4096, k - 4096);
    }
    out.push({ top: got.reduce((a, b) => (keyY(b.top) > keyY(a.top) ? b : a)).top, n: got.reduce((a, b) => a + b.n, 0) });
  }
  return out;
}

/** Blocks of marble that make a castle with a garrison (a lone pillar is not one). */
const KEEP = 8;

/** Her town now, or null: nothing of hers stands. */
export function townSeen(ctx: Ctx): TownSeen | null {
  const w = ctx.world, home = ctx.homeTownsAt[0];
  if (!w || !home) return null;
  const inTown = (x: number, z: number): boolean => Math.hypot(x - home.x, z - home.z) <= TOWN_R;
  const targets = new Map<CellKey, Target>();
  const add = (cell: CellKey, kind: string, rate: number): void => {
    const p = mid(cell);
    if (!inTown(p.x, p.z) || targets.has(cell) || !w.blocks.has(cell) || !sound(w, cell)) return;
    targets.set(cell, { cell, kind, x: p.x, y: (keyY(cell) + 0.8) * CELL_H, z: p.z, rate });
  };
  for (const f of ctx.found) {
    const p = ctx.byKey.get(f.key);
    // (Its anchor is a cell of its own; its `at`, where the gold rises, may be the street.)
    if (f.kind !== 'route') add(f.anchor, f.kind, p?.rate ?? 0);
  }
  for (const y of ctx.yardList) add(y.at, 'shipyard', 0);
  for (const h of ctx.homeList) add(h.door, 'house', 0);
  if (targets.size === 0) return null;
  let x = 0, z = 0;
  for (const t of targets.values()) [x, z] = [x + t.x, z + t.z];
  return { at: { x: x / targets.size, z: z / targets.size }, targets: [...targets.values()], ...defences(ctx, w, inTown) };
}

function defences(ctx: Ctx, w: World, inTown: (x: number, z: number) => boolean): Pick<TownSeen, 'guns' | 'walls'> {
  const guns: TownGun[] = [];
  const top = (c: CellKey, kind: GunKind): void => void guns.push({ key: `${kind}@${c}`, kind, cell: c, ...mid(c), y: (keyY(c) + 1) * CELL_H });
  for (const kind of GUN_KINDS) for (const c of cellsOfKind(w, kind)) if (inTown(keyX(c), keyZ(c)) && sound(w, c) && ctx.owner?.mine([c])) top(c, kind);
  for (const t of clumps(ctx, w, 'tower', inTown)) top(t.top, 'tower');
  for (const k of clumps(ctx, w, 'marble', inTown)) if (k.n >= KEEP) top(k.top, 'keep');
  // (Home 46: it stands off the shore, so a little past the town's edge is its harbour still.)
  const home = ctx.homeTownsAt[0];
  for (const f of ctx.realm?.standing('seafort') ?? [])
    if (home && Math.hypot(f.x - home.x, f.z - home.z) <= TOWN_R + FORT.past) guns.push({ key: `seafort@${f.first}`, kind: 'seafort', cell: f.first, x: f.x, y: FORT.y, z: f.z });
  const walls = new Map<number, CellKey>();
  for (const c of cellsOfKind(w, 'wall')) {
    if (!inTown(keyX(c), keyZ(c)) || !sound(w, c)) continue;
    const k = colOf(keyX(c), keyZ(c)), was = walls.get(k);
    if (was === undefined || keyY(c) > keyY(was)) walls.set(k, c);
  }
  return { guns, walls };
}

/** (Home 31) What of the town's defence these cells of hers are (a gun, a tower, a castle, her wall), or null. */
export function defendsWith(ctx: Ctx, cells: readonly CellKey[]): Exclude<GunKind, 'seafort'> | 'wall' | null {
  const w = ctx.world, home = ctx.homeTownsAt[0];
  if (!w || !home || !cells.some((c) => DEFEND.has(w.blocks.get(c)?.kind ?? ''))) return null;
  const { guns, walls } = defences(ctx, w, (x, z) => Math.hypot(x - home.x, z - home.z) <= TOWN_R);
  const own = new Set(cells);
  // (Fighting 40: a gun of hers past the town's edge is a gun still.)
  const lone = cells.length === 1 ? w.blocks.get(cells[0]!)?.kind : undefined;
  // (A Sea fort is told of by its own card: src/ui/lights/works/great-ui.ts.)
  const sort = guns.find((g) => own.has(g.cell))?.kind;
  return (sort === 'seafort' ? null : sort) ?? (isGun(lone) && sound(w, cells[0]!) ? lone : null) ?? (cells.some((c) => walls.get(colOf(keyX(c), keyZ(c))) !== undefined && w.blocks.get(c)?.kind === 'wall') ? 'wall' : null);
}
const DEFEND: ReadonlySet<string> = new Set([...GUN_KINDS, 'tower', 'marble', 'wall']);

/** The wall of hers a ball from (x, z) to the target meets in its last `reach` columns, or null. */
export function wallOnWay(walls: ReadonlyMap<number, CellKey>, from: { x: number; z: number }, to: { x: number; z: number }, reach = 7): CellKey | null {
  if (walls.size === 0) return null;
  const dx = from.x - to.x, dz = from.z - to.z, d = Math.hypot(dx, dz) || 1;
  for (let k = 0.5; k <= Math.min(reach, d); k += 0.5) {
    const c = walls.get(colOf(to.x + (dx / d) * k, to.z + (dz / d) * k));
    if (c !== undefined) return c;
  }
  return null;
}

/** Where a ship lies to fire on her town, and where it comes from. */
export interface Station {
  x: number;
  z: number;
  from: { x: number; z: number };
}

/** Columns off the nearest building a ship lies; the way out to sea it is looked for along; between two ships; and how far off the first the others lie. */
export const LIE = { near: 14, far: 19, lane: 46, least: 16, apart: 7.5, beside: 18 } as const;

/** They come at the harbour front where her guns stand, not round the back: guns within this many columns of a station count for it. */
const GUNNED = 19;

/** Up to `n` stations off her town, the best harbour front first: open water in reach of her buildings, a clear way in. */
export function stationsOff(ctx: Ctx, t: TownSeen, n: number, reach: number): Station[] {
  const sea = craftSea(ctx.isWater, ctx.world);
  if (!sea) return [];
  const wet = (x: number, z: number): boolean => sea(Math.floor(x), Math.floor(z));
  const roomy = (x: number, z: number, r: number): boolean => {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!wet(x + dx, z + dz)) return false;
    return true;
  };
  const guns = t.guns.length;
  const found: (Station & { score: number })[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a);
    for (let d = 4; d <= TOWN_R + LIE.far; d += 1.5) {
      const x = t.at.x + ux * d, z = t.at.z + uz * d;
      if (!wet(x, z)) continue;
      let near = Infinity, inReach = 0;
      for (const q of t.targets) {
        const e = Math.hypot(q.x - x, q.z - z);
        near = Math.min(near, e);
        if (e <= reach) inReach++;
      }
      if (near < LIE.near || !roomy(x, z, 2)) continue;
      if (near > LIE.far) break;
      // The way in: straight out from the town, as far as it is open.
      let far = 0;
      for (let k = 2; k <= LIE.lane; k += 2) {
        if (!roomy(x + ux * k, z + uz * k, 1)) break;
        far = k;
      }
      if (far < LIE.least) continue;
      found.push({ x, z, from: { x: x + ux * far, z: z + uz * far }, score: Math.min(inReach, 12) + far / 20 + (guns ? (8 * t.guns.filter((g) => Math.hypot(g.x - x, g.z - z) <= GUNNED).length) / guns : 0) });
      break;
    }
  }
  found.sort((p, q) => q.score - p.score);
  const out: Station[] = [];
  const first = found[0];
  if (!first) return out;
  // The others beside the first: they come as one fleet, never from all round.
  for (const s of [first, ...found.slice(1).sort((p, q) => Math.hypot(p.x - first.x, p.z - first.z) - Math.hypot(q.x - first.x, q.z - first.z))]) {
    if (out.length >= n) break;
    if (out.every((o) => Math.hypot(o.x - s.x, o.z - s.z) >= LIE.apart)) out.push({ x: s.x, z: s.z, from: s.from });
  }
  // A narrow harbour has few ways straight in: the rest lie beside those, and come in after them.
  for (let r = LIE.apart; r <= LIE.beside && out.length < n; r += 1.5)
    for (let i = 0; i < 16 && out.length < n; i++) {
      const a = (i / 16) * Math.PI * 2, x = first.x + Math.sin(a) * r, z = first.z + Math.cos(a) * r;
      if (!roomy(x, z, 2) || out.some((o) => Math.hypot(o.x - x, o.z - z) < LIE.apart)) continue;
      const near = t.targets.reduce((d, q) => Math.min(d, Math.hypot(q.x - x, q.z - z)), Infinity);
      if (near < LIE.near || near > LIE.far) continue;
      const from = startBeside(first.from, { x, z }, out, roomy);
      if (from) out.push({ x, z, from });
    }
  return out;
}

/** Open water by the first's start, clear of where the others start, with a straight open way from it to the station. */
function startBeside(at: { x: number; z: number }, to: { x: number; z: number }, out: readonly Station[], roomy: (x: number, z: number, r: number) => boolean): { x: number; z: number } | null {
  const open = (x: number, z: number): boolean => {
    const n = Math.ceil(Math.hypot(to.x - x, to.z - z) / 2);
    for (let k = 1; k < n; k++) if (!roomy(x + ((to.x - x) * k) / n, z + ((to.z - z) * k) / n, 1)) return false;
    return true;
  };
  for (let r = LIE.apart; r <= LIE.beside * 1.5; r += 2)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
      if (roomy(x, z, 2) && out.every((o) => Math.hypot(o.from.x - x, o.from.z - z) >= LIE.apart) && open(x, z)) return { x, z };
    }
  return null;
}

/** The guns of her ships lying in or by her harbour: how strong the fleet is that an attack has to reckon with. */
export const fleetGuns = (ctx: Ctx): number => ctx.s.ships.reduce((n, s) => n + (s.state === 'idle' ? SHIP_WAR.guns[s.kind] : 0), 0);
