// Foes: anything in the world the player's guns may fire at (Fighting, order 02a). Owner: Fighting.
//
// Any rules (an area's, or a content's `<name>.rules.ts` in its install) put foes in the world by claiming them:
//
//   install({ ctx }) {
//     ctx.claimFoes('hulk', () => (bag.at ? [{ id: 'hulk-3', x, z, hits: 3, taken: bag.taken, afloat: true }] : []), (id) => bag.taken++);
//   }
//
// The list is asked again whenever foes are wanted, so it is always the owner's own state; nothing here is saved.
// `struck` tells the owner one ball hit one of its foes (the owner counts it, sinks it, pays for it).
// The Empire lists every foe (`foes()`); a gun's rules list them with `foesOf(ctx)` and strike with `strikeFoe`.
//
// Where she is: whoever knows (the gun's act at the helm) tells it here (`tellHer`), so a foe's rules can lay
// itself near her (`herOf`). Not saved: until she is told, null.
//
// An armed foe (order 05a): a claim that says `armed` (its gun: reach, lay, wait, reload), `boards`, `moves`
// (`drift`: its owner moves it or nothing does; `hold`: keeps its place and turns its side to her; `hunt`:
// closes on her, never over land and never out of its `home` circle) and its `speed` is fought by Fighting's
// duel (src/life/lights/fighting/duel/duel.rules.ts). The duel moves a `hold` or `hunt` foe by telling its
// owner (`hands.moved`), and makes it whole again after a broken-off fight (`hands.whole`). A beaten foe that
// strikes its flag instead of sinking is offered by its owner as a prize (`hands.prizes`), and `hands.taken`
// tells the owner it was taken. Whether her craft is going down or gone (Fighting 12: no gun, no way, seen by no foe)
// is answered here for the gun and the fleet (`goneOf`), by whoever keeps her hull (`keepHull`: the duel).
//
// Veils (order 08a): a rules (the fog power) claims circles of water with `claimVeils`; no gun laid at a ship inside
// one draws tighter than wide (`veiledAt`), hers (the gun's rules ask) or an armed foe's (its `lay` is listed as
// endless while the nearest of her ships it sees lies veiled, so the duel's ring round her stays wide).
//
// Who a foe sees (order 06a): `shipsSeen(ctx)`, the one list the duel and the fleet both ask. Her ship at the helm
// (told within HER_STALE seconds), and every ship of hers another rules claim afloat out of harbour with
// `claimShips` (the fleet: a ship once given an order, or lying where a foe's home holds it). A ship in harbour
// that nobody claims is seen by no foe. Her ship at the helm is listed once, as hers (`helm`).

import type { Ctx } from '../shared/context';

/** What an owner says of one of its foes. */
export interface FoeClaim {
  /** Its own name among all foes (begin it with the owner's name: `hulk-3`). */
  id: string;
  /** Where it lies (world columns, its middle). */
  x: number;
  z: number;
  /** Its hull's radius (columns). Left out: FOE_HULL. */
  r?: number;
  /** Hits it takes before it is beaten, and hits it has taken. */
  hits: number;
  taken: number;
  /** On the water (a ship, a serpent) or ashore (raiders). */
  afloat: boolean;
  /** The way its bow points (degrees, the boat's convention), if it has one. */
  heading?: number | null;
  /** Its length as it is drawn, on the water (columns): a ring laid round its hull is sized by it. Left out: nobody is told one. */
  long?: number;
  /** Its beam as it is drawn (columns): with `long`, the hull's rectangle a ship alongside keeps clear of. Left out: nobody is told one. */
  beam?: number;
  /** An armed foe's gun: it fires at her (the duel's rules). Left out: it never fires. */
  armed?: FoeArms | null;
  /** It throws grapnels when within boarding distance of her (an armed foe only). */
  boards?: boolean;
  /** How the duel moves it (an armed foe only; left out: `drift`). */
  moves?: FoeMoves;
  /** Its home water: a circle it never leaves; her outside it, the fight is over. Left out: anywhere. */
  home?: FoeHome | null;
  /** Columns a second it sails at most (`hunt`). Left out: 0. */
  speed?: number;
  /** (Slice 02) Its gun's height (world units): a gun on a tower of blocks fires from there. Left out: at its rail over the water. */
  muzzle?: number;
  /**
   * (Fighting 15) The ship of hers it lays its guns on when it can (her craft's key, `craftKey`): taken whenever that
   * ship is seen, whole and within its reach; else the nearest, as any foe. Left out: the nearest.
   */
  prefer?: string | null;
  /**
   * (Fighting 19) Not an enemy: a ship of this town (a friendly town's trader). Her own hand and her fleet's picked
   * target (T) may fire on it and hit it; nothing fires on it by itself (her fleet, a town's Cannon), no foe's ring,
   * pin or card is drawn for it. Left out: an enemy.
   */
  town?: string;
  /** (Fighting 24) No hull to run against: a ship sails over it (the serpent's body, which slips down under her keel). Left out: it stops a ship. */
  passes?: boolean;
  /** (Wonders 01) A great thing hung up at its `muzzle` height, so many columns round: her aim anywhere on it is on it, and what bursts against it strikes it. Left out: a gun's size. */
  bulk?: number;
  /** (Sea 55) It stands among rocks no hull goes into: her ships fight it from outside this round, and go round it to come within reach. */
  round?: Readonly<{ x: number; z: number; r: number }>;
  /** (Wonders 01) Her fleet leaves it be till she has struck it or picked it (T). Left out: they fire on it by themselves. */
  waits?: boolean;
  /** (Fighting 45) The guarded place it is a gun of: a ship newly come under its guns is warned first (the duel's `arrivals`). Left out: none. */
  place?: string;
}

/** An armed foe's gun: its reach (columns, its middle to hers), seconds to lay it, seconds after which it fires whatever its ring, and its reload. */
export interface FoeArms {
  reach: number;
  lay: number;
  wait: number;
  reload: number;
  /**
   * (Fighting 15) Balls a shot: a broadside, its guns fired one after another down its side, each ball falling as far
   * along its keel from the ring's as its gun stands from its middle. Left out: one.
   */
  volley?: number;
  /** (World 13) Hits a ball of it does when it strikes her (the Iron City's guns, the Iron Fleet's). Left out: one. */
  power?: number;
  /**
   * (Fighting 29) A practised crew (every foe past the first raiders and the near towers): it leads a turn she keeps up,
   * its mates fire after it and not with it, and a ship staying in one place is found (the duel's: DUEL.steady, .after,
   * .still). Left out: a raider's crew.
   */
  drilled?: boolean;
  /** (Fighting 46) Whose crews take turns with it at one ship of hers besides its owner's own: all of one name (the Iron City's guns and ships). */
  turns?: string;
  /** (Sea 44) A gun on a swivel: it bears all round, over bow and stern too. Left out: it bears to her sides. */
  round?: boolean;
}

/** `drift`: the duel leaves it be; `hold`: keeps its place, turns its side to her; `hunt`: closes on her, then turns its side. */
export type FoeMoves = 'drift' | 'hold' | 'hunt';

/** A circle of water (columns). */
export interface FoeHome {
  x: number;
  z: number;
  r: number;
}

type Plain = Omit<FoeClaim, 'armed' | 'boards' | 'moves' | 'home' | 'speed' | 'long' | 'beam' | 'muzzle' | 'prefer' | 'town' | 'passes' | 'bulk' | 'round' | 'waits' | 'place'>;

/** A foe as the Empire lists it: its claim, its owner's name, its radius and heading filled in; an armed foe's arms, moves, home and speed too. */
export interface Foe extends Required<Plain> {
  owner: string;
  heading: number | null;
  long?: number;
  beam?: number;
  armed?: FoeArms;
  boards?: boolean;
  moves?: FoeMoves;
  home?: FoeHome | null;
  speed?: number;
  muzzle?: number;
  prefer?: string;
  /** (Fighting 19) A town's ship, not an enemy (see FoeClaim.town). */
  town?: string;
  /** (Fighting 24) A ship sails over it (see FoeClaim.passes). */
  passes?: boolean;
  /** (Wonders 01, Sea 55) See FoeClaim.bulk, FoeClaim.round, FoeClaim.waits. */
  bulk?: number;
  round?: FoeClaim['round'];
  waits?: boolean;
  /** (Fighting 45) The guarded place it is a gun of (see FoeClaim.place). */
  place?: string;
}

/** A beaten foe lying still, flag down, to be taken alongside. */
export interface Prize {
  id: string;
  x: number;
  z: number;
  heading: number;
  /** (Sea 18) Its hull as drawn (columns), the foe's it was: what every craft keeps off. Left out: nobody is told one. */
  long?: number;
  beam?: number;
  /** (Fighting 27) It is a ship of hers, taken from her: this id. Taking it, its owner (`taken`) has given her back herself. */
  own?: number;
}

/** What else an owner may be told, or offer (all optional). */
export interface FoeHands {
  /** The duel moved one of its `hold` or `hunt` foes: where it lies now and its heading. */
  moved?(id: string, x: number, z: number, heading: number): void;
  /** A fight broken off long enough ago: its hits are forgotten. */
  whole?(id: string): void;
  /** One great blow of `hits` at once (a mortar's shell, the missile); left out: that many balls. */
  blow?(id: string, hits: number): void;
  /** Its beaten foes that strike rather than sink, lying still to be taken. */
  prizes?(): readonly Prize[];
  /** One of its prizes was taken by her. */
  taken?(id: string): void;
}

/** Her craft as the helm says it (the gun's `GunHer['craft']`). */
export interface FoeCraft {
  kind: string;
  ship: number | null;
}

/** (Fighting 19) An enemy: not a town's ship (`town`). Her fleet fires by itself, and foes' marks are drawn, only on these. */
export const enemy = (f: { town?: string }): boolean => f.town === undefined;

/** A foe's hull radius when its owner leaves it out (columns). */
export const FOE_HULL = 0.9;

/** Where she is (world columns, heading in degrees) and when she was told (seconds of play). */
export interface FoeHer {
  x: number;
  z: number;
  heading: number;
  at: number;
  /** Her craft, if the one who told knew it. */
  craft?: FoeCraft;
}

/** Seconds of play after which where she was told is old (she has left the helm). */
export const HER_STALE = 0.5;

/** One of her ships afloat, as a rules claims it for the foes to see. */
export interface ShipClaim {
  craft: FoeCraft;
  x: number;
  z: number;
  heading: number;
}

/** One of her ships a foe sees: its craft and its key (`first`, `cog-3`), where it lies, and whether it is the one the fight is against first: her hand on its helm, or (Fighting 32) with nobody at a helm, the one that leads her fleet on (`leadOf`). */
export interface SeenShip extends ShipClaim {
  key: string;
  helm: boolean;
}

/** Her craft's key (`first`, `dinghy`, `cog-3`): the duel keeps her hits by it, the fleet its ships. */
export const craftKey = (c: FoeCraft): string => (c.kind === 'first' || c.kind === 'dinghy' ? c.kind : `${c.kind}-${c.ship ?? 0}`);

interface Claimed {
  list: () => readonly FoeClaim[];
  struck: (id: string) => void;
  hands: FoeHands;
}

interface Registry {
  claims: Map<string, Claimed>;
  /** (Platform 14d) The owners' names in order, kept until a claim is made. */
  owners: string[] | null;
  her: FoeHer | null;
  /** (Fighting 32) Nobody at a helm and a fight on: the ship that leads her fleet now (`keepLead`). */
  lead?: () => FoeHer | null;
  /** (Fighting 32) What the water does to that ship now (`carryLead`), by who says so. */
  carry?: Map<string, { x: number; z: number; turn: number; at: number }>;
  gone: ((craft: FoeCraft) => boolean) | null;
  ships: Map<string, () => readonly ShipClaim[]>;
  veils: Map<string, () => readonly Veil[]>;
  /** (Fighting 46) Who says which foes hold their fire now (`holdFoes`). */
  holds?: (owner: string, f: FoeClaim) => boolean;
  /** (Sea 43) Who says which ships of hers no foe sees (`hideShips`). */
  hidden?: Map<string, (key: string) => boolean>;
  /** (Platform 25) Each owner's list as it last gave it: the same list given again is one whose foes may be kept. (Platform 33) And what was made of each claim, by its place. */
  lists: Map<string, { list: readonly FoeClaim[]; made: (Made | undefined)[] }>;
  /** (Sea 29) Foes whose sails chain shot tore: their share of pace, and until when. */
  slow?: Map<string, { share: number; until: number }>;
  /** (Fighting 31) Foes a bell dazed: until when. */
  daze?: Map<string, number>;
  /** (Home 41) Who is told as a foe takes its last hit. */
  fell?: ((foe: Foe, arm: Arm | null) => void)[];
  /** (Home 44) What strikes now, when it is no gun (`struckWith`). */
  arm?: Arm | null;
  /** (Sea 29) Foes fire shot set burning: until when, and when the fire's next hit comes. */
  burn?: Map<string, { until: number; next: number }>;
}

/** (Home 44) What a last hit came from, when from no gun of hers. */
export type Arm = 'mortar' | 'missile' | 'plane';

/** A circle of water no gun laid at a ship inside draws tighter than wide (columns). */
export interface Veil {
  x: number;
  z: number;
  r: number;
}

const registries = new WeakMap<object, Registry>();
const registryOf = (ctx: Ctx): Registry => {
  let r = registries.get(ctx);
  if (!r) registries.set(ctx, (r = { claims: new Map(), owners: null, her: null, gone: null, ships: new Map(), veils: new Map(), lists: new Map() }));
  return r;
};

const finite = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const MOVES: readonly FoeMoves[] = ['drift', 'hold', 'hunt'];

/** An armed claim's arms, moves, home and speed, made sound; null: not armed (or its gun lies). */
function armsOf(f: FoeClaim): Pick<Foe, 'armed' | 'boards' | 'moves' | 'home' | 'speed'> | null {
  const a = f.armed;
  if (!a || typeof a !== 'object') return null;
  const reach = finite(a.reach, NaN), lay = finite(a.lay, NaN), wait = finite(a.wait, NaN), reload = finite(a.reload, NaN);
  // (Platform 17b: no lists made to check them; every foe is made again for each listing, many times a frame.)
  if (!(reach > 0 && lay > 0 && wait > 0 && reload > 0)) return null;
  const volley = Math.floor(finite(a.volley, 1));
  // (World 13) Hits a ball does, kept only when it is more than one.
  const power = Math.min(6, Math.max(1, Math.floor(finite(a.power, 1))));
  const h = f.home;
  const home = h && typeof h === 'object' && Number.isFinite(h.x) && Number.isFinite(h.z) && finite(h.r, 0) > 0 ? { x: h.x, z: h.z, r: h.r } : null;
  return {
    armed: { reach, lay, wait, reload, ...(volley > 1 ? { volley: Math.min(12, volley) } : {}), ...(power > 1 ? { power } : {}), ...(a.drilled === true ? { drilled: true } : {}), ...(typeof a.turns === 'string' ? { turns: a.turns } : {}), ...(a.round === true ? { round: true } : {}) },
    boards: f.boards === true,
    moves: MOVES.includes(f.moves as FoeMoves) ? f.moves! : 'drift',
    home,
    speed: Math.max(0, finite(f.speed, 0)),
  };
}

/** The owners' names in order (by name). */
const ownersOf = (reg: Registry): string[] => (reg.owners ??= [...reg.claims.keys()].sort());

/** An owner's list now (one that throws or lies has none). */
function listOf(c: Claimed): readonly FoeClaim[] {
  let list: readonly FoeClaim[];
  try {
    list = c.list();
  } catch {
    list = [];
  }
  return Array.isArray(list) ? list : [];
}

const soundClaim = (f: FoeClaim): boolean => !!f && typeof f.id === 'string' && Number.isFinite(f.x) && Number.isFinite(f.z);
const told = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * One foe as its claim says (the fields in the order they always came). `veiled`, the veils now, and `seen`, her
 * ships a foe sees (asked once a listing, and only when a foe is armed and there are veils).
 */
function foeOf(owner: string, f: FoeClaim, veiled: readonly Veil[], seen: () => readonly SeenShip[]): Foe {
  const foe: Foe = {
    id: f.id,
    owner,
    x: f.x,
    z: f.z,
    r: Math.max(0.05, finite(f.r, FOE_HULL)),
    hits: Math.max(1, Math.floor(finite(f.hits, 1))),
    taken: Math.max(0, Math.floor(finite(f.taken, 0))),
    afloat: f.afloat !== false,
    heading: told(f.heading) ? f.heading : null,
  };
  if (told(f.long) && f.long > 0) foe.long = f.long;
  if (told(f.beam) && f.beam > 0) foe.beam = f.beam;
  if (told(f.muzzle)) foe.muzzle = f.muzzle;
  if (typeof f.prefer === 'string') foe.prefer = f.prefer;
  if (typeof f.town === 'string') foe.town = f.town;
  if (f.passes === true) foe.passes = true;
  if (told(f.bulk) && f.bulk > 0) foe.bulk = f.bulk;
  if (f.round) foe.round = f.round;
  if (f.waits === true) foe.waits = true;
  if (typeof f.place === 'string') foe.place = f.place;
  const arms = armsOf(f);
  if (arms) {
    foe.armed = arms.armed;
    foe.boards = arms.boards;
    foe.moves = arms.moves;
    foe.home = arms.home;
    foe.speed = arms.speed;
  }
  // An armed foe's gun laid at a ship in a veil never draws tight: its lay is endless while the nearest it sees is veiled.
  if (veiled.length > 0 && foe.armed) {
    let near: SeenShip | null = null, d = Infinity;
    for (const o of seen()) {
      const dd = Math.hypot(o.x - foe.x, o.z - foe.z);
      if (dd < d) [near, d] = [o, dd];
    }
    if (near && inVeils(veiled, near.x, near.z)) foe.armed = { ...foe.armed, lay: Infinity };
  }
  return foe;
}

/**
 * (Platform 25) The foe last made from a claim object, with every field of the claim it was made from. Owners that keep
 * their claims between listings (the wonder guns, a fleet's list) are listed many times a frame: their foes are made
 * once and given again while the claim says the same (a foe is read, never changed, by whoever lists it). A claim that
 * changed, or a foe whose lay a veil changes, is made again as before.
 */
interface Made {
  foe: Foe;
  owner: string;
  id: unknown; x: unknown; z: unknown; r: unknown; hits: unknown; taken: unknown; afloat: unknown; heading: unknown;
  long: unknown; beam: unknown; passes: unknown; bulk: unknown; round: unknown; waits: unknown; place: unknown; muzzle: unknown; prefer: unknown; boards: unknown; moves: unknown; speed: unknown;
  armed: unknown; reach: unknown; lay: unknown; wait: unknown; reload: unknown; volley: unknown; power: unknown; drilled: unknown; turns: unknown;
  home: unknown; hx: unknown; hz: unknown; hr: unknown;
}

/** What a claim says now, as `Made` keeps it (its arms' and home's fields read only when they are objects). */
function said(f: FoeClaim, foe: Foe, owner: string): Made {
  const a = f.armed && typeof f.armed === 'object' ? f.armed : null, h = f.home && typeof f.home === 'object' ? f.home : null;
  return {
    foe, owner,
    id: f.id, x: f.x, z: f.z, r: f.r, hits: f.hits, taken: f.taken, afloat: f.afloat, heading: f.heading,
    long: f.long, beam: f.beam, passes: f.passes, bulk: f.bulk, round: f.round, waits: f.waits, place: f.place, muzzle: f.muzzle, prefer: f.prefer, boards: f.boards, moves: f.moves, speed: f.speed,
    armed: f.armed, reach: a?.reach, lay: a?.lay, wait: a?.wait, reload: a?.reload, volley: a?.volley, power: a?.power, drilled: a?.drilled, turns: a?.turns,
    home: f.home, hx: h?.x, hz: h?.z, hr: h?.r,
  };
}

/** The claim says just what it said when `m` was made (no object made to ask). */
function same(m: Made, f: FoeClaim, owner: string): boolean {
  if (m.owner !== owner || m.id !== f.id || m.x !== f.x || m.z !== f.z || m.r !== f.r || m.hits !== f.hits || m.taken !== f.taken) return false;
  if (m.afloat !== f.afloat || m.heading !== f.heading || m.long !== f.long || m.beam !== f.beam || m.passes !== f.passes || m.bulk !== f.bulk || m.round !== f.round || m.waits !== f.waits || m.place !== f.place || m.muzzle !== f.muzzle) return false;
  if (m.prefer !== f.prefer || m.boards !== f.boards || m.moves !== f.moves || m.speed !== f.speed || m.armed !== f.armed || m.home !== f.home) return false;
  const a = f.armed && typeof f.armed === 'object' ? f.armed : null;
  if (a && (m.reach !== a.reach || m.lay !== a.lay || m.wait !== a.wait || m.reload !== a.reload || m.volley !== a.volley || m.power !== a.power || m.drilled !== a.drilled || m.turns !== a.turns)) return false;
  const h = f.home && typeof f.home === 'object' ? f.home : null;
  return !h || (m.hx === h.x && m.hz === h.z && m.hr === h.r);
}

/**
 * Whether an owner's list now is the very list it gave last time (an owner that makes its claims afresh at each
 * listing never has its foes kept, so nothing more is made for it).
 */
function sameList(reg: Registry, owner: string, list: readonly FoeClaim[]): (Made | undefined)[] | null {
  const had = reg.lists.get(owner);
  if (had && list.length > 0 && had.list === list) return had.made;
  reg.lists.set(owner, { list, made: [] });
  return null;
}

/**
 * foeOf, given again while its claim is the same (see `Made`); `made` null: made as before, nothing kept. `i`: the
 * claim's place in its list, where what was made of it is kept (a claim that moved up the list is made again there).
 */
function foeKept(owner: string, f: FoeClaim, veiled: readonly Veil[], seen: () => readonly SeenShip[], made: (Made | undefined)[] | null, i: number): Foe {
  if (!made) return foeOf(owner, f, veiled, seen);
  const m = made[i];
  // A veil may change an armed foe's lay from one listing to the next whatever its claim says: made each time.
  if (m && (veiled.length === 0 || !m.foe.armed) && same(m, f, owner)) return m.foe;
  const foe = foeOf(owner, f, veiled, seen);
  if (veiled.length === 0 || !foe.armed) made[i] = said(f, foe, owner);
  return foe;
}

/** Her ships a foe sees, worked out once a listing when first asked. */
const seenOnce = (ctx: Ctx): (() => readonly SeenShip[]) => {
  let seen: readonly SeenShip[] | null = null;
  return () => (seen ??= shipsSeen(ctx));
};

/**
 * Every foe claimed, in the owners' order (by name); a claim whose list throws or lies has none. (Platform 14d:
 * the owners' order kept between claims, her ships seen asked once a listing, and no object made but the foe.)
 * (Platform 43) `may`: a claim it says no to is left out before a foe is made of it (asked of the claim as it was given, so it says no only to what is wrong for sure).
 */
export function foesOf(ctx: Ctx, may?: (f: FoeClaim) => boolean): Foe[] {
  const out: Foe[] = [];
  const reg = registryOf(ctx);
  const veiled = reg.veils.size > 0 ? veilsOf(ctx) : [];
  const seen = seenOnce(ctx);
  for (const owner of ownersOf(reg)) {
    const list = listOf(reg.claims.get(owner)!);
    const made = sameList(reg, owner, list);
    for (let i = 0; i < list.length; i++) if (soundClaim(list[i]!) && (!may || may(list[i]!))) out.push(foeKept(owner, heldOr(reg, owner, list[i]!), veiled, seen, made, i));
  }
  return out;
}

/** (Platform 36) Whether all of an owner's foes are farther than this from every ship of hers (one with none, or whose list throws, is not). */
export function foesFarOff(ctx: Ctx, owner: string, r: number): boolean {
  const claim = registryOf(ctx).claims.get(owner), list = claim ? listOf(claim) : [], hers = shipsSeen(ctx);
  return list.length > 0 && hers.length > 0 && list.every((f) => hers.every((o) => Math.hypot(f.x - o.x, f.z - o.z) > r));
}

/** (Platform 33) The first of one owner's foes of this id (null: its first, whatever its id), as `foesOf` lists them; only that foe is made. */
export function foeBy(ctx: Ctx, owner: string, id: string | null): Foe | undefined {
  const reg = registryOf(ctx), claim = reg.claims.get(owner);
  if (!claim) return undefined;
  const list = listOf(claim), made = sameList(reg, owner, list);
  const i = list.findIndex((f) => soundClaim(f) && (id === null || f.id === id));
  return i < 0 ? undefined : foeKept(owner, heldOr(reg, owner, list[i]!), reg.veils.size > 0 ? veilsOf(ctx) : [], seenOnce(ctx), made, i);
}

/**
 * (Platform 14d) The foe of this id, as `foesOf(ctx).find((f) => f.id === id)` has it (the first of that id in the
 * owners' order): every owner is asked its list as there, but only that foe is made. (Platform 25) `afloat`: as
 * `foesOf(ctx).filter((f) => f.afloat).find((f) => f.id === id)` has it.
 */
export function foeById(ctx: Ctx, id: string, afloat = false): Foe | undefined {
  const reg = registryOf(ctx);
  let fo: string | null = null, ff: FoeClaim | null = null, made: (Made | undefined)[] | null = null, at = 0;
  for (const owner of ownersOf(reg)) {
    const list = listOf(reg.claims.get(owner)!);
    const kept = sameList(reg, owner, list);
    if (ff) continue;
    for (let i = 0; i < list.length; i++) {
      const f = list[i]!;
      if (soundClaim(f) && f.id === id && (!afloat || f.afloat !== false)) {
        [fo, ff, made, at] = [owner, f, kept, i];
        break;
      }
    }
  }
  if (!ff || fo === null) return undefined;
  return foeKept(fo, heldOr(reg, fo, ff), reg.veils.size > 0 ? veilsOf(ctx) : [], seenOnce(ctx), made, at);
}

/** (Platform 14d) The claims as their owners list them now, by owner in order: the tests' old foesOf reads them. */
export function foeClaimsOf(ctx: Ctx): { owner: string; list: () => readonly FoeClaim[] }[] {
  const reg = registryOf(ctx);
  return ownersOf(reg).map((owner) => ({ owner, list: reg.claims.get(owner)!.list }));
}

/** A prize's length and beam when both are told and sound. */
const sizeOf = (p: Prize): { long?: number; beam?: number } =>
  [p.long, p.beam].every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0) ? { long: p.long!, beam: p.beam! } : {};

/** The beaten foes lying to be taken, every owner's (a broken list has none). */
export function prizesOf(ctx: Ctx): (Prize & { owner: string })[] {
  const out: (Prize & { owner: string })[] = [];
  const claims = registryOf(ctx).claims;
  for (const owner of ownersOf(registryOf(ctx))) {
    let list: readonly Prize[];
    try {
      list = claims.get(owner)!.hands.prizes?.() ?? [];
    } catch {
      list = [];
    }
    for (const p of Array.isArray(list) ? list : [])
      if (p && typeof p.id === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z)) out.push({ id: p.id, owner, x: p.x, z: p.z, heading: finite(p.heading, 0), ...sizeOf(p), ...(typeof p.own === 'number' ? { own: p.own } : {}) });
  }
  return out;
}

/** Tells the owner its prize was taken. False: no such prize now. */
export function takePrize(ctx: Ctx, id: string): boolean {
  const p = prizesOf(ctx).find((x) => x.id === id);
  if (!p) return false;
  registryOf(ctx).claims.get(p.owner)!.hands.taken?.(id);
  return true;
}

/** Moves a foe (the duel's `hold` and `hunt`): its owner is told. False: no such foe, or its owner moves it itself. */
export function moveFoe(ctx: Ctx, id: string, x: number, z: number, heading: number): boolean {
  if (![x, z, heading].every(Number.isFinite)) return false;
  const foe = foeById(ctx, id);
  const moved = foe && registryOf(ctx).claims.get(foe.owner)!.hands.moved;
  if (!moved) return false;
  moved(id, x, z, heading);
  return true;
}

/** Its hits are forgotten (a fight broken off long ago): its owner is told. */
export function wholeFoe(ctx: Ctx, id: string): boolean {
  const foe = foeById(ctx, id);
  const whole = foe && registryOf(ctx).claims.get(foe.owner)!.hands.whole;
  if (!whole) return false;
  whole(id);
  return true;
}

/** Whoever keeps her hull (the duel) answers whether a craft is going down or gone. */
export function keepHull(ctx: Ctx, gone: (craft: FoeCraft) => boolean): void {
  registryOf(ctx).gone = gone;
}

/** Her craft is going down or gone: no gun, no way (false with nobody keeping her hull). */
export function goneOf(ctx: Ctx, craft: FoeCraft): boolean {
  const c = registryOf(ctx).gone;
  return c ? c(craft) === true : false;
}

/** One ball hit this foe: its owner is told. False: no such foe now. */
export function strikeFoe(ctx: Ctx, id: string): boolean {
  const foe = foeById(ctx, id);
  if (!foe) return false;
  const last = foe.taken < foe.hits && foe.taken + 1 >= foe.hits;
  registryOf(ctx).claims.get(foe.owner)!.struck(foe.id);
  if (last) fallen(ctx, foe);
  return true;
}

const fallen = (ctx: Ctx, foe: Foe): void => {
  const reg = registryOf(ctx);
  reg.fell?.forEach((f) => f(foe, reg.arm ?? null));
};
/** (Home 41) Told of every foe whose last hit was one of hers or her fleet's, and (Home 44) of what it came from (null: a gun). */
export function onFell(ctx: Ctx, f: (foe: Foe, arm: Arm | null) => void): void {
  (registryOf(ctx).fell ??= []).push(f);
}
/** (Home 44) Whatever `run` strikes is struck with this. */
export function struckWith<T>(ctx: Ctx, arm: Arm, run: () => T): T {
  const reg = registryOf(ctx), was = reg.arm;
  reg.arm = arm;
  try {
    return run();
  } finally {
    reg.arm = was;
  }
}

/** One great blow of `hits` at once, never past what it has left. False: no such foe now. */
export function blowFoe(ctx: Ctx, id: string, hits: number): boolean {
  const foe = foeById(ctx, id);
  if (!foe) return false;
  const n = Math.min(hits, foe.hits - foe.taken), hands = registryOf(ctx).claims.get(foe.owner)!.hands;
  if (hands.blow) {
    const last = n > 0 && foe.taken + n >= foe.hits;
    hands.blow(foe.id, n);
    if (last) fallen(ctx, foe);
  }
  else for (let i = 0; i < n; i++) if (!strikeFoe(ctx, id)) break;
  return true;
}

/**
 * (Sea 29) Chain shot tore a foe's sails: it sails at `share` of its pace until `until` (seconds of play). Whoever
 * moves it reads `paceOf` (the duel's steer; a navy's own pace). Not saved: torn sails are a moment of a fight.
 */
export function slowFoe(ctx: Ctx, id: string, share: number, until: number): void {
  if (!Number.isFinite(share) || !Number.isFinite(until)) return;
  const slow = (registryOf(ctx).slow ??= new Map());
  const was = slow.get(id);
  slow.set(id, { share: Math.max(0.1, Math.min(1, Math.min(share, was && was.until > ctx.s.played ? was.share : 1))), until: Math.max(until, was?.until ?? 0) });
}

/** (Fighting 31) The bell ship's toll dazed a foe until then (seconds of play): the duel lays its gun no tighter than wide of wide. Not saved. */
export function dazeFoe(ctx: Ctx, id: string, until: number): void {
  if (!Number.isFinite(until)) return;
  const daze = (registryOf(ctx).daze ??= new Map());
  daze.set(id, Math.max(until, daze.get(id) ?? 0));
}

/** (Fighting 31) A foe is dazed now (`dazeFoe`). */
export function dazedOf(ctx: Ctx, id: string): boolean {
  const daze = registryOf(ctx).daze, until = daze?.get(id);
  if (until === undefined) return false;
  if (until > ctx.s.played) return true;
  daze!.delete(id);
  return false;
}

/** (Sea 29) A foe's share of its pace now: below 1 while its sails are torn (`slowFoe`), else 1. */
export function paceOf(ctx: Ctx, id: string): number {
  const w = registryOf(ctx).slow?.get(id);
  if (!w) return 1;
  if (w.until <= ctx.s.played) {
    registryOf(ctx).slow!.delete(id);
    return 1;
  }
  return w.share;
}

/**
 * (Sea 29) Fire shot set a foe burning: one more hit every `every` seconds until `until` (seconds of play); a fresh
 * fire runs on from now. Burned by `burnFoes` (the gun's rules call it each tick). Not saved.
 */
export function burnFoe(ctx: Ctx, id: string, every: number, until: number): void {
  if (!(every > 0) || !Number.isFinite(until)) return;
  const burn = (registryOf(ctx).burn ??= new Map());
  const was = burn.get(id);
  burn.set(id, { until: Math.max(until, was?.until ?? 0), next: Math.min(was?.next ?? Infinity, ctx.s.played + every) });
}

/** (Sea 29) The fire's hits come (`every` seconds apart); a foe gone or burnt out is let be. True: something struck. */
export function burnFoes(ctx: Ctx, every: number): boolean {
  const burn = registryOf(ctx).burn;
  if (!burn?.size) return false;
  const t = ctx.s.played;
  let any = false;
  for (const [id, b] of burn) {
    const f = foeById(ctx, id, true);
    if (!f || b.until < t - 1e-9 || f.taken >= f.hits) {
      burn.delete(id);
      continue;
    }
    if (b.next > t) continue;
    b.next += every;
    any = strikeFoe(ctx, id) || any;
  }
  return any;
}

/** (Sea 29) The foes burning now: where, and seconds of fire left (the drawing's flames). */
export function burningOf(ctx: Ctx): { id: string; x: number; z: number; left: number }[] {
  const burn = registryOf(ctx).burn;
  if (!burn?.size) return [];
  const out: { id: string; x: number; z: number; left: number }[] = [];
  for (const [id, b] of burn) {
    const f = foeById(ctx, id, true);
    if (f && b.until > ctx.s.played) out.push({ id, x: f.x, z: f.z, left: b.until - ctx.s.played });
  }
  return out;
}

/** (Sea 29) The foes whose sails are torn now: where, and seconds left (the drawing's rags). */
export function tornOf(ctx: Ctx): { id: string; x: number; z: number; left: number }[] {
  const slow = registryOf(ctx).slow;
  if (!slow?.size) return [];
  const out: { id: string; x: number; z: number; left: number }[] = [];
  for (const [id, w] of slow) {
    const f = w.until > ctx.s.played ? foeById(ctx, id, true) : undefined;
    if (f) out.push({ id, x: f.x, z: f.z, left: w.until - ctx.s.played });
  }
  return out;
}

/** Tells the foes where she is now (the gun's act, at the helm). */
export function tellHer(ctx: Ctx, her: { x: number; z: number; heading: number; craft?: FoeCraft }): void {
  if (![her.x, her.z, her.heading].every(Number.isFinite)) return;
  const c = her.craft;
  registryOf(ctx).her = { x: her.x, z: her.z, heading: her.heading, at: ctx.s.played, ...(c && typeof c.kind === 'string' ? { craft: { kind: c.kind, ship: c.ship ?? null } } : {}) };
}

/** (Sea 37) Her helm is let go this moment: nobody is at one from now (not `HER_STALE` seconds on), till she is told again. */
export function letHerGo(ctx: Ctx): void {
  const h = registryOf(ctx).her;
  if (h) registryOf(ctx).her = { ...h, at: -Infinity };
}

/** Where she was last told to be, or null. */
export function herOf(ctx: Ctx): FoeHer | null {
  return registryOf(ctx).her;
}

/** Where she is at the helm now (told within HER_STALE seconds of play), or null: nobody at a helm. */
export function atHelmOf(ctx: Ctx): FoeHer | null {
  const h = registryOf(ctx).her;
  return h && ctx.s.played - h.at <= HER_STALE ? h : null;
}

/**
 * (Fighting 32) A fight goes on with nobody at a helm: whoever sails her fleet then (the fleet's rules) says which of her
 * ships leads it and where she is, or null: no fight, or a hand on a helm.
 */
export function keepLead(ctx: Ctx, lead: () => FoeHer | null): void {
  registryOf(ctx).lead = lead;
}

/** (Fighting 32) The ship a fight is against first: hers at the helm, else the one that leads her fleet on by itself; null: neither. */
export function leadOf(ctx: Ctx): FoeHer | null {
  return atHelmOf(ctx) ?? registryOf(ctx).lead?.() ?? null;
}

/** (Fighting 32) What a fight does to the ship that leads with nobody at her helm (a set in columns a second, her bow turned in degrees a second): her mate sails with it. */
export function carryLead(ctx: Ctx, name: string, by: { x: number; z: number; turn?: number }): void {
  (registryOf(ctx).carry ??= new Map()).set(name, { x: by.x, z: by.z, turn: by.turn ?? 0, at: ctx.s.played });
}

/** (Fighting 32) All of it together now (what was said a moment ago is old: `HER_STALE`). */
export function leadCarried(ctx: Ctx): { x: number; z: number; turn: number } {
  const out = { x: 0, z: 0, turn: 0 };
  for (const c of registryOf(ctx).carry?.values() ?? [])
    if (ctx.s.played - c.at <= HER_STALE) [out.x, out.z, out.turn] = [out.x + c.x, out.z + c.z, out.turn + c.turn];
  return out;
}

/** A rules (the fleet) claims her ships afloat that foes may see; asked whenever they are wanted. A second claim of one name replaces the first. */
export function claimShips(ctx: Ctx, name: string, list: () => readonly ShipClaim[]): void {
  registryOf(ctx).ships.set(name, list);
}

/**
 * Every ship of hers a foe sees now, wherever she is: her ship at the helm first (`helm`), then every claimed one,
 * by owner's name; one entry a craft (the helm's wins). A list that throws or lies gives none. (Sea 43) `all`: those
 * hidden from every foe too (`hideShips`: under water, on a tug's rope).
 */
export function shipsSeen(ctx: Ctx, all = false): SeenShip[] {
  const reg = registryOf(ctx);
  const hid = !all && reg.hidden?.size ? [...reg.hidden.values()] : null;
  const unseen = (key: string): boolean => hid !== null && hid.some((f) => f(key));
  const out: SeenShip[] = [];
  const keys = new Set<string>();
  const h = leadOf(ctx);
  if (h) {
    const craft = h.craft ?? { kind: 'first', ship: null };
    const key = craftKey(craft);
    keys.add(key);
    if (!unseen(key)) out.push({ craft, key, x: h.x, z: h.z, heading: h.heading, helm: true });
  }
  for (const name of [...reg.ships.keys()].sort()) {
    let list: readonly ShipClaim[];
    try {
      list = reg.ships.get(name)!();
    } catch {
      list = [];
    }
    for (const c of Array.isArray(list) ? list : []) {
      if (!c || !c.craft || typeof c.craft.kind !== 'string' || ![c.x, c.z].every(Number.isFinite)) continue;
      const craft = { kind: c.craft.kind, ship: typeof c.craft.ship === 'number' ? c.craft.ship : null };
      const key = craftKey(craft);
      if (keys.has(key)) continue;
      keys.add(key);
      if (unseen(key)) continue;
      out.push({ craft, key, x: c.x, z: c.z, heading: finite(c.heading, 0), helm: false });
    }
  }
  return out;
}

/** (Sea 43) A rules says which of her ships (by `craftKey`) no foe sees now; a second of one name replaces the first. */
export function hideShips(ctx: Ctx, name: string, hid: (key: string) => boolean): void {
  (registryOf(ctx).hidden ??= new Map()).set(name, hid);
}

/** (Fighting 46) A rules (the sieges) says which foes hold their fire and lie where they are now: listed as if they had no gun. */
export function holdFoes(ctx: Ctx, held: (owner: string, f: FoeClaim) => boolean): void {
  registryOf(ctx).holds = held;
}
const heldOr = (reg: Registry, owner: string, f: FoeClaim): FoeClaim => (reg.holds && f.armed && reg.holds(owner, f) ? { ...f, armed: undefined, moves: undefined, boards: undefined } : f);

/** A rules (the fog power) claims its veils, asked whenever wanted; a second claim of one name replaces the first. */
export function claimVeils(ctx: Ctx, name: string, list: () => readonly Veil[]): void {
  registryOf(ctx).veils.set(name, list);
}

/** Every veil now (a list that throws or lies gives none). */
export function veilsOf(ctx: Ctx): Veil[] {
  const reg = registryOf(ctx);
  const out: Veil[] = [];
  for (const name of [...reg.veils.keys()].sort()) {
    let list: readonly Veil[];
    try {
      list = reg.veils.get(name)!();
    } catch {
      list = [];
    }
    for (const v of Array.isArray(list) ? list : []) if (v && [v.x, v.z, v.r].every(Number.isFinite) && v.r > 0) out.push({ x: v.x, z: v.z, r: v.r });
  }
  return out;
}

const inVeils = (vs: readonly Veil[], x: number, z: number): boolean => vs.some((v) => Math.hypot(x - v.x, z - v.z) <= v.r);

/** A ship at (x, z) lies in a veil: no gun laid at it draws tighter than wide. */
export function veiledAt(ctx: Ctx, x: number, z: number): boolean {
  return registryOf(ctx).veils.size > 0 && inVeils(veilsOf(ctx), x, z);
}

/** Puts `claimFoes` on the context (installFighting). A second claim of one name replaces the first. */
export function installFoes(ctx: Ctx): void {
  const reg = registryOf(ctx);
  ctx.claimFoes = (name, list, struck, hands) => {
    reg.claims.set(name, { list, struck, hands: hands ?? {} });
    reg.owners = null;
  };
}

/** Fighting's part of the Empire for foes: every foe in the world now. */
export function foesApi(ctx: Ctx): { foes(): readonly Foe[] } {
  return { foes: () => foesOf(ctx) };
}
