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
// edit or a tap. (Sea 19i) And never whole in one go: the search is a job in steps (`herRunsJob`, `Job`) that
// `pierSearch` runs a slice at a time (SLICE_MS each), one idle callback per slice; `herRuns` runs it whole. Owner: Sea.

import { CELL_H, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { slice } from '@/core/slices';
import type { Found } from '@/empire/lights/home/gold';
import { afloat, homeBerth, liesAt, pierFrame, type PierLie } from '@/empire/lights/sea/steps';
import { comingOf, stepAlongside, wayAlongside, type Pose } from '@/empire/voyage/alongside';
import { layRound, type DrawnWay } from '@/empire/voyage/keepoff';
import { directionOf, headingOf, hullFits, hullOf, HULL, type Solid } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { SeaRoute } from '@/life/lights/towns/trader';
import { seaPath } from '@/world/big/finds';
import { traderSea } from '@/world/big/towns';

export interface P2 {
  x: number;
  z: number;
}

/**
 * (Sea 19i) A search in steps: it yields between pieces of work (a way laid, a lane tested), each a few ms, and
 * returns its answer. `whole` runs it to the end; `pierSearch` a slice at a time.
 */
export type Job<T> = Generator<void, T, void>;

/** (Sea 19i) A job run to its end, at once. */
export function whole<T>(job: Job<T>): T {
  for (;;) {
    const r = job.next();
    if (r.done) return r.value;
  }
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
  return whole(pierSeaJob(o));
}

/** (Sea 19i) `pierSea` in steps: a step for the solid and the trader's open water, one for each way. */
export function* pierSeaJob(o: { size: number; height: Uint8Array; blocks: Iterable<CellKey>; wrecks?: readonly P2[]; from: P2; towns: readonly { berth: P2 }[] }): Job<PierSea> {
  const atSea: number[] = [];
  for (const c of o.blocks) {
    const x = keyX(c), z = keyZ(c);
    if (x >= 0 && z >= 0 && x < o.size && z < o.size && (keyY(c) === 0 || o.height[x + z * o.size] === 0)) atSea.push(x + z * o.size);
  }
  const solid = solidOf(o.size, o.height, atSea, o.wrecks ?? []).solid;
  const ground = { size: o.size, height: o.height, atSea, wrecks: o.wrecks ?? [], towns: o.towns };
  yield;
  traderOpen(ground);
  yield;
  const col = (p: P2): number => Math.floor(p.x) + Math.floor(p.z) * o.size;
  const from = col(o.from);
  const lanes: DrawnWay[] = [];
  for (const t of o.towns) {
    const way = laneWay(ground, from, col(t.berth), []);
    yield;
    if (way && way.length > 1) lanes.push(SeaRoute.fromColumns([from, ...way], o.size));
    if (lanes.length === 3) break;
  }
  return { solid, lanes, ground };
}

type SeaGround = NonNullable<PierSea['ground']>;

/** (Sea 19i) The trader's open water of a sea's ground (`traderSea` over its blocks at sea), taken once per ground. */
const tradersOpen = new WeakMap<SeaGround, { dl: Uint8Array; open: Uint8Array }>();
function traderOpen(g: SeaGround): { dl: Uint8Array; open: Uint8Array } {
  let t = tradersOpen.get(g);
  if (!t) {
    const sea = traderSea(g.height, g.size, new Set(g.atSea));
    const open = new Uint8Array(g.size * g.size);
    for (let c = 0; c < open.length; c++) open[c] = sea.open(c) ? 1 : 0;
    tradersOpen.set(g, (t = { dl: sea.dl, open }));
  }
  return t;
}

/**
 * (Sea 19i) The trader's way from column `from` to `to` with the columns `run` built too: the very way
 * src/world/big/towns.ts `traderWay` lays over the ground's blocks at sea and `run` (its `seaPath` over its
 * `traderSea`), with the open water taken once per ground (`traderOpen`) instead of once per way.
 */
export function laneWay(g: SeaGround, from: number, to: number, run: readonly number[]): number[] | null {
  const t = traderOpen(g);
  return seaPath(g.size, t.dl, (c) => c === from || c === to || (t.open[c] === 1 && !run.includes(c)), from, (c) => c === to);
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
  /** (Sea 16e) Whether a square may take a Dock now (out of the mist): a run with a square that may not is never offered. */
  lit?: (x: number, z: number) => boolean;
}

/**
 * (Sea 19h) The runs that would make her a pier in `town`, in sight from the home view first, at most `max`: the one
 * search for the guide's squares (src/ui/lights/guide) and the scenes' `herPier` (./scenes.ts). Its sea is built here
 * for both (`pierSea`, the wrecks among the finds), so the squares marked are the runs the scenes and tests check.
 */
export function herRuns(town: HerTown, max: number): P2[][] {
  return whole(herRunsJob(town, max));
}

/** (Sea 19i) `herRuns` in steps, for `pierSearch` to run a slice at a time. */
export function* herRunsJob(town: HerTown, max: number): Job<P2[][]> {
  const h = town.height, size = Math.round(Math.sqrt(h.length));
  const inb = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  const ground: PierGround = { water: (x, z) => inb(x, z) && h[x + z * size] === 0, land: (x, z) => inb(x, z) && h[x + z * size]! > 0, block: (c) => town.blocks.has(c) };
  const wrecks = town.finds.filter((f) => f.kind === 'wreck');
  const sea = town.from ? yield* pierSeaJob({ size, height: h, blocks: town.blocks.keys(), wrecks, from: town.from, towns: town.towns }) : null;
  const view = { ...HOME_VIEW, top: columnTops(size, h, town.blocks.keys()) };
  yield;
  return yield* pierRunsJob(ground, town.wreck, { sea, max, view, lit: town.lit });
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
  return whole(pierLanesJob(sea, run, lie));
}

/** (Sea 19i) `pierLanes` in steps: a step for each way, and one for laying it round. `enough`: no more after a lane it says yes to. */
export function* pierLanesJob(sea: PierSea, run: readonly P2[], lie: P2, enough?: (lane: { town: P2; way: SeaRoute }) => boolean): Job<{ solid: Solid; lanes: { town: P2; way: SeaRoute }[] } | null> {
  const g = sea.ground;
  if (!g) return null;
  const built = run.map((q) => q.x + q.z * g.size);
  const solid = solidOf(g.size, g.height, [...g.atSea, ...built], g.wrecks).solid;
  const col = (p: P2): number => Math.floor(p.x) + Math.floor(p.z) * g.size;
  const [long, beam] = hullOf('cog');
  const home = col(lie);
  const lanes: { town: P2; way: SeaRoute }[] = [];
  for (const t of g.towns) {
    // (src/world/big/towns.ts `traderWay` with the run built: `laneWay`.)
    const way = laneWay(g, home, col(t.berth), built);
    yield;
    if (!way || way.length <= 1) continue;
    const lane = { town: t.berth, way: SeaRoute.round(SeaRoute.fromColumns([home, ...way], g.size), solid, long, beam) };
    lanes.push(lane);
    yield;
    if (enough?.(lane)) break;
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
const shortFound = new WeakMap<Uint8Array, Map<string, { worst: number; all: boolean }>>();

/** (Sea 19g) The farthest any lane from her berth at `run` begins off her hull lying there (`offLie`); 0 with no lane. */
export function shortOf(sea: PierSea, run: readonly P2[], lie: PierLie): number {
  return whole(shortOfJob(sea, run, lie));
}

/**
 * (Sea 19i) `shortOf` in steps (`pierLanesJob`'s). Given `over`, it stops at the first lane that begins farther than
 * that off her hull and answers how far that one does: past `over`, as the whole answer would be, at a third of the work.
 */
export function* shortOfJob(sea: PierSea, run: readonly P2[], lie: PierLie, over = Infinity): Job<number> {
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
  if (had && (had.all || had.worst > over)) return had.worst;
  const off = (l: { way: SeaRoute }): number => offLie(lie, l.way.points[0]!);
  const laid = (yield* pierLanesJob(sea, run, lie, (l) => off(l) > over))?.lanes ?? [];
  let worst = 0;
  for (const l of laid) worst = Math.max(worst, off(l));
  if (found.size >= 400) found.clear();
  found.set(asked, { worst, all: !(worst > over) });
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
  return whole(closesWaterJob(sea, run));
}

/**
 * (Sea 19i) What `layRound` makes of each way from home with nothing new built (`asked`: every column it asked the
 * solid about, as x * 65536 + z off 32768 each), once per sea. A run in none of those columns changes no answer it
 * was given, so the way is laid as before: it is walled with the run only if it was walled without.
 */
const homeLanes = new WeakMap<PierSea, Map<DrawnWay, { asked: Set<number>; walled: boolean }>>();
function laidBare(sea: PierSea, l: DrawnWay, long: number, beam: number): { asked: Set<number>; walled: boolean } {
  let m = homeLanes.get(sea);
  if (!m) homeLanes.set(sea, (m = new Map()));
  let had = m.get(l);
  if (!had) {
    const asked = new Set<number>();
    // (A solid of its own, so keepoff.ts keeps no grid between ways and every column is asked for here.)
    const solid: Solid = (x, z) => {
      asked.add(colOf(x, z));
      return sea.solid(x, z);
    };
    m.set(l, (had = { asked, walled: layRound(l, solid, long, beam)?.walled === true }));
  }
  return had;
}
const colOf = (x: number, z: number): number => (Math.floor(x) + 32768) * 65536 + (Math.floor(z) + 32768);

/** (Sea 19i) `closesWater` in steps: a step for each way from home laid with the run built. */
export function* closesWaterJob(sea: PierSea, run: readonly P2[]): Job<boolean> {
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
  // (A way walled with the run built that was not walled before: Sea 19c. Laid with the run only where the run lies in
  // a column the way's laying asked about: `laidBare`.)
  const at = run.map((q) => colOf(q.x, q.z));
  for (const l of sea.lanes) {
    const bare = laidBare(sea, l, long, beam);
    yield;
    if (bare.walled || !at.some((c) => bare.asked.has(c))) continue;
    const walled = layRound(l, solid, long, beam)?.walled === true;
    yield;
    if (walled) return true;
  }
  return false;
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
 * (Sea 16e) `lit`: only runs every square of which may take a Dock; with the sea's ground, the runs she comes
 * alongside (`reaches`) before those she cannot.
 */
export function pierRuns(
  g: PierGround,
  near: P2 & { yaw?: number },
  o: { reach?: number; sea?: PierSea | null; max?: number; view?: (PierView & { top: (x: number, z: number) => number }) | null; lit?: (x: number, z: number) => boolean } = {},
): P2[][] {
  return whole(pierRunsJob(g, near, o));
}

/** (Sea 19i) `pierRuns` in steps: a step for the runs gathered, and for each looked at (its sight, its ways). */
export function* pierRunsJob(
  g: PierGround,
  near: P2 & { yaw?: number },
  o: { reach?: number; sea?: PierSea | null; max?: number; view?: (PierView & { top: (x: number, z: number) => number }) | null; lit?: (x: number, z: number) => boolean } = {},
): Job<P2[][]> {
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
  yield;
  // (Whether a run closes water is the dear test: looked at in order, only until enough are found. Sea 16c: with a
  // view, those in sight first, then the hidden ones.)
  const out: P2[][] = [];
  const later: P2[][] = [];
  const view = o.view ?? null;
  const seen = (run: P2[]): boolean => !view || runInSight(view, view.top, run, lieAt(run, g.water, g.block));
  const sight = found.map(() => undefined as boolean | undefined);
  for (const want of view ? [true, false] : [true])
    for (let i = 0; i < found.length; i++) {
      const f = found[i]!;
      if (out.length >= (o.max ?? Infinity)) break;
      if (sight[i] === undefined) {
        sight[i] = seen(f.run);
        yield;
      }
      if (sight[i] !== want) continue;
      if (o.lit && !f.run.every((q) => o.lit!(q.x, q.z))) continue;
      if (o.sea && (yield* closesWaterJob(o.sea, f.run))) continue;
      const lie = o.sea?.ground ? lieAt(f.run, g.water, g.block) : null;
      if (o.sea && lie && (yield* shortOfJob(o.sea, f.run, lie, SHORT)) > SHORT) continue;
      if (o.sea?.ground && !(yield* reachesJob(o.sea.ground, f.run))) {
        later.push(f.run);
        continue;
      }
      out.push(f.run);
    }
  // (Sea 16e) The runs she cannot come alongside only after every one she can: the rules count only a pier in the
  // light, and on seed 12 every run she reaches lies under the mist, so the guide's squares (lit ones only) and the
  // scenes still fall to a lit run up the creek. Never fewer runs than before.
  for (const run of later) if (out.length < (o.max ?? Infinity)) out.push(run);
  return out;
}

/** (Sea 16e) Seconds of frames she is given to come alongside a run, from OFF_HEAD out (the scenes give her 20). */
export const REACH_S = 20;
/** (Sea 16e) Columns off a run's head she starts from, her bow toward it (the take-on scene's `offBerth`, HAIL_OFF). */
const OFF_HEAD = 5;

/**
 * (Sea 16e) She can come alongside `run` built: from OFF_HEAD columns off its head (out along it, else turned as
 * the scenes' `offBerth` turns), her hull (`HULL`, the first boat's) brought in the way the voyage brings her
 * (src/empire/voyage/alongside.ts `wayAlongside`, then `stepAlongside` a frame at a time), and she lies alongside
 * within REACH_S. A run up a creek she cannot turn in comes after every run she can (seed 12's 70,64..66).
 */
export function reaches(g: SeaGround, run: readonly P2[]): boolean {
  return whole(reachesJob(g, run));
}

/** (Sea 16e) `reaches` in steps: a step for her way laid, and one for her walk along it. */
export function* reachesJob(g: SeaGround, run: readonly P2[]): Job<boolean> {
  const built = run.map((q) => q.x + q.z * g.size);
  const { solid, mask } = solidOf(g.size, g.height, [...g.atSea, ...built], g.wrecks);
  const head = run[run.length - 1]!, back = run[run.length - 2] ?? head;
  const bx = head.x + 0.5, bz = head.z + 0.5;
  const out = Math.atan2(head.z - back.z, head.x - back.x);
  let start: Pose | null = null;
  for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60, 90, -90]) {
    const a = out + (turn * Math.PI) / 180;
    const x = bx + Math.cos(a) * OFF_HEAD, z = bz + Math.sin(a) * OFF_HEAD;
    const heading = headingOf(bx - x, bz - z);
    if (hullFits(solid, x, z, heading)) {
      start = { x, z, heading };
      break;
    }
  }
  if (!start) return false;
  const lie = wayAlongside(run, start, HULL, solid, mask, g.size);
  yield;
  if (!lie) return false;
  const c = comingOf(lie);
  const boat = { ...start, speed: 0 };
  const dt = 1 / 30;
  for (let t = 0; t < REACH_S; t += dt) {
    const r = stepAlongside(c, boat, HULL, solid, [], dt);
    if (r !== 'going') return r === 'done';
  }
  return false;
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

/** (Sea 19h) At most this long (ms) a search, or one slice of it (19i), waits for the page to be idle: 50 slices on a
 * page that is never idle come in under 3 s. */
export const PIER_IDLE_MS = 50;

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

/** (Sea 19i) The work (ms) one slice of a search does before it gives the page back: at most about this. */
export const SLICE_MS = 6;

/**
 * (Sea 19i) One slice of `job`: steps while the time spent, and the last step's time again (the next is likely as
 * long), stay within SLICE_MS; at least one step. Its answer when the job is done.
 */
export function sliceOf<T>(job: Job<T>, now: () => number = () => performance.now()): { done: true; value: T } | { done: false } {
  const t0 = now();
  for (;;) {
    const s0 = now();
    const r = job.next();
    if (r.done) return { done: true, value: r.value };
    const t = now();
    if (t - t0 + (t - s0) > slice(SLICE_MS)) return { done: false };
  }
}

const isJob = <T>(x: T | Job<T>): x is Job<T> => typeof x === 'object' && x !== null && typeof (x as Partial<Job<T>>).next === 'function';

/**
 * (Sea 19h) Her pier looked for off the frame: `herRuns` takes up to 0.7 s the first time, so it never runs inside an
 * edit or a tap. `ask()` answers at once with the run she is building along (`kept`), or the one already found for
 * the town as it stands (`town`: a name for it); else it asks for `find` after the frame (`later`, `afterFrame`) and
 * answers undefined until it is found. An answer found for a town that has changed since is dropped. (Sea 19i) `find`
 * may give a job (`herRunsJob`): it is run a slice at a time (`sliceOf`, SLICE_MS), each slice in its own `later`,
 * the town looked at before each; a town changed while it runs drops it, and the next `ask()` starts it again.
 */
export function pierSearch<T = P2[]>(o: {
  town(): string;
  find(): T | null | Job<T | null>;
  kept?(): T | null;
  later?(fn: () => void): void;
  now?(): number;
}): { ask(): T | null | undefined; waiting(): boolean } {
  const later = o.later ?? afterFrame;
  const now = o.now ?? (() => performance.now());
  const found = new Map<string, T | null>();
  let waiting: string | null = null;
  return {
    ask() {
      const kept = o.kept?.() ?? null;
      if (kept) return kept;
      const k = o.town();
      if (found.has(k)) return found.get(k);
      if (waiting !== k) {
        waiting = k;
        let job: Job<T | null> | null = null;
        const done = (v: T | null): void => {
          waiting = null;
          if (found.size >= KEPT_TOWNS) found.clear();
          found.set(k, v);
        };
        const step = (): void => {
          if (waiting !== k) return;
          if (o.town() !== k) return void (waiting = null);
          if (!job) {
            const f = o.find();
            if (!isJob(f)) return done(f);
            job = f;
          }
          const r = sliceOf(job, now);
          if (r.done) done(r.value);
          else later(step);
        };
        later(step);
      }
      return undefined;
    },
    waiting: () => waiting !== null,
  };
}
