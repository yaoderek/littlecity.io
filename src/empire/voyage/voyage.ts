// The boat of chapter 3, "Into the mist" (design 4, 6, 8; CONTRACTS Stage 2), pure. Owner: Voyage.
//
// The settlers' boat lies wrecked on the beach until the Rules say she is repaired (`boat.repaired`); then
// she lies afloat at her berth off the landing, and the player may take her helm. One world, plain columns:
//
//   her state   where she lies, her heading, way and sail; saved with the empire (snapshot / restore)
//   sailing     ./sailing.ts on the world's columns: land, docks (any block at the water's level) and the
//               world's last EDGE columns are shores. Nothing turns her or takes the helm: (Sea 33, Derek 2026-12-18:
//               "You should just be able to sail, honestly, infinitely") she sails anywhere on the chart, lit or
//               not. Only the chart's edge holds her: over its last EDGE_SOFT.band columns she eases and is held
//               (`edge`, 0 to 1). `lamp`, `heavy` and `taking` say what a rough patch (a squall's) does to her
//               (../lights/sea/water.ts); the dark itself does nothing to her
//   the helm    the first boat (`takeHelm(true)`: she needs her lamp oil) or any ship of the player's
//               (`takeHelm(id)`), each at her kind's speed and turn
//   foundering  with `wrecks` on, at the end of `taking` she founders: the rules keep her hull where she sank,
//               and the helm passes to her dinghy (slow, cannot founder, quicker toward the nearest light),
//               home within reach of a lit pier or beach. (Slice 03: raising a sunk hull and towing her home is
//               cut.) With `wrecks` off she is held at the end of `taking` as at the world's edge
//   seeing      she explores a swath SAIL_SIGHT columns either side of her whole track, for good (saved with
//               the empire's seen mask): `field.look(x, z, SAIL_SIGHT)` along the way from where she last
//               looked to where she is, at most SWEEP_STEP apart, so no speed or long frame leaves a gap;
//               and every find that
//               has come to be seen (by her, or by the land's light) is told to the rules (`found`)
//   reached     the nearest find within FIND_REACH of her (bow, middle or stern): its action is offered (the beacon's
//               Relight here; a wreck's or the timber's card is the Finds owner's)
//   leaving     (Sea 35, Derek 2026-12-20) the helm left (Escape), she glides to a stop exactly where she is, on any water,
//               any distance from home, and lies there: nothing brings her in, nothing sails her home
//   mooring     (Sea 37) at the helm within LAND_REACH of a dock of hers or her berth at home, `moor()` and she sails in
//               by herself (./sail-in.ts: one unbroken movement from where and as she is), the helm still held, so
//               the view stays behind her; a fresh W, S, A or D gives her straight back. `moored` is said as she lies
//               alongside; whoever asked lets go of the helm then. A dock she cannot sail in to is not offered. Never
//               a beach
//   launched    (Sea 46, Derek 2026-12-24: "I should be able to take control immediately") the moment she is repaired
//               she is hers: `boat` is where she will float, just off the beach, her bow to open water, and she
//               floats there LAUNCH_WAIT s on (`floatsIn`: as the town draws her sliding down the sand). Her helm may be
//               taken from the first of it and answers as she floats. She never sails off to her berth by herself
//   relight     lying off a dark lighthouse whose place is won: E lights it at once, free (the rules' `relight(id)`,
//               whose `relit` event the shell adds to the light field), and `lit` is said
//   (Slice 03: an act asking her alongside a pier, Sea 21's `comeAlongside`, is cut. Into her berth after Leave
//   she still comes round at a walking pace, `coming`, by ./alongside.ts.)
//
// No clock and no chance: time comes in through `step(dt, …)`.

import { slotOfLight, wonderAround } from '@/empire/lights/lighthouses/around';
import { boatOf } from '@/empire/lights/sea/boats';
import type { Light } from '@/empire/light';
import type { WorldPlan } from '@/world/big/empire-world';
import { layered } from '@/world/over';
import { FIND_REACH, type Find } from '@/world/big/finds';
import type { ShipKind } from '@/empire/lights-api';
import { craftOf, darkAt, lampOf, seaAt, type RoughPatch, type SeaFelt, type SeaLight } from '@/empire/lights/sea/water';
import type { Sunk } from '@/empire/lights/sea/state';
import { DINGHY, type CraftKind } from '@/empire/lights/sea/tuning';
import { depthIn, lasting, nearestClear, SOLID_TOL, withShapes } from './solid';
import { wreckBox } from './wreck';
import { comingOf, stepAlongside, wayInTo, type Coming } from './alongside';
import { seekSailIn, stepSailIn, type Lie, type SailIn } from './sail-in';
import { seaWay, underHulls } from './sea-way';
import { clearAhead, deepestIn, directionOf, headingOf, HELM, hullFits, HULL, hullOf, overlapOf, stepBoat, steerToward, turnFrom, type Afloat, type Boat, type HullBox, type SeaWind, type Solid } from './sailing';

/** The world's last columns: a shore nobody passes. */
export const EDGE = 4;
/**
 * (Sea 33) The chart's edge, the one place she is stopped: over the last `band` columns before a line `off` columns
 * short of the world's last ones (past a galleon's half length) she eases to `slow` of her speed and is held at the
 * line, told plainly (src/life/lights/sea/turnback.ts). (Sea 25's EDGE_DARK, felt as the dark, is gone with the dark.)
 */
export const EDGE_SOFT = { band: 12, off: 3.5, slow: 0.45 } as const;
/** She looks round her (field.look) each time she has moved this far. */
export const LOOK_STEP = 1.5;
/**
 * She explores this far either side of her track (the light owner's BOAT_SIGHT is 14). (Sea 33: a wider lane, so her
 * voyages visibly open the map behind her; a ship of longer lamp sees wider, `sightOf`.)
 */
export const SAIL_SIGHT = 18;
/** (Sea 33) How far either side of her track a craft explores: SAIL_SIGHT for the first boat, wider for a longer lamp (a galleon 25, a pathfinder 31). */
export function sightOf(kind: CraftKind): number {
  return kind === 'dinghy' ? DINGHY.sight : SAIL_SIGHT + Math.max(0, lampOf(kind) - lampOf('first')) / 14;
}
/** Looks along her way are at most this far apart. */
export const SWEEP_STEP = 1.5;

/**
 * Looks along the way from `from` to `to` (every SWEEP_STEP at most, the end included), so the explored
 * swath is continuous whatever she covered since the last look.
 */
export function sweep(field: Pick<VoyageField, 'look'>, from: { x: number; z: number } | null, to: { x: number; z: number }, radius = SAIL_SIGHT): void {
  if (!from) {
    field.look(to.x, to.z, radius);
    return;
  }
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  const n = Math.max(1, Math.ceil(d / SWEEP_STEP));
  for (let k = 1; k <= n; k++) field.look(from.x + ((to.x - from.x) * k) / n, from.z + ((to.z - from.z) * k) / n, radius);
}
/** Columns from a beach or a dock within which she comes in to lie there when the helm is left. */
export const LAND_REACH = 8;
/** Columns from home's berth within which, the helm left, she comes in to lie at it (whatever find lies near). */
export const BERTH_REACH = LAND_REACH + 4;
/** (Sea 37) Seconds she lies alongside, her ropes going over, before she is moored and the helm is left. */
export const ROPES = 0.7;
/** Water between her side and the dock she lies along (columns). */
const DOCK_GAP = 0.15;
/** (Sea 47) Columns from a dock within which a moored ship may have another alongside; water between the two; how far off a dock she may anchor. */
const RAFT = 7, RAFT_GAP = 0.35, ANCHORAGE = 10;
/** (Platform 33) Seconds "no pier here takes her" stands, and the parts of a look for one gone through in a frame (./sail-in.ts `seekSailIn`). */
const NO_DOCK = 0.25, DOCK_PARTS = 4;
/** (Sea 46) Seconds from her mend to the moment she floats off the beach, unless her drawing says sooner (`floatsIn`). */
export const LAUNCH_WAIT = 5.1;
/** (Sea 16d) Water a course keeps between her and another hull she steers round (columns, each side of it). */
export const COURSE_HULL_PAD = 0.6;
/** Seconds with no point of her way passed before it is laid again from where she is, round the hulls (they lie three columns apart). */
export const STUCK = 5;

/** Where she steers herself to. `legs` (Sea 48): the ends of her way's legs, worked out by whoever sends her; left out, the shortest way there. */
export interface Course {
  id: string;
  x: number;
  z: number;
  legs?: readonly { x: number; z: number }[];
  /** What the helm's hint says on the way, in place of "She sails there by herself". */
  says?: string;
}

/**
 * (Sea 16d) What a course steers round: `solid`, and every hull within reach of her (their rectangles, widened by
 * COURSE_HULL_PAD). Only for her steering on a course; what holds her is still `stepBoat`'s.
 */
export function roundHulls(solid: Solid, her: { x: number; z: number }, hulls: readonly Afloat[]): Solid {
  const near = hulls.filter((h) => Math.hypot(h.x - her.x, h.z - her.z) < HELM.top * 4 + 6 + h.long);
  if (near.length === 0) return solid;
  const boxes = near.map((h) => {
    const [fx, fz] = directionOf(h.heading);
    return { x: h.x, z: h.z, fx, fz, l: h.long / 2 + COURSE_HULL_PAD, w: h.beam / 2 + COURSE_HULL_PAD };
  });
  return (x, z) => {
    if (solid(x, z)) return true;
    for (const b of boxes) {
      const dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * b.fx + dz * b.fz) <= b.l && Math.abs(-dx * b.fz + dz * b.fx) <= b.w) return true;
    }
    return false;
  };
}

/** (Sea 25) Water a hull keeps between it and a wreck as drawn (columns, each side): they never quite touch. */
export const WRECK_PAD = 0.1;
/** She lies still enough to relight from below this speed (columns a second). */
export const STILL = 0.45;

/** The rules the boat needs (the real `Empire` of src/empire/lights-api.ts has them all). */
export interface VoyageRules {
  readonly chapter: number;
  readonly gold: number;
  readonly boat: { repaired: boolean; cost: number };
  /** Why this light cannot be lit now (a test's rules may leave it out: then nothing stops it). */
  relightBlock?(id: string): 'asleep' | 'held' | null;
  found(id: string): boolean;
  relight(id: string): Light | null;
  /** What has become of the finds (a test's rules may leave out salvaged and mended: then only relit is done). */
  finds(): { seen: readonly string[]; relit: readonly string[]; salvaged?: readonly string[]; mended?: readonly string[] };
  // The voyage's rules (the real Empire has them; a test's rules may leave them out: then only the home pier lights
  // the sea, and nothing founders).
  litWater?(): readonly SeaLight[];
  ships?(): readonly { id: number; kind: ShipKind; state: string }[];
  yards?(): readonly { at: number }[];
  sink?(c: { kind: Exclude<CraftKind, 'dinghy'>; ship: number | null; x: number; z: number }): number;
  sunk?(): readonly Sunk[];
  /** (Sea 16b) Where the first boat lies at her home pier, alongside it; null or left out: no pier, she lies at the landing's berth. */
  pierBerth?(): { x: number; z: number; heading: number } | null;
}

/** What the boat looks through (the Light owner's LightField). */
export interface VoyageField {
  look(x: number, z: number, radius?: number): boolean;
  seen(x: number, z: number): boolean;
  readonly version: number;
}

export interface Mooring {
  x: number;
  z: number;
  heading: number;
  how: 'beach' | 'dock' | 'berth' | 'anchor';
}

export interface VoyageEvents {
  /** She lit it: the shell adds the light to the field (and it spreads from the lamp). */
  lit: { id: string; light: Light };
  /** "Sail there" arrived: her sail is down beside the find. */
  arrived: { id: string };
  /** The player took the helm back from "Sail there" (a steering key, a drag, the stick). */
  helm: null;
  /** (Sea 37) Sailing in to moor, her side has touched the pier. */
  alongside: Mooring;
  /** She lies moored (Sea 37: alongside, her ropes over), or came to rest at her berth. */
  moored: Mooring;
  /** She went past her lamp's end and foundered (wrecks on): her hull lies here; the helm is her dinghy's. */
  foundered: { sunk: number; kind: Exclude<CraftKind, 'dinghy'>; x: number; z: number };
  /** The dinghy came home to a lit pier or beach: the helm is released. */
  home: { x: number; z: number };
}

export interface VoyageSaved {
  /** The first boat. */
  x: number;
  z: number;
  heading: number;
  /** The craft last at the helm when it is not the first boat (a ship's id, or the dinghy), and where each ship taken lies. */
  craft?: number | 'dinghy';
  ships?: Record<string, { x: number; z: number; heading: number }>;
  dinghy?: { x: number; z: number; heading: number };
}

/** What is at the helm (or was last): its kind, and a ship's id. */
export interface Craft {
  kind: CraftKind;
  ship: number | null;
}

export interface Voyage {
  readonly boat: Readonly<Boat>;
  /** The Rules say she is mended. */
  readonly repaired: boolean;
  /** The player is at the helm. */
  readonly helm: boolean;
  /** Where she lies after repair, off the landing. */
  readonly berth: Mooring;
  /** How hard a shore holds her (0 free, 1 at rest against it). */
  readonly held: number;
  /** The heavy sea (kept for the present drawing until Sea order 03): equal to `heavy`. */
  readonly rough: number;
  /** Her lamp: 1 in lit water, falling evenly to 0 at her reach. */
  readonly lamp: number;
  /** 1 past her lamp's reach, or in a rough patch she does not ride (60% of her speed); else 0. */
  readonly heavy: number;
  /** 0 to 1 over the columns past her reach: at 1 she founders (wrecks on) or is held. */
  readonly taking: number;
  /** (Sea 33) 0 to 1 over the chart's last EDGE_SOFT.band columns: at 1 she is held (the only place she is). */
  readonly edge: number;
  /** What is at the helm, or was last. */
  readonly craft: Readonly<Craft>;
  /** The first boat (where she lies when another craft is at the helm). */
  readonly first: Readonly<Boat>;
  /** Rough patches (a squall's): each adds its `adds` to the dark felt inside it. Filled by the sea's things met. */
  roughPatches: RoughPatch[];
  /** Columns from the nearest lit water (the home pier's, and every light the rules know), 0 inside it. */
  darkAt(x: number, z: number): number;
  /** What a craft of `kind` would feel at a point. */
  feel(x: number, z: number, kind?: CraftKind): SeaFelt;
  /** Why the helm cannot be taken now, or null. */
  castOff(craft?: boolean | number): 'unmended' | 'no-ship' | null;
  /** The nearest find within reach of her, if any. */
  readonly reached: Find | null;
  /** (Wonders 02) The dark light she may light from here: one in reach, or the wonder she lies close round. */
  readonly light: Find | null;
  /**
   * (Sea 46) Just mended, and not yet afloat: being worked on, then sliding down the beach. `boat` is already where she
   * will float. Her helm may be taken now (the view goes down to her as she slides), and answers the moment she floats.
   */
  readonly launching: boolean;
  /** (Sea 46) Her drawing says when she floats (seconds from now), while `launching`: the mend waits for its hands, or a click hurries it. */
  floatsIn?(seconds: number): void;
  /** (Sea 37) Sailing in to moor: the helm still held, she steers herself. */
  readonly sailingIn: boolean;
  /** (Sea 37) Alongside, her ropes going over (the end of `sailingIn`). */
  readonly tying: boolean;
  /** (Sea 37) A dock of hers (a pier, a quay) at this point of the water. */
  isDock(x: number, z: number): boolean;
  /** (Sea 16h) Coming round into her berth after Leave: the helm's keys wait until she lies there. */
  readonly coming: boolean;
  /** −1 … 1, the helm's. */
  steer: number;
  /** "Sail there" (a find's card): she steers herself toward it while the helm is left alone. */
  readonly course: Course | null;
  setCourse(c: Course | null): void;
  /** −1 … 1, the helm's: forward (W), nothing, back (S). */
  throttle: number;
  /**
   * true: the first boat (or the dinghy when she is sunk); a ship's id: that ship; false: let go. False if it cannot be
   * taken. (Fighting 19) `at`: where that craft lies now (a ship of her fleet out with her, taking command as hers goes
   * down): her helm is taken there, not where the voyage last left her.
   */
  takeHelm(on: boolean | number, at?: { x: number; z: number; heading: number }): boolean;
  /** The beach or dock she would lie at if the helm were left now. */
  landing(): Mooring | null;
  /** (Sea 35) The dock of hers, or her berth at home, she may moor at from here (within LAND_REACH), or null. */
  dock(): Mooring | null;
  /** (Sea 37) She sails in to `dock()` by herself, the helm still held (`sailingIn`), and `moored` is said as she lies there: the mooring, or null (none in reach, or no way in: nothing done). */
  moor(): Mooring | null;
  /** Light the dark lighthouse she has reached: why not, or null: it is lit. */
  relight(): 'far' | 'held' | 'done' | null;
  /** May this beacon be relit from here now (the bubble shows)? */
  offersRelight(): boolean;
  /** (Home 41) A lighthouse still dark lies within so many columns of her: what she came for, before anything else is said. */
  darkNear(within: number): boolean;
  /** (Lighthouses 10) She is at a place at once (the nearest open water her hull fits), lying still, whatever she was about. False: no water there, or she cannot now. */
  travel(at: { x: number; z: number; heading: number }): boolean;
  /** A beacon already burning. */
  isLit(id: string): boolean;
  /** The world changed (a dock built): what is solid is worked out again. */
  world(blocksAtSea: Iterable<number>): void;
  on<E extends keyof VoyageEvents>(e: E, fn: (p: VoyageEvents[E]) => void): () => void;
  /** Once a frame: `dt` seconds, the wind where she is. */
  step(dt: number, wind: SeaWind): void;
  snapshot(): VoyageSaved;
  solid: Solid;
  /** (Sea 42) The columns of the shortest way over the water her smallest ship can sail from `a` to `b` (./sea-way.ts), or null: none. */
  way(a: { x: number; z: number }, b: { x: number; z: number }): { x: number; z: number }[] | null;
  /**
   * (Sea 14) Every craft on the water now but the one at the helm (or last at it), each as its rectangle as drawn:
   * the host's (`VoyageHost.hulls`: foes afloat, prizes, her ships as her fleet draws them, a trader's cog, a raft).
   * One entry a craft (`what`); a broken entry is left out. Her helm meets every one of
   * them as a shore (`stepBoat`'s `hulls`).
   */
  hulls(): Afloat[];
  /**
   * (Sea 18) Every craft on the water now, hers too: `hulls()`, and the craft at the helm (or her ship of the
   * player's, drawn wherever she lies). What a craft that sails by herself keeps off (she leaves
   * out her own entry).
   */
  afloat(): Afloat[];
}

export interface VoyageHost {
  plan: WorldPlan;
  /** Heights of the terrain (0 water), size × size. */
  height: Uint8Array;
  /** Materials (MAT.sand = 1 where beaches are). */
  material: Uint8Array;
  /** Columns (x + z × size) with a block at the water's level: docks, piers, quays. */
  atSea: Iterable<number>;
  field: VoyageField;
  rules: VoyageRules;
  saved?: unknown;
  /** Where the wreck lay (the town's beach.ts): her berth is the water nearest it. Else the cove. */
  wreck?: { x: number; z: number; yaw?: number } | null;
  /** A craft past her lamp's end founders (on from Sea order 05); off, she is held there. */
  wrecks?: boolean;
  /** (Sea 33) Her lane's width as a share of her kind's (`sightOf`): the bright lamp's 1.5, Firstlight's and the Cathedral's powers. Left out: 1. */
  sightShare?(craft: Readonly<Craft>): number;
  /** Where a ship of the player's lies (her berth), for taking her helm; else she puts out from the home berth. */
  shipAt?(id: number): { x: number; z: number; heading: number } | null;
  /**
   * (Sea 35) Where a craft of hers lies now as the world has her (her fleet's record: she may have sailed in a line, or
   * been moored, since the voyage last had her): her helm is taken there. True: the first boat. Null or left out: where
   * the voyage last left her.
   */
  lies?(craft: true | number): { x: number; z: number; heading: number } | null;
  /**
   * (Sea 14) The other craft on the water now that the voyage does not keep (foes afloat, prizes, her ships as drawn,
   * a trader's cog, a raft), each its rectangle and `what` it is: `ship:<id>` for a ship of hers. Left out: none.
   */
  hulls?(): readonly Afloat[];
  /** (Sea 47) That hull (its `what`: `ship:<id>`, `first`) is a ship of hers lying moored: another may lie alongside her. Left out: none is. */
  moored?(what: string): boolean;
  /** That column, built on the water, is a dock she may moor at (src/life/lights/sea/moor/port.ts). Left out: every one is. */
  port?(x: number, z: number): boolean;
  /** (Fighting 27) Something has hold of her at the helm (a harpoon's rope, hooks over her rail): no mooring is offered, and one under way is broken off, the helm the player's again. Left out: never. */
  gripped?(): boolean;
}

/** The share of the way across at a point, as the world's generator measures it. */
export function shareFn(plan: WorldPlan): (x: number, z: number) => number {
  const home = plan.lands[plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(plan.capital.x - home.x, plan.capital.z - home.z);
  return (x, z) => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
}

/**
 * (Platform 33) The columns of land (1) of a size × size map, in an array of the caller's own: kept with the heights while
 * the game is played (a million columns gone through for every blast at the docks).
 */
let land: { height: Uint8Array; is: Uint8Array } | null = null;
function landOf(size: number, height: Uint8Array): Uint8Array {
  if (land && layered() && land.height === height && land.is.length === size * size) return land.is.slice();
  const is = new Uint8Array(size * size);
  for (let i = 0; i < is.length; i++) is[i] = height[i]! > 0 ? 1 : 0;
  land = layered() ? { height, is: is.slice() } : null;
  return is;
}

/**
 * What a hull may not touch: land, a block at the water's level, the world's last columns, and (Sea 25) each wreck as
 * it is drawn (./wreck.ts `wreckBox`, widened by WRECK_PAD): exactly, as a rectangle, so she lies beside the wreck she
 * sees. Before, a ring of whole columns WRECK_KEEP round the wreck's column held her a column and more off its sides,
 * in open water (the helm's stops against nothing, src/life/lights/sea/stops.ts). `mask` (the ways' coarse search)
 * still holds every column a wreck's rectangle touches.
 */
export function solidOf(size: number, height: Uint8Array, atSea: Iterable<number>, keepOff: readonly { id?: string; x: number; z: number }[] = [], seed = 0): { solid: Solid; mask: Uint8Array } {
  const base = landOf(size, height);
  for (const c of atSea) if (c >= 0 && c < base.length) base[c] = 1;
  const boxes = keepOff.map((k) => {
    const b = wreckBox(height, size, { id: k.id ?? '', x: k.x, z: k.z }, seed);
    return { ...b, long: b.long + 2 * WRECK_PAD, beam: b.beam + 2 * WRECK_PAD };
  });
  const mask = boxes.length ? base.slice() : base;
  /** The columns each wreck's rectangle touches, and which wrecks' (indices into `boxes`). */
  const under = new Map<number, number[]>();
  boxes.forEach((b, i) => {
    const r = Math.ceil(Math.hypot(b.long, b.beam) / 2) + 1;
    for (let z = Math.floor(b.z) - r; z <= Math.floor(b.z) + r; z++)
      for (let x = Math.floor(b.x) - r; x <= Math.floor(b.x) + r; x++) {
        if (x < 0 || z < 0 || x >= size || z >= size) continue;
        if (overlapOf(b, { x: x + 0.5, z: z + 0.5, heading: 0, long: 1, beam: 1 }) <= 0) continue;
        mask[x + z * size] = 1;
        const c = x + z * size, had = under.get(c);
        if (had) had.push(i);
        else under.set(c, [i]);
      }
  });
  const cells: Solid = (x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < EDGE || cz < EDGE || cx >= size - EDGE || cz >= size - EDGE) return true;
    return base[cx + cz * size] === 1;
  };
  lasting(cells);
  if (!boxes.length) return { solid: cells, mask };
  const axes = boxes.map((b) => directionOf(b.heading));
  const solid: Solid = (x, z) => {
    if (cells(x, z)) return true;
    const near = under.get(Math.floor(x) + Math.floor(z) * size);
    if (!near) return false;
    for (const i of near) {
      const b = boxes[i]!, [fx, fz] = axes[i]!;
      const dx = x - b.x, dz = z - b.z;
      if (Math.abs(dx * fx + dz * fz) <= b.long / 2 && Math.abs(-dx * fz + dz * fx) <= b.beam / 2) return true;
    }
    return false;
  };
  return { solid: withShapes(solid, cells, boxes), mask };
}

/**
 * Her berth off the landing. On landing 3, sea room (`roomyBerth`, Sea order 03d). On landings 1 and 2, as it
 * always was (`narrowBerth`): a save's berth never moves.
 */
export function berthOf(plan: WorldPlan, solid: Solid, near: { x: number; z: number } | null): Mooring {
  const from = near ?? { x: plan.landing.cove.x + 0.5, z: plan.landing.cove.z + 0.5 };
  // (Sea order 03d.) Landing 3 (its strand's crates are the sign) asks for sea room; landings 1 and 2 never move.
  if (plan.landing.wreck?.tide) return roomyBerth(solid, from) ?? narrowBerth(solid, from);
  return narrowBerth(solid, from);
}

/**
 * Sea room (Sea order 03d), the berth of landing 3: whichever way the helm is thrown as she sets off with W held,
 * she sails her turning circle on open water. Measured (src/life/lights/sea/berth/, seeds 1 to 50): a berth two
 * columns under a shore, or in a channel between home and a rock, held her 4 to 8 s, pivoting at her least turn.
 *
 *   room      open water ROOM.reach columns ahead over ROOM.arc of 16 headings or more running together (half
 *             the compass and more), her hull swinging right round
 *   bow       to the middle of that open water
 *   circles   from there, helm hard over either way at full way (radius ROOM.turn), her hull fits all round
 *             the circle with ROOM.ahead columns clear before her bow at every point (her brake looks ahead)
 *   nearest   the first such spot outward from the wreck, rings ROOM.step apart; of one ring, the widest open water
 */
const ROOM = { reach: 12, arc: 9, turn: 3.5, ahead: 3, step: 0.5, far: 60 } as const;

function roomyBerth(solid: Solid, from: { x: number; z: number }): Mooring | null {
  const circles = (x: number, z: number, h: number): boolean => {
    for (const side of [1, -1]) {
      let px = x, pz = z, ph = h;
      const ds = 0.25, n = Math.ceil((2 * Math.PI * ROOM.turn) / ds);
      for (let i = 0; i < n; i++) {
        const [dx, dz] = directionOf(ph);
        px += dx * ds;
        pz += dz * ds;
        ph = (ph + side * ((ds / ROOM.turn) * 180) / Math.PI + 360) % 360;
        if (!hullFits(solid, px, pz, ph) || clearAhead(solid, px, pz, ph, ROOM.ahead) < ROOM.ahead) return false;
      }
    }
    return true;
  };
  const spot = (x: number, z: number): { heading: number; open: number } | null => {
    for (let h = 0; h < 360; h += 30) if (!hullFits(solid, x, z, h)) return null;
    const open: boolean[] = [];
    for (let k = 0; k < 16; k++) open.push(clearAhead(solid, x, z, k * 22.5, ROOM.reach) >= ROOM.reach);
    if (open.every(Boolean)) return circles(x, z, 0) ? { heading: 0, open: 16 } : null;
    // The longest run of open headings, round the compass (it starts after a closed one).
    const start = open.indexOf(false);
    let best = 0, bestAt = 0, run = 0;
    for (let i = 1; i <= 16; i++) {
      const k = (start + i) % 16;
      run = open[k] ? run + 1 : 0;
      if (run > best) [best, bestAt] = [run, k];
    }
    if (best < ROOM.arc) return null;
    const heading = ((((bestAt - (best - 1) / 2) * 22.5) % 360) + 360) % 360;
    return circles(x, z, heading) ? { heading, open: best } : null;
  };
  for (let r = 0; r <= ROOM.far; r += ROOM.step) {
    let best: Mooring | null = null, bestOpen = -1;
    const n = r === 0 ? 1 : Math.max(16, Math.round(r * 6));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
      const s = spot(x, z);
      if (s && s.open > bestOpen) [bestOpen, best] = [s.open, { x, z, heading: s.heading, how: 'berth' }];
    }
    if (best) return best;
  }
  return null;
}

/**
 * Landings 1 and 2's berth, as it always was: the open water nearest the wreck (else the cove) where she has room
 * to swing right round and open water over 120° or more (out of the narrow cove), bow to the longest open water.
 */
function narrowBerth(solid: Solid, from: { x: number; z: number }): Mooring {
  const swings = (x: number, z: number): boolean => {
    for (let h = 0; h < 360; h += 30) if (!hullFits(solid, x, z, h)) return false;
    // And open water over an arc of 120° or more (not a canal between two banks: seen from the home view).
    let run = 0, best = 0;
    for (let k = 0; k < 32; k++) {
      run = clearAhead(solid, x, z, (k % 16) * 22.5, 8) >= 8 ? run + 1 : 0;
      best = Math.max(best, Math.min(run, 16));
    }
    return best >= 6;
  };
  for (let r = 1; r <= 40; r += 0.5) {
    let best: Mooring | null = null, bestScore = -Infinity;
    const n = Math.max(16, Math.round(r * 6));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
      if (!swings(x, z)) continue;
      for (let h = 0; h < 360; h += 22.5) {
        const s = clearAhead(solid, x, z, h, 20);
        if (s > bestScore) [bestScore, best] = [s, { x, z, heading: h, how: 'berth' }];
      }
    }
    if (best) return best;
  }
  return { x: from.x, z: from.z, heading: 0, how: 'berth' };
}

export function createVoyage(host: VoyageHost): Voyage {
  const { plan, field, rules } = host;
  const size = plan.size;
  const wrecks = plan.finds.filter((f) => f.kind === 'wreck');
  let { solid, mask } = solidOf(size, host.height, host.atSea, wrecks);
  /** (Sea 23) The columns built on the water (docks, piers, quays). */
  let built = new Set<number>(host.atSea);
  /** The list it was last told is built on the water. */
  let toldSea: Iterable<number> | null = null;
  const landingBerth = berthOf(plan, solid, host.wreck ?? null);
  /** Her berth at home: the landing's, or (Sea 16b) alongside her pier while it stands (`followPier`). One object throughout. */
  const berth: Mooring = { ...landingBerth };
  // (Sea 46: the shipwrecked are met by their own act, never come upon as a find.)
  const finds = plan.finds.filter((f) => f.kind !== 'rescue');
  const wrecksOn = host.wrecks === true;

  // ── Lit water and the lamp ──
  const roughPatches: RoughPatch[] = [];
  /** Lit water's sources: the home pier, and every light the rules know (worked out once a step). */
  let sources: readonly { x: number; z: number; reach?: number }[] = [{ x: berth.x, z: berth.z }];
  const light = (): void => {
    sources = [{ x: berth.x, z: berth.z }, ...(rules.litWater?.() ?? [])];
  };
  light();
  const dark = (x: number, z: number): number => darkAt(sources, x, z);
  // (Sea 33) What she feels is a rough patch's alone: the dark (columns from lit water) never slows, warns or holds
  // her. `dark` is still how far out she is, for what reads it (the dinghy's way home, things met).
  const feelAt = (x: number, z: number, kind: CraftKind): SeaFelt => ({ ...seaAt(kind, 0, roughPatches, x, z), dark: dark(x, z) });
  // (Sea 33) The chart's edge: 0 until its last EDGE_SOFT.band columns, 1 at the line she is held at. Never the unseen
  // wall of the world's last columns (the helm's stops, src/life/lights/sea/stops.ts).
  const edgeAt = (x: number, z: number): number => {
    const e = Math.min(x, z, size - x, size - z) - EDGE - EDGE_SOFT.off;
    return Math.max(0, Math.min(1, 1 - e / EDGE_SOFT.band));
  };
  /** Only a test's rules that know nothing of foundering leave this out: then nothing founders. */
  const sinks = (): boolean => wrecksOn && typeof rules.sink === 'function';

  const saved = host.saved as Partial<VoyageSaved> | null | undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  /**
   * A saved pose as she may lie: (Sea 19) a hull saved inside a pier, a quay or a span is moved out to the nearest open
   * water where her whole rectangle lies clear; none within reach, null (as a broken pose).
   */
  const okPose = (p: unknown, kind: CraftKind): { x: number; z: number; heading: number } | null => {
    const q = p as { x?: unknown; z?: unknown; heading?: unknown } | null;
    if (!q || !ok(q.x) || !ok(q.z) || !ok(q.heading)) return null;
    // A pose saved over land is broken, not nudged: she opens at her berth (order 03d's old saves).
    const cx = Math.floor(q.x), cz = Math.floor(q.z);
    if (cx < 0 || cz < 0 || cx >= size || cz >= size || host.height[cx + cz * size]! > 0) return null;
    const [long, beam] = hullOf(kind);
    const at = nearestClear(solid, { x: q.x, z: q.z, heading: q.heading, long, beam });
    return at && hullFits(solid, at.x, at.z, at.heading) ? at : null;
  };
  const first: Boat = { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 };
  const firstAt = okPose(saved, 'first');
  if (firstAt) Object.assign(first, firstAt);
  /** Where each ship taken lies; the dinghy. */
  const shipPose = new Map<number, Boat>();
  for (const [id, p] of Object.entries(saved?.ships ?? {})) {
    const at = okPose(p, rules.ships?.().find((x) => x.id === Number(id))?.kind ?? 'cog');
    if (at) shipPose.set(Number(id), { ...at, speed: 0, throttle: 0 });
  }
  const firstSunk = (): boolean => (rules.sunk?.() ?? []).some((h) => h.kind === 'first');
  // The dinghy lies at the home pier (all boats sunk on a reopened game), else where she last came in.
  let dinghy: Boat | null = firstSunk() ? { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 } : null;
  /** The craft at the helm (or last), and her hull. */
  let craft: Craft = { kind: 'first', ship: null };
  let boat: Boat = dinghy ?? first;
  if (dinghy) craft = { kind: 'dinghy', ship: null };
  else if (typeof saved?.craft === 'number') {
    const sh = rules.ships?.().find((x) => x.id === saved.craft);
    const p = shipPose.get(saved.craft);
    if (sh && p) [craft, boat] = [{ kind: sh.kind, ship: sh.id }, p];
  }
  /** The dinghy has been out of reach of home since the helm was taken. */
  let awayOnce = false;

  const listeners = new Map<string, Set<(p: never) => void>>();
  const emit = <E extends keyof VoyageEvents>(e: E, p: VoyageEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) (fn as (p: VoyageEvents[E]) => void)(p);
  };

  let helm = false;
  let held = 0;
  let felt: SeaFelt = feelAt(boat.x, boat.z, craft.kind);
  let edge = edgeAt(boat.x, boat.z);
  let lookedAt: { x: number; z: number } | null = null;
  let fieldSeen = -1;
  const told = new Set<string>(rules.finds().seen);
  let wasRepaired = rules.boat.repaired;
  let course: Course | null = null;
  /** (Sea 48) What was held on the helm as a course with its own way began: no word to end it till it is let go and pressed anew. */
  let kept = { steer: 0, throttle: 0 };
  /** "Sail there"'s way over the water (points every few columns), and the next one aimed at. */
  let way: { x: number; z: number }[] = [];
  let wayAt = 0;
  /** Seconds since she last passed a point of her way. */
  let stuck = 0;
  /** (Sea 46) Seconds till she floats, just mended; null: she does. */
  let launching: number | null = null;
  /** (Sea 21) Coming alongside a pier, and the other hulls she keeps clear of on her way (as they lay when asked). */
  let coming: { c: Coming; others: Afloat[]; boat: Boat; moor?: Mooring } | null = null;
  /**
   * (Sea 16h) Into her berth: eased straight in where that is clear of the solid, else (a pier's corner between)
   * round and in as she comes alongside a pier; `moor` is the berth she lies at, and `moored` is said there.
   */
  const intoBerth = (m: Mooring, round = false): boolean => {
    const [ml, mb] = hullOf(craft.kind);
    const deep = (q: { x: number; z: number; heading: number }): number => depthIn(solid, { ...q, long: ml, beam: mb });
    const d = ((((m.heading - boat.heading) % 360) + 540) % 360) - 180;
    let was = deep(boat);
    // (Sea 23) `round`: her berth moved to her new pier; she comes round to it at a walking pace whatever lies between.
    let clear = !round;
    for (let k = 1; k <= 24 && clear; k++) {
      const u = k / 24, e = u * u * (3 - 2 * u);
      const q = { x: boat.x + (m.x - boat.x) * e, z: boat.z + (m.z - boat.z) * e, heading: (((boat.heading + d * e) % 360) + 360) % 360 };
      const now = deep(q);
      clear = now <= Math.max(SOLID_TOL, was) + 1e-9;
      was = now;
    }
    if (clear) return false;
    const others = v.hulls();
    const lie = wayInTo({ x: m.x, z: m.z, heading: m.heading }, boat, [ml, mb], solid, mask, size, others);
    if (!lie) return false;
    [course, way, wayAt] = [null, [], 0];
    coming = { c: comingOf(lie), others, boat, moor: m };
    return true;
  };
  /** (Sea 48) Not getting on along a way that was given: round what holds her to its next point but one, and on by it. */
  const layAgain = (c: Course): void => {
    const rest = c.legs ? way.slice(wayAt + 4) : [], old = way;
    layWay(rest[0] ? { x: rest[0].x - 0.5, z: rest[0].z - 0.5 } : c, v.hulls());
    if (way !== old) way.push(...rest);
  };
  /** Her way to a place over open water (round the land, not at it, and round `hulls`), to within reach of it. */
  const layWay = (c: { x: number; z: number }, hulls: readonly Afloat[] = []): void => {
    const a = Math.floor(boat.x) + Math.floor(boat.z) * size;
    const under = hulls.length ? underHulls(hulls, hullOf(craft.kind)[1] / 2 + COURSE_HULL_PAD, size) : null;
    const shut = (i: number): boolean => {
      const x = (i % size) + 0.5, z = Math.floor(i / size) + 0.5;
      return under?.has(i) || edgeAt(x, z) >= 1 || feelAt(x, z, craft.kind).taking >= 0.5;
    };
    for (const clear of [3, 2]) {
      const p = seaWay(size, mask, clear, a, { x: c.x, z: c.z, reach: FIND_REACH - 1.5 }, shut);
      if (!p) continue;
      way = [];
      wayAt = 0;
      for (let k = 3; k < p.length; k += 3) way.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
      const last = p[p.length - 1]!;
      way.push({ x: (last % size) + 0.5, z: Math.floor(last / size) + 0.5 });
      return;
    }
  };
  /** (Sea 42) A way between two waters for her smallest ship: begun and ended at the nearest water with room round it. */
  const wayBetween = (from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] | null => {
    const roomy = (x: number, z: number, clear: number): boolean => {
      for (let b = 1 - clear; b < clear; b++) for (let a = 1 - clear; a < clear; a++) if (x + a < EDGE || z + b < EDGE || x + a >= size - EDGE || z + b >= size - EDGE || mask[x + a + (z + b) * size]) return false;
      return true;
    };
    for (const clear of [3, 2]) {
      let start = -1, best = Infinity;
      const fx = Math.floor(from.x), fz = Math.floor(from.z);
      for (let b = -5; b <= 5; b++)
        for (let a = -5; a <= 5; a++) if (a * a + b * b < best && roomy(fx + a, fz + b, clear)) [best, start] = [a * a + b * b, fx + a + (fz + b) * size];
      const p = start < 0 ? null : seaWay(size, mask, clear, start, { x: to.x, z: to.z, reach: 2.5 }, (i) => edgeAt((i % size) + 0.5, Math.floor(i / size) + 0.5) >= 1);
      if (p) return [{ x: from.x, z: from.z }, ...p.map((i) => ({ x: (i % size) + 0.5, z: Math.floor(i / size) + 0.5 })), { x: to.x, z: to.z }];
    }
    return null;
  };
  /**
   * (Sea 46) Where she floats off the beach, her bow to open water: straight down the sand from the wreck, a little off
   * it, where she has room to swing if there is any. A wreck lying at her berth already (her pier stood first) floats there.
   */
  const floatSpot = (): { x: number; z: number; heading: number } => {
    const w = host.wreck ?? berth;
    /** The way with the most open water before her, the bay's way out first. */
    const out = (x: number, z: number): number | null => {
      const bay = plan.landing.bay;
      const mouth = bay ? headingOf(bay.x + bay.out.x * bay.deep - x, bay.z + bay.out.z * bay.deep - z) : null;
      let best: number | null = null, score = -Infinity;
      for (let k = 0; k < 24; k++) {
        const h = ((mouth ?? 0) + k * 15 + 360) % 360;
        if (!hullFits(solid, x, z, h)) continue;
        const off = mouth === null ? 0 : Math.min(k, 24 - k);
        const s = clearAhead(solid, x, z, h, 24) - off * 2;
        if (s > score) [score, best] = [s, h];
      }
      return best;
    };
    const swings = (x: number, z: number): boolean => {
      // (Clear of the sand as it is drawn, a little past the land's own columns: her stern stood on it as she came round.)
      for (let a = 0; a < 24; a++) if (solid(x + Math.cos((a * Math.PI) / 12) * 3, z + Math.sin((a * Math.PI) / 12) * 3)) return false;
      return true;
    };
    if (host.wreck?.yaw !== undefined) {
      const h = ((((host.wreck.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
      const [fx, fz] = directionOf(h);
      const at = { x: w.x - fx * 0.5, z: w.z - fz * 0.5 };
      if (!solid(w.x, w.z) && hullFits(solid, at.x, at.z, h)) return { ...at, heading: h };
    }
    // The nearest water to the wreck, whichever way she lies on the sand: with room to swing, else any she fits in.
    for (const room of [swings, () => true])
      for (let r = 0.5; r <= 12; r += 0.25) {
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r;
          const h = room(x, z) ? out(x, z) : null;
          if (h !== null) return { x, z, heading: h };
        }
      }
    return { x: berth.x, z: berth.z, heading: berth.heading };
  };
  /** (Sea 46) Mended: she is hers. She floats off the beach in a moment and lies there; nothing sails her but her own helm. */
  const launch = (): void => {
    [craft, boat] = [{ kind: 'first', ship: null }, first];
    Object.assign(boat, floatSpot(), { speed: 0, throttle: 0 });
    launching = LAUNCH_WAIT;
  };

  /** Seconds stepped since the voyage was made (a save's first moments). */
  let age = 0;
  /**
   * (Sea 16b) Her berth follows her pier: alongside its head while it stands (the rules' `pierBerth`, where her hull
   * fits), else the landing's. The first boat lying at the old berth comes with it: at once in a save's first two
   * seconds (a save moored off the pier's end opens alongside it), else she makes her way round over the water.
   */
  const followPier = (): void => {
    const pb = rules.pierBerth?.() ?? null;
    // (Sea 23) Judged by her whole rectangle (Sea 19's `depthIn`), as every step of her way in is: the sampled
    // `hullFits` refused a berth in a narrow creek that her rectangle, and the rules, take.
    const [fl, fb] = hullOf('first');
    const to: Mooring = pb && depthIn(solid, { x: pb.x, z: pb.z, heading: pb.heading, long: fl, beam: fb }) <= SOLID_TOL ? { x: pb.x, z: pb.z, heading: pb.heading, how: 'berth' } : landingBerth;
    if (Math.hypot(to.x - berth.x, to.z - berth.z) < 1e-6 && to.heading === berth.heading) return;
    const was = { x: berth.x, z: berth.z };
    Object.assign(berth, { x: to.x, z: to.z, heading: to.heading, how: to.how });
    if (!rules.boat.repaired || launching !== null || sailIn || firstSunk() || (helm && boat === first)) return;
    if (Math.hypot(first.x - was.x, first.z - was.z) > 0.75) return;
    // (Sea 47) A ship of hers lies moored on it: that one never moves, and the first boat stays where she is.
    const there = (rules.ships?.() ?? []).flatMap((s) => {
      const at = host.moored?.(`ship:${s.id}`) ? host.lies?.(s.id) : null, [long, beam] = hullOf(s.kind);
      return at ? [{ x: at.x, z: at.z, heading: at.heading, long, beam }] : [];
    });
    if (deepestIn({ ...berth, long: fl, beam: fb }, there) > 0) return;
    if (age < 2 || boat !== first || coming) {
      [first.x, first.z, first.heading, first.speed] = [berth.x, berth.z, berth.heading, 0];
      return;
    }
    // (Sea 23) Round to it as she comes alongside any pier (./alongside.ts: abreast of it, then sideways in, her bow
    // along the pier either way), never by the beach launch's way: that way ends only with her bow turned to the
    // berth's heading, and lying a hand's width off the pier she cannot swing there, so it never ended (her heading
    // set back each frame: the jitter, her hull in the planks). No way in: she lies where she is, at anchor.
    intoBerth({ ...berth }, true);
  };

  const reachedNow = (only?: (f: Find) => boolean): Find | null => {
    let best: Find | null = null, bd = FIND_REACH;
    // From the nearest of her bow, her middle and her stern.
    const [fx, fz] = directionOf(boat.heading);
    const half = HULL[0] / 2;
    for (const f of finds) {
      if (only && !only(f)) continue;
      const d = Math.min(...[-half, 0, half].map((a) => Math.hypot(f.x + 0.5 - boat.x - fx * a, f.z + 0.5 - boat.z - fz * a)));
      if (d <= bd) [bd, best] = [d, f];
    }
    return best;
  };
  /**
   * (Home 41) The dark lighthouse in reach comes before whatever else is: a fishing shoal off Firstlight's foot lay nearer
   * from the side the way leads in, and the light could not be lit from there.
   */
  const unlit = (f: Find): boolean => f.kind === 'beacon' && !rules.finds().relit.includes(f.id);
  const reachedFirst = (): Find | null =>
    reachedNow(unlit) ?? reachedNow();
  /** (Wonders 02) The dark light she may light from here: the one in reach, else the wonder she lies close round, whatever side of it. */
  const lightNow = (): Find | null => reachedNow(unlit) ?? finds.find((f) => unlit(f) && wonderAround(f.id, boat.x, boat.z)) ?? null;

  /** (Sea 37) Sailing in to moor: her way in, and which of the helm's keys have been let go since it began. */
  let sailIn: { way: SailIn; how: Mooring['how']; steer: number; throttle: number; /** Seconds more alongside, her ropes going over; null: on her way. */ ropes: number | null } | null = null;

  /** The nearest beach or dock she may lie at, within LAND_REACH. */
  const landing = (): Mooring | null => {
    if (!rules.boat.repaired) return null;
    // (Sea 19) Her own hull, the whole rectangle: a galleon does not lie where the first boat would.
    const [L, B] = hullOf(craft.kind);
    let best: Mooring | null = null, bd = LAND_REACH;
    const bx = Math.floor(boat.x), bz = Math.floor(boat.z);
    const R = LAND_REACH + 2;
    const consider = (x: number, z: number, heading: number, how: Mooring['how'], bonus: number): void => {
      const d = Math.hypot(x - boat.x, z - boat.z) - bonus;
      if (d >= bd || !hullFits(solid, x, z, heading) || depthIn(solid, { x, z, heading, long: L, beam: B }) > SOLID_TOL) return;
      bd = d;
      best = { x, z, heading, how };
    };
    // Her own berth at home is the best of all.
    if (Math.hypot(berth.x - boat.x, berth.z - boat.z) < BERTH_REACH) consider(berth.x, berth.z, berth.heading, 'berth', 6);
    for (let z = bz - R; z <= bz + R; z++) {
      for (let x = bx - R; x <= bx + R; x++) {
        if (x < EDGE || z < EDGE || x >= size - EDGE || z >= size - EDGE) continue;
        const i = x + z * size;
        if (mask[i] !== 1) continue;
        const dock = built.has(i);
        if (!dock && host.height[i] !== 1) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (mask[x + dx + (z + dz) * size] === 1) continue;
          if (dock) {
            // Alongside, parallel to the dock's open side.
            const off = 0.5 + B / 2 + DOCK_GAP;
            for (const side of [1, -1]) consider(x + 0.5 + dx * off, z + 0.5 + dz * off, headingOf(-dz * side, dx * side), 'dock', 3);
          } else {
            // Bow to the shore, a little off the sand.
            const sand = host.material[i] === 1;
            for (const out of [0.5 + L / 2 + 0.25, 0.5 + L / 2 + 1]) consider(x + 0.5 + dx * out, z + 0.5 + dz * out, headingOf(-dx, -dz), 'beach', sand ? 1 : 0);
          }
        }
      }
    }
    return best;
  };

  /** The place offered last stays the one offered, though another has come this much nearer (columns): it does not jump about as she passes. */
  const keeps = (x: number, z: number): number => (dockWas?.at && Math.hypot(dockWas.at.x - x, dockWas.at.z - z) < 0.6 ? 2.5 : 0);
  /**
   * (Sea 37) Every place she may moor at within LAND_REACH, nearest first: along a dock's open side, or (the first boat)
   * her berth at home before any other; her hull clear of land, docks and every other hull there (a ship moored, a
   * trader alongside).
   */
  const mooringsNear = (others: readonly Afloat[]): (Lie & { how: Mooring['how'] })[] => {
    if (!rules.boat.repaired || craft.kind === 'dinghy') return [];
    const [long, beam] = hullOf(craft.kind);
    const found: (Lie & { how: Mooring['how']; d: number })[] = [];
    const consider = (x: number, z: number, heading: number, out: readonly [number, number], how: Mooring['how'], within: number, bonus: number): void => {
      const d = Math.hypot(x - boat.x, z - boat.z);
      if (d >= within) return;
      if (depthIn(solid, { x, z, heading, long, beam }) > SOLID_TOL) return;
      if (others.length && deepestIn({ x, z, heading, long: long + 0.4, beam: beam + 0.3 }, others) > 0) return;
      found.push({ place: { x, z, heading }, out, how, d: d - bonus - keeps(x, z) });
    };
    if (craft.kind === 'first') {
      // (The side of her berth away from what she lies by.)
      const [fx, fz] = directionOf(berth.heading);
      const wet = (s: number): number => clearAhead(solid, berth.x, berth.z, headingOf(-fz * s, fx * s), 3, long / 3);
      const s = wet(1) >= wet(-1) ? 1 : -1;
      consider(berth.x, berth.z, berth.heading, [-fz * s, fx * s], 'berth', BERTH_REACH, 6);
    }
    const R = LAND_REACH + 2, bx = Math.floor(boat.x), bz = Math.floor(boat.z), off = 0.5 + beam / 2 + DOCK_GAP;
    for (let z = Math.max(EDGE, bz - R); z <= Math.min(size - EDGE - 1, bz + R); z++)
      for (let x = Math.max(EDGE, bx - R); x <= Math.min(size - EDGE - 1, bx + R); x++) {
        if (!built.has(x + z * size) || host.port?.(x, z) === false) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (mask[x + dx + (z + dz) * size] === 1) continue;
          consider(x + 0.5 + dx * off, z + 0.5 + dz * off, headingOf(-dz, dx), [dx, dz], 'dock', LAND_REACH, 0);
        }
      }
    return found.sort((a, b) => a.d - b.d);
  };

  /** (Sea 47) Columns off her place a ship must be able to work out to, for a mooring by her to be allowed. */
  const GETS_AWAY = 8;
  /**
   * (Sea 47) From where she lies she can work out to GETS_AWAY columns off, ahead, astern and turning, clear of the land and
   * of `hulls`: a run of her own length free is not enough, a pocket by the beach has that and no way out. The way furthest
   * off is tried first, so in open water it is a few steps, and a pocket is soon seen round.
   */
  const getsAway = (h: HullBox, hulls: readonly HullBox[]): boolean => {
    const STEP = 0.6, TURNS = 16, seen = new Set<string>(), todo: { x: number; z: number; t: number; d: number }[] = [{ x: h.x, z: h.z, t: 0, d: 0 }];
    const near = hulls.filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < GETS_AWAY + (o.long + h.long) / 2 + 1);
    for (let n = 0; todo.length && n < 1500; n++) {
      let k = 0;
      for (let i = 1; i < todo.length; i++) if (todo[i]!.d > todo[k]!.d) k = i;
      const p = todo[k]!;
      todo[k] = todo[todo.length - 1]!;
      todo.pop();
      if (p.d >= GETS_AWAY) return true;
      const [fx, fz] = directionOf(h.heading + (p.t * 360) / TURNS);
      for (const [run, turn] of [[STEP, 0], [-STEP, 0], [0, 1], [0, -1]] as const) {
        const x = p.x + fx * run, z = p.z + fz * run, t = (p.t + turn + TURNS) % TURNS;
        const key = `${Math.round((x - h.x) / STEP)},${Math.round((z - h.z) / STEP)},${t}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const box = { ...h, x, z, heading: h.heading + (t * 360) / TURNS };
        if (depthIn(solid, box) <= SOLID_TOL && deepestIn(box, near) <= 0) todo.push({ x, z, t, d: Math.hypot(x - h.x, z - h.z) });
      }
    }
    return false;
  };

  /** (Sea 47) She can get off from where she lies: a run ahead, astern or out to one side is clear, and from there a way out. */
  const getsOff = (h: HullBox, hulls: readonly HullBox[]): boolean => {
    const [fx, fz] = directionOf(h.heading);
    for (const [a, s, run] of [[1, 0, h.long], [-1, 0, h.long], [0, 1, h.beam], [0, -1, h.beam]] as const) {
      const d = run + 1.5, x = h.x + ((fx * a - fz * s) * d) / 2, z = h.z + ((fz * a + fx * s) * d) / 2;
      const swept = { x, z, heading: h.heading, long: h.long + (a ? d : 0), beam: h.beam + (s ? d : 0) };
      if (depthIn(solid, swept) <= SOLID_TOL && deepestIn(swept, hulls) <= 0) return getsAway(h, hulls);
    }
    return false;
  };

  /** (Sea 47) A hull lying there leaves her, and every ship of hers there that could get off, a way off. */
  const pensNobody = (me: HullBox, others: readonly Afloat[]): boolean => {
    if (!getsOff(me, others)) return false;
    for (const o of others) {
      if ((o.what !== 'first' && !o.what.startsWith('ship:')) || Math.hypot(o.x - me.x, o.z - me.z) > 14) continue;
      const rest: HullBox[] = others.filter((q) => q !== o);
      if (!getsOff(o, [...rest, me]) && getsOff(o, rest)) return false;
    }
    return true;
  };

  /**
   * (Sea 47; Derek, 2026-12-25: "only one ship can dock at one port") The pier's own sides taken, where else she may lie, nearest
   * first: alongside a ship of hers moored there (`by`), else at anchor in open water close by. Only by a pier a ship lies
   * at already: a free one is moored at and nothing else.
   */
  function* mooringsBeyond(others: readonly Afloat[], by: 'ship' | 'anchor'): Generator<void, (Lie & { how: Mooring['how'] })[], void> {
    if (!rules.boat.repaired || craft.kind === 'dinghy') return [];
    const [long, beam] = hullOf(craft.kind), R = LAND_REACH + 4, bx = Math.floor(boat.x), bz = Math.floor(boat.z);
    const docks: { x: number; z: number }[] = [];
    for (let z = Math.max(EDGE, bz - R); z <= Math.min(size - EDGE - 1, bz + R); z++) for (let x = Math.max(EDGE, bx - R); x <= Math.min(size - EDGE - 1, bx + R); x++) if (built.has(x + z * size) && host.port?.(x, z) !== false) docks.push({ x: x + 0.5, z: z + 0.5 });
    const dockBy = (x: number, z: number): { x: number; z: number; d: number } | null => docks.reduce<{ x: number; z: number; d: number } | null>((m, q) => { const d = Math.hypot(q.x - x, q.z - z); return !m || d < m.d ? { ...q, d } : m; }, null);
    if (!others.some((o) => !o.what.startsWith('foe:') && (dockBy(o.x, o.z)?.d ?? Infinity) < 3 + o.beam)) return [];
    const found: (Lie & { d: number })[] = [];
    const add = (x: number, z: number, heading: number, out: readonly [number, number], more = 0): void => {
      const d = Math.hypot(x - boat.x, z - boat.z);
      if (d < LAND_REACH + (by === 'anchor' ? 2 : 0)) found.push({ place: { x, z, heading }, out, d: d + more - keeps(x, z) });
    };
    if (by === 'ship') {
      for (const o of others) {
        if (!host.moored?.(o.what) || (dockBy(o.x, o.z)?.d ?? Infinity) > RAFT) continue;
        const [fx, fz] = directionOf(o.heading), off = (o.beam + beam) / 2 + RAFT_GAP;
        for (const s of [1, -1]) for (const a of [0, 0.75, -0.75, 1.5, -1.5]) add(o.x - fz * s * off + fx * a, o.z + fx * s * off + fz * a, o.heading, [-fz * s, fx * s], Math.abs(a) * 0.2);
      }
    } else {
      const heading = (Math.round(boat.heading / 90) * 90 + 360) % 360;
      for (let z = bz - R; z <= bz + R; z++) for (let x = bx - R; x <= bx + R; x++) {
        const q = dockBy(x + 0.5, z + 0.5);
        if (q && q.d > 1 && q.d <= ANCHORAGE) add(x + 0.5, z + 0.5, heading, [(x + 0.5 - q.x) / q.d, (z + 0.5 - q.z) / q.d], q.d * 0.6);
      }
    }
    const room = by === 'anchor' ? 1.4 : 0, kept: (Lie & { how: Mooring['how'] })[] = [];
    for (const f of found.sort((p, q) => p.d - q.d)) {
      if (kept.length >= 5) break;
      const me = { ...f.place, long, beam };
      if (depthIn(solid, { ...me, long: long + room, beam: beam + room }) > SOLID_TOL || deepestIn({ ...me, long: long + 0.4 + room, beam: beam + 0.3 + room }, others) > 0) continue;
      if (kept.some((k) => Math.hypot(k.place.x - f.place.x, k.place.z - f.place.z) <= 1.1)) continue;
      yield;
      if (!pensNobody(me, others)) continue;
      kept.push({ place: f.place, out: f.out, how: by === 'anchor' ? 'anchor' : 'dock' });
    }
    return kept;
  }

  /** (Sea 37) Where she may moor from here, the nearest she can sail in to, and her way there (`quick`: that there is one). */
  const wayToMoor = (quick: boolean): { at: Mooring; way: SailIn } | null => {
    const looking = seekMoor(quick);
    for (;;) {
      const r = looking.next();
      if (r.done) return r.value;
    }
  };
  /** The same, a part at a time (./sail-in.ts `seekSailIn`), from where she is as it begins. */
  function* seekMoor(quick: boolean): Generator<void, { at: Mooring; way: SailIn } | null, void> {
    const others = v.hulls().filter((h) => Math.hypot(h.x - boat.x, h.z - boat.z) < LAND_REACH + 12);
    const c = craftOf(craft.kind);
    for (const by of ['pier', 'ship', 'anchor'] as const) {
      // (The nearest few, a column and more apart: neighbours along one pier fail together.)
      const lies: (Lie & { how: Mooring['how'] })[] = [];
      for (const l of by === 'pier' ? mooringsNear(others) : yield* mooringsBeyond(others, by)) {
        if (lies.length >= 5) break;
        if (by !== 'pier' || (lies.every((o) => Math.hypot(o.place.x - l.place.x, o.place.z - l.place.z) > 1.1) && pensNobody({ ...l.place, long: hullOf(craft.kind)[0], beam: hullOf(craft.kind)[1] }, others))) lies.push(l);
      }
      const way = yield* seekSailIn({ x: boat.x, z: boat.z, heading: boat.heading, speed: boat.speed }, lies, { hull: hullOf(craft.kind), top: c.top, turn: c.turn }, solid, others, quick);
      if (!way) continue;
      const how = lies.find((l) => l.place.x === way.place.x && l.place.z === way.place.z)!.how;
      return { at: { ...way.place, how }, way };
    }
    return null;
  }

  /** (Sea 35) The nearest dock of hers or her berth at home within LAND_REACH (never a beach) she can sail in to. */
  interface DockSeen {
    x: number;
    z: number;
    heading: number;
    t: number;
    kind: CraftKind;
    solid: Solid;
    at: Mooring | null;
  }
  let dockWas: DockSeen | null = null;
  /** (Platform 33) The look going on, from where she was as it began, and the moment it was last gone on with. */
  let dockLook: { from: DockSeen; seek: ReturnType<typeof seekMoor>; t: number } | null = null;
  const still = (w: DockSeen): boolean => w.kind === craft.kind && w.solid === solid;
  const moved = (w: DockSeen, by: number, turn: number): boolean => Math.hypot(w.x - boat.x, w.z - boat.z) >= by || Math.abs(turnFrom(w.heading, boat.heading)) >= turn;
  const dockNow = (): Mooring | null => {
    // (Asked a few times a frame at the helm, by the acts: looked at again once she has moved on a little.)
    const w = dockWas && still(dockWas) ? dockWas : null;
    if (!dockLook && w && !moved(w, 0.4, 12) && age - w.t < 1) return w.at;
    // (Platform 33) That no pier takes her is the dearest answer there is, every way tried: it stands a little while, and
    // the next look at it is a part each frame. What was said before stands till then.
    if (!dockLook && w && !w.at && age - w.t < NO_DOCK) return null;
    if (dockLook && (!still(dockLook.from) || moved(dockLook.from, 1.2, 30))) dockLook = null;
    dockLook ??= { from: { x: boat.x, z: boat.z, heading: boat.heading, t: age, kind: craft.kind, solid, at: null }, seek: seekMoor(true), t: -1 };
    const look = dockLook;
    if (look.t === age) return w?.at ?? null;
    look.t = age;
    for (let k = 0; !w || k < DOCK_PARTS; k++) {
      const r = look.seek.next();
      if (!r.done) continue;
      look.from.at = r.value?.at ?? null;
      dockWas = look.from;
      dockLook = null;
      return dockWas.at;
    }
    return w?.at ?? null;
  };

  /** (Sea 37) The helm taken in hand while she sails in: a key pressed afresh, or over to the other side (one held since before is not). */
  const takenBack = (): boolean => {
    const fresh = (now: number, was: number): boolean => Math.abs(now) > 0.3 && (Math.abs(was) <= 0.3 || Math.sign(now) !== Math.sign(was));
    const back = fresh(v.steer, sailIn!.steer) || fresh(v.throttle, sailIn!.throttle);
    [sailIn!.steer, sailIn!.throttle] = [v.steer, v.throttle];
    return back;
  };

  /** Seeing: look round her when she has moved; tell the rules of every find that has come to be seen. */
  const see = (): void => {
    if (rules.boat.repaired && (!lookedAt || Math.hypot(boat.x - lookedAt.x, boat.z - lookedAt.z) >= LOOK_STEP)) {
      // A jump (a save opened, her berth after the launch's cut): looked at afresh, not swept across.
      const from = lookedAt && Math.hypot(boat.x - lookedAt.x, boat.z - lookedAt.z) < 12 ? lookedAt : null;
      sweep(field, from, { x: boat.x, z: boat.z }, sightOf(craft.kind) * (craft.kind === 'dinghy' ? 1 : Math.max(1, Math.min(2.6, host.sightShare?.(craft) ?? 1))));
      lookedAt = { x: boat.x, z: boat.z };
    }
    if (field.version === fieldSeen) return;
    fieldSeen = field.version;
    for (const f of finds) {
      if (told.has(f.id) || !field.seen(f.x, f.z)) continue;
      told.add(f.id);
      rules.found(f.id);
    }
  };

  /** The nearest light's middle (the dinghy runs quicker toward it). */
  const nearestLight = (): { x: number; z: number } => {
    let best = sources[0]!, bd = Infinity;
    for (const l of sources) {
      const d = Math.hypot(l.x - boat.x, l.z - boat.z) - (l.reach ?? 0);
      if (d < bd) [bd, best] = [d, l];
    }
    return best;
  };
  /** She went past her lamp's end: her hull is the rules' sunk record, the helm her dinghy's. */
  const founder = (): void => {
    const kind = craft.kind as Exclude<CraftKind, 'dinghy'>;
    const at = { x: boat.x, z: boat.z };
    const id = rules.sink!({ kind, ship: craft.ship, x: at.x, z: at.z });
    if (craft.ship !== null) shipPose.delete(craft.ship);
    dinghy = { x: boat.x, z: boat.z, heading: boat.heading, speed: Math.min(boat.speed, craftOf('dinghy').top), throttle: 0 };
    [craft, boat] = [{ kind: 'dinghy', ship: null }, dinghy];
    felt = feelAt(boat.x, boat.z, 'dinghy');
    awayOnce = true;
    course = null;
    emit('foundered', { sunk: id, kind, x: at.x, z: at.z });
  };
  /** The dinghy within reach of a lit pier or a lit beach: home, and the helm is released. */
  const dinghyHome = (): boolean => {
    if (Math.hypot(berth.x - boat.x, berth.z - boat.z) <= DINGHY.home) return true;
    const l = landing();
    return !!l && l.how !== 'dock' && Math.hypot(l.x - boat.x, l.z - boat.z) <= DINGHY.home && dark(l.x, l.z) === 0;
  };
  /** One step at the helm (or adrift): her kind's speed and turn, the sea she feels, foundering. */
  const sail = (steer: number, wind: SeaWind, t: number): void => {
    light();
    const kind = craft.kind;
    const c = craftOf(kind);
    felt = feelAt(boat.x, boat.z, kind);
    edge = edgeAt(boat.x, boat.z);
    let top = c.top * felt.speed * (1 - EDGE_SOFT.slow * edge);
    if (kind === 'dinghy') {
      const l = nearestLight();
      if (Math.abs(turnFrom(boat.heading, headingOf(l.x - boat.x, l.z - boat.z))) <= DINGHY.cone) top = DINGHY.run;
    }
    // (Sea 33) The chart's edge is a line no craft crosses outward; with wrecks off a rough patch's taking holds her too.
    const limit = kind === 'dinghy' || sinks() ? edgeAt : (x: number, z: number) => Math.max(edgeAt(x, z), feelAt(x, z, kind).taking);
    held = stepBoat(boat, steer, wind, solid, t, { top, turn: c.turn, limit, hull: hullOf(kind), hulls: v.hulls(), momentum: kind !== 'dinghy' && !course, engine: boatOf(kind)?.engine });
    felt = feelAt(boat.x, boat.z, kind);
    edge = edgeAt(boat.x, boat.z);
    if (kind !== 'dinghy' && felt.taking >= 1 && sinks()) founder();
    else if (kind === 'dinghy' && helm) {
      // Home once she has been away from it (taken at the pier, she is not home at once).
      const at = dinghyHome();
      if (at && awayOnce) {
        awayOnce = false;
        emit('home', { x: boat.x, z: boat.z });
        v.takeHelm(false);
      } else if (!at) awayOnce = true;
    }
  };

  const v: Voyage = {
    get boat() {
      return boat;
    },
    get repaired() {
      return rules.boat.repaired;
    },
    get helm() {
      return helm;
    },
    berth,
    get held() {
      return held;
    },
    get rough() {
      return felt.heavy;
    },
    get lamp() {
      return felt.lamp;
    },
    get heavy() {
      return felt.heavy;
    },
    get taking() {
      return felt.taking;
    },
    get edge() {
      return edge;
    },
    get craft() {
      return craft;
    },
    get first() {
      return first;
    },
    roughPatches,
    darkAt: dark,
    feel(x, z, kind = craft.kind) {
      return feelAt(x, z, kind);
    },
    castOff(on = true) {
      if (on === false) return null;
      if (on === true) {
        if (firstSunk()) return null; // the dinghy
        return rules.boat.repaired ? null : 'unmended';
      }
      const sh = rules.ships?.().find((x) => x.id === on);
      return sh && sh.state !== 'building' ? null : 'no-ship';
    },
    get light() {
      return rules.boat.repaired ? lightNow() : null;
    },
    get reached() {
      return rules.boat.repaired ? reachedFirst() : null;
    },
    get launching() {
      return launching !== null;
    },
    floatsIn(seconds) {
      if (launching !== null && Number.isFinite(seconds)) launching = Math.max(0, seconds);
    },
    get sailingIn() {
      return sailIn !== null;
    },
    get tying() {
      return !!sailIn && sailIn.ropes !== null;
    },
    isDock: (x, z) => built.has(Math.floor(x) + Math.floor(z) * size),
    get coming() {
      return coming !== null;
    },
    get course() {
      return course;
    },
    setCourse(c) {
      course = c;
      way = [];
      wayAt = 0;
      stuck = 0;
      kept = { steer: v.steer, throttle: v.throttle };
      if (c?.legs) {
        let a: { x: number; z: number } = boat;
        for (const b of c.legs) {
          const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 3));
          for (let k = 1; k <= n; k++) way.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n });
          a = b;
        }
      } else if (c) layWay(c);
    },
    steer: 0,
    throttle: 0,
    takeHelm(on, at) {
      if (on !== false) {
        if (v.castOff(on)) return false;
        sailIn = null;
        if (on !== true) launching = null;
        // (Sea 35) Where she lies now as her fleet has her, unless told (command passing): her helm is taken there.
        const told = at ?? (on === true ? (firstSunk() ? null : host.lies?.(true)) : host.lies?.(on)) ?? null;
        // (Sea 37: where she is drawn, always: lying a hair in a shore, she is taken at the nearest water clear of it. She
        // went back to wherever the voyage last had her, across the harbour.)
        const [tl, tb] = hullOf(on === true ? 'first' : (rules.ships?.().find((x) => x.id === on)?.kind ?? 'cog'));
        const there = !told || ![told.x, told.z, told.heading].every(Number.isFinite) ? null : hullFits(solid, told.x, told.z, told.heading) ? told : nearestClear(solid, { x: told.x, z: told.z, heading: told.heading, long: tl, beam: tb }, 4);
        if (on === true) {
          // (Her way kept: the ship taking command sails on as the one she left was sailing.)
          if (there && !firstSunk() && Math.hypot(there.x - first.x, there.z - first.z) > 1e-6) [first.x, first.z, first.heading, first.speed] = [there.x, there.z, there.heading, at ? Math.max(0, boat.speed) : 0];
          if (firstSunk()) {
            dinghy ??= { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 };
            [craft, boat] = [{ kind: 'dinghy', ship: null }, dinghy];
          } else [craft, boat] = [{ kind: 'first', ship: null }, first];
        } else {
          const sh = rules.ships!().find((x) => x.id === on)!;
          const had = shipPose.get(on);
          if (there && (!had || Math.hypot(there.x - had.x, there.z - had.z) > 1e-6)) shipPose.set(on, { x: there.x, z: there.z, heading: there.heading, speed: at ? Math.max(0, boat.speed) : 0, throttle: at ? boat.throttle : 0 });
          let p = shipPose.get(on);
          if (!p) {
            const at = host.shipAt?.(on);
            p = at && hullFits(solid, at.x, at.z, at.heading) ? { x: at.x, z: at.z, heading: at.heading, speed: 0, throttle: 0 } : { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 };
            shipPose.set(on, p);
          }
          [craft, boat] = [{ kind: sh.kind, ship: on }, p];
        }
        if (craft.kind === 'dinghy' && !helm) awayOnce = !dinghyHome();
        // (Another craft taken: the one coming alongside is let lie where she got to.)
        if (coming && (coming.boat !== boat || coming.moor)) coming = null;
        helm = true;
        lookedAt = null;
        felt = feelAt(boat.x, boat.z, craft.kind);
        edge = edgeAt(boat.x, boat.z);
        return true;
      }
      helm = false;
      sailIn = null;
      course = null;
      // (Sea 35, Derek 2026-12-20) Leaving her: she glides to a stop where she is, and lies there. Before, within
      // BERTH_REACH of home or LAND_REACH of a beach or dock she was brought in to lie there (Sea order 12): mooring is
      // the player's now, E at a dock (`moor`).
      v.throttle = 0;
      v.steer = 0;
      return true;
    },
    landing,
    dock: () => (sailIn || host.gripped?.() ? null : dockNow()),
    moor() {
      const m = helm && launching === null && !sailIn && !host.gripped?.() ? wayToMoor(false) : null;
      if (!m) {
        dockWas = null;
        return null;
      }
      [course, way, wayAt] = [null, [], 0];
      sailIn = { way: m.way, how: m.at.how, steer: v.steer, throttle: v.throttle, ropes: null };
      return m.at;
    },
    travel(at) {
      if (!rules.boat.repaired || launching !== null || craft.kind === 'dinghy' || ![at.x, at.z, at.heading].every(Number.isFinite)) return false;
      const [long, beam] = hullOf(craft.kind);
      const to = nearestClear(solid, { x: at.x, z: at.z, heading: at.heading, long, beam }, 20);
      if (!to) return false;
      course = null;
      way = [];
      coming = null;
      sailIn = null;
      [boat.x, boat.z, boat.heading, boat.speed, boat.throttle] = [to.x, to.z, to.heading, 0, 0];
      lookedAt = null;
      felt = feelAt(boat.x, boat.z, craft.kind);
      edge = edgeAt(boat.x, boat.z);
      see();
      return true;
    },
    isLit(id) {
      return rules.finds().relit.includes(id);
    },
    darkNear(within) {
      const lit = rules.finds().relit;
      return finds.some((f) => f.kind === 'beacon' && !lit.includes(f.id) && Math.hypot(f.x + 0.5 - boat.x, f.z + 0.5 - boat.z) <= within);
    },
    offersRelight() {
      const f = lightNow();
      if (!f || !rules.boat.repaired || launching !== null || (!field.seen(f.x, f.z) && !slotOfLight(f.id))) return false;
      return !rules.relightBlock?.(f.id);
    },
    relight() {
      const f = lightNow() ?? reachedFirst();
      if (!f || f.kind !== 'beacon') return 'far';
      if (rules.finds().relit.includes(f.id)) return 'done';
      const light = rules.relight(f.id);
      if (!light) return 'held';
      emit('lit', { id: f.id, light });
      return null;
    },
    way: wayBetween,
    world(atSea) {
      // (Platform 33) The very same list (./solid.ts seaBuilt): nothing on the water changed, nor the land.
      if (atSea !== toldSea) {
        host.atSea = [...atSea];
        ({ solid, mask } = solidOf(size, host.height, host.atSea, wrecks));
        built = new Set(host.atSea);
        v.solid = solid;
        toldSea = atSea;
      }
      // (Sea 19) A craft lying where something was just built is moved out to the nearest open water.
      {
        const out = (b: Boat, kind: CraftKind): void => {
          const [long, beam] = hullOf(kind);
          const at = depthIn(solid, { x: b.x, z: b.z, heading: b.heading, long, beam }) > SOLID_TOL ? nearestClear(solid, { x: b.x, z: b.z, heading: b.heading, long, beam }) : null;
          if (at) [b.x, b.z, b.heading] = [at.x, at.z, at.heading];
        };
        if (!coming) out(boat, craft.kind);
        if (boat !== first) out(first, 'first');
        for (const [id, p] of shipPose) if (p !== boat) out(p, rules.ships?.().find((x) => x.id === id)?.kind ?? 'cog');
      }
    },
    on(e, fn) {
      let s = listeners.get(e);
      if (!s) listeners.set(e, (s = new Set()));
      s.add(fn as (p: never) => void);
      return () => s!.delete(fn as (p: never) => void);
    },
    step(dt, wind) {
      const t = Math.max(0, Math.min(0.25, dt));
      followPier();
      age += t;
      if (rules.boat.repaired && !wasRepaired) launch();
      wasRepaired = rules.boat.repaired;
      if (launching !== null) {
        // (Sea 46) On her way down the beach: her helm may be held already, and answers from the moment she floats.
        if ((launching -= t) <= 0) launching = null;
      } else if (rules.boat.repaired) {
        if (sailIn && (takenBack() || host.gripped?.())) {
          sailIn = null;
          emit('helm', null);
        }
        if (sailIn) {
          // (Sea 37) Sailing in to moor: one owner of where she is, from the ask till she lies alongside.
          boat.throttle = 0;
          boat.run = 0;
          held = 0;
          const how = sailIn.how, place = sailIn.way.place;
          const tied = sailIn.ropes !== null;
          const r = tied ? 'done' : stepSailIn(sailIn.way, boat, hullOf(craft.kind), solid, v.hulls(), t);
          felt = feelAt(boat.x, boat.z, craft.kind);
          edge = edgeAt(boat.x, boat.z);
          if (r === 'done') {
            // Alongside: a moment while her ropes go over, then she is moored.
            if (!tied) {
              sailIn.ropes = ROPES;
              emit('alongside', { ...place, how });
            } else if ((sailIn.ropes = sailIn.ropes! - t) <= 0) {
              sailIn = null;
              boat.speed = 0;
              emit('moored', { ...place, how });
            }
          } else if (r === 'held') {
            // (A hull lies across her way: another way from here, or she is the player's again.)
            const again = wayToMoor(false);
            if (again) Object.assign(sailIn, { way: again.way, how: again.at.how });
            else {
              sailIn = null;
              emit('helm', null);
            }
          }
        } else if (coming) {
          // (Sea 21) Coming alongside: her way along it at a walking pace; the helm's keys wait.
          boat.throttle = 0;
          const r = stepAlongside(coming.c, boat, hullOf(craft.kind), solid, coming.others, t);
          if (r !== 'going') {
            const moor = coming.moor;
            coming = null;
            boat.speed = 0;
            // (Sea 16h) Into her berth after Leave: she lies there, moored (held up: where she got to, as before).
            if (moor && r === 'done') emit('moored', moor);
          }
        } else {
          let steer = helm ? v.steer : 0;
          boat.throttle = helm ? v.throttle : 0;
          if (course && helm) {
            // The helm taken in hand (a firm push, or S) ends the course; reached, it is done.
            // (Sea 48: with a way of its own, any fresh key does, forward too.)
            if (Math.abs(v.steer) < 0.3) kept.steer = 0;
            if (Math.abs(v.throttle) < 0.3) kept.throttle = 0;
            if (course.legs ? Math.abs(v.steer - kept.steer) > 0.3 || Math.abs(v.throttle - kept.throttle) > 0.3 : Math.abs(v.steer) > 0.3 || v.throttle < -0.3) {
              course = null;
              emit('helm', null);
            } else if (Math.hypot(course.x + 0.5 - boat.x, course.z + 0.5 - boat.z) < (!course.legs ? FIND_REACH - 2 : stuck > 3 ? LAND_REACH - 1 : 4) || (wayAt >= way.length - 1 && (reachedNow()?.id === course.id || (way.length > 0 && Math.hypot(way[way.length - 1]!.x - boat.x, way[way.length - 1]!.z - boat.z) < 1.8)))) {
              // Arrived: she glides to a stop beside it. (Sea 48: by a way of its own, at its end, near enough to moor; a hull
              // lying in her way there, as near as she gets.)
              const id = course.id;
              course = null;
              boat.throttle = 0;
              emit('arrived', { id });
            }
            else {
              // (Platform 33) Not getting on (a hulk moored across a strait, no room by it, and she circles before it): her
              // way is laid again from here, round the hulls as they lie now.
              if ((stuck += t) > STUCK) {
                stuck = 0;
                layAgain(course);
              }
              while (wayAt < way.length - 1 && Math.hypot(way[wayAt]!.x - boat.x, way[wayAt]!.z - boat.z) < 3) {
                wayAt++;
                stuck = 0;
              }
              const aim = way[wayAt] ?? { x: course.x + 0.5, z: course.z + 0.5 };
              // (Sea 16d) Steered round the other hulls near her too (a hulk lying on her way, a cog at a pier): her
              // way is laid round the land only, and a hull met head on would hold her there for ever.
              steer = steerToward(boat, aim.x, aim.z, roundHulls(solid, boat, v.hulls()));
              // Full ahead, easing off over the last columns so she comes up beside it, not past it.
              const left = Math.hypot(course.x + 0.5 - boat.x, course.z + 0.5 - boat.z) - (course.legs ? 2 : FIND_REACH - 2);
              boat.throttle = Math.max(0.25, Math.min(1, left / 7));
            }
          }
          sail(steer, wind, t);
        }
      }
      see();
    },
    hulls() {
      const own = craft.ship !== null ? `ship:${craft.ship}` : craft.kind;
      const out = new Map<string, Afloat>();
      let theirs: readonly Afloat[];
      try {
        theirs = host.hulls?.() ?? [];
      } catch {
        theirs = [];
      }
      for (const h of Array.isArray(theirs) ? theirs : []) {
        if (!h || typeof h.what !== 'string' || ![h.x, h.z, h.heading, h.long, h.beam].every(Number.isFinite) || h.long <= 0 || h.beam <= 0) continue;
        out.set(h.what, { what: h.what, x: h.x, z: h.z, heading: h.heading, long: h.long, beam: h.beam });
      }
      // (The first boat and the dinghy are drawn only while at the helm (./boat.system.ts draws `boat`): lying idle
      // they are nowhere on screen, so they are no wall. A ship of hers is listed as her fleet draws her, by the host.)
      out.delete(own);
      return [...out.values()];
    },
    afloat() {
      const out = v.hulls();
      // (The dinghy is drawn only at the helm; a ship of hers and, Sea 37, the first boat always, where the voyage has her.)
      if (craft.ship !== null || helm || (craft.kind === 'first' && rules.boat.repaired && launching === null && !firstSunk())) {
        const [long, beam] = hullOf(craft.kind);
        out.push({ what: craft.ship !== null ? `ship:${craft.ship}` : craft.kind, x: boat.x, z: boat.z, heading: boat.heading, long, beam });
      }
      return out;
    },
    snapshot() {
      const pose = (b: Boat) => ({ x: Math.round(b.x * 100) / 100, z: Math.round(b.z * 100) / 100, heading: Math.round(b.heading * 10) / 10 });
      const out: VoyageSaved = pose(first);
      if (craft.ship !== null) out.craft = craft.ship;
      else if (craft.kind === 'dinghy') out.craft = 'dinghy';
      if (shipPose.size) out.ships = Object.fromEntries([...shipPose].map(([id, b]) => [String(id), pose(b)]));
      if (dinghy) out.dinghy = pose(dinghy);
      return out;
    },
    solid,
  };
  see();
  return v;
}
