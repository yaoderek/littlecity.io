// The boat of chapter 3, "Into the mist" (design 4, 6, 8; CONTRACTS Stage 2), pure. Owner: Voyage.
//
// The settlers' boat lies wrecked on the beach until the Rules say she is repaired (`boat.repaired`); then
// she lies afloat at her berth off the landing, and the player may take her helm. One world, plain columns:
//
//   her state   where she lies, her heading, way and sail; saved with the empire (snapshot / restore)
//   sailing     ./sailing.ts on the world's columns: land, docks (any block at the water's level) and the
//               world's last EDGE columns are shores; past the skiff's band (finds.ts SKIFF_BAND, the
//               share of the way across) the sea turns her back
//   seeing      `field.look(x, z)` as she goes (each time she has moved LOOK_STEP), and every find that
//               has come to be seen (by her, or by the land's light) is told to the rules (`found`)
//   reached     the nearest find within FIND_REACH of her (bow, middle or stern): its action is offered (the beacon's
//               Relight here; a wreck's or the timber's card is the Finds owner's)
//   landing     lying off a beach or alongside a dock: on leaving the helm within LAND_REACH of one she
//               comes in to lie there
//   relighting  lying off a dead beacon she has reached: the rules take the price (`relight(id)`), a
//               settler rows ashore (ROW s), climbs to the lamp (CLIMB s), the lamp catches (CATCH s) and
//               the `lit` event carries the great light for the shell to add to the field
//
// No clock and no chance: time comes in through `step(dt, …)`.

import type { Light } from '@/empire/light';
import type { WorldPlan } from '@/world/big/empire-world';
import { FIND_REACH, SKIFF_BAND, type Find } from '@/world/big/finds';
import { clearAhead, directionOf, headingOf, hullFits, HULL, stepBoat, type Boat, type SailSetting, type SeaWind, type Solid } from './sailing';

/** The world's last columns: a shore nobody passes. */
export const EDGE = 4;
/** She looks round her (field.look) each time she has moved this far. */
export const LOOK_STEP = 0.75;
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
  look(x: number, z: number): boolean;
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
  light: Light;
}

export interface VoyageEvents {
  /** The lamp caught: the shell adds the light to the field (and it spreads from the beacon). */
  lit: { id: string; light: Light };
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
  /** −1 … 1, the helm's. */
  steer: number;
  setSail(s: SailSetting): void;
  takeHelm(on: boolean): void;
  /** The beach or dock she would lie at if the helm were left now. */
  landing(): Mooring | null;
  /** Relight the dead beacon she has reached: why not, or null when it has begun. */
  relight(): 'far' | 'moving' | 'gold' | 'done' | 'busy' | null;
  /** May this beacon be relit from here now (the bubble shows)? */
  offersRelight(): boolean;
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
  wreck?: { x: number; z: number } | null;
}

/** The share of the way across at a point, as the world's generator measures it. */
export function shareFn(plan: WorldPlan): (x: number, z: number) => number {
  const home = plan.lands[plan.landing.land]!;
  const R0 = Math.sqrt(home.area / Math.PI);
  const D = Math.hypot(plan.capital.x - home.x, plan.capital.z - home.z);
  return (x, z) => Math.max(0, Math.hypot(x - home.x, z - home.z) - R0) / (D - R0);
}

/** What a hull may not touch: land, a block at the water's level, the world's last columns. */
export function solidOf(size: number, height: Uint8Array, atSea: Iterable<number>): { solid: Solid; mask: Uint8Array } {
  const mask = new Uint8Array(size * size);
  for (let i = 0; i < mask.length; i++) mask[i] = height[i]! > 0 ? 1 : 0;
  for (const c of atSea) if (c >= 0 && c < mask.length) mask[c] = 1;
  const solid: Solid = (x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    if (cx < EDGE || cz < EDGE || cx >= size - EDGE || cz >= size - EDGE) return true;
    return mask[cx + cz * size] === 1;
  };
  return { solid, mask };
}

/** Her berth off the landing: the water nearest the wreck (else the cove) where she fits, bow to the open sea. */
export function berthOf(plan: WorldPlan, solid: Solid, near: { x: number; z: number } | null): Mooring {
  const from = near ?? { x: plan.landing.cove.x + 0.5, z: plan.landing.cove.z + 0.5 };
  let best: Mooring | null = null, bestScore = -Infinity;
  for (let r = 1; r <= 14 && !best; r += 0.5) {
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const x = from.x + Math.cos(a) * r, z = from.z + Math.sin(a) * r;
      for (let h = 0; h < 360; h += 22.5) {
        if (!hullFits(solid, x, z, h)) continue;
        // Bow to the longest open water, so she can sail straight off.
        const s = clearAhead(solid, x, z, h, 16) - r * 0.3;
        if (s > bestScore && clearAhead(solid, x, z, h, 16) >= 5) [bestScore, best] = [s, { x, z, heading: h, how: 'berth' }];
      }
    }
  }
  return best ?? { x: from.x, z: from.z, heading: 0, how: 'berth' };
}

export function createVoyage(host: VoyageHost): Voyage {
  const { plan, field, rules } = host;
  const size = plan.size;
  let { solid, mask } = solidOf(size, host.height, host.atSea);
  const share = shareFn(plan);
  const home = { x: plan.landing.x + 0.5, z: plan.landing.z + 0.5 };
  const roughAt = (x: number, z: number): number => Math.max(0, Math.min(1, (share(x, z) - (SKIFF_BAND - ROUGH_FROM)) / ROUGH_FROM));
  const berth = berthOf(plan, solid, host.wreck ?? null);
  const finds = plan.finds;

  const saved = host.saved as Partial<VoyageSaved> | null | undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const boat: Boat = { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, sail: 0 };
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
      lookedAt = { x: boat.x, z: boat.z };
      field.look(boat.x, boat.z);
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
    steer: 0,
    setSail(s) {
      boat.sail = s;
    },
    takeHelm(on) {
      if (on && !rules.boat.repaired) return;
      helm = on;
      if (on) {
        mooring = null;
        return;
      }
      // Leaving her: sheets let go; near a shore she comes in to lie there.
      boat.sail = 0;
      v.steer = 0;
      const l = landing();
      if (l) mooring = { ...l, from: { x: boat.x, z: boat.z, heading: boat.heading }, t: 0 };
    },
    landing,
    offersRelight() {
      const f = reachedNow();
      return !!f && f.kind === 'beacon' && rules.boat.repaired && !helm && !relighting && !rules.finds().relit.includes(f.id) && field.seen(f.x, f.z);
    },
    relight() {
      const f = reachedNow();
      if (relighting) return 'busy';
      if (!f || f.kind !== 'beacon') return 'far';
      if (rules.finds().relit.includes(f.id)) return 'done';
      if (Math.abs(boat.speed) > STILL || mooring) return 'moving';
      if (rules.gold < rules.beaconPrice) return 'gold';
      const light = rules.relight(f.id);
      if (!light) return 'gold';
      const [fx, fz] = directionOf(boat.heading);
      relighting = { id: f.id, phase: 'row', t: 0, from: { x: boat.x + fz * 0.9, z: boat.z - fx * 0.9 }, shore: shoreFor(f), lamp: { x: f.x + 0.5, z: f.z + 0.5 }, light };
      return null;
    },
    world(atSea) {
      host.atSea = [...atSea];
      ({ solid, mask } = solidOf(size, host.height, host.atSea));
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
      if (rules.boat.repaired) {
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
          held = stepBoat(boat, helm ? v.steer : 0, wind, solid, t, { rough: roughAt, home });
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
          else if (r.phase === 'climb') r.phase = 'catch';
          else {
            relighting = null;
            emit('lit', { id: r.id, light: r.light });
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
