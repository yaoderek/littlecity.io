// The boat of chapter 3, "Into the mist" (design 4, 6, 8; CONTRACTS Stage 2), pure. Owner: Voyage.
//
// The settlers' boat lies wrecked on the beach until the Rules say she is repaired (`boat.repaired`); then
// she lies afloat at her berth off the landing, and the player may take her helm. One world, plain columns:
//
//   her state   where she lies, her heading, way and sail; saved with the empire (snapshot / restore)
//   sailing     ./sailing.ts on the world's columns: land, docks (any block at the water's level) and the
//               world's last EDGE columns are shores; past the skiff's band (finds.ts SKIFF_BAND, the
//               share of the way across) the sea turns her back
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
//
// No clock and no chance: time comes in through `step(dt, …)`.

import type { Light } from '@/empire/light';
import type { WorldPlan } from '@/world/big/empire-world';
import { distanceToLand, FIND_REACH, seaPath, SKIFF_BAND, type Find } from '@/world/big/finds';
import { clearAhead, directionOf, headingOf, hullFits, HULL, stepBoat, steerToward, type Boat, type SeaWind, type Solid } from './sailing';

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
/** The rough sea begins this far (share of the way across) before the skiff's band ends. */
export const ROUGH_FROM = 0.025;
/** The relight, seconds: rowing ashore, climbing to the lamp, the lamp catching. */
export const ROW = 3.5;
export const CLIMB = 3;
export const CATCH = 1.6;
/** Coming in to lie at a beach or dock, seconds. */
export const MOOR = 2.2;
/** Seconds afloat beside the beach before she makes her way out, and her pace out (columns a second). */
export const LAUNCH_WAIT = 5.4;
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
  found(id: string): boolean;
  relight(id: string): Light | null;
  finds(): { seen: readonly string[]; relit: readonly string[] };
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
  /** She came to rest at a mooring (the helm left near a shore). */
  moored: Mooring;
}

export interface VoyageSaved {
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
  /** How far into the rough sea she is (0 in her waters, 1 at the band's end). */
  readonly rough: number;
  /** The nearest find within reach of her, if any. */
  readonly reached: Find | null;
  /** A relight under way. */
  readonly relighting: Relighting | null;
  /** Coming in to a mooring. */
  readonly mooring: Mooring | null;
  /** Just mended: afloat off the beach where the wreck lay, and making her way out to her berth. */
  readonly launching: boolean;
  /** −1 … 1, the helm's. */
  steer: number;
  /** "Sail there" (a find's card): she steers herself toward it while the helm is left alone. */
  readonly course: { id: string; x: number; z: number } | null;
  setCourse(c: { id: string; x: number; z: number } | null): void;
  /** −1 … 1, the helm's: forward (W), nothing, back (S). */
  throttle: number;
  takeHelm(on: boolean): void;
  /** The beach or dock she would lie at if the helm were left now. */
  landing(): Mooring | null;
  /** Relight the dead beacon she has reached: why not, or null when it has begun. */
  relight(): 'far' | 'moving' | 'gold' | 'done' | 'busy' | null;
  /** May this beacon be relit from here now (the bubble shows)? */
  offersRelight(): boolean;
  /** A beacon already burning. */
  isLit(id: string): boolean;
  /** The world changed (a dock built): what is solid is worked out again. */
  world(blocksAtSea: Iterable<number>): void;
  on<E extends keyof VoyageEvents>(e: E, fn: (p: VoyageEvents[E]) => void): () => void;
  /** Once a frame: `dt` seconds, the wind where she is. */
  step(dt: number, wind: SeaWind): void;
  snapshot(): VoyageSaved;
  solid: Solid;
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
 * Her berth off the landing: the open water nearest the wreck (else the cove) where she has room to swing
 * right round and open water over 120° or more (out of the narrow cove), bow to the longest open water, so
 * she can sail straight off.
 */
export function berthOf(plan: WorldPlan, solid: Solid, near: { x: number; z: number } | null): Mooring {
  const from = near ?? { x: plan.landing.cove.x + 0.5, z: plan.landing.cove.z + 0.5 };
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
  const share = shareFn(plan);
  const home = { x: plan.landing.x + 0.5, z: plan.landing.z + 0.5 };
  const roughAt = (x: number, z: number): number => Math.max(0, Math.min(1, (share(x, z) - (SKIFF_BAND - ROUGH_FROM)) / ROUGH_FROM));
  const berth = berthOf(plan, solid, host.wreck ?? null);
  const finds = plan.finds;

  const saved = host.saved as Partial<VoyageSaved> | null | undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const boat: Boat = { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 };
  if (saved && ok(saved.x) && ok(saved.z) && ok(saved.heading) && hullFits(solid, saved.x, saved.z, saved.heading)) {
    boat.x = saved.x;
    boat.z = saved.z;
    boat.heading = saved.heading;
  }

  const listeners = new Map<string, Set<(p: never) => void>>();
  const emit = <E extends keyof VoyageEvents>(e: E, p: VoyageEvents[E]): void => {
    for (const fn of listeners.get(e) ?? []) (fn as (p: VoyageEvents[E]) => void)(p);
  };

  let helm = false;
  let held = 0;
  let rough = 0;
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

  const reachedNow = (): Find | null => {
    let best: Find | null = null, bd = FIND_REACH;
    // From the nearest of her bow, her middle and her stern.
    const [fx, fz] = directionOf(boat.heading);
    const half = HULL[0] / 2;
    for (const f of finds) {
      const d = Math.min(...[-half, 0, half].map((a) => Math.hypot(f.x + 0.5 - boat.x - fx * a, f.z + 0.5 - boat.z - fz * a)));
      if (d <= bd) [bd, best] = [d, f];
    }
    return best;
  };

  /** The nearest beach or dock she may lie at, within LAND_REACH. */
  const landing = (): Mooring | null => {
    if (!rules.boat.repaired) return null;
    const [L, B] = HULL;
    let best: Mooring | null = null, bd = LAND_REACH;
    const bx = Math.floor(boat.x), bz = Math.floor(boat.z);
    const R = LAND_REACH + 2;
    const consider = (x: number, z: number, heading: number, how: Mooring['how'], bonus: number): void => {
      const d = Math.hypot(x - boat.x, z - boat.z) - bonus;
      if (d >= bd || !hullFits(solid, x, z, heading)) return;
      bd = d;
      best = { x, z, heading, how };
    };
    // Her own berth at home is the best of all.
    if (Math.hypot(berth.x - boat.x, berth.z - boat.z) < LAND_REACH + 4) consider(berth.x, berth.z, berth.heading, 'berth', 6);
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
      sweep(field, from, { x: boat.x, z: boat.z });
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

  const shoreFor = (lamp: { x: number; z: number }): { x: number; z: number } => {
    // The land column nearest her on the way to the lamp: where the rowing boat runs up.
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
      return rough;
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
        const p = seaPath(size, dl, (i) => (dl[i]! >= clear && roughAt((i % size) + 0.5, Math.floor(i / size) + 0.5) < 0.5) || i === a, a, near);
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
      if (on && (!rules.boat.repaired || launching)) return;
      helm = on;
      if (on) {
        mooring = null;
        return;
      }
      course = null;
      // Leaving her: she glides to a stop; near a shore she comes in to lie there.
      v.throttle = 0;
      v.steer = 0;
      // Beside a find she lies where she is (its chest or its lamp is offered); near a shore she comes in.
      const l = reachedNow() ? null : landing();
      if (l) mooring = { ...l, from: { x: boat.x, z: boat.z, heading: boat.heading }, t: 0 };
    },
    landing,
    isLit(id) {
      return rules.finds().relit.includes(id);
    },
    offersRelight() {
      const f = reachedNow();
      return !!f && f.kind === 'beacon' && rules.boat.repaired && !relighting && !launching && !rules.finds().relit.includes(f.id) && field.seen(f.x, f.z);
    },
    relight() {
      const f = reachedNow();
      if (relighting) return 'busy';
      if (!f || f.kind !== 'beacon') return 'far';
      if (rules.finds().relit.includes(f.id)) return 'done';
      if (Math.abs(boat.speed) > STILL || mooring || launching) return 'moving';
      if (rules.gold < rules.beaconPrice) return 'gold';
      const [fx, fz] = directionOf(boat.heading);
      relighting = { id: f.id, phase: 'row', t: 0, from: { x: boat.x + fz * 0.9, z: boat.z - fx * 0.9 }, shore: shoreFor(f), lamp: { x: f.x + 0.5, z: f.z + 0.5 }, light: null };
      return null;
    },
    world(atSea) {
      host.atSea = [...atSea];
      ({ solid, mask } = solidOf(size, host.height, host.atSea, wrecks));
      // (A dock built under a launch's way: she is carried on along it; the dock is drawn over her.)
      v.solid = solid;
    },
    on(e, fn) {
      let s = listeners.get(e);
      if (!s) listeners.set(e, (s = new Set()));
      s.add(fn as (p: never) => void);
      return () => s!.delete(fn as (p: never) => void);
    },
    step(dt, wind) {
      const t = Math.max(0, Math.min(0.25, dt));
      if (rules.boat.repaired && !wasRepaired) launch();
      wasRepaired = rules.boat.repaired;
      if (launching) stepLaunch(t);
      else if (rules.boat.repaired) {
        if (mooring) {
          // Coming in: eased from where she was to where she lies.
          mooring.t = Math.min(1, mooring.t + t / MOOR);
          const e = mooring.t * mooring.t * (3 - 2 * mooring.t);
          boat.x = mooring.from.x + (mooring.x - mooring.from.x) * e;
          boat.z = mooring.from.z + (mooring.z - mooring.from.z) * e;
          const d = ((((mooring.heading - mooring.from.heading) % 360) + 540) % 360) - 180;
          boat.heading = (((mooring.from.heading + d * e) % 360) + 360) % 360;
          boat.speed = 0;
          if (mooring.t >= 1) {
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
              steer = steerToward(boat, aim.x, aim.z, solid);
              // Full ahead, easing off over the last columns so she comes up beside it, not past it.
              const left = Math.hypot(course.x + 0.5 - boat.x, course.z + 0.5 - boat.z) - (FIND_REACH - 2);
              boat.throttle = Math.max(0.25, Math.min(1, left / 7));
            }
          }
          held = stepBoat(boat, steer, wind, solid, t, { rough: roughAt, home });
          rough = roughAt(boat.x, boat.z);
        }
      }
      if (relighting) {
        const r = relighting;
        r.t += t;
        const len = r.phase === 'row' ? ROW : r.phase === 'climb' ? CLIMB : CATCH;
        if (r.t >= len) {
          r.t -= len;
          if (r.phase === 'row') r.phase = 'climb';
          else if (r.phase === 'climb') {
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
    snapshot() {
      return { x: Math.round(boat.x * 100) / 100, z: Math.round(boat.z * 100) / 100, heading: Math.round(boat.heading * 10) / 10 };
    },
    solid,
  };
  see();
  return v;
}
