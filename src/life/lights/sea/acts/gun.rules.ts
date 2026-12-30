// The ship's gun (Fighting, order 02a; the weapons' slot, order 08a): fired from the helm at a foe in reach. Pure.
//
// The act (./gun.act.ts) tells these rules where she is each frame at the helm (`her`) and asks of each foe
// (src/empire/lights/fighting/foes.ts) how big its ring is now and whether it may be fired at. The ring is
// GUN.wide (radius) when a gun first bears on the foe and draws tight to GUN.tight over that gun's `lay` seconds
// of holding it there; every second of a hard turn (hers or the foe's: more than GUN.hard degrees in a second)
// takes a second of that back; losing the bearing or the reach opens it wide again, and a foe inside a veil (the
// fog power: `veiledAt`) keeps it wide. Fired, each ball is GUN.flight seconds in the air and lands anywhere inside
// the ring, every point as likely (`rand(seed, 'gun', …)`), round where the foe will be when it lands; it hits if
// it lands within the foe's hull radius of where the foe then is (the foe's owner is told: `strikeFoe`). A miss is
// a splash.
//
// Her weapons (order 08a) are the slot's, `src/life/lights/fighting/guns/<name>/<name>.rules.ts` (`defineGun`),
// found by file name. For the foe that wears the ring she fires the fitted weapon that bears and is loaded, the
// longest reach first (`aimed`), and the act's word is that weapon's. The long gun is built into a shipyard ship
// (SHIP_WAR.guns: a cog one, a galleon six a side, fired six at a click) and fitted to the first boat (`fit`, once);
// every other weapon is fitted (`fitGun`), once a craft, at her own pier (order 02c: the shell says where she lies,
// `offHome` answers): the first boat and a cog carry the long gun and one other, a galleon all three. A weapon
// whose hit counts less than one on a hull (the swivel: a half) adds up its parts; one that `cuts` strikes at once
// a foe whose grapnels are on her, so the duel cuts them and holds it off.
//
// Her hand (order 10a): `aim(p)` holds a point inside her craft's longest reach, from her middle, all round her (no
// bearing), and says the circle there (the weapon's `circle`), the weapon that would fire (the longest reach
// of those that reach the point) and the seconds till she is loaded. (2026-12-29, Derek: "why after shooting sometimes im at 1/2
// sometimes at 3/4 sometimes back to 0") Her ship has one reload, whichever side or weapon: a click fires everything that reaches, and
// then all of it loads together, from nothing to full (`whole` its seconds).
// `fireAt(p)` fires it: one ball for each gun of that weapon aboard (a galleon's six spread inside the one circle),
// each in the air `flightOf(distance)`, and loads again in the weapon's `handReload`; when a ball lands every foe whose hull touches the circle is hit (its
// rectangle where its claim says `long` and `beam`, else its `r`): no dice. It shares the reloads with `fire(id)`;
// `fire`, `ring`, `state` and `aimed` are as before, for the guns nobody aims (the fleet's, a town's Cannon).
//
// Its bag (`state.content.gun`): whether the first boat's long gun is fitted, how many shots have been fired (so
// the same seed and moves give the same falls after a load), the other weapons fitted by craft (`fits`, by
// `craftKey`) and each foe's part of a hit (`part`). Reloads and balls in the air are not saved.
//
// (Sea 29) Her equipment (src/empire/lights/sea/gear.ts, fitted from the ship's card): long guns reach GEAR_FX.long
// further (every weapon of hers); heavy shot makes each hit count GEAR_FX.heavy; chain shot tears the struck ship's
// sails (`slowFoe`: it sails slower a while); fire shot sets it burning: one more hit every GEAR_FX.fire.every
// seconds for GEAR_FX.fire.seconds (`burning`, drawn as flames on it). A ball carries what was fitted when it flew.
//
// One blast (Slice 02): a ball whose arc meets a standing block on its way (a wall, a tower, a town's house) comes
// down there (`shotOf`, ../../fighting/blast/arc.ts): its fall has the height it came down at (`y`), the drawing
// makes the Free game's blast there, and every hull within SHOT.ships of it is hit.

import { hyp } from '@/core/hyp';
import { rand } from '@/core/rand';
import { craftKey, foeById, goneOf, FOE_HULL, burnFoe, burnFoes, burningOf, tornOf, foesOf, shipsSeen, slowFoe, strikeFoe, tellHer, veiledAt, type Foe } from '@/empire/lights/fighting/foes';
import { powerOf } from '@/empire/lights/lighthouses/powers';
import { hasTubes, type BoatKind } from '@/empire/lights/sea/boats';
import { itemOf } from '@/empire/lights/sea/items';
import { GEAR_FX, hitShare, reachMore, reloadShare, shotFxOf } from '@/empire/lights/sea/gear';
import { offHome, type Lying, type PierWhy } from '@/empire/lights/fighting/pier';
import { meantForFoe, shotLanded } from '@/empire/lights/neighbours/memory';
import { defineRules } from '@/empire/lights/shared/content';
import { broadside, furtherOf, mountsOf, reloadOf, SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { hurtShip } from '../../fighting/duel/duel.rules';
import { craftUpKey, gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import { itemGuns } from '@/empire/lights/sea/items';
import { upHigh } from '../../fighting/blast/aim-gun';
import type { Face } from '../../fighting/blast/solid';
import { gunsStill, shotHeard } from '@/empire/lights/fighting/shaken';
import { FALL_Y, LOB, MUZZLE_Y, raise, shotOf, SHOT } from '../../fighting/blast/arc';
import { CLOSE, closeOf, striking } from '../../fighting/harpooners/close';
import { bearsAt, CARRIES, collectGuns, offBowDeg, type GunCraft, type GunKind } from '../../fighting/guns/define';

/** Every weapon in the slot, the longest reach first (found by file name). */
export const GUNS: readonly GunKind[] = collectGuns(import.meta.glob('/src/life/lights/fighting/guns/*/*.rules.ts', { eager: true }));
const LONG: GunKind = GUNS.find((g) => g.name === 'long-gun')!;

export const GUN = {
  /** Columns from her (her bow, middle or stern) within which a foe may be fired at (the long gun's). */
  reach: LONG.reach,
  /** The long gun bears when the foe is more than this many degrees off her bow and off her stern. */
  arc: LONG.bears.kind === 'sides' ? LONG.bears.arc : 35,
  /** The ring's radius (columns) when the gun first bears, and once it is laid. */
  wide: 3.0,
  tight: 0.5,
  /** Seconds of bearing to lay the long gun (the ring from wide to tight). */
  lay: LONG.lay,
  /** A hard turn: her heading or the foe's changing by more than this many degrees in a second. */
  hard: 20,
  /** Seconds a ball is in the air. */
  flight: 1,
  /** Under her hand (order 10a): a ball's seconds in the air are `aimFlight + aimFlightPer` × columns to the point. */
  aimFlight: 0.5,
  aimFlightPer: 0.095,
  /** (Fighting 51) The ironclad's three circles, one a great gun: each this wide (columns), this far apart, middle to middle: a hull with its middle on hers (FOE_HULL) is touched by all three. */
  each: { r: 1.8, apart: 2.7 },
  /** Seconds to load the long gun again. */
  reload: LONG.reload,
  /** The long gun's price, gold (the first boat's is hers free: Home 32). */
  price: LONG.price,
  /** Seconds of play after which where she was last told is old (she has left the helm). */
  stale: 0.5,
  /** Seconds a fall stays readable for the drawing. */
  kept: 6,
} as const;

/** Seconds a ball fired by her hand is in the air to a point this many columns from her middle (order 10a). */
export const flightOf = (d: number): number => GUN.aimFlight + GUN.aimFlightPer * Math.max(0, d);

/**
 * The ring's radius at which one ball in two hits a hull of FOE_HULL (a ball lands evenly over the ring:
 * hull² / ring² = 1/2). Orders 04a and 06a fire guns nobody's hand is on at this size.
 */
export const own = FOE_HULL * Math.SQRT2;

/** Half her hull (columns): reach is measured from her bow, her middle or her stern (as ./act.ts does). */
const HALF = 1.5;

export type CraftKind = 'first' | 'skiff' | 'cog' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad' | 'dinghy' | BoatKind;

/** Where she is and what she is, as the act tells it at the helm. */
export interface GunHer {
  x: number;
  z: number;
  heading: number;
  craft: { kind: CraftKind; ship: number | null };
}

/** What may be done at a foe now: fire, wait for the crew, no gun aboard, turn her side to it, or out of reach. */
export type GunState = 'fire' | 'loading' | 'none' | 'side' | 'far';

/** A ball in the air: from her, to where it lands, fired and landing (seconds of play). */
export interface Ball {
  foe: string;
  /** The weapon that fired it (left out in a ball of before order 08a: the long gun). */
  gun?: string;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
  /** Fired by her hand at a point (order 10a, `fireAt`; `foe` is then ''): every hull touching this circle when it lands is hit. */
  circle?: { x: number; z: number; r: number };
  /** (Fighting 51) Which of her several guns fired it, along her side (-1, 0, 1: the drawing's muzzle). Left out: the middle. */
  mount?: number;
  /** (Slice 02) It comes down on blocks, at this height: a blast there. */
  y?: number;
  /** (Lighthouses 11) What it came down on is a lighthouse's tower: it bursts on this face of it and breaks nothing. */
  stone?: Face;
  /** (Fighting 35) Lobbed this much higher than the plain arc, to come down on something high (../../fighting/blast/arc.ts `raise`). */
  lob?: number;
  /** (Neighbours 10) Her hand laid it by an enemy: where it falls wrongs no town. */
  meant?: boolean;
  /** (Sea 29) Her shot's equipment when it was fired: a hit counts `share` (heavy shot), tears sails (chain), burns (fire). Left out: plain. */
  fx?: ShotFx;
}

/** (Sea 29) What her equipment makes of a ball's hit (src/empire/lights/sea/gear.ts). */
export interface ShotFx {
  share: number;
  chain: boolean;
  fire: boolean;
  /** (Sea 45) The golden cannon's tenth. */
  golden?: boolean;
}
/** (Sea 45) The golden cannon: every tenth shot of hers hits so many times as hard. */
export const GOLDEN = { every: 10, share: 3 } as const;

/** Where her hand points (order 10a): the point held in reach, the circle's radius, the weapon, its seconds to load. */
export interface GunAim {
  x: number;
  z: number;
  /** Laid up what stands there (world units: any height, Fighting 35), or absent: on the water. */
  y?: number;
  r: number;
  /** The weapon that would fire there, or null: nothing aboard fires (r is then the long gun's circle). */
  gun: string | null;
  /** Seconds until that weapon is loaded (0: loaded). */
  loaded: number;
  /** Seconds that load takes in all, with her upgrades and her kind's quickness. */
  whole: number;
  /** (Fighting 51) Each gun's own point, the middle one's first, where she lays several (the ironclad's three). Left out: the one point. */
  each?: { x: number; z: number }[];
}

/** Where a ball came down, when, and whether it hit. */
export interface Fall {
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
  /** (Slice 02) It came down on blocks, at this height: a blast there. */
  y?: number;
  /** (Lighthouses 11) On a lighthouse's tower: a burst on this face of it, no blast. */
  stone?: Face;
  /** (Fighting 19) It sank what it struck (its last hit). Left out: no. */
  sank?: boolean;
  /** (Fighting 19) Ships of her own it struck (her fleet's, by craft key): her hand's ball hits them as any hull. Left out: none. */
  own?: string[];
}

export interface GunBag {
  /** The first boat's long gun is fitted. */
  fitted: boolean;
  /** (Sea 46) She has none yet: the shipwrecked off her harbour have it for her (../rescue). Left out: it is hers. */
  waits?: boolean;
  shots: number;
  /** The other weapons fitted, by craft (`craftKey`: `first`, `cog-3`); left out with none (a bag of before 08a). */
  fits?: Record<string, string[]>;
  /** Each foe's part of a hit not yet struck (a swivel's half), or owed back (−1: a cut struck early); left out with none. */
  part?: Record<string, number>;
}

export interface Gun {
  /** The act at the helm: where she is now. */
  her(h: GunHer): void;
  /** The foes afloat now (anywhere). */
  foes(): Foe[];
  /** The ring's radius round this foe now (columns). */
  ring(id: string): number;
  /** What may be done at this foe now. */
  state(id: string): GunState;
  /** Fires at this foe: the guns of the side facing it, one ball each. False: it may not be fired at now. */
  fire(id: string): boolean;
  /** Her hand at a point (order 10a): what fires there now; null when she is not at a helm. */
  aim(p: { x: number; z: number; y?: number }): GunAim | null;
  /** Fires her hand's weapon at the point (held in reach, as `aim` says). False: nothing loaded fires there. */
  fireAt(p: { x: number; z: number; y?: number }): boolean;
  /** Guns of a side of her craft (the act's craft, or the first boat). */
  guns(craft?: GunHer['craft']): number;
  /** The balls in the air, and the falls of the last few seconds (the drawing's: 02b). */
  readonly balls: readonly Ball[];
  readonly falls: readonly Fall[];
  /** (Sea 46) The first boat's gun: hers once the shipwrecked gave it (or bought); every older save's from the start (Home 32). */
  readonly price: number;
  readonly fitted: boolean;
  /** Why the gun cannot be fitted now with her lying so (the tag's word), or null: it can. */
  unfit(lies?: Lying | null): GunUnfit | null;
  fit(lies?: Lying | null): boolean;
  /** (Sea 46) It is given her: aboard, free. */
  give(): void;
  /** The weapon that fires at this foe now (or would, once loaded), or null: none bears in reach. */
  aimed(id: string): string | null;
  /** The longest reach of her craft's weapons (the long gun's with none), her long guns' added (Sea 29). */
  reach(craft?: GunHer['craft']): number;
  /** (Sea 29) Foes her fire shot set burning: where, and seconds of fire left. */
  burning(): { id: string; x: number; z: number; left: number }[];
  /** (Sea 29) Foes whose sails her chain shot tore: where, and seconds left. */
  torn(): { id: string; x: number; z: number; left: number }[];
  /** Every weapon of the slot. */
  readonly kinds: readonly GunKind[];
  /** The weapons on a craft now (the act's craft, or the first boat), the longest reach first. */
  fittedOn(craft?: GunHer['craft']): string[];
  /** Why this weapon cannot be fitted to this craft (the first boat if left out) with her lying so, or null: it can. */
  unfitGun(name: string, lies?: Lying | null, craft?: GunHer['craft']): GunUnfit | null;
  fitGun(name: string, lies?: Lying | null, craft?: GunHer['craft']): boolean;
}

/** Why not: fitted already, she is not mended, at the helm or away from her own pier, or not the gold; no such weapon for her kind, or her rail is full. */
export type GunUnfit = 'fitted' | 'unmended' | PierWhy | 'gold' | 'fits' | 'full';

/** Where ball `i` of shot `shot` lands from the ring's middle, in a ring of radius `r`: any point as likely. */
export function landing(seed: number, shot: number, i: number, r: number): { dx: number; dz: number } {
  const a = rand(seed, 'gun', shot, i, 'a') * Math.PI * 2;
  const d = Math.sqrt(rand(seed, 'gun', shot, i, 'r')) * r;
  return { dx: Math.cos(a) * d, dz: Math.sin(a) * d };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
/** Degrees between two headings, 0 to 180. */
const turnOf = (a: number, b: number): number => {
  const d = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(d);
};

export default defineRules<GunBag, Gun>({
  name: 'gun',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const fits: Record<string, string[]> = {};
    const f = o.fits && typeof o.fits === 'object' && !Array.isArray(o.fits) ? (o.fits as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(f)) if (Array.isArray(v)) fits[k] = [...new Set(v.filter((n): n is string => typeof n === 'string'))];
    const part: Record<string, number> = {};
    const p = o.part && typeof o.part === 'object' && !Array.isArray(o.part) ? (o.part as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(p)) if (typeof v === 'number' && Number.isFinite(v)) part[k] = Math.max(-1, Math.min(1, v));
    // (Home 32) The first boat's gun is hers, an older save's whose boat had none too. (Sea 46) But one that waits for her.
    const waits = o.waits === true;
    return { fitted: !waits, ...(waits ? { waits } : {}), shots: Math.max(0, Math.floor(num(o.shots, 0))), ...(Object.keys(fits).length ? { fits } : {}), ...(Object.keys(part).length ? { part } : {}) };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let her: (GunHer & { at: number }) | null = null;
    /** Seconds each foe's gun has been laid (from 0 to its weapon's lay). */
    const held = new Map<string, number>();
    /** Headings over the last second: hers, and each foe's. */
    let herTrail: { t: number; h: number }[] = [];
    const foeTrail = new Map<string, { t: number; h: number }[]>();
    /** Where each foe was last seen, and its way (columns a second). */
    const seen = new Map<string, { x: number; z: number; t: number; vx: number; vz: number }>();
    /** When each gun (craft, weapon and side) is loaded again (seconds of play). */
    const loaded = new Map<string, number>();
    /** When each last fired: (Sea 56) with boarders on a ship of hers it is loaded CLOSE.reload after that. */
    const firedAt = new Map<string, number>();
    /** Her hand's one reload, by craft: from when to when (seconds of play). */
    const hand = new Map<string, { from: number; till: number }>();
    const handWait = (h: GunHer): { loaded: number; whole: number } => {
      const l = hand.get(craftKey(h.craft)), still = gunsStill(ctx, craftKey(h.craft));
      const till = l ? (closeOf(ctx) ? Math.min(l.till, l.from + CLOSE.reload) : l.till) : 0, wait = Math.max(0, till - s.played);
      // (Sea 55: her crew has its hands over its ears.)
      return still > wait ? { loaded: still, whole: still } : { loaded: wait, whole: l ? Math.max(0.1, till - l.from) : 1 };
    };
    let balls: Ball[] = [];
    /** (Slice 02) A ball whose arc meets a standing block comes down there, sooner: a blast, and every hull within SHOT.ships of it is hit. */
    const onBlocks = (b: Ball, toY = FALL_Y, past = false): Ball => {
      // (Fighting 35, `past`: laid on a gun no lob comes down on. The gun's own balls pass what stands between, so does hers.)
      // (Lighthouses 11) Never a lighthouse.
      const on = shotOf(past ? null : ctx.world, b.fromX, b.fromZ, b.x, b.z, MUZZLE_Y, toY, past ? null : ctx.ground, b.lob ?? 0);
      // (Fighting 35: laid on something up there and nothing met before it, it comes down where it was laid.)
      if (!on) return toY > FALL_Y ? { ...b, y: toY } : b;
      return { ...b, x: on.x, z: on.z, y: on.y, ...(on.face ? { stone: on.face } : {}), lands: b.fired + (b.lands - b.fired) * on.u, circle: { x: on.x, z: on.z, r: Math.max(SHOT.ships, b.circle?.r ?? 0) } };
    };
    let falls: Fall[] = [];

    const fresh = (): boolean => her !== null && s.played - her.at <= GUN.stale;
    const afloat = (): Foe[] => foesOf(ctx).filter((f) => f.afloat);
    // (Platform 25) Only that foe made, not every foe in the world (asked several times a frame for each target).
    const foe = (id: string): Foe | undefined => foeById(ctx, id, true);
    const kindOf = (name: string): GunKind | undefined => GUNS.find((g) => g.name === name);
    const asCraft = (c?: GunHer['craft'] | null): GunHer['craft'] => ({ kind: c?.kind ?? 'first', ship: c?.ship ?? null });
    /** (Sea 29) Columns her equipment adds to every weapon's reach (long guns) and the Babel Spire's light, and what her shot does on a hit. */
    const moreOf = (craft: GunHer['craft']): number => reachMore(s.content.shop, craftUpKey(craft)) + (powerOf(s, 'range') ?? 0) + furtherOf(craft.kind);
    const fxOf = (craft: GunHer['craft']): ShotFx | null => {
      const key = craftUpKey(craft);
      // (Sea 45) The golden cannon: every tenth shot of hers.
      const golden = itemOf(s.content, craft) === 'goldgun' && (bag.shots + 1) % GOLDEN.every === 0;
      const share = hitShare(s.content.shop, key) * (powerOf(s, 'shot') ?? 1) * (golden ? GOLDEN.share : 1), shot = shotFxOf(s.content.shop, key);
      return share === 1 && !shot.chain && !shot.fire ? null : { share, ...shot, ...(golden ? { golden } : {}) };
    };

    /** The long gun's balls a side on a craft (0: none). */
    const longOf = (craft: GunHer['craft']): number => {
      if (craft.kind === 'dinghy') return 0;
      // (Slice 05) Her guns' upgrades: one more a side a level (the dock card's), on any craft, the skiff's too.
      const more = levelsOf(s.sea?.up, craftUpKey(craft));
      if (craft.kind === 'first') return gunsWith(bag.fitted ? 1 : 0, more);
      // (Fighting 44) The Firecracker has tubes, and her upgrade is one more of them.
      if (hasTubes(craft.kind)) return 0;
      const all = SHIP_WAR.guns[craft.kind] ?? 0;
      return itemGuns(s.content, craft.ship, gunsWith(all >= 2 ? Math.floor(all / 2) : all, more));
    };
    /** The weapons on a craft, the longest reach first (none going down: Fighting 12). */
    const armsOf = (craft: GunHer['craft']): GunKind[] => {
      if (goneOf(ctx, craft)) return [];
      if (craft.kind === 'dinghy') return [];
      // (A skiff carries no weapon of the slot; her guns' upgrades give her the long gun.)
      if (craft.kind === 'skiff') return longOf(craft) > 0 ? [LONG] : [];
      const names = new Set(bag.fits?.[craftKey(craft)] ?? []);
      return GUNS.filter((g) => (g === LONG ? longOf(craft) > 0 : names.has(g.name) && g.fits.includes(craft.kind as GunCraft)));
    };
    const ballsOf = (g: GunKind, craft: GunHer['craft']): number => (g === LONG ? longOf(craft) : 1);
    const reachOf = (h: GunHer, f: Foe): number => {
      const [fx, fz] = directionOf(h.heading);
      return Math.min(...[-HALF, 0, HALF].map((a) => hyp(f.x - h.x - fx * a, f.z - h.z - fz * a)));
    };
    /** Degrees the foe lies off her bow (0 dead ahead, 180 dead astern), and on which side. */
    const offBow = (h: GunHer, f: { x: number; z: number }): { deg: number; side: 'port' | 'starboard' } => {
      const [fx, fz] = directionOf(h.heading);
      const dx = f.x - h.x, dz = f.z - h.z;
      return { deg: offBowDeg(fx, fz, dx, dz), side: fx * dz - fz * dx >= 0 ? 'starboard' : 'port' };
    };
    const bearsOn = (g: GunKind, h: GunHer, f: Foe): boolean => reachOf(h, f) <= g.reach + moreOf(h.craft) && bearsAt(g.bears, offBow(h, f).deg);
    /** A gun's key: her craft, the weapon (the long gun's is the craft's alone, as before 08a), and the side for a galleon's long guns. */
    const gunKey = (g: GunKind, h: GunHer, f: { x: number; z: number }): string => {
      const c = h.craft.kind === 'first' ? 'first' : `${h.craft.kind}-${h.craft.ship ?? 0}`;
      if (g !== LONG) return `${c}:${g.name}`;
      return broadside(h.craft.kind) ? `${c}-${offBow(h, f).side}` : c;
    };
    const isLoaded = (g: GunKind, h: GunHer, f: { x: number; z: number }): boolean => waitOf(g, h, f) <= 1e-6;
    /** Seconds till this gun is loaded aiming at a point (0: loaded). */
    const waitOf = (g: GunKind, h: GunHer, p: { x: number; z: number }): number => {
      const key = gunKey(g, h, p), wait = Math.max(0, (loaded.get(key) ?? 0) - s.played), still = gunsStill(ctx, craftKey(h.craft));
      // (Sea 55) Her crew has its hands over its ears.
      if (still > wait) return still;
      return wait > 0 && closeOf(ctx) ? Math.min(wait, Math.max(0, (firedAt.get(key) ?? -Infinity) + CLOSE.reload - s.played)) : wait;
    };
    /** Her hand at a point: held inside her longest reach from her middle, and the weapon that fires there. */
    const aimAt = (p: { x: number; z: number; y?: number }): (GunAim & { g: GunKind | null; d: number }) | null => {
      if (!her || !fresh() || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
      const h = her;
      // (Sea 56) Boarded, their hull lies against hers: whatever she points at, her guns are in its side.
      const by = closeOf(ctx)?.at;
      if (by) p = by;
      const arms = armsOf(h.craft);
      const more = moreOf(h.craft);
      const far = (arms[0]?.reach ?? LONG.reach) + more;
      let dx = p.x - h.x, dz = p.z - h.z;
      const d0 = hyp(dx, dz);
      if (d0 > far) [dx, dz] = [(dx * far) / d0, (dz * far) / d0];
      // (Laid up a wall only where the point is in reach: held back to the reach, it is on the water.)
      const up = p.y !== undefined && d0 <= far && p.y > FALL_Y ? p.y : undefined;
      const at = { x: h.x + dx, z: h.z + dz, ...(up !== undefined ? { y: up } : {}) }, d = Math.min(d0, far);
      const g = arms.find((k) => d <= k.reach + more + 1e-9) ?? null;
      return { ...at, r: several(g, h) ? GUN.each.r : (g ?? LONG).circle, gun: g?.name ?? null, ...(g ? handWait(h) : { loaded: 0, whole: 1 }), g, d };
    };
    /** (Fighting 51) She lays several great guns, each on a circle of its own (not boarded: then every gun is in the hull against hers). */
    const several = (g: GunKind | null, h: GunHer): boolean => g === LONG && mountsOf(h.craft.kind) > 1 && !closeOf(ctx);
    /** (Fighting 51) Where each of her guns is laid with her hand at `a`: the ironclad's three abreast of the line of fire, the middle one's first. */
    const eachOf = (a: { x: number; z: number; r: number; g: GunKind | null }): { x: number; z: number; mount: number }[] => {
      const h = her!, mid = { x: a.x, z: a.z, mount: 0 };
      const dx = a.x - h.x, dz = a.z - h.z, d = hyp(dx, dz);
      if (!several(a.g, h) || d < 1e-6) return [mid];
      const step = GUN.each.apart;
      return [mid, ...[-1, 1].map((k) => ({ x: a.x - (dz / d) * step * k, z: a.z + (dx / d) * step * k, mount: k }))];
    };
    /** A foe's hull touches a circle: its rectangle where its claim says `long` and `beam` (and it has a heading), else its `r`. */
    const touches = (f: Foe, c: { x: number; z: number; r: number }): boolean => {
      const dx = c.x - f.x, dz = c.z - f.z;
      if (f.long && f.beam && f.heading !== null) {
        const [fx, fz] = directionOf(f.heading);
        const along = Math.max(0, Math.abs(dx * fx + dz * fz) - f.long / 2), across = Math.max(0, Math.abs(dz * fx - dx * fz) - f.beam / 2);
        return hyp(along, across) <= c.r + 1e-9;
      }
      return hyp(dx, dz) <= f.r + c.r + 1e-9;
    };
    /** (Fighting 19) A foe struck just now is sunk: gone from the list, or its last hit taken. */
    const sunkNow = (id: string): boolean => {
      const f = foeById(ctx, id);
      return !f || !f.afloat || f.taken >= f.hits;
    };
    /** (Fighting 19) Her own ships (her fleet's, not hers at the helm, none going down) whose hull as drawn touches a circle. */
    const ownStruck = (c: { x: number; z: number; r: number }) =>
      shipsSeen(ctx).filter((o) => {
        if (o.helm || goneOf(ctx, o.craft)) return false;
        const [long, beam] = drawnHullOf(o.craft.kind as Parameters<typeof drawnHullOf>[0]);
        return touches({ id: o.key, owner: '', x: o.x, z: o.z, r: beam / 2, hits: 1, taken: 0, afloat: true, heading: o.heading, long, beam }, c);
      });
    /** The weapon that fires at this foe: of those that bear in reach, the longest reach loaded, else the longest. */
    const aimOf = (h: GunHer, f: Foe): GunKind | null => {
      const bearing = armsOf(h.craft).filter((g) => bearsOn(g, h, f));
      return bearing.find((g) => isLoaded(g, h, f)) ?? bearing[0] ?? null;
    };
    /** Turned hard in the last second: more than GUN.hard degrees between now and a second ago. */
    const hard = (trail: readonly { t: number; h: number }[]): boolean => {
      if (trail.length < 2) return false;
      return turnOf(trail[trail.length - 1]!.h, trail[0]!.h) > GUN.hard;
    };
    const keep = (trail: { t: number; h: number }[], t: number, h: number): { t: number; h: number }[] => {
      trail.push({ t, h });
      // (Keep one sample a second or more old, to measure the whole second against.)
      while (trail.length > 2 && trail[1]!.t <= t - 1) trail.shift();
      return trail;
    };
    const ringOf = (id: string): number => {
      // (Platform 33) A foe no gun is held on: the wide ring, whatever weapon would bear. Asked for every foe at every frame.
      if (!((held.get(id) ?? 0) > 0)) return GUN.wide;
      const f = foe(id);
      const g = f && her ? aimOf(her, f) : null;
      return GUN.wide + (GUN.tight - GUN.wide) * Math.min(1, (held.get(id) ?? 0) / (g ?? LONG).lay);
    };
    /** The duel's grapnels are on her from this foe (its bag, read only). */
    const grappling = (id: string): boolean => {
      const d = s.content.duel;
      const g = d && typeof d === 'object' ? (d as { grapnels?: unknown }).grapnels : null;
      return !!g && typeof g === 'object' && (g as { foe?: unknown }).foe === id;
    };
    /** A ball of weapon `g` hit foe `id`: a whole hit strikes; parts add up; a cutting one strikes a grappling foe at once. */
    function hit(g: GunKind, id: string, fx?: ShotFx | null): void {
      shotFx(id, fx);
      const hull = g.hit.hull * (fx?.share ?? 1);
      if (hull === 1) {
        strikeFoe(ctx, id);
        return;
      }
      const part = (bag.part ??= {});
      let now = (part[id] ?? 0) + hull;
      // (A cutting one strikes a grappling foe at once: the part it was short is owed back.)
      if (g.hit.cuts && grappling(id) && now < 1 - 1e-9) {
        strikeFoe(ctx, id);
        now -= 1;
      }
      // (Whole hits strike; what is left over is kept for the next: Sea 29's heavy shot strikes one and a half.)
      while (now >= 1 - 1e-9) {
        if (!strikeFoe(ctx, id)) break;
        now -= 1;
      }
      part[id] = Math.max(-1, now);
      if (Math.abs(part[id]!) < 1e-9) delete part[id];
    }
    /** (Sea 29) Chain shot tears its sails; fire shot sets it burning (a fresh fire runs on from now). */
    function shotFx(id: string, fx?: ShotFx | null): void {
      if (!fx) return;
      const t = s.played;
      if (fx.chain) slowFoe(ctx, id, GEAR_FX.chain.pace, t + GEAR_FX.chain.seconds);
      if (fx.fire) burnFoe(ctx, id, GEAR_FX.fire.every, t + GEAR_FX.fire.seconds);
    }

    function unfitGun(name: string, lies?: Lying | null, c?: GunHer['craft'] | null): GunUnfit | null {
      const craft = asCraft(c);
      const g = kindOf(name);
      if (!g || !g.fits.includes(craft.kind as GunCraft)) return 'fits';
      const key = craftKey(craft);
      const others = bag.fits?.[key] ?? [];
      if (g === LONG ? longOf(craft) > 0 : others.includes(g.name)) return 'fitted';
      if (g === LONG && craft.kind !== 'first') return 'fits'; // (a shipyard ship's is built in)
      if (craft.kind === 'first' && !s.boatRepaired) return 'unmended';
      const why = offHome(lies);
      if (why) return why;
      if (g !== LONG && others.filter((n) => kindOf(n)).length >= CARRIES[craft.kind as GunCraft] - 1) return 'full';
      return s.gold < g.price ? 'gold' : null;
    }
    function give(): void {
      bag.fitted = true;
      delete bag.waits;
    }
    function fitGun(name: string, lies?: Lying | null, c?: GunHer['craft'] | null): boolean {
      const craft = asCraft(c);
      if (unfitGun(name, lies, craft) !== null) return false;
      const g = kindOf(name)!;
      s.gold -= g.price;
      if (g === LONG) give();
      else ((bag.fits ??= {})[craftKey(craft)] ??= []).push(g.name);
      ctx.emit('changed', null);
      return true;
    }

    function state(id: string): GunState {
      const f = foe(id);
      if (!f || !her || !fresh()) return 'far';
      const arms = armsOf(her.craft);
      const far = (arms.length === 0 ? LONG.reach : Math.max(...arms.map((g) => g.reach))) + moreOf(her.craft);
      if (reachOf(her, f) > far) return 'far';
      if (arms.length === 0) return 'none';
      const g = aimOf(her, f);
      if (!g) return 'side';
      return isLoaded(g, her, f) ? 'fire' : 'loading';
    }

    return {
      tick(dt) {
        const t = s.played;
        const foes = afloat();
        const ids = new Set(foes.map((f) => f.id));
        for (const id of [...seen.keys()]) if (!ids.has(id)) [seen, foeTrail, held].forEach((m) => m.delete(id));
        for (const f of foes) {
          const was = seen.get(f.id);
          const gap = was ? t - was.t : 0;
          seen.set(f.id, was && gap > 0 ? { x: f.x, z: f.z, t, vx: (f.x - was.x) / gap, vz: (f.z - was.z) / gap } : { x: f.x, z: f.z, t, vx: was?.vx ?? 0, vz: was?.vz ?? 0 });
          if (f.heading !== null) foeTrail.set(f.id, keep(foeTrail.get(f.id) ?? [], t, f.heading));
        }
        if (fresh()) {
          herTrail = keep(herTrail, t, her!.heading);
          const herHard = hard(herTrail);
          for (const f of foes) {
            const g = aimOf(her!, f);
            // (No weapon bears in reach, or the foe lies in a veil: the ring stays wide.)
            if (!g || veiledAt(ctx, f.x, f.z)) {
              held.delete(f.id);
              continue;
            }
            const turning = herHard || hard(foeTrail.get(f.id) ?? []);
            held.set(f.id, Math.max(0, Math.min(g.lay, (held.get(f.id) ?? 0) + (turning ? -dt : dt))));
          }
        } else {
          held.clear();
          herTrail = [];
        }
        // The balls come down.
        let changed = false;
        // (Sea 29) The fire on a burning foe (hers or her fleet's fire shot): a hit every GEAR_FX.fire.every seconds.
        if (burnFoes(ctx, GEAR_FX.fire.every)) changed = true;
        const flying: Ball[] = [];
        for (const b of balls) {
          if (b.lands > t) {
            flying.push(b);
            continue;
          }
          shotHeard(ctx, b.x, b.z);
          if (b.circle) {
            // Her hand's ball: every hull touching the circle is hit, (Fighting 19) a town's ship or her own too.
            const c = b.circle;
            // (Neighbours 10) On a town or beside it: it is noticed.
            shotLanded(ctx, b.x, b.z, { block: b.y !== undefined && !b.stone, meant: b.meant === true });
            const struck = foes.filter((f) => touches(f, c)).map((f) => f.id);
            const g = kindOf(b.gun ?? LONG.name) ?? LONG;
            striking(ctx, true);
            for (const id of struck) hit(g, id, b.fx);
            striking(ctx, false);
            const own = ownStruck(c);
            for (const o of own) hurtShip(ctx, o.craft, 1);
            const sank = struck.some(sunkNow) || own.some((o) => goneOf(ctx, o.craft));
            falls.push({ foe: struck[0] ?? '', x: b.x, z: b.z, at: b.lands, hit: struck.length > 0 || own.length > 0, ...(b.y === undefined ? {} : { y: b.y }), ...(b.stone ? { stone: b.stone } : {}), ...(sank ? { sank } : {}), ...(own.length ? { own: own.map((o) => o.key) } : {}) });
            changed = true;
            continue;
          }
          const f = foe(b.foe);
          const hitIt = !!f && hyp(b.x - f.x, b.z - f.z) <= f.r;
          if (hitIt) hit(kindOf(b.gun ?? LONG.name) ?? LONG, b.foe, b.fx);
          falls.push({ foe: b.foe, x: b.x, z: b.z, at: b.lands, hit: hitIt, ...(hitIt && sunkNow(b.foe) ? { sank: true } : {}) });
          changed = true;
        }
        balls = flying;
        if (falls.length && falls[0]!.at < t - GUN.kept) falls = falls.filter((f) => f.at >= t - GUN.kept);
        return changed;
      },
      api: {
        her(h) {
          if (![h.x, h.z, h.heading].every(Number.isFinite)) return;
          her = { x: h.x, z: h.z, heading: h.heading, craft: { kind: h.craft?.kind ?? 'first', ship: h.craft?.ship ?? null }, at: s.played };
          tellHer(ctx, her);
        },
        foes: afloat,
        ring: ringOf,
        state,
        fire(id) {
          if (state(id) !== 'fire') return false;
          const f = foe(id)!, h = her!;
          const g = aimOf(h, f)!;
          const t = s.played;
          const way = seen.get(id);
          // Round where she will be when the balls come down.
          const cx = f.x + (way?.vx ?? 0) * GUN.flight, cz = f.z + (way?.vz ?? 0) * GUN.flight;
          const r = ringOf(id);
          const n = ballsOf(g, h.craft);
          const fx = fxOf(h.craft);
          // (Fighting 35: a gun up on a tower is fired at up there.)
          const toY = f.muzzle !== undefined && f.long === undefined ? f.muzzle : FALL_Y;
          const up = toY > FALL_Y ? raise(ctx.world, h.x, h.z, { x: cx, y: toY, z: cz }, ctx.ground) : null, lob = up?.lob ?? 0;
          for (let i = 0; i < n; i++) {
            const { dx, dz } = landing(seed, bag.shots, i, r);
            balls.push(onBlocks({ foe: id, ...(g === LONG ? {} : { gun: g.name }), fromX: h.x, fromZ: h.z, x: cx + dx, z: cz + dz, fired: t, lands: t + GUN.flight, ...(lob ? { lob } : {}), ...(fx ? { fx } : {}) }, toY, up?.lands === false));
          }
          bag.shots++;
          shotHeard(ctx, h.x, h.z);
          const till = t + reloadOf(h.craft.kind, g.reload) * reloadShare(s.content.shop, craftUpKey(h.craft));
          loaded.set(gunKey(g, h, f), till);
          hand.set(craftKey(h.craft), { from: t, till });
          return true;
        },
        aim(p) {
          const a = aimAt(p);
          if (!a) return null;
          const each = eachOf(a);
          return { x: a.x, z: a.z, ...(a.y !== undefined ? { y: a.y } : {}), r: a.r, gun: a.gun, loaded: a.loaded, whole: a.whole, ...(each.length > 1 ? { each: each.map(({ x, z }) => ({ x, z })) } : {}) };
        },
        fireAt(p) {
          const a = aimAt(p);
          if (!a || !a.g || a.loaded > 1e-6) return false;
          const h = her!, g = a.g, t = s.played;
          const up = a.y === undefined ? null : raise(ctx.world, h.x, h.z, { x: a.x, y: a.y, z: a.z }, ctx.ground), lob = up?.lob ?? 0;
          const past = up?.lands === false && afloat().some((f) => upHigh(f) && hyp(f.x - a.x, f.z - a.z) < 0.1 && Math.abs(f.muzzle! - a.y!) < 0.1);
          const lands = t + flightOf(a.d) + lob * LOB.slow;
          const n = ballsOf(g, h.craft);
          const fx = fxOf(h.craft);
          const meant = meantForFoe(ctx, a.x, a.z);
          const each = eachOf(a);
          for (let i = 0; i < n; i++) {
            // (Fighting 51: her balls dealt round her guns, the middle one's first.)
            const o = each[i % each.length]!;
            // (One ball lands at the point; a galleon's others spread inside the one circle.)
            const { dx, dz } = i < each.length ? { dx: 0, dz: 0 } : landing(seed, bag.shots, i, g.circle);
            balls.push(onBlocks({ foe: '', ...(g === LONG ? {} : { gun: g.name }), fromX: h.x, fromZ: h.z, x: o.x + dx, z: o.z + dz, fired: t, lands, circle: { x: o.x, z: o.z, r: a.r }, ...(o.mount ? { mount: o.mount } : {}), ...(meant ? { meant } : {}), ...(lob ? { lob } : {}), ...(fx ? { fx } : {}) }, a.y, past));
          }
          // (Whatever else she carries that reaches fires with it.)
          for (const k of armsOf(h.craft)) {
            if (k === g || a.d > k.reach + moreOf(h.craft) + 1e-9) continue;
            for (let i = 0; i < ballsOf(k, h.craft); i++) {
              const { dx, dz } = landing(seed, bag.shots, n + i, k.circle);
              balls.push(onBlocks({ foe: '', gun: k.name, fromX: h.x, fromZ: h.z, x: a.x + dx, z: a.z + dz, fired: t, lands, circle: { x: a.x, z: a.z, r: k.circle }, ...(meant ? { meant } : {}), ...(lob ? { lob } : {}), ...(fx ? { fx } : {}) }, a.y, past));
            }
          }
          bag.shots++;
          shotHeard(ctx, h.x, h.z);
          firedAt.set(gunKey(g, h, a), t);
          // (Fighting 23 §5) Swivel guns: her reload shorter.
          const till = t + reloadOf(h.craft.kind, g.handReload ?? g.reload) * reloadShare(s.content.shop, craftUpKey(h.craft));
          loaded.set(gunKey(g, h, a), till);
          hand.set(craftKey(h.craft), { from: t, till });
          return true;
        },
        guns: (craft) => {
          const c = asCraft(craft ?? her?.craft);
          if (goneOf(ctx, c)) return 0;
          return longOf(c) || (armsOf(c).length > 0 ? 1 : 0);
        },
        get balls() {
          return balls;
        },
        get falls() {
          return falls;
        },
        price: GUN.price,
        get fitted() {
          return bag.fitted;
        },
        unfit(lies) {
          const why = unfitGun(LONG.name, lies, null);
          return why === 'full' || why === 'fits' ? 'fitted' : why;
        },
        fit: (lies) => fitGun(LONG.name, lies, null),
        give() {
          give();
          ctx.emit('changed', null);
        },
        aimed(id) {
          const f = foe(id);
          return f && her && fresh() ? (aimOf(her, f)?.name ?? null) : null;
        },
        reach: (craft) => {
          const c = asCraft(craft ?? her?.craft);
          return Math.max(LONG.reach, ...armsOf(c).map((g) => g.reach)) + moreOf(c);
        },
        burning: () => burningOf(ctx),
        torn: () => tornOf(ctx),
        kinds: GUNS,
        fittedOn: (craft) => armsOf(asCraft(craft ?? her?.craft)).map((g) => g.name),
        unfitGun,
        fitGun,
      },
    };
  },
});
