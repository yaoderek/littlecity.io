// The boat of chapter 3, "Into the mist" (design 4, 6, 8; CONTRACTS Stage 2), pure. Owner: Voyage.
//
// The settlers' boat lies wrecked on the beach until the Rules say she is repaired (`boat.repaired`); then
// she lies afloat at her berth off the landing, and the player may take her helm. One world, plain columns:
//
//   her state   where she lies, her heading, way and sail; saved with the empire (snapshot / restore)
//   sailing     ./sailing.ts on the world's columns: land, docks (any block at the water's level) and the
//               world's last EDGE columns are shores. Nothing turns her or takes the helm: she sails wherever
//               light reaches and her lamp's length into the dark (../lights/sea/water.ts): `lamp`, `heavy`
//               (60% of her speed) and `taking` say how far out she is, all three by where she is
//   the helm    the first boat (`takeHelm(true)`: she needs her lamp oil) or any ship of the player's
//               (`takeHelm(id)`), each at her kind's speed and turn
//   foundering  with `wrecks` on, at the end of `taking` she founders: the rules keep her hull where she sank,
//               and the helm passes to her dinghy (slow, cannot founder, quicker toward the nearest light),
//               home within reach of a lit pier or beach. Any craft near a sunk hull may raise her (`raise`):
//               towed home to the pier or a yard's quay, she is afloat again. With `wrecks` off she is held at
//               the end of `taking` as at the world's edge
//   seeing      she explores a swath SAIL_SIGHT columns either side of her whole track, for good (saved with
//               the empire's seen mask): `field.look(x, z, SAIL_SIGHT)` along the way from where she last
//               looked to where she is, at most SWEEP_STEP apart, so no speed or long frame leaves a gap;
//               and every find that
//               has come to be seen (by her, or by the land's light) is told to the rules (`found`)
//   reached     the nearest find within FIND_REACH of her (bow, middle or stern): its action is offered (the beacon's
//               Relight here; a wreck's or the timber's card is the Finds owner's)
//   landing     lying off a beach or alongside a dock: on leaving the helm within LAND_REACH of one she
//               comes in to lie there
//   launched    the moment she is repaired she floats off the beach where the wreck lay (LAUNCH_WAIT s for
//               the town to draw her going down the sand) and makes her own way out of the cove to her
//               berth, where she has room to swing
//   relighting  lying off a dead beacon she has reached (with the gold for it): a settler rows ashore (ROW
//               s), climbs to the lamp (CLIMB s); there the rules take the price (`relight(id)`, whose
//               `relit` event the shell adds to the light field) and the lamp catches (CATCH s, `lit`)
//   alongside  (Sea 21) an act asks her alongside a pier (`comeAlongside`, its columns; `pierAt` finds them from
//               one): she comes round to it over the water at a walking pace and lies a hand's width off its side
//               (./alongside.ts); `coming` while she does, then the `alongside` event says she lies there or cannot
//   carrying up (Lighthouses 05) the same errand with `carry` set: lying off a dead lighthouse that still wants
//               oil or blocks, with some aboard, he rows it ashore (ROW s), takes it up to the tower's foot
//               (CLIMB s) and sets it down (the rules' `carryUp(id)`, `carried`); no lamp is lit
//
// No clock and no chance: time comes in through `step(dt, …)`.

import type { Light } from '@/empire/light';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand, FIND_REACH, seaPath, type Find } from '@/world/big/finds';
import type { ShipKind } from '@/empire/lights-api';
import { craftOf, darkAt, seaAt, type RoughPatch, type SeaFelt, type SeaLight } from '@/empire/lights/sea/water';
import type { Sunk } from '@/empire/lights/sea/state';
import { DINGHY, RAISE, type CraftKind, type KitPiece } from '@/empire/lights/sea/tuning';
import { keyX, keyZ } from '@/core/grid';
import { depthIn, nearestClear, SOLID_TOL } from './solid';
import { comingOf, stepAlongside, wayAlongside, wayInTo, type Cell, type Coming } from './alongside';
import { clearAhead, directionOf, headingOf, HELM, hullFits, HULL, hullOf, stepBoat, steerToward, turnFrom, type Afloat, type Boat, type SeaWind, type Solid } from './sailing';

/** The world's last columns: a shore nobody passes. */
export const EDGE = 4;
/** She looks round her (field.look) each time she has moved this far. */
export const LOOK_STEP = 1.5;
/** She explores this far either side of her track (the light owner's BOAT_SIGHT is 14). */
export const SAIL_SIGHT = 16;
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
/** The relight, seconds: rowing ashore, climbing to the lamp, the lamp catching. */
export const ROW = 3.5;
export const CLIMB = 3;
export const CATCH = 1.6;
/** Columns from home's berth within which, the helm left, she comes in to lie at it (whatever find lies near). */
export const BERTH_REACH = LAND_REACH + 4;
/** Coming in to lie at a beach or dock, seconds. */
export const MOOR = 2.2;
/** Seconds afloat beside the beach before she makes her way out, and her pace out (columns a second). */
export const LAUNCH_WAIT = 5.4;
/** (Sea 16d) Water a course keeps between her and another hull she steers round (columns, each side of it). */
export const COURSE_HULL_PAD = 0.6;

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

/** Columns round a wreck's column her hull keeps off (its drawn hull is about 4.4 long, on its reef). */
export const WRECK_KEEP = 2.3;
export const LAUNCH_PACE = 1.1;
/** She lies still enough to relight from below this speed (columns a second). */
export const STILL = 0.45;

/** The rules the boat needs (the real `Empire` of src/empire/lights-api.ts has them all). */
export interface VoyageRules {
  readonly chapter: number;
  readonly gold: number;
  readonly boat: { repaired: boolean; cost: number };
  readonly beaconPrice: number;
  /** What relighting this one costs (the chain's own price); a test's rules may leave it out: then `beaconPrice`. */
  lighthousePrice?(id: string): { gold: number } | null;
  /** Why the chain will not relight this one now (a test's rules may leave it out: then nothing but gold stops it). */
  relightBlock?(id: string): 'asleep' | 'fort' | 'guarded' | 'owed' | 'gold' | null;
  /**
   * (Lighthouses 05) The price carried: what this lighthouse still wants carried out, what is aboard for the
   * lighthouses (and on which craft), and setting it down there. A test's rules may leave them out: then nothing is carried up.
   */
  owed?(id: string): Partial<Record<'oil' | 'blocks', number>> | null;
  aboard?(): { oil: number; blocks: number; craft?: 'first' | number };
  carryUp?(id: string): Record<'oil' | 'blocks', number>;
  found(id: string): boolean;
  relight(id: string): Light | null;
  /** What has become of the finds (a test's rules may leave out salvaged and mended: then only relit is done). */
  finds(): { seen: readonly string[]; relit: readonly string[]; salvaged?: readonly string[]; mended?: readonly string[] };
  // The voyage's rules (the real Empire has them; a test's rules may leave them out: then she has all her kit,
  // only the home pier lights the sea, and nothing founders).
  readonly kit?: Readonly<Record<KitPiece, boolean>>;
  litWater?(): readonly SeaLight[];
  ships?(): readonly { id: number; kind: ShipKind; state: string }[];
  yards?(): readonly { at: number }[];
  sink?(c: { kind: Exclude<CraftKind, 'dinghy'>; ship: number | null; x: number; z: number }): number;
  sunk?(): readonly Sunk[];
  raise?(sunkId: number): 'gold' | 'none' | null;
  afloat?(sunkId: number): boolean;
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
  how: 'beach' | 'dock' | 'berth';
}

export interface Relighting {
  id: string;
  phase: 'row' | 'climb' | 'catch';
  /** Seconds into this phase. */
  t: number;
  /** Where the settler puts off from (her side), lands (the shore) and climbs to (the beacon). */
  from: { x: number; z: number };
  shore: { x: number; z: number };
  lamp: { x: number; z: number };
  /** The beacon's light, once the lamp has caught (the rules' `relight`). */
  light: Light | null;
  /**
   * (Lighthouses 05) This errand carries up and lights nothing: what he takes ashore. He rows as for a relight
   * (ROW), goes up to the tower's foot (CLIMB) and sets it down there (the rules' `carryUp`): `carried`, no `catch`.
   */
  carry?: { oil: number; blocks: number };
}

export interface VoyageEvents {
  /** The lamp caught: the shell adds the light to the field (and it spreads from the beacon). */
  lit: { id: string; light: Light };
  /** "Sail there" arrived: her sail is down beside the find. */
  arrived: { id: string };
  /** The player took the helm back from "Sail there" (a steering key, a drag, the stick). */
  helm: null;
  /** The rules would not relight it when the settler reached the lamp (too little gold by then). */
  refused: { id: string };
  /** (Lighthouses 05) What she carried was set down at the lighthouse's foot (the rules' `carryUp` answered this). */
  carried: { id: string; oil: number; blocks: number };
  /** She came to rest at a mooring (the helm left near a shore). */
  moored: Mooring;
  /** (Sea 21) Asked alongside a pier: she lies there now (`ok`), or she could not come in (she lies where she got to). */
  alongside: { ok: boolean };
  /** She went past her lamp's end and foundered (wrecks on): her hull lies here; the helm is her dinghy's. */
  foundered: { sunk: number; kind: Exclude<CraftKind, 'dinghy'>; x: number; z: number };
  /** The dinghy came home to a lit pier or beach: the helm is released. */
  home: { x: number; z: number };
  /** A towed hull reached the home pier or a yard's quay: afloat again. */
  afloat: { sunk: number; kind: Exclude<CraftKind, 'dinghy'>; ship: number | null };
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

/** A raised hull in tow behind the craft at the helm. */
export interface Tow {
  sunk: number;
  kind: Exclude<CraftKind, 'dinghy'>;
  ship: number | null;
  x: number;
  z: number;
  heading: number;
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
  /** What is at the helm, or was last. */
  readonly craft: Readonly<Craft>;
  /** The first boat (where she lies when another craft is at the helm). */
  readonly first: Readonly<Boat>;
  /** A raised hull in tow. */
  readonly tow: Readonly<Tow> | null;
  /** Rough patches (a squall's): each adds its `adds` to the dark felt inside it. Filled by the sea's things met. */
  roughPatches: RoughPatch[];
  /** Columns from the nearest lit water (the home pier's, and every light the rules know), 0 inside it. */
  darkAt(x: number, z: number): number;
  /** What a craft of `kind` would feel at a point. */
  feel(x: number, z: number, kind?: CraftKind): SeaFelt;
  /** Why the helm cannot be taken now, or null. */
  castOff(craft?: boolean | number): 'no-oil' | 'unmended' | 'launching' | 'no-ship' | null;
  /** Raise a sunk hull within reach of the craft at the helm: null when she is in tow, else why not. */
  raise(sunkId: number): 'far' | 'gold' | 'none' | 'towing' | null;
  /** The nearest find within reach of her, if any. */
  readonly reached: Find | null;
  /** A relight under way. */
  readonly relighting: Relighting | null;
  /** Coming in to a mooring. */
  readonly mooring: Mooring | null;
  /** Just mended: afloat off the beach where the wreck lay, and making her way out to her berth. */
  readonly launching: boolean;
  /** (Sea 21) Coming alongside a pier now (`comeAlongside`): the helm's keys wait until she lies there. */
  readonly coming: boolean;
  /**
   * (Sea 21) Bring her alongside a pier (its columns): round to its open side over the water, a hand's width off it.
   * False when no place by it fits her or none can be reached (she stays where she is); else she is on her way, and the
   * `alongside` event answers.
   */
  comeAlongside(pier: readonly Cell[]): boolean;
  /** (Sea 21) A pier's columns from one of them: the docks joined to it (and it, if it is ground), up to 8 columns off. */
  pierAt(x: number, z: number): Cell[];
  /** −1 … 1, the helm's. */
  steer: number;
  /** "Sail there" (a find's card): she steers herself toward it while the helm is left alone. */
  readonly course: { id: string; x: number; z: number } | null;
  setCourse(c: { id: string; x: number; z: number } | null): void;
  /** −1 … 1, the helm's: forward (W), nothing, back (S). */
  throttle: number;
  /** true: the first boat (or the dinghy when she is sunk); a ship's id: that ship; false: let go. False if it cannot be taken. */
  takeHelm(on: boolean | number): boolean;
  /** The beach or dock she would lie at if the helm were left now. */
  landing(): Mooring | null;
  /** Relight the dead beacon she has reached: why not, or null when it has begun. */
  relight(): 'far' | 'moving' | 'gold' | 'done' | 'busy' | null;
  /** May this beacon be relit from here now (the bubble shows)? */
  offersRelight(): boolean;
  /** (Lighthouses 05) What she could carry up to the dead lighthouse she lies off now (aboard her, and still wanted there), or null. */
  offersCarry(): { id: string; oil: number; blocks: number } | null;
  /** (Lighthouses 05) Carry it up: a settler rows it ashore and sets it down at the tower's foot. Why not, or null when it has begun. */
  carryUp(): 'far' | 'moving' | 'none' | 'busy' | null;
  /** A beacon already burning. */
  isLit(id: string): boolean;
  /** The world changed (a dock built): what is solid is worked out again. */
  world(blocksAtSea: Iterable<number>): void;
  on<E extends keyof VoyageEvents>(e: E, fn: (p: VoyageEvents[E]) => void): () => void;
  /** Once a frame: `dt` seconds, the wind where she is. */
  step(dt: number, wind: SeaWind): void;
  snapshot(): VoyageSaved;
  solid: Solid;
  /**
   * (Sea 14) Every craft on the water now but the one at the helm (or last at it), each as its rectangle as drawn:
   * the host's (`VoyageHost.hulls`: foes afloat, prizes, her ships as her fleet draws them, a trader's cog, a raft).
   * One entry a craft (`what`); a broken entry is left out, and so is the hull in tow. Her helm meets every one of
   * them as a shore (`stepBoat`'s `hulls`).
   */
  hulls(): Afloat[];
  /**
   * (Sea 18) Every craft on the water now, hers too: `hulls()`, and the craft at the helm (or her ship of the
   * player's, drawn wherever she lies) and the hull in tow. What a craft that sails by herself keeps off (she leaves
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
  /** Where a ship of the player's lies (her berth), for taking her helm; else she puts out from the home berth. */
  shipAt?(id: number): { x: number; z: number; heading: number } | null;
  /**
   * (Sea 14) The other craft on the water now that the voyage does not keep (foes afloat, prizes, her ships as drawn,
   * a trader's cog, a raft), each its rectangle and `what` it is: `ship:<id>` for a ship of hers. Left out: none.
   */
  hulls?(): readonly Afloat[];
  /** Where the steps of the lighthouse of this id are cut (Sea's landfall.ts `landingFor`): the rowing boat lands there. Absent or null: the nearest shore. */
  landing?(id: string): { x: number; z: number } | null;
}

/** The share of the way across at a point, as the world's generator measures it. */
export function shareFn(plan: WorldPlan): (x: number, z: number) => number {
  const home = plan.lands[plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(plan.capital.x - home.x, plan.capital.z - home.z);
  return (x, z) => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
}

/** What a hull may not touch: land, a block at the water's level, the world's last columns. */
export function solidOf(size: number, height: Uint8Array, atSea: Iterable<number>, keepOff: readonly { x: number; z: number }[] = []): { solid: Solid; mask: Uint8Array } {
  const mask = new Uint8Array(size * size);
  for (let i = 0; i < mask.length; i++) mask[i] = height[i]! > 0 ? 1 : 0;
  for (const c of atSea) if (c >= 0 && c < mask.length) mask[c] = 1;
  // A wreck's drawn hull and its rocks, with room to keep off (she lies beside it, never through it).
  for (const k of keepOff) {
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      const x = k.x + dx, z = k.z + dz;
      if (x < 0 || z < 0 || x >= size || z >= size || Math.hypot(dx, dz) > WRECK_KEEP) continue;
      mask[x + z * size] = 1;
    }
  }
  const solid: Solid = (x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < EDGE || cz < EDGE || cx >= size - EDGE || cz >= size - EDGE) return true;
    return mask[cx + cz * size] === 1;
  };
  return { solid, mask };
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
  const landingBerth = berthOf(plan, solid, host.wreck ?? null);
  /** Her berth at home: the landing's, or (Sea 16b) alongside her pier while it stands (`followPier`). One object throughout. */
  const berth: Mooring = { ...landingBerth };
  const finds = plan.finds;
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
  const feelAt = (x: number, z: number, kind: CraftKind): SeaFelt => seaAt(kind, dark(x, z), roughPatches, x, z);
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
  let tow: (Tow & { trail: { x: number; z: number }[] }) | null = null;
  /** The dinghy has been out of reach of home since the helm was taken. */
  let awayOnce = false;

  const listeners = new Map<string, Set<(p: never) => void>>();
  const emit = <E extends keyof VoyageEvents>(e: E, p: VoyageEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) (fn as (p: VoyageEvents[E]) => void)(p);
  };

  let helm = false;
  let held = 0;
  let felt: SeaFelt = feelAt(boat.x, boat.z, craft.kind);
  let lookedAt: { x: number; z: number } | null = null;
  let fieldSeen = -1;
  let relighting: Relighting | null = null;
  let mooring: (Mooring & { from: { x: number; z: number; heading: number }; t: number }) | null = null;
  const told = new Set<string>(rules.finds().seen);
  let wasRepaired = rules.boat.repaired;
  let course: { id: string; x: number; z: number } | null = null;
  /** "Sail there"'s way over the water (points every few columns), and the next one aimed at. */
  let way: { x: number; z: number }[] = [];
  let wayAt = 0;
  let launching: { path: { x: number; z: number }[]; lens: number[]; s: number; wait: number } | null = null;
  /** (Sea 21) Coming alongside a pier, and the other hulls she keeps clear of on her way (as they lay when asked). */
  let coming: { c: Coming; others: Afloat[]; boat: Boat; moor?: Mooring } | null = null;
  /**
   * (Sea 16h) Into her berth: eased straight in where that is clear of the solid, else (a pier's corner between)
   * round and in as she comes alongside a pier; `moor` is the berth she lies at, and `moored` is said there.
   */
  const intoBerth = (m: Mooring): boolean => {
    const [ml, mb] = hullOf(craft.kind);
    const deep = (q: { x: number; z: number; heading: number }): number => depthIn(solid, { ...q, long: ml, beam: mb });
    const d = ((((m.heading - boat.heading) % 360) + 540) % 360) - 180;
    let was = deep(boat);
    let clear = true;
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
    [course, way, wayAt, mooring] = [null, [], 0, null];
    coming = { c: comingOf(lie), others, boat, moor: m };
    return true;
  };
  let docks = new Set<number>(host.atSea);
  /** Afloat beside where the wreck lay: the nearest place her hull fits. */
  const floatSpot = (): { x: number; z: number; heading: number } => {
    const w = host.wreck ?? berth;
    // Pushed stern first straight down the sand: she floats on her own line, never turned on the beach.
    if (host.wreck?.yaw !== undefined) {
      const h = ((((host.wreck.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
      const [fx, fz] = directionOf(h);
      for (let d = 0.5; d <= 9; d += 0.25) if (hullFits(solid, w.x - fx * d, w.z - fz * d, h)) return { x: w.x - fx * d, z: w.z - fz * d, heading: h };
    }
    for (let r = 0.5; r <= 10; r += 0.5) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r;
        // Bow toward her berth if she can lie so, else any way along the water.
        const toward = headingOf(berth.x - x, berth.z - z);
        for (let dh = 0; dh < 360; dh += 15) {
          const h = (toward + (dh % 2 ? -1 : 1) * Math.ceil(dh / 2) * 2 + 360) % 360;
          if (hullFits(solid, x, z, h)) return { x, z, heading: h };
        }
      }
    }
    return { x: berth.x, z: berth.z, heading: berth.heading };
  };
  /** Her way out over the water from where she floated to her berth (points, columns' middles). */
  const launchPath = (from: { x: number; z: number }): { x: number; z: number }[] => {
    const dl = distanceToLand(mask, size, 4);
    const a = Math.floor(from.x) + Math.floor(from.z) * size, goal = Math.floor(berth.x) + Math.floor(berth.z) * size;
    for (const clear of [2, 1]) {
      const p = seaPath(size, dl, (i) => dl[i]! >= clear || i === a || i === goal, a, (i) => i === goal);
      if (!p) continue;
      const pts = [{ x: from.x, z: from.z }];
      for (let k = 2; k < p.length - 2; k += 2) pts.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
      pts.push({ x: berth.x, z: berth.z });
      return pts;
    }
    return [{ x: from.x, z: from.z }, { x: berth.x, z: berth.z }];
  };
  const launch = (): void => {
    [craft, boat] = [{ kind: 'first', ship: null }, first];
    const f = floatSpot();
    boat.x = f.x;
    boat.z = f.z;
    boat.heading = f.heading;
    boat.speed = 0;
    boat.throttle = 0;
    const path = launchPath(f);
    const lens = [0];
    for (let k = 1; k < path.length; k++) lens.push(lens[k - 1]! + Math.hypot(path[k]!.x - path[k - 1]!.x, path[k]!.z - path[k - 1]!.z));
    launching = { path, lens, s: 0, wait: LAUNCH_WAIT };
  };
  const stepLaunch = (t: number): void => {
    const l = launching!;
    if (l.wait > 0) {
      l.wait -= t;
      return;
    }
    const len = l.lens[l.lens.length - 1]!;
    // Eased in and out: slow off the beach, slow coming up to her berth.
    const pace = LAUNCH_PACE * Math.max(0.25, Math.min(1, (l.s + 0.6) / 3, (len - l.s + 0.4) / 3));
    l.s = Math.min(len, l.s + pace * t);
    let k = 1;
    while (k < l.lens.length - 1 && l.lens[k]! < l.s) k++;
    const a = l.path[k - 1]!, b = l.path[k]!;
    const u = Math.max(0, Math.min(1, (l.s - l.lens[k - 1]!) / (l.lens[k]! - l.lens[k - 1]! || 1)));
    boat.x = a.x + (b.x - a.x) * u;
    boat.z = a.z + (b.z - a.z) * u;
    boat.speed = pace;
    // Her bow along the way (toward a point a little ahead), and round to her berth's heading at the end.
    const ahead = l.path[Math.min(l.path.length - 1, k + 1)]!;
    const want = len - l.s < 2 ? berth.heading : headingOf(ahead.x - boat.x, ahead.z - boat.z);
    const d = ((((want - boat.heading) % 360) + 540) % 360) - 180;
    boat.heading = (((boat.heading + Math.sign(d) * Math.min(Math.abs(d), 120 * t)) % 360) + 360) % 360;
    // In a narrow cove she lies along the water's way where her turning bow would touch the bank.
    if (!hullFits(solid, boat.x, boat.z, boat.heading)) {
      for (const h of [headingOf(b.x - a.x, b.z - a.z), headingOf(ahead.x - boat.x, ahead.z - boat.z)]) {
        if (hullFits(solid, boat.x, boat.z, h)) {
          boat.heading = h;
          break;
        }
      }
    }
    if (l.s >= len - 1e-6 && Math.abs(d) < 2) {
      launching = null;
      boat.speed = 0;
      boat.x = berth.x;
      boat.z = berth.z;
      emit('moored', berth);
    }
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
    const to: Mooring = pb && hullFits(solid, pb.x, pb.z, pb.heading) ? { x: pb.x, z: pb.z, heading: pb.heading, how: 'berth' } : landingBerth;
    if (Math.hypot(to.x - berth.x, to.z - berth.z) < 1e-6 && to.heading === berth.heading) return;
    const was = { x: berth.x, z: berth.z };
    Object.assign(berth, { x: to.x, z: to.z, heading: to.heading, how: to.how });
    if (!rules.boat.repaired || launching || mooring || firstSunk() || (helm && boat === first)) return;
    if (Math.hypot(first.x - was.x, first.z - was.z) > 0.75) return;
    if (age < 2 || boat !== first) {
      [first.x, first.z, first.heading, first.speed] = [berth.x, berth.z, berth.heading, 0];
      return;
    }
    const path = launchPath(first);
    const lens = [0];
    for (let k = 1; k < path.length; k++) lens.push(lens[k - 1]! + Math.hypot(path[k]!.x - path[k - 1]!.x, path[k]!.z - path[k - 1]!.z));
    launching = { path, lens, s: 0, wait: 0 };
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

  /** A find that has something left to offer: not salvaged, relit or mended (a shoal's net is always offered). */
  const stillOffers = (f: Find): boolean => {
    const now = rules.finds();
    return !now.relit.includes(f.id) && !(now.salvaged ?? []).includes(f.id) && !(now.mended ?? []).includes(f.id);
  };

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
    const atSeaSet = new Set<number>();
    for (const c of host.atSea) atSeaSet.add(c);
    for (let z = bz - R; z <= bz + R; z++) {
      for (let x = bx - R; x <= bx + R; x++) {
        if (x < EDGE || z < EDGE || x >= size - EDGE || z >= size - EDGE) continue;
        const i = x + z * size;
        if (mask[i] !== 1) continue;
        const dock = atSeaSet.has(i);
        if (!dock && host.height[i] !== 1) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (mask[x + dx + (z + dz) * size] === 1) continue;
          if (dock) {
            // Alongside, parallel to the dock's open side.
            const off = 0.5 + B / 2 + 0.15;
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

  /** Seeing: look round her when she has moved; tell the rules of every find that has come to be seen. */
  const see = (): void => {
    if (rules.boat.repaired && (!lookedAt || Math.hypot(boat.x - lookedAt.x, boat.z - lookedAt.z) >= LOOK_STEP)) {
      // A jump (a save opened, her berth after the launch's cut): looked at afresh, not swept across.
      const from = lookedAt && Math.hypot(boat.x - lookedAt.x, boat.z - lookedAt.z) < 12 ? lookedAt : null;
      sweep(field, from, { x: boat.x, z: boat.z }, craft.kind === 'dinghy' ? DINGHY.sight : SAIL_SIGHT);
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

  /** (Lighthouses 05) What she could carry up to the dead lighthouse she lies off now. */
  const carryOffer = (): { id: string; oil: number; blocks: number } | null => {
    const f = reachedNow();
    if (!f || f.kind !== 'beacon' || !rules.boat.repaired || relighting || launching || rules.finds().relit.includes(f.id) || !field.seen(f.x, f.z)) return null;
    // (Only what stands between it and its relighting: a fort's, a guarded one's and the sleeping Great one's take nothing yet.)
    if (rules.relightBlock?.(f.id) !== 'owed') return null;
    const owed = rules.owed?.(f.id) ?? null, has = rules.aboard?.() ?? null;
    if (!owed || !has) return null;
    // (One craft carries at a time: it is aboard the one at the helm, or it is not here.)
    if (has.craft !== undefined && has.craft !== (craft.kind === 'dinghy' ? null : (craft.ship ?? 'first'))) return null;
    const oil = Math.min(owed.oil ?? 0, has.oil), blocks = Math.min(owed.blocks ?? 0, has.blocks);
    return oil + blocks > 0 ? { id: f.id, oil, blocks } : null;
  };
  const shoreFor = (lamp: { id?: string; x: number; z: number }): { x: number; z: number } => {
    // At its steps, where there are steps (Lighthouses 04): the rower lands where the lamp carrier climbs.
    const steps = lamp.id !== undefined ? host.landing?.(lamp.id) : null;
    if (steps && Number.isFinite(steps.x) && Number.isFinite(steps.z)) return { x: steps.x, z: steps.z };
    // Else the land column nearest her on the way to the lamp: where the rowing boat runs up.
    let best = { x: lamp.x + 0.5, z: lamp.z + 0.5 }, bd = Infinity;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const x = lamp.x + dx, z = lamp.z + dz;
      if (host.height[x + z * size]! === 0) continue;
      const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => host.height[x + a! + (z + b!) * size] === 0);
      if (!wet) continue;
      const d = Math.hypot(x + 0.5 - boat.x, z + 0.5 - boat.z);
      if (d < bd) [bd, best] = [d, { x: x + 0.5, z: z + 0.5 }];
    }
    return best;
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
    if (tow) tow = null; // the hull in tow is let go where she lies (still raised: free to take up again)
    emit('foundered', { sunk: id, kind, x: at.x, z: at.z });
  };
  /** The dinghy within reach of a lit pier or a lit beach: home, and the helm is released. */
  const dinghyHome = (): boolean => {
    if (Math.hypot(berth.x - boat.x, berth.z - boat.z) <= DINGHY.home) return true;
    const l = landing();
    return !!l && l.how !== 'dock' && Math.hypot(l.x - boat.x, l.z - boat.z) <= DINGHY.home && dark(l.x, l.z) === 0;
  };
  /** The tow: the hull follows the tower's own wake (never through land), a few columns astern. */
  const towStep = (): void => {
    if (!tow) return;
    const tr = tow.trail;
    const last = tr[tr.length - 1]!;
    if (Math.hypot(boat.x - last.x, boat.z - last.z) >= 0.5) tr.push({ x: boat.x, z: boat.z });
    let back = 4, k = tr.length - 1, px = boat.x, pz = boat.z;
    while (k >= 0) {
      const d = Math.hypot(tr[k]!.x - px, tr[k]!.z - pz);
      if (d >= back) {
        const u = back / d;
        px += (tr[k]!.x - px) * u;
        pz += (tr[k]!.z - pz) * u;
        back = 0;
        break;
      }
      back -= d;
      px = tr[k]!.x;
      pz = tr[k]!.z;
      k--;
    }
    if (back === 0 || k < 0) {
      // (Sea 19) The hull in tow keeps out of every solid column: of the way from where it lies to its place in her
      // wake it goes as far as it lies no deeper in a pier, a quay or a span than it does now, else it waits.
      const [tl, tb] = hullOf(tow.kind);
      const deep = (x: number, z: number, heading: number): number => depthIn(solid, { x, z, heading, long: tl, beam: tb });
      const lim = Math.max(SOLID_TOL, deep(tow.x, tow.z, tow.heading)) + 1e-9;
      const h = Math.hypot(px - tow.x, pz - tow.z) > 1e-3 ? headingOf(px - tow.x, pz - tow.z) : tow.heading;
      const tx = back === 0 ? px : tow.x, tz = back === 0 ? pz : tow.z;
      for (const f of [1, 0.75, 0.5, 0.25, 0]) {
        const x = tow.x + (tx - tow.x) * f, z = tow.z + (tz - tow.z) * f;
        if (deep(x, z, h) <= lim) {
          [tow.x, tow.z, tow.heading] = [x, z, h];
          break;
        }
      }
    }
    if (k > 1) tr.splice(0, k - 1);
    const quays = [{ x: berth.x, z: berth.z }, ...(rules.yards?.() ?? []).map((y) => ({ x: keyX(y.at) + 0.5, z: keyZ(y.at) + 0.5 }))];
    if (!quays.some((q) => Math.hypot(q.x - tow!.x, q.z - tow!.z) <= RAISE.home)) return;
    const done = tow;
    if (!rules.afloat?.(done.sunk)) return;
    tow = null;
    const pose: Boat = { x: done.x, z: done.z, heading: done.heading, speed: 0, throttle: 0 };
    if (!hullFits(solid, pose.x, pose.z, pose.heading)) [pose.x, pose.z, pose.heading] = [berth.x, berth.z, berth.heading];
    if (done.kind === 'first') Object.assign(first, pose);
    else if (done.ship !== null) shipPose.set(done.ship, pose);
    emit('afloat', { sunk: done.sunk, kind: done.kind, ship: done.ship });
  };
  /** One step at the helm (or adrift): her kind's speed and turn, the sea she feels, the tow, foundering. */
  const sail = (steer: number, wind: SeaWind, t: number): void => {
    light();
    const kind = craft.kind;
    const c = craftOf(kind);
    felt = feelAt(boat.x, boat.z, kind);
    let top = c.top * felt.speed;
    if (kind === 'dinghy') {
      const l = nearestLight();
      if (Math.abs(turnFrom(boat.heading, headingOf(l.x - boat.x, l.z - boat.z))) <= DINGHY.cone) top = DINGHY.run;
    }
    if (tow) top *= RAISE.tow;
    const limit = kind === 'dinghy' || sinks() ? undefined : (x: number, z: number) => feelAt(x, z, kind).taking;
    held = stepBoat(boat, steer, wind, solid, t, { top, turn: c.turn, ...(limit ? { limit } : {}), hull: hullOf(kind), hulls: v.hulls() });
    felt = feelAt(boat.x, boat.z, kind);
    towStep();
    if (kind !== 'dinghy' && felt.taking >= 1 && sinks()) founder();
    else if (kind === 'dinghy' && helm && !tow) {
      // Home once she has been away from it (taken at the pier, she is not home at once). With a hull in tow
      // she is home only where the hull goes afloat (the home pier, a yard's quay).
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
    get craft() {
      return craft;
    },
    get first() {
      return first;
    },
    get tow() {
      return tow;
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
        if (!rules.boat.repaired) return 'unmended';
        if (launching) return 'launching';
        return rules.kit && !rules.kit.oil ? 'no-oil' : null;
      }
      const sh = rules.ships?.().find((x) => x.id === on);
      return sh && sh.state !== 'building' ? null : 'no-ship';
    },
    raise(sunkId) {
      if (tow) return 'towing';
      const h = rules.sunk?.().find((x) => x.id === sunkId);
      if (!h) return 'none';
      if (Math.hypot(h.x - boat.x, h.z - boat.z) > RAISE.reach) return 'far';
      const why = rules.raise ? rules.raise(sunkId) : 'none';
      if (why) return why;
      tow = { sunk: h.id, kind: h.kind, ship: h.ship?.id ?? null, x: h.x, z: h.z, heading: headingOf(boat.x - h.x, boat.z - h.z), trail: [{ x: h.x, z: h.z }, { x: boat.x, z: boat.z }] };
      return null;
    },
    get reached() {
      return rules.boat.repaired ? reachedNow() : null;
    },
    get relighting() {
      return relighting;
    },
    get mooring() {
      return mooring;
    },
    get launching() {
      return launching !== null;
    },
    get coming() {
      return coming !== null;
    },
    comeAlongside(pier) {
      if (!rules.boat.repaired || launching || !pier.length) return false;
      const hull = hullOf(craft.kind);
      const others = v.hulls();
      const lie = wayAlongside(pier, boat, hull, solid, mask, size, others);
      if (!lie) return false;
      [course, way, wayAt, mooring] = [null, [], 0, null];
      coming = { c: comingOf(lie), others, boat };
      return true;
    },
    pierAt(x, z) {
      const c0 = { x: Math.floor(x), z: Math.floor(z) };
      const out: Cell[] = [c0];
      const been = new Set([c0.x + c0.z * size]);
      for (let h = 0; h < out.length && out.length < 64; h++) {
        const c = out[h]!;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const n = { x: c.x + dx, z: c.z + dz }, i = n.x + n.z * size;
          if (n.x < 0 || n.z < 0 || n.x >= size || n.z >= size || been.has(i) || Math.hypot(n.x - c0.x, n.z - c0.z) > 8) continue;
          been.add(i);
          // (A dock: a block at the water's level over water.)
          if (docks.has(i) && host.height[i] === 0) out.push(n);
        }
      }
      return out;
    },
    get course() {
      return course;
    },
    setCourse(c) {
      course = c;
      way = [];
      wayAt = 0;
      if (!c) return;
      // Her way there over open water (round the land, not at it), to within reach of it.
      const dl = distanceToLand(mask, size, 4);
      const a = Math.floor(boat.x) + Math.floor(boat.z) * size;
      const near = (i: number): boolean => Math.hypot((i % size) + 0.5 - c.x - 0.5, Math.floor(i / size) + 0.5 - c.z - 0.5) <= FIND_REACH - 1.5;
      for (const clear of [3, 2]) {
        const p = seaPath(size, dl, (i) => (dl[i]! >= clear && feelAt((i % size) + 0.5, Math.floor(i / size) + 0.5, craft.kind).taking < 0.5) || i === a, a, near);
        if (!p) continue;
        for (let k = 3; k < p.length; k += 3) way.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
        const last = p[p.length - 1]!;
        way.push({ x: (last % size) + 0.5, z: Math.floor(last / size) + 0.5 });
        break;
      }
    },
    steer: 0,
    throttle: 0,
    takeHelm(on) {
      if (on !== false) {
        if (v.castOff(on)) return false;
        if (on === true) {
          if (firstSunk()) {
            dinghy ??= { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 };
            [craft, boat] = [{ kind: 'dinghy', ship: null }, dinghy];
          } else [craft, boat] = [{ kind: 'first', ship: null }, first];
        } else {
          const sh = rules.ships!().find((x) => x.id === on)!;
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
        mooring = null;
        lookedAt = null;
        felt = feelAt(boat.x, boat.z, craft.kind);
        return true;
      }
      helm = false;
      course = null;
      // Leaving her: she glides to a stop; near a shore she comes in to lie there.
      v.throttle = 0;
      v.steer = 0;
      // (Sea order 12.) Within reach of home's berth she always comes in to lie at it, whatever find lies near.
      // Elsewhere, beside a find that still offers something (not salvaged, relit or mended: its chest, its
      // bottle or its lamp) she lies where she is; near a shore she comes in.
      const home = Math.hypot(berth.x - boat.x, berth.z - boat.z) < BERTH_REACH;
      const l = home || !reachedNow(stillOffers) ? landing() : null;
      // (Sea 21: coming alongside a pier, she goes on in to it.)
      if (l && !coming && !(l.how === 'berth' && intoBerth(l))) mooring = { ...l, from: { x: boat.x, z: boat.z, heading: boat.heading }, t: 0 };
      return true;
    },
    landing,
    isLit(id) {
      return rules.finds().relit.includes(id);
    },
    offersRelight() {
      const f = reachedNow();
      if (!f || f.kind !== 'beacon' || !rules.boat.repaired || relighting || launching || rules.finds().relit.includes(f.id) || !field.seen(f.x, f.z)) return false;
      // What the chain will not do now is not offered; short of gold it is (the price shows, and `relight` answers 'gold').
      const block = rules.relightBlock?.(f.id) ?? null;
      return block === null || block === 'gold';
    },
    offersCarry: () => carryOffer(),
    carryUp() {
      if (relighting) return 'busy';
      const f = reachedNow();
      if (!f || f.kind !== 'beacon') return 'far';
      const what = carryOffer();
      if (!what) return 'none';
      if (Math.abs(boat.speed) > STILL || mooring || launching) return 'moving';
      const [fx, fz] = directionOf(boat.heading);
      relighting = { id: f.id, phase: 'row', t: 0, from: { x: boat.x + fz * 0.9, z: boat.z - fx * 0.9 }, shore: shoreFor(f), lamp: { x: f.x + 0.5, z: f.z + 0.5 }, light: null, carry: { oil: what.oil, blocks: what.blocks } };
      return null;
    },
    relight() {
      const f = reachedNow();
      if (relighting) return 'busy';
      if (!f || f.kind !== 'beacon') return 'far';
      if (rules.finds().relit.includes(f.id)) return 'done';
      if (Math.abs(boat.speed) > STILL || mooring || launching) return 'moving';
      if (rules.gold < (rules.lighthousePrice?.(f.id)?.gold ?? rules.beaconPrice)) return 'gold';
      const [fx, fz] = directionOf(boat.heading);
      relighting = { id: f.id, phase: 'row', t: 0, from: { x: boat.x + fz * 0.9, z: boat.z - fx * 0.9 }, shore: shoreFor(f), lamp: { x: f.x + 0.5, z: f.z + 0.5 }, light: null };
      return null;
    },
    world(atSea) {
      host.atSea = [...atSea];
      docks = new Set(host.atSea);
      ({ solid, mask } = solidOf(size, host.height, host.atSea, wrecks));
      // (A dock built under a launch's way: she is carried on along it; the dock is drawn over her.)
      v.solid = solid;
      // (Sea 19) A craft lying where something was just built is moved out to the nearest open water.
      if (!launching) {
        const out = (b: Boat, kind: CraftKind): void => {
          const [long, beam] = hullOf(kind);
          const at = depthIn(solid, { x: b.x, z: b.z, heading: b.heading, long, beam }) > SOLID_TOL ? nearestClear(solid, { x: b.x, z: b.z, heading: b.heading, long, beam }) : null;
          if (at) [b.x, b.z, b.heading] = [at.x, at.z, at.heading];
        };
        if (!mooring && !coming) out(boat, craft.kind);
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
      if (launching) stepLaunch(t);
      else if (rules.boat.repaired) {
        if (coming) {
          // (Sea 21) Coming alongside: her way along it at a walking pace; the helm's keys wait.
          boat.throttle = 0;
          const r = stepAlongside(coming.c, boat, hullOf(craft.kind), solid, coming.others, t);
          if (r !== 'going') {
            const moor = coming.moor;
            coming = null;
            boat.speed = 0;
            // (Sea 16h) Into her berth after Leave: she lies there, moored (held up: where she got to, as before).
            if (moor) {
              if (r === 'done') emit('moored', moor);
            } else emit('alongside', { ok: r === 'done' });
          }
        } else if (mooring) {
          // Coming in: eased from where she was to where she lies.
          mooring.t = Math.min(1, mooring.t + t / MOOR);
          const e = mooring.t * mooring.t * (3 - 2 * mooring.t);
          const d = ((((mooring.heading - mooring.from.heading) % 360) + 540) % 360) - 180;
          const to = { x: mooring.from.x + (mooring.x - mooring.from.x) * e, z: mooring.from.z + (mooring.z - mooring.from.z) * e, heading: (((mooring.from.heading + d * e) % 360) + 360) % 360 };
          boat.speed = 0;
          // (Sea 19) Eased in, never through: a step that would lay her deeper in a pier's corner is not taken, and
          // she lies where she is.
          const [ml, mb] = hullOf(craft.kind);
          const deep = (q: { x: number; z: number; heading: number }): number => depthIn(solid, { ...q, long: ml, beam: mb });
          if (deep(to) > Math.max(SOLID_TOL, deep(boat)) + 1e-9) {
            // (Sea 16h) Into her berth, she goes round and in instead of lying short of it.
            const m: Mooring = { x: mooring.x, z: mooring.z, heading: mooring.heading, how: mooring.how };
            mooring = null;
            if (m.how === 'berth') intoBerth(m);
          }
          else [boat.x, boat.z, boat.heading] = [to.x, to.z, to.heading];
          if (mooring && mooring.t >= 1) {
            const m: Mooring = { x: mooring.x, z: mooring.z, heading: mooring.heading, how: mooring.how };
            mooring = null;
            emit('moored', m);
          }
        } else {
          let steer = helm ? v.steer : 0;
          boat.throttle = helm ? v.throttle : 0;
          if (course && helm) {
            // The helm taken in hand (a firm push, or S) ends the course; reached, it is done.
            if (Math.abs(v.steer) > 0.3 || v.throttle < -0.3) {
              course = null;
              emit('helm', null);
            } else if (Math.hypot(course.x + 0.5 - boat.x, course.z + 0.5 - boat.z) < FIND_REACH - 2 || (wayAt >= way.length - 1 && (reachedNow()?.id === course.id || (way.length > 0 && Math.hypot(way[way.length - 1]!.x - boat.x, way[way.length - 1]!.z - boat.z) < 1.8)))) {
              // Arrived: she glides to a stop beside it.
              const id = course.id;
              course = null;
              boat.throttle = 0;
              emit('arrived', { id });
            }
            else {
              while (wayAt < way.length - 1 && Math.hypot(way[wayAt]!.x - boat.x, way[wayAt]!.z - boat.z) < 3) wayAt++;
              const aim = way[wayAt] ?? { x: course.x + 0.5, z: course.z + 0.5 };
              // (Sea 16d) Steered round the other hulls near her too (a hulk lying on her way, a cog at a pier): her
              // way is laid round the land only, and a hull met head on would hold her there for ever.
              steer = steerToward(boat, aim.x, aim.z, roundHulls(solid, boat, v.hulls()));
              // Full ahead, easing off over the last columns so she comes up beside it, not past it.
              const left = Math.hypot(course.x + 0.5 - boat.x, course.z + 0.5 - boat.z) - (FIND_REACH - 2);
              boat.throttle = Math.max(0.25, Math.min(1, left / 7));
            }
          }
          sail(steer, wind, t);
        }
      }
      if (relighting) {
        const r = relighting;
        r.t += t;
        const len = r.phase === 'row' ? ROW : r.phase === 'climb' ? CLIMB : CATCH;
        if (r.t >= len) {
          r.t -= len;
          if (r.phase === 'row') r.phase = 'climb';
          else if (r.carry) {
            // (Lighthouses 05) At the tower's foot: set down, and he comes back (no lamp is lit).
            relighting = null;
            const down = rules.carryUp?.(r.id) ?? { oil: 0, blocks: 0 };
            emit('carried', { id: r.id, oil: down.oil, blocks: down.blocks });
          } else if (r.phase === 'climb') {
            // At the lamp: the rules take the price now and the lamp catches (their `relit` event: the
            // light joins the field and spreads from it). Refused (the gold spent meanwhile): back aboard.
            r.light = rules.relight(r.id);
            if (r.light) r.phase = 'catch';
            else {
              relighting = null;
              emit('refused', { id: r.id });
            }
          } else {
            relighting = null;
            emit('lit', { id: r.id, light: r.light! });
          }
        }
      }
      see();
    },
    hulls() {
      const own = craft.ship !== null ? `ship:${craft.ship}` : craft.kind;
      const towed = tow ? (tow.ship !== null ? `ship:${tow.ship}` : tow.kind) : null;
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
      if (towed) out.delete(towed);
      return [...out.values()];
    },
    afloat() {
      const out = v.hulls();
      // (The first boat and the dinghy are drawn only at the helm; a ship of hers always, where the voyage has her.)
      if (craft.ship !== null || helm) {
        const [long, beam] = hullOf(craft.kind);
        out.push({ what: craft.ship !== null ? `ship:${craft.ship}` : craft.kind, x: boat.x, z: boat.z, heading: boat.heading, long, beam });
      }
      if (tow) {
        const [long, beam] = hullOf(tow.kind);
        out.push({ what: tow.ship !== null ? `ship:${tow.ship}` : tow.kind, x: tow.x, z: tow.z, heading: tow.heading, long, beam });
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
