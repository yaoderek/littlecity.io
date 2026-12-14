// (Sea 16) Where a first pier would count: runs of three squares of water straight out from the shore that the
// rules' own test passes (`pierFrame`, `liesAt`, `afloat` of src/empire/lights/sea/steps.ts: her hull afloat
// alongside the pier's head), tried before anything is marked. Pure: the guide marks the nearest
// (src/ui/lights/guide), and the prepared scenes build it (./scenes.ts). (Sea 16b) Nearest as she would be
// brought round to it, over water: never a run a short line away across a spit she would sail all round. Never
// one that closes water (`closesWater`): laid, it walls off a way from home (Sea 19c's lane search, keepoff.ts
// `layRound`) or leaves less than a cog's beam between its head and the far shore. (Sea 16c) In sight first: a run
// whose squares and her lying alongside no building or hill hides from the view the town opens on (`HOME_VIEW`,
// `runInSight`) comes before a nearer one that is hidden; then the nearest. (Sea 19g) Never one where a lane from
// her berth there (`pierLanes`, laid as the game lays it) ends more than SHORT columns off her hull lying alongside
// (`offLie`): her ships come right in to the pier, never stop short of it. (Sea 19h) The guide and the scenes look
// with one search over one sea (`herRuns`), and the guide asks for it after the frame (`pierSearch`): never inside an
// edit or a tap. Owner: Sea.

import { CELL_H, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import type { Found } from '@/empire/lights/home/gold';
import { afloat, homeBerth, liesAt, pierFrame, type PierLie } from '@/empire/lights/sea/steps';
import { layRound, type DrawnWay } from '@/empire/voyage/keepoff';
import { directionOf, headingOf, hullOf, HULL, type Solid } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { SeaRoute } from '@/life/lights/towns/trader';
import { traderWay } from '@/world/big/towns';

export interface P2 {
  x: number;
  z: number;
}

export interface PierGround {
  /** Open sea there (in bounds, the ground at the water's level). */
  water(x: number, z: number): boolean;
  /** Dry land there. */
  land(x: number, z: number): boolean;
  /** A piece stands in that cell. */
  block(c: CellKey): boolean;
}

const SIDES: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Columns a pier's squares keep off the wreck where she lies on the beach (under and beside her hull), from her middle. */
export const WRECK_CLEAR = 3;
/** (Sea 16b) Water kept between a pier's squares and the wreck's hull, where her heading is known (columns). */
export const HULL_CLEAR = 1;

/** (Sea 16b) What a run must leave open: the solid a craft meets now, and the ways from home (`pierSea`). */
export interface PierSea {
  /** Solid to a craft before the run is laid (land, what is built in the water, the wrecks at sea). */
  solid: Solid;
  /** The ways her ships and the trader sail from her berth to the towns, as drawn before the run is laid. */
  lanes: readonly DrawnWay[];
  /** (Sea 19g) What the sea is made of, to lay the ways from a run's own berth (`pierLanes`). */
  ground?: { size: number; height: Uint8Array; atSea: readonly number[]; wrecks: readonly P2[]; towns: readonly { berth: P2 }[] };
}

/**
 * (Sea 16b) The sea a first pier must leave open: the solid of the land and of `blocks` (any at the water's level, or
 * standing in water), and a way from `from` (her berth) to each town's berth as the trader's are laid
 * (src/world/big/towns.ts `traderWay`), at most three.
 */
export function pierSea(o: { size: number; height: Uint8Array; blocks: Iterable<CellKey>; wrecks?: readonly P2[]; from: P2; towns: readonly { berth: P2 }[] }): PierSea {
  const atSea: number[] = [];
  for (const c of o.blocks) {
    const x = keyX(c), z = keyZ(c);
    if (x >= 0 && z >= 0 && x < o.size && z < o.size && (keyY(c) === 0 || o.height[x + z * o.size] === 0)) atSea.push(x + z * o.size);
  }
  const solid = solidOf(o.size, o.height, atSea, o.wrecks ?? []).solid;
  const col = (p: P2): number => Math.floor(p.x) + Math.floor(p.z) * o.size;
  const from = col(o.from), set = new Set(atSea);
  const lanes: DrawnWay[] = [];
  for (const t of o.towns) {
    const way = traderWay(o.height, o.size, set, from, col(t.berth));
    if (way && way.length > 1) lanes.push(SeaRoute.fromColumns([from, ...way], o.size));
    if (lanes.length === 3) break;
  }
  return { solid, lanes, ground: { size: o.size, height: o.height, atSea, wrecks: o.wrecks ?? [], towns: o.towns } };
}

/** (Sea 19h) What her pier is looked for in, as the guide and the scenes alike gather it (`herRuns`). */
export interface HerTown {
  /** The world's ground heights (0 water), size × size. */
  height: Uint8Array;
  /** What stands in the world. */
  blocks: { keys(): Iterable<CellKey>; has(c: CellKey): boolean };
  /** The world's finds (the plan's): the wrecks among them are solid at sea. */
  finds: readonly { kind: string; x: number; z: number }[];
  /** Her berth now, or null (no sea: no run is refused for the ways from home). */
  from: P2 | null;
  /** The towns whose ways from home must stay open. */
  towns: readonly { berth: P2 }[];
  /** The wreck as the beach lays her (her heading too). */
  wreck: P2 & { yaw?: number };
}

/**
 * (Sea 19h) The runs that would make her a pier in `town`, in sight from the home view first, at most `max`: the one
 * search for the guide's squares (src/ui/lights/guide) and the scenes' `herPier` (./scenes.ts). Its sea is built here
 * for both (`pierSea`, the wrecks among the finds), so the squares marked are the runs the scenes and tests check.
 */
export function herRuns(town: HerTown, max: number): P2[][] {
  const h = town.height, size = Math.round(Math.sqrt(h.length));
  const inb = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const ground: PierGround = { water: (x, z) => inb(x, z) && h[x + z * size] === 0, land: (x, z) => inb(x, z) && h[x + z * size]! > 0, block: (c) => town.blocks.has(c) };
  const wrecks = town.finds.filter((f) => f.kind === 'wreck');
  const sea = town.from ? pierSea({ size, height: h, blocks: town.blocks.keys(), wrecks, from: town.from, towns: town.towns }) : null;
  const view = { ...HOME_VIEW, top: columnTops(size, h, town.blocks.keys()) };
  return pierRuns(ground, town.wreck, { sea, max, view });
}

/** (Sea 19g) Columns a lane's end at her pier may lie off her hull as she lies alongside it. */
export const SHORT = 1;

/**
 * (Sea 19g) The ways her ships and the trader sail from her berth at `run` (she lying at `lie`, as `lieAt` lays her)
 * to each town, as the game lays them: the trader's way from her berth's column (src/world/big/towns.ts
 * `traderWay`), laid round what is solid for a cog with the run built (`SeaRoute.round`, keepoff.ts `layRound`).
 * With the solid they are laid round. Null without the sea's ground (`pierSea` gives it).
 */
export function pierLanes(sea: PierSea, run: readonly P2[], lie: P2): { solid: Solid; lanes: { town: P2; way: SeaRoute }[] } | null {
  const g = sea.ground;
  if (!g) return null;
  const sea1 = [...g.atSea, ...run.map((q) => q.x + q.z * g.size)];
  const solid = solidOf(g.size, g.height, sea1, g.wrecks).solid;
  const col = (p: P2): number => Math.floor(p.x) + Math.floor(p.z) * g.size;
  const [long, beam] = hullOf('cog');
  const home = col(lie), set = new Set(sea1);
  const lanes: { town: P2; way: SeaRoute }[] = [];
  for (const t of g.towns) {
    const way = traderWay(g.height, g.size, set, home, col(t.berth));
    if (way && way.length > 1) lanes.push({ town: t.berth, way: SeaRoute.round(SeaRoute.fromColumns([home, ...way], g.size), solid, long, beam) });
  }
  return { solid, lanes };
}

/** (Sea 19g) How far the point `p` lies off her hull lying at `lie` (columns; 0 on or over it). */
export function offLie(lie: PierLie, p: P2): number {
  const ux = p.x - lie.x, uz = p.z - lie.z;
  const along = Math.abs(ux * lie.dx + uz * lie.dz) - HULL[0] / 2, across = Math.abs(ux * lie.dz - uz * lie.dx) - HULL[1] / 2;
  return Math.hypot(Math.max(along, 0), Math.max(across, 0));
}

/**
 * (Sea 19g) What `shortOf` found, by the world's land (its height map) and then by what it was asked: the guide looks
 * for her pier again at every change to the town, and a house on land changes no lane.
 */
const shortFound = new WeakMap<Uint8Array, Map<string, number>>();

/** (Sea 19g) The farthest any lane from her berth at `run` begins off her hull lying there (`offLie`); 0 with no lane. */
export function shortOf(sea: PierSea, run: readonly P2[], lie: PierLie): number {
  const g = sea.ground;
  if (!g) return 0;
  let found = shortFound.get(g.height);
  if (!found) shortFound.set(g.height, (found = new Map()));
  const asked = [
    [...g.atSea].sort((a, b) => a - b).join(','),
    g.wrecks.map((w) => `${w.x},${w.z}`).join(' '),
    g.towns.map((t) => `${t.berth.x},${t.berth.z}`).join(' '),
    run.map((q) => `${q.x},${q.z}`).join(' '),
    [lie.x, lie.z, lie.dx, lie.dz].join(','),
  ].join('|');
  const had = found.get(asked);
  if (had !== undefined) return had;
  let worst = 0;
  for (const l of pierLanes(sea, run, lie)?.lanes ?? []) worst = Math.max(worst, offLie(lie, l.way.points[0]!));
  if (found.size >= 400) found.clear();
  found.set(asked, worst);
  return worst;
}

/** Rays looked along past a pier's head for the far shore (degrees off straight out). */
const AHEAD = [-45, -30, -15, 0, 15, 30, 45];

/**
 * (Sea 16b) Laying `run` (three squares, shore to sea) would close water: something solid lies less than a cog's
 * beam past its head, straight out or up to 45 degrees off; or a way from home that has a way round by open water
 * now has none with the run laid (keepoff.ts `layRound`: `walled`).
 */
export function closesWater(sea: PierSea, run: readonly P2[]): boolean {
  const cols = new Set(run.map((q) => `${q.x},${q.z}`));
  const solid: Solid = (x, z) => cols.has(`${Math.floor(x)},${Math.floor(z)}`) || sea.solid(x, z);
  const [long, beam] = hullOf('cog');
  const a = run[0]!, e = run[run.length - 1]!;
  const out = headingOf(Math.sign(e.x - a.x), Math.sign(e.z - a.z));
  const [ox, oz] = directionOf(out);
  const edge = { x: e.x + 0.5 + ox * 0.5, z: e.z + 0.5 + oz * 0.5 };
  for (const off of AHEAD) {
    const [dx, dz] = directionOf(out + off);
    for (let t = 0.05; t < beam; t += 0.05) if (solid(edge.x + dx * t, edge.z + dz * t)) return true;
  }
  return sea.lanes.some((l) => layRound(l, solid, long, beam)?.walled === true && layRound(l, sea.solid, long, beam)?.walled !== true);
}

/** (Sea 16b) Least distance from the square at (x, z) to the wreck's hull lying at `w` (bow along its yaw). */
export function offHull(w: P2 & { yaw: number }, x: number, z: number): number {
  const bx = Math.sin(w.yaw), bz = Math.cos(w.yaw);
  let d = Infinity;
  for (let i = 0; i <= 4; i++)
    for (let j = 0; j <= 4; j++) {
      const px = x + i / 4 - w.x, pz = z + j / 4 - w.z;
      const u = Math.abs(px * bx + pz * bz) - HULL[0] / 2, v = Math.abs(px * bz - pz * bx) - HULL[1] / 2;
      d = Math.min(d, Math.hypot(Math.max(u, 0), Math.max(v, 0)));
    }
  return d;
}

/** (Sea 16c) A view of the town: the camera's turn and tilt (degrees, as src/render/api.ts `CameraPose`). */
export interface PierView {
  yaw: number;
  pitch: number;
}

/** (Sea 16c) The view the town opens on (src/render/index.ts: the boat scenes and the home view keep it). */
export const HOME_VIEW: PierView = { yaw: 45, pitch: 35 };

/** (Sea 16c) What a roof rises above its piece's cell (world units): about a storey, to its ridge. */
const ROOF = 0.8;
/** (Sea 16c) Of the points looked at (on the squares, on her deck) at most this share hidden, and the run is in sight. */
const HIDDEN_SHARE = 0.15;

/**
 * (Sea 16c) How high what stands in each column reaches (world units): the land's top, and the pieces on it with a
 * roof's rise. A piece at the water's level in the water (a Dock) lies low. Outside the map, nothing.
 */
export function columnTops(size: number, height: ArrayLike<number>, blocks: Iterable<CellKey>): (x: number, z: number) => number {
  const top = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) top[i] = (height[i] ?? 0) * CELL_H;
  for (const c of blocks) {
    const x = keyX(c), y = keyY(c), z = keyZ(c);
    if (x < 0 || z < 0 || x >= size || z >= size) continue;
    const i = x + z * size;
    const up = y === 0 && (height[i] ?? 0) === 0 ? SEA_Y + 0.25 : (y + 1) * CELL_H + ROOF;
    if (up > top[i]!) top[i] = up;
  }
  return (x, z) => (x >= 0 && z >= 0 && x < size && z < size ? top[x + z * size]! : 0);
}

/**
 * (Sea 16c) Something stands between the point `p` (world units: columns across, height up) and the eye of `view`:
 * looked along from the point toward the eye (the view's turn and tilt; its distance far enough to take the rays as
 * parallel), a column's top `top` rises over the line.
 */
export function hiddenFrom(view: PierView, top: (x: number, z: number) => number, p: { x: number; y: number; z: number }): boolean {
  const yaw = (view.yaw * Math.PI) / 180, rise = Math.tan((view.pitch * Math.PI) / 180);
  const sx = Math.sin(yaw), sz = Math.cos(yaw);
  for (let t = 0.1; t < 24; t += 0.1) {
    const y = p.y + t * rise;
    if (y > 16) return false;
    if (top(Math.floor(p.x + sx * t), Math.floor(p.z + sz * t)) > y + 0.02) return true;
  }
  return false;
}

/** (Sea 16c) Where she would lie at `run` (three squares, shore to sea) as the rules lay her (steps.ts `homeBerth`), or null. */
export function lieAt(run: readonly P2[], water: (x: number, z: number) => boolean, block: (c: CellKey) => boolean): PierLie | null {
  const cells = run.map((q) => key(q.x, 0, q.z));
  const built = (c: CellKey): boolean => cells.includes(c) || block(c);
  const found = [{ kind: 'pier', key: 'run', cells } as unknown as Found];
  return homeBerth(found, new Map(), water, built)?.lie ?? null;
}

/**
 * (Sea 16c) The run's squares, and her lying alongside it (`lie`), are in sight from `view`: of points across each
 * square at the water and along her deck, at most HIDDEN_SHARE of each hidden behind a building or a hill.
 */
export function runInSight(view: PierView, top: (x: number, z: number) => number, run: readonly P2[], lie: PierLie | null): boolean {
  let hid = 0, n = 0;
  for (const q of run)
    for (const a of [0.2, 0.5, 0.8])
      for (const b of [0.2, 0.5, 0.8]) {
        n++;
        if (hiddenFrom(view, top, { x: q.x + a, y: SEA_Y + 0.02, z: q.z + b })) hid++;
      }
  if (hid > n * HIDDEN_SHARE) return false;
  if (!lie) return true;
  const [length, beam] = HULL;
  hid = n = 0;
  for (const u of [-0.4, -0.2, 0, 0.2, 0.4])
    for (const v of [-0.3, 0, 0.3]) {
      n++;
      const x = lie.x + lie.dx * u * length - lie.dz * v * beam, z = lie.z + lie.dz * u * length + lie.dx * v * beam;
      if (hiddenFrom(view, top, { x, y: SEA_Y + 0.35, z })) hid++;
    }
  return hid <= n * HIDDEN_SHARE;
}

/**
 * The runs of three free squares, shore to sea, that would make her a pier, nearest `near` (the wreck) first:
 * by the way over water from the sea beside her to the run's head (its seaward square), the straight line only
 * between runs equally far. A run she cannot reach by water at all is never offered. The look's rule (R-D02):
 * only the landward square touches the shore, the seaward one has open water past it, and no other piece
 * touches the run. The rules' test: her hull lies all over water alongside its head. (Sea 16b) Kept off the wreck:
 * WRECK_CLEAR from her middle, and HULL_CLEAR off her hull where `near` says her heading (`yaw`, as the beach lays
 * her). `sea`: a run that closes water (`closesWater`) is never offered. `max`: at most so many runs. (Sea 16c)
 * `view` (with `top`, `columnTops`): the runs in sight from it (`runInSight`, her lying alongside too) first, each
 * kind nearest first. (Sea 19g) With the sea's ground: never a run whose lanes stop short of it (`shortOf` over SHORT).
 */
export function pierRuns(
  g: PierGround,
  near: P2 & { yaw?: number },
  o: { reach?: number; sea?: PierSea | null; max?: number; view?: (PierView & { top: (x: number, z: number) => number }) | null } = {},
): P2[][] {
  const reach = o.reach ?? 16;
  const free = (x: number, z: number): boolean => g.water(x, z) && !g.block(key(x, 0, z));
  const found: { run: P2[]; score: number }[] = [];
  const cx = Math.floor(near.x), cz = Math.floor(near.z);
  const way = wayOver(g, near, reach + 4);
  for (let z = cz - reach; z <= cz + reach; z++)
    for (let x = cx - reach; x <= cx + reach; x++) {
      if (!free(x, z)) continue;
      for (const [dx, dz] of SIDES) {
        // (Out from the shore: the land is behind the first square.)
        if (!g.land(x - dx, z - dz)) continue;
        const run = [0, 1, 2].map((i) => ({ x: x + dx * i, z: z + dz * i }));
        if (!run.every((q) => free(q.x, q.z)) || !free(x + dx * 3, z + dz * 3)) continue;
        // Across it: open water both sides of the second and third squares; no piece beside any of them.
        const ax = dz, az = dx;
        if (run.some((q, i) => [1, -1].some((s) => (i > 0 && !g.water(q.x + ax * s, q.z + az * s)) || g.block(key(q.x + ax * s, 0, q.z + az * s))))) continue;
        if (run.some((q) => Math.hypot(q.x + 0.5 - near.x, q.z + 0.5 - near.z) < WRECK_CLEAR)) continue;
        const yaw = near.yaw;
        if (typeof yaw === 'number' && run.some((q) => offHull({ x: near.x, z: near.z, yaw }, q.x, q.z) < HULL_CLEAR)) continue;
        const cells = run.map((q) => key(q.x, 0, q.z));
        const frame = pierFrame(cells, cells[2]!);
        const built = (c: CellKey): boolean => cells.includes(c) || g.block(c);
        if (!frame || !liesAt(frame).some((l) => afloat(l, g.water, built))) continue;
        const mid = run[1]!, end = run[2]!;
        const steps = way(end.x, end.z);
        if (steps === null) continue;
        found.push({ run, score: steps + 0.01 * Math.hypot(mid.x + 0.5 - near.x, mid.z + 0.5 - near.z) });
      }
    }
  found.sort((a, b) => a.score - b.score);
  // (Whether a run closes water is the dear test: looked at in order, only until enough are found. Sea 16c: with a
  // view, those in sight first, then the hidden ones.)
  const out: P2[][] = [];
  const view = o.view ?? null;
  const seen = (run: P2[]): boolean => !view || runInSight(view, view.top, run, lieAt(run, g.water, g.block));
  const sight = found.map(() => undefined as boolean | undefined);
  for (const want of view ? [true, false] : [true])
    found.forEach((f, i) => {
      if (out.length >= (o.max ?? Infinity)) return;
      if ((sight[i] ??= seen(f.run)) !== want) return;
      if (o.sea && closesWater(o.sea, f.run)) return;
      const lie = o.sea?.ground ? lieAt(f.run, g.water, g.block) : null;
      if (o.sea && lie && shortOf(o.sea, f.run, lie) > SHORT) return;
      out.push(f.run);
    });
  return out;
}

/**
 * Steps over open water (no piece in it) from the sea beside `near` to each square within `reach` of it, by
 * sides and corners alike: null where no water way reaches. The way starts from the water nearest her (she lies
 * on the sand; within three columns), each start counted as far as it is from her.
 */
export function wayOver(g: PierGround, near: P2, reach: number): (x: number, z: number) => number | null {
  const cx = Math.floor(near.x), cz = Math.floor(near.z), n = reach * 2 + 1;
  const at = (x: number, z: number): number => (x - cx + reach) + (z - cz + reach) * n;
  const inBox = (x: number, z: number): boolean => Math.abs(x - cx) <= reach && Math.abs(z - cz) <= reach;
  const open = (x: number, z: number): boolean => inBox(x, z) && g.water(x, z) && !g.block(key(x, 0, z));
  const dist = new Float32Array(n * n).fill(Infinity);
  const todo: [number, number][] = [];
  // (From the water nearest her only: never from a lake behind the sand, or the sea across a spit.)
  let first = Infinity;
  for (let z = cz - 3; z <= cz + 3; z++) for (let x = cx - 3; x <= cx + 3; x++) if (open(x, z)) first = Math.min(first, Math.hypot(x + 0.5 - near.x, z + 0.5 - near.z));
  for (let z = cz - 3; z <= cz + 3; z++)
    for (let x = cx - 3; x <= cx + 3; x++) {
      const d = Math.hypot(x + 0.5 - near.x, z + 0.5 - near.z);
      if (d <= Math.min(3, first + 0.75) && open(x, z)) [dist[at(x, z)], todo[todo.length]] = [d, [x, z]];
    }
  // (A few hundred squares: the nearest not yet settled, found by a plain look along the list.)
  const done = new Uint8Array(n * n);
  while (todo.length) {
    let k = 0;
    for (let i = 1; i < todo.length; i++) if (dist[at(...todo[i]!)]! < dist[at(...todo[k]!)]!) k = i;
    const [x, z] = todo[k]!;
    todo[k] = todo[todo.length - 1]!;
    todo.pop();
    const i0 = at(x, z);
    if (done[i0]) continue;
    done[i0] = 1;
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dz) || !open(x + dx, z + dz)) continue;
        // (By a corner only past open water on both sides: never through a gap between two pieces of land.)
        if (dx && dz && !(open(x + dx, z) && open(x, z + dz))) continue;
        const j = at(x + dx, z + dz), d = dist[i0]! + (dx && dz ? Math.SQRT2 : 1);
        if (d < dist[j]!) [dist[j], todo[todo.length]] = [d, [x + dx, z + dz]];
      }
  }
  return (x, z) => (inBox(x, z) && Number.isFinite(dist[at(x, z)]!) ? dist[at(x, z)]! : null);
}

/** (Sea 19h) At most this long (ms) a search asked for after the frame waits for the page to be idle. */
export const PIER_IDLE_MS = 400;

/**
 * (Sea 19h) After the frame: the page's idle hook as the game uses it (src/app/main.ts links the ghost's shaders by
 * `requestIdleCallback`), at most PIER_IDLE_MS on; without it (Node, an old Safari) the next tick.
 */
export function afterFrame(fn: () => void): void {
  const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) idle(fn, { timeout: PIER_IDLE_MS });
  else setTimeout(fn, 0);
}

/** (Sea 19h) A name for the town as `pierSearch` looks at it: what is built where (any order), and her berth. */
export function pierTown(blocks: Iterable<CellKey>, berth: P2 | null): string {
  let n = 0, a = 0, b = 0;
  for (const c of blocks) [n, a, b] = [n + 1, (a + c) >>> 0, (b + Math.imul(c, 0x9e3779b1)) >>> 0];
  return `${n}|${a}|${b}|${berth ? `${berth.x},${berth.z}` : ''}`;
}

/** (Sea 19h) Towns whose answer `pierSearch` keeps. */
const KEPT_TOWNS = 16;

/**
 * (Sea 19h) Her pier looked for off the frame: `herRuns` takes up to 0.7 s the first time, so it never runs inside an
 * edit or a tap. `ask()` answers at once with the run she is building along (`kept`), or the one already found for
 * the town as it stands (`town`: a name for it); else it asks for `find` after the frame (`later`, `afterFrame`) and
 * answers undefined until it is found. An answer found for a town that has changed since is dropped.
 */
export function pierSearch(o: { town(): string; find(): P2[] | null; kept?(): P2[] | null; later?(fn: () => void): void }): { ask(): P2[] | null | undefined; waiting(): boolean } {
  const later = o.later ?? afterFrame;
  const found = new Map<string, P2[] | null>();
  let waiting: string | null = null;
  return {
    ask() {
      const kept = o.kept?.() ?? null;
      if (kept) return kept;
      const k = o.town();
      if (found.has(k)) return found.get(k);
      if (waiting !== k) {
        waiting = k;
        later(() => {
          if (waiting !== k) return;
          waiting = null;
          if (o.town() !== k) return;
          if (found.size >= KEPT_TOWNS) found.clear();
          found.set(k, o.find());
        });
      }
      return undefined;
    },
    waiting: () => waiting !== null,
  };
}
