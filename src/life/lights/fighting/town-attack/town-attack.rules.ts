// Attacks from the sea on her town (Fighting 30). Pure. Derek, 2026-12-22: "there should be more attacks on your hometown
// like the raids, but actually scary, that can affect your production + require mending". A landing (../../raid) burns a
// house on the shore; these break what earns:
//
//   shelling   Red Sails brigs lie off the harbour and fire on what earns, building after building, till they are sunk,
//              driven off or have fired all they carry. The answer: Cannons, towers, armed ships in harbour, her own guns.
//   night      black sloops out of a fog bank after dark, seen late, that throw fire. A Tower sees them sooner.
//   siege      now and then, on a great town: brigs in waves, and at the last the armada's great ship. It breaks off when
//              the great ship is sunk or badly hurt.
//
// Told in time: they heave to in sight, drums beating, and come in after `lead` seconds: longer while she is far off (the
// town holds till she can be home), and soon once she is there. Every ball that breaks something is decided here, by the
// town as it stands (./town.ts): which building, whether a wall took it, what the town's own guns hit. The drawing
// (./town-attack.show.ts) plays it and does the damage in the world. Her gun and her fleet fire on them as on any foe.
//
// (Fighting 34) They come for her gold: a ship that lies off long enough puts a boat ashore, and with the chest aboard it
// runs for the open sea, the rest turning away; sunk, all of it is hers again (./thieves.ts). A landing's longship that got
// off with gold runs the same way (kind `chase`), and her town's towers, castles and moored ships fire on a landing by the
// same rules as on these (`landing`).
//
// (Neighbours 10) A town she fired on comes with its own ships, under its own colours (`by`): a shelling like any other, begun by
// the raids' clock as its revenge falls due, and how it ended is told to the town's memory. And a town she helped sends a ship of
// its own once (`ally`): it lies by the harbour and fires on them till they are gone.
//
// Fair: at most a share of her buildings and never more than half of what she earns is broken; of her gold a share is taken,
// and can be won back; nothing built is erased. When one comes is the raids' own clock (src/empire/lights/fighting/rules.ts `raidTick`): one at a
// time, only while the game is played.
//
// Its bag (`state.content['town-attack']`): how many have come, the last siege, the next kind a scene asked for, and her gold
// on its way out to sea (`loot`: a save made in a chase goes on with it). An attack under way is not saved: a save made in one
// is closed by the raids' rules, and comes again.

import { PAY } from '@/empire/lights/sea/pay';
import { key, type CellKey } from '@/core/grid';
import { isGun } from '@/core/guns';
import { hyp } from '@/core/hyp';
import { rand } from '@/core/rand';
import { atHelmOf, craftKey, shipsSeen, type FoeClaim } from '@/empire/lights/fighting/foes';
import { claimSeaAttacks, theftOf } from '@/empire/lights/fighting/raids';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { inSight, mayGo, unseenSpot } from '@/empire/lights/shared/births';
import { aidGiven, aidOwed, revengeOver, revengeUndone } from '@/empire/lights/neighbours/memory';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { strikeOf } from '../blast/arc';
import type { Face } from '../blast/solid';
import { fleetIs } from './fleet-home';
import { helmsman, type Steered } from '../foes/helmsman';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { CHASE, fleeTo, landingFrom, robAfter, robberOf, ROB, safetyOf, wallsBetween, type GoldSafety, type ByTown, type Loot, type RobBoat } from './thieves';
import { fleetGuns, stationsOff, topOf, townSeen, wallOnWay, type GunKind, type Station, type Target, type TownSeen } from './town';

/** `chase`: only a ship running with her gold (a landing's, or one a save was made in). */
export type AttackKind = 'shelling' | 'night' | 'siege' | 'chase';
export type AttackerKind = 'brig' | 'sloop' | 'great' | 'longship';

/** Their ships: hull (columns), hits, pace, a shot every `reload` seconds, how often it hits what it is laid on, shots carried. */
export const SHIPS = {
  brig: { long: 4.8, beam: 1.5, hits: 7, pace: 1.8, turn: 40, reload: 6.5, hit: 0.44, shots: 11, balls: 1 },
  sloop: { long: 4, beam: 1.2, hits: 4, pace: 2.2, turn: 60, reload: 7, hit: 0.55, shots: 8, balls: 1 },
  great: { long: 8.6, beam: 2.8, hits: 26, pace: 1.1, turn: 24, reload: 5, hit: 0.5, shots: 22, balls: 2 },
  // (Fighting 34) A landing's longship, off with her gold: it fires nothing.
  longship: { long: 4.4, beam: 1.3, hits: 5, pace: 1.5, turn: 50, reload: 99, hit: 0, shots: 0, balls: 0 },
} as const satisfies Record<AttackerKind, object>;

export const ATTACK = {
  /** The buildings a town has before the first. */
  least: 6,
  /** (Fighting 40) The hits the brig that meets her new gun takes at the most. */
  lone: 5,
  /** Of the attacks due while she is home by day, this share is from the sea (the rest land). */
  share: 0.6,
  /** A siege: a town of this many buildings, after this many attacks from the sea, and this many between two. */
  siege: { town: 16, after: 3, between: 4 },
  /** Seconds they heave to in sight before they come in: she is home, or away; and once she is home, no longer than `home`. A tower's watch adds `watch`. */
  lead: { shelling: { home: 32, away: 120 }, night: { home: 12, away: 100 }, siege: { home: 50, away: 150 }, chase: { home: 0, away: 0 } },
  watch: 14,
  /** Columns their guns reach. */
  reach: 32.5,
  /** And how much further one held up by a hull in its way fires, over it. */
  over: 7.5,
  /** Under way it hits this much less often. */
  underWay: 0.4,
  /** Hits that break a building, and a wall. */
  breaks: 3,
  wall: 4,
  /** Most of her buildings one attack breaks: a share of them, never over `most`; and of what she earns a second. */
  broken: { share: 0.3, most: { shelling: 4, night: 4, siege: 8, chase: 0 }, rate: 0.5 },
  /** Hit by her own hand, or her fleet with her at its head, a ship leaves the town be this long (seconds). */
  turned: 7,
  /** (Fighting 34) Past `from` guns of her town's, each more makes their hulls this much heavier, `most` at most. */
  armoured: { from: 3, each: 0.05, most: 0.9 },
  /** (Fighting 40) A siege's grow so many times as much: a well-kept harbour turns it back, and still pays for it. */
  sieged: 1.8,
  /** Seconds between two hits of her moored ships that tell on one of them, while she is at no helm or gun by her town. */
  moored: 2.4,
  /** They break off once this share of them is sunk; a great ship once it has this share of its hits. */
  breakOff: 0.6,
  greatOff: 0.85,
  /** Seconds between a siege's waves at the most (sooner once a wave is beaten). */
  wave: 40,
  /** Seconds an attack can last at the very most. */
  most: 480,
  prize: PAY.attackers,
  /** (Neighbours 10) A friendly town's ship: its pace, reach, a shot every so many seconds, and how often it hits. */
  ally: { pace: 2.3, reach: 27, reload: 5, hit: 0.6 },
} as const;

/**
 * What the town fires back with by itself: reach, seconds a shot, how often a ball hits; (Fighting 40) the hits a ball is, the
 * balls a shot (one close after the other), and what it weighs with those who come: they muster against a town by the
 * weight of its guns (`hullAgainst`, `musterOf`), a plain Cannon's being 1. `shell`: a Mortar's, thrown up and over: not
 * nearer than `least`, hurting every ship within `radius` of where it lands (`hits` in the middle, `edge` at its rim).
 */
export interface GunSpec {
  reach: number;
  reload: number;
  hit: number;
  hits: number;
  balls: number;
  weight: number;
  shell?: { least: number; radius: number; edge: number };
}
/** Seconds between a Great gun's two balls; a shell's flight, and more for each column. */
export const PAIR = 0.45, SHELL_FLIGHT = { least: 1.5, by: 0.042 } as const;
export const GUNS: Record<GunKind, GunSpec> = {
  cannon: { reach: 26.25, reload: 3.4, hit: 0.56, hits: 1, balls: 1, weight: 1 },
  longgun: { reach: 32.5, reload: 4.8, hit: 0.54, hits: 2, balls: 1, weight: 1.2 },
  greatgun: { reach: 37, reload: 4.6, hit: 0.64, hits: 2, balls: 2, weight: 4 },
  mortar: { reach: 50, reload: 11, hit: 1, hits: 3, balls: 1, weight: 2, shell: { least: 12, radius: 5.5, edge: 2 } },
  greatmortar: { reach: 62, reload: 10, hit: 1, hits: 5, balls: 1, weight: 4.5, shell: { least: 12, radius: 7, edge: 3 } },
  tower: { reach: 25, reload: 4.2, hit: 0.44, hits: 1, balls: 1, weight: 1 },
  keep: { reach: 26.25, reload: 4, hit: 0.5, hits: 1, balls: 1, weight: 1 },
};
/** Hits a second it lands on a ship in its reach (a shell falls among them: a Mortar's by one ship and half of another). */
export const powerOfGun = (k: GunKind): number => (GUNS[k].hit * GUNS[k].hits * GUNS[k].balls * (GUNS[k].shell ? 1.3 : 1)) / GUNS[k].reload;
/** What her town's guns weigh together. */
export const weightOf = (guns: readonly { kind: GunKind }[]): number => guns.reduce((n, g) => n + GUNS[g.kind].weight, 0);

export type AttackerMode = 'waits' | 'comes' | 'fires' | 'leaves' | 'runs' | 'sunk';
export interface Attacker extends Steered<AttackerKind> {
  id: string;
  wave: number;
  mode: AttackerMode;
  hits: number;
  taken: number;
  shots: number;
  load: number;
  /** Seconds it still leaves the town be, and since it left or sank. */
  turned: number;
  t: number;
  way: number;
  /** Seconds it has been held up on its way in. */
  held: number;
  /** Seconds before another hit of her moored fleet's tells on it. */
  spared: number;
  /** Columns its guns reach. */
  reach: number;
  at: Station;
  /** (Fighting 37) Lightning took its mast. */
  split?: boolean;
  /** (Neighbours 10) The town whose ship it is, by its seed: drawn in its colours. */
  town?: number;
}

/** A ball in the air, of theirs or of the town's. */
export interface AttackBall {
  id: number;
  by: 'them' | GunKind;
  fire: boolean;
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  age: number;
  flight: number;
  /** What it was laid on: a ship, a building, a wall. */
  ship: string | null;
  cell: CellKey | null;
  hit: boolean;
  /** The gun of the town's that fired. */
  gun: CellKey | null;
  /** (Lighthouses 11) A lighthouse stands in its way: it bursts there. */
  stone?: Face;
  /** (Fighting 40) A Mortar's shell, up and over: it hurts every ship this near where it lands. (`age` below 0: not fired yet.) */
  radius?: number;
}
/** Where a ball came down: `breaks` a building or a wall (its cell). */
export interface AttackFall {
  /** Counted as they come down. */
  n: number;
  by: AttackBall['by'];
  x: number;
  y: number;
  z: number;
  on: 'ship' | 'building' | 'wall' | 'miss';
  /** (Lighthouses 11) It burst on a lighthouse's tower on its way, on this face of it. */
  stone?: Face;
  cell: CellKey | null;
  breaks: boolean;
  fire: boolean;
  /** (Fighting 40) A shell's: how wide it burst, and the ships in it. */
  radius?: number;
  foes?: string[];
}
export interface Broken {
  cell: CellKey;
  kind: string;
  rate: number;
}
export type AttackEnd = 'beaten' | 'over';
export interface Attack {
  id: number;
  kind: AttackKind;
  /** Seconds since it was seen; before they come in, seconds left. */
  t: number;
  lead: number;
  ships: Attacker[];
  waves: number;
  wave: number;
  broken: Broken[];
  sunk: number;
  /** Walls that took balls meant for a building. */
  spared: number;
  /** Hits the town's own guns landed. */
  town: number;
  /** They have opened fire. */
  fired: boolean;
  over: AttackEnd | null;
  /** (Fighting 34) The boat ashore for her gold; her gold running for the sea, or won back, or gone. */
  boat: RobBoat | null;
  loot: Loot | null;
  /** (Neighbours 10) The town that has come for revenge. */
  by?: ByTown;
  /** (Neighbours 10) A town's ship come to help her. */
  ally?: ByTown & { ship: Attacker };
  /** (Fighting 40) The harbour mission's: her moored ships leave the last shot to her town's guns. */
  lone?: true;
  /** (Fighting 42) Her fleet sailed off before they fired: they turn back. */
  back?: true;
  /** The raids' rules have been told of it: what is left is the chase. */
  closed: boolean;
  /** A scene's: the seconds a ship lies off before its boat (ROB.after), her people not in the way. */
  rob?: number | undefined;
}

/** (Fighting 34) A longship of a landing under way, as the guns see it. */
export interface LandingHull {
  id: string;
  x: number;
  z: number;
  heading: number;
  hits: number;
  taken: number;
}

export interface TownAttackBag {
  n: number;
  siege: number;
  next: AttackKind | null;
  /** (Fighting 40) The next from the sea is one light brig, for her new gun to meet. */
  lone?: true;
  /** Her gold on its way out to sea. */
  loot: Loot | null;
}
export interface TownAttack {
  readonly now: Readonly<Attack> | null;
  /** (Fighting 48) Those of the last still sailing off in her sight, or going down. */
  readonly offs: readonly Attacker[];
  readonly balls: readonly AttackBall[];
  readonly falls: readonly AttackFall[];
  /** The last one ended, and how many have (the interface says each once). */
  readonly last: Readonly<Attack> | null;
  readonly ended: number;
  /** (Fighting 42) Her fleet came home with a raid due in this many seconds (said once in a game); null: not on this page. */
  readonly rest: number | null;
  /** (Home 41) Her first raid's sails were seen: seconds till it may be here, and where from. Null: not (yet) in this sitting. */
  readonly sails: { left: number; x: number; z: number } | null;
  /** (Fighting 40) Ships her town's own guns have sunk since the page opened. */
  readonly got: number;
  /** The middle of her town, while one is on. */
  readonly town: { x: number; z: number } | null;
  /** Open water off her town, clear of them, where she comes in when she is called home; null: none on. */
  readonly haven: Station | null;
  /** The next is of this kind (a scene; `lone`: one light brig, the harbour's mission); saved till it comes. */
  next(kind: AttackKind, lone?: boolean): void;
  /** One now (scenes, tests), in `lead` seconds; `had`: as though so many had come before; `near`: this share of the way in from where they are first seen; `rob`: her gold is gone for this many seconds after they lie off, and her people let them. */
  come(kind: AttackKind, lead?: number, o?: { had?: number; near?: number; rob?: number; by?: string }): boolean;
  /** (Fighting 34) A ship off her town runs with `gold` already taken from her (scenes, tests). */
  flee(kind: AttackerKind, gold: number): boolean;
  /** A Cannon in her own hand: it fires for her, not by itself. */
  hand(gun: CellKey | null): void;
  /** Her ball from a town's Cannon came down on one of them. */
  struck(id: string): void;
  /**
   * (Fighting 34) The longships of a landing under way, told each frame (none: []): her towers and castles fire on them, and
   * her ships see them as foes; `hit` hears each hit. (Her Cannons are the landing's own battery: src/life/cannon/guns.ts.)
   */
  landing(hulls: readonly LandingHull[], hit: (id: string) => void): void;
  /** What a landing's men meet between the beach and the gold: seconds her Walls cost them; her people driving them off. */
  hinder(id: number, beach: { x: number; z: number }, gold: { x: number; z: number }): { folk: boolean; walled: number };
  /** A landing's longship is off the beach with her gold: from here it runs. */
  putOff(at: { x: number; z: number; heading: number; taken?: number; look?: number }): void;
  /** It went down on the beach: her gold is hers again. */
  sunkAshore(): void;
  /** (Fighting 37) Hits given in `fn` all tell, with her at no helm or gun: a bolt or a bomb of hers, not her moored ships' guns. */
  sure(fn: () => void): void;
  /** (Fighting 37) A bolt or a blast at (x, z), `r` columns about: their boat, or its men on their way, are in it. True: they were, and the boat is gone. */
  blown(x: number, z: number, r: number): boolean;
  /** (Fighting 37) Lightning took this one's mast: it makes half its way. */
  dismast(id: string): void;
  /** (Fighting 37) They come on at half their pace for this many seconds (0: no longer). */
  slowly(seconds: number): void;
  /** What they would take of her gold now. */
  stake(): number;
  /** How safe her gold is behind what stands now; null: no raid has come yet, or she has no town. */
  safety(): GoldSafety | null;
}

export const ATTACK_PREFIX = 'town-attack-';
export const OWNER = 'town-attack';
const DIMS = { brig: SHIPS.brig, sloop: SHIPS.sloop, great: SHIPS.great, longship: SHIPS.longship };
const ARMS = {
  brig: { reach: 13.75, lay: 2.2, wait: 8, reload: 9, volley: 2 },
  sloop: { reach: 12.5, lay: 2.4, wait: 8, reload: 9 },
  great: { reach: 16.25, lay: 2.4, wait: 8, reload: 8, volley: 5 },
  longship: { reach: 0, lay: 9, wait: 99, reload: 99 },
} as const;
const KINDS: readonly AttackKind[] = ['shelling', 'night', 'siege'];
export const LANDS = `${ATTACK_PREFIX}landing-`;
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Her gold at sea as a save has it; anything broken in it is no chase (`read` cannot pay it back: a sum that reads is kept). */
function readLoot(v: unknown): Loot | null {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Loot>;
  const gold = Math.floor(num(o.gold, 0));
  if (gold <= 0 || o.end) return null;
  const kind = o.kind !== undefined && o.kind in SHIPS ? o.kind : 'brig';
  const hits = Math.max(1, num(o.hits, SHIPS[kind].hits));
  return { gold, ship: null, kind, x: num(o.x, NaN), z: num(o.z, NaN), heading: num(o.heading, 0), hits, taken: Math.max(0, Math.min(hits - 1, num(o.taken, 0))), t: Math.max(0, num(o.t, 0)), end: null, since: 0, ...(typeof o.look === 'number' ? { look: o.look } : {}), ...(o.by && typeof o.by === 'object' && typeof o.by.town === 'string' && typeof o.by.name === 'string' ? { by: { town: o.by.town, name: o.by.name, seed: num(o.by.seed, 0) } } : {}) };
}

/** How many ships come, wave by wave, for a town of `n` buildings with `guns` of its own and a fleet of `fleet` guns; `had`: attacks before. */
export function musterOf(kind: AttackKind, o: { n: number; guns: number; fleet: number; had: number }): AttackerKind[][] {
  const grown = Math.min(3, Math.floor(o.n / 14) + (o.guns >= 4 ? 1 : 0) + (o.fleet >= 8 ? 1 : 0));
  const many = (k: AttackerKind, n: number): AttackerKind[] => Array.from({ length: n }, () => k);
  if (kind === 'night') return [many('sloop', Math.min(5, 2 + grown))];
  if (kind === 'shelling') return [many('brig', Math.min(4, (o.had === 0 ? 1 : 2) + Math.min(2, grown)))];
  return [many('brig', 2 + Math.min(1, grown)), many('brig', 2 + Math.min(2, grown)), ['great', ...many('brig', Math.min(2, 1 + Math.floor(grown / 2)))]];
}
/** Their hulls are heavier against a fleet (a galleon in harbour does not end it with one broadside), and (Fighting 34) against a town of many guns. */
export const hullAgainst = (kind: AttackerKind, fleet: number, guns = 0, siege = false): number => Math.round(SHIPS[kind].hits * (1 + Math.min(2, fleet / 14) + Math.min(ATTACK.armoured.most, Math.max(0, guns - ATTACK.armoured.from) * ATTACK.armoured.each) * (siege ? ATTACK.sieged : 1)));
/** (Fighting 40) The share of a robbery they get away with under her town's guns, by the hits those can land at once: a lone Cannon spares her a third of it, a Long gun half. */
export const underFire = (guns: readonly { kind: GunKind }[]): number => 2 / (2 + guns.reduce((n, g) => n + GUNS[g.kind].hits * GUNS[g.kind].balls, 0));

export default defineRules<TownAttackBag, TownAttack>({
  name: OWNER,
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<TownAttackBag>;
    return { n: Math.max(0, Math.floor(num(o.n, 0))), siege: num(o.siege, -99), next: KINDS.includes(o.next as AttackKind) ? (o.next as AttackKind) : null, ...(o.lone === true ? { lone: true } : {}), loot: readLoot(o.loot) };
  },
  install({ ctx, bag, seed }) {
    let a: Attack | null = null, last: Attack | null = null, ended = 0, got = 0, rest: number | null = null, sails: TownAttack['sails'] = null;
    let town: TownSeen | null = null, spots: Station[] = [], world = ctx.world;
    let hurt = new Map<CellKey, number>();
    let loads = new Map<string, number>();
    let balls: AttackBall[] = [], falls: AttackFall[] = [];
    let ballId = 0, fallN = 0, held: CellKey | null = null, herAt = false, softly = false, waveIn = 0, cap = { n: 0, rate: 0 };
    let haven: { at: number; id: number; is: Station | null } = { at: -1, id: NaN, is: null };
    // (Fighting 34) The ships that found no shore to rob from, or were driven back; where the thief makes for; a landing's hulls.
    let tried = new Set<string>(), goal: { x: number; z: number } | null = null, stuck = 0, waited = 0, resumeIn = 0;
    let hulls: LandingHull[] = [], hitOf: (id: string) => void = () => {}, ashore: TownSeen | null = null;
    const told = new Map<string, number>();
    // (Fighting 37) Her own bolt or bomb is what strikes now; until when they come on slowly (seconds of play).
    let sure = false, slowTill = -Infinity;
    const paceNow = (s: Attacker): number => (s.split ? 0.5 : 1) * (ctx.s.played < slowTill ? 0.5 : 1);
    const helm = helmsman<AttackerKind>(ctx, DIMS, 0.8);

    /** (Fighting 48) Those of an attack that is over still sailing off in her sight: hers to hit till they are out of it. */
    let offs: Attacker[] = [];
    const claims = new Map<string, FoeClaim>();
    const NONE: FoeClaim[] = [];
    const afloat = (s: Attacker): boolean => s.mode !== 'sunk';
    /** The same claims, moved in place, while the same ships are afloat. */
    const list = (): readonly FoeClaim[] => {
      const landing = !a && hulls.length ? hulls.map((h) => ({ id: h.id, x: h.x, z: h.z, heading: h.heading, r: SHIPS.longship.beam * 0.8, long: SHIPS.longship.long, beam: SHIPS.longship.beam, hits: h.hits, taken: h.taken, afloat: true, armed: null, moves: 'drift' as const })) : NONE;
      if (!a && !offs.length) return landing;
      // They fire on her only at a helm in their reach, and on no other ship of hers: those that lie in harbour fight for the
      // town, and none is ever lost there.
      const her = atHelmOf(ctx), hers = her ? craftKey(her.craft ?? { kind: 'first', ship: null }) : null;
      const here = new Set<string>();
      for (const s of a ? [...a.ships, ...offs] : offs) {
        if (!afloat(s) || s.id.endsWith('-ally')) continue;
        const was = claims.get(s.id);
        const armed = her && s.kind !== 'longship' && s.mode !== 'runs' && !offs.includes(s) && hyp(her.x - s.x, her.z - s.z) < ARMS[s.kind].reach ? ARMS[s.kind] : null;
        if (was) Object.assign(was, { x: s.x, z: s.z, heading: s.heading, taken: s.taken, armed, prefer: hers });
        else claims.set(s.id, { id: s.id, x: s.x, z: s.z, heading: s.heading, r: SHIPS[s.kind].beam * 0.8, long: SHIPS[s.kind].long, beam: SHIPS[s.kind].beam, hits: s.hits, taken: s.taken, afloat: true, armed, prefer: hers, moves: 'drift' });
        here.add(s.id);
      }
      for (const id of claims.keys()) if (!here.has(id)) claims.delete(id);
      return [...claims.values(), ...landing];
    };

    const sink = (s: Attacker): void => {
      if (!a) return;
      s.mode = 'sunk';
      s.t = 0;
      a.sunk++;
      claims.delete(s.id);
      leaveWreck(ctx, s.x, s.z, ATTACK.prize[s.kind], 'foe', s.kind === 'great' ? 'warship' : undefined);
      if (a.boat?.ship === s.id && a.boat.phase !== 'gone') a.boat = { ...a.boat, phase: 'gone', t: 0, empty: true };
      if (a.loot?.ship === s.id && !a.loot.end) won(s);
      ctx.emit('changed', null);
    };
    /** `hers`: by her hand or her fleet (with her there it turns on her: the town has a moment's peace). */
    const strike = (id: string, hers: boolean): void => {
      if (id.startsWith(LANDS)) {
        if (!hulls.some((h) => h.id === id)) return;
        const last = told.get(id) ?? -Infinity;
        if (hers && !sure && atHelmOf(ctx) === null && ctx.s.played - last < ATTACK.moored) return;
        if (hers) told.set(id, ctx.s.played);
        return hitOf(id);
      }
      const gone = offs.find((q) => q.id === id);
      if (gone && afloat(gone)) {
        if (++gone.taken < gone.hits) return;
        [gone.mode, gone.t] = ['sunk', 0];
        leaveWreck(ctx, gone.x, gone.z, ATTACK.prize[gone.kind], 'foe', gone.kind === 'great' ? 'warship' : undefined);
        return void ctx.emit('changed', null);
      }
      const s = a?.ships.find((q) => q.id === id);
      if (!a || !s || !afloat(s)) return;
      // (Her ships lying in harbour help the town's guns; they do not end it in one broadside. With her at a helm there they do their all.)
      if (hers && !herAt && !sure) {
        if (s.spared > 0 || (a.lone && s.taken >= s.hits - 1)) return;
        s.spared = ATTACK.moored;
      }
      s.taken++;
      if (!hers) a.town++;
      else if (herAt) s.turned = ATTACK.turned;
      if (s.taken >= s.hits) {
        if (!hers || held !== null) got++;
        sink(s);
      }
      else if (s.kind === 'great' && s.taken >= s.hits * ATTACK.greatOff && s.mode !== 'leaves' && s.mode !== 'runs') breakOff();
    };
    const breakOff = (): void => {
      if (!a) return;
      callBack();
      // (One whose boat is ashore waits for it: `rob`.)
      for (const s of a.ships) if (afloat(s) && s.mode !== 'leaves' && s.mode !== 'runs' && !out(s)) [s.mode, s.t] = ['leaves', 0];
      a.wave = a.waves;
    };
    /** Its boat is out. */
    const out = (s: Attacker): boolean => a?.boat?.ship === s.id && a.boat.phase !== 'gone';
    /** The boat ashore turns back as it is, with nothing in it. */
    const callBack = (): void => {
      const b = a?.boat;
      if (!b || b.empty || b.phase === 'gone' || b.phase === 'back') return;
      b.empty = true;
      if (b.phase === 'out') Object.assign(b, { phase: 'back', t: Math.max(0, b.lasts - b.t) });
      else b.t = Math.max(b.t, b.lasts - Math.min(b.t, b.run));
    };

    // ── (Fighting 34) Her gold ──
    function rob(dt: number): void {
      if (!a || !town || a.loot) return;
      const b = a.boat;
      if (b && b.phase !== 'gone') {
        const s = a.ships.find((q) => q.id === b.ship);
        if (!s || !afloat(s)) return;
        b.t += dt;
        if (b.t < b.lasts) return;
        if (b.phase === 'out') Object.assign(b, { phase: 'ashore', t: 0, lasts: b.folk ? b.run * 1.7 : b.run * 2 + ROB.fill + b.walled });
        else if (b.phase === 'ashore') Object.assign(b, { phase: 'back', t: 0, lasts: Math.hypot(b.from.x - b.shore.x, b.from.z - b.shore.z) / ROB.row, empty: b.empty || b.folk });
        else {
          Object.assign(b, { phase: 'gone', t: 0 });
          // (Driven back by her people, they do not try again; called back, that ship does not.)
          for (const q of b.folk ? a.ships : [s]) tried.add(q.id);
          if (!b.empty && carried(s)) return;
          // Nothing for it: it goes on as it was, or turns away with the rest.
          const up = a.ships.filter((q) => afloat(q) && q.mode !== 'leaves' && q !== s);
          if (s.shots <= 0 || (up.length === 0 && a.wave >= a.waves && a.sunk > 0)) [s.mode, s.t] = ['leaves', 0];
        }
        return;
      }
      if (ctx.s.gold < 1 || a.closed || b?.folk) return;
      const s = robberOf(a.kind, a.ships.filter((q) => !tried.has(q.id)), a.rob ?? robAfter(a.kind, weightOf(town.guns)));
      if (!s) return;
      const ships = shipsSeen(ctx);
      const at = landingFrom(s, town.targets, helm.wet, (x, z) => ships.some((o) => hyp(o.x - x, o.z - z) < 2));
      if (!at) {
        tried.add(s.id);
        return;
      }
      const run = hyp(at.gold.x - at.shore.x, at.gold.z - at.shore.z) / ROB.run;
      a.boat = {
        ship: s.id, phase: 'out', t: 0, lasts: hyp(at.shore.x - s.x, at.shore.z - s.z) / ROB.row, from: { x: s.x, z: s.z }, shore: at.shore, gold: { x: at.gold.x, z: at.gold.z, kind: at.gold.kind }, run,
        walled: wallsBetween(town.walls, at.shore, at.gold) * ROB.wall, empty: false, folk: a.rob === undefined && rand(seed, 'town-folk', a.id) < ROB.folk,
      };
      ctx.emit('changed', null);
    }
    /** The chest is aboard: her gold is gone from her now, and that ship runs. */
    function carried(s: Attacker): boolean {
      if (!a) return false;
      const gold = Math.floor(theftOf(ctx, { siege: a.kind === 'siege', first: ctx.s.raid.count === 0 }) * underFire(town?.guns ?? []));
      if (gold <= 0) return false;
      ctx.s.gold -= gold;
      s.reach = 0;
      runs(s, gold, 0);
      for (const q of a.ships) if (q !== s && afloat(q) && q.mode !== 'leaves') [q.mode, q.t] = ['leaves', 0];
      a.wave = a.waves;
      a.closed = true;
      if (ctx.s.raid.under?.id === a.id) ctx.closeRaid({ repelled: false, burnt: a.broken.length, stolen: false, took: gold });
      if (a.by) revengeOver(ctx, a.by.town, false);
      return true;
    }
    function runs(s: Attacker, gold: number, t: number, look?: number): void {
      if (!a) return;
      Object.assign(s, { mode: 'runs', t: 0, turned: 0 });
      [goal, stuck] = [null, 0];
      a.loot = { gold, ship: s.id, kind: s.kind, x: s.x, z: s.z, heading: s.heading, hits: s.hits, taken: s.taken, t, end: null, since: 0, ...(look !== undefined ? { look } : {}), ...(a.by ? { by: a.by } : {}) };
      bag.loot = a.loot;
      ctx.emit('changed', null);
    }
    /** Sunk: every coin is hers again. */
    function won(at: { x: number; z: number }): void {
      const l = a?.loot;
      if (!l || l.end) return;
      Object.assign(l, { end: 'won', since: 0, x: at.x, z: at.z });
      bag.loot = null;
      if (l.by) revengeUndone(ctx, l.by.town);
      ctx.payGold(l.gold, key(Math.floor(at.x), 1, Math.floor(at.z)), 'salvage');
      ctx.emit('changed', null);
    }
    function chase(dt: number): void {
      const l = a?.loot;
      if (!a || !l || !town) return;
      if (l.end) {
        l.since += dt;
        if (l.since >= CHASE.after) finish();
        return;
      }
      const s = a.ships.find((q) => q.id === l.ship);
      if (!s) {
        // A landing's, still coming off the beach; never told of: it is put on the open water off the town.
        waited += dt;
        if (waited > CHASE.putOff) afloatAt(null);
        return;
      }
      l.t += dt;
      const spec = SHIPS[s.kind], x = s.x, z = s.z;
      const open = (px: number, pz: number): boolean => helm.wet(px, pz) && helm.wet(px + 1.5, pz) && helm.wet(px - 1.5, pz) && helm.wet(px, pz + 1.5) && helm.wet(px, pz - 1.5);
      if (!goal || stuck > 3 || hyp(goal.x - s.x, goal.z - s.z) < 4) [goal, stuck] = [fleeTo(s, town.at, open), 0];
      if (goal) helm.sailTo(s.id, s, goal, CHASE.pace[s.kind] * (s.split ? 0.5 : 1), spec.turn, dt);
      const way = dt > 0 ? hyp(s.x - x, s.z - z) / dt : 0;
      s.way = way;
      stuck = way < 0.25 ? stuck + dt : 0;
      Object.assign(l, { x: s.x, z: s.z, heading: s.heading, taken: s.taken });
      if (l.t < CHASE.least || (l.t < CHASE.most && shipsSeen(ctx).some((o) => hyp(o.x - s.x, o.z - s.z) < CHASE.near))) return;
      Object.assign(l, { end: 'lost', since: 0 });
      bag.loot = null;
      [s.mode, s.t, s.at] = ['leaves', 0, { x: s.x, z: s.z, from: goal ?? { x: s.x, z: s.z } }];
      ctx.emit('changed', null);
    }
    /** A chase with nothing of an attack before it: a landing's longship, or the one a save was made in. */
    function onlyChase(l: Loot): boolean {
      const t = townSeen(ctx);
      if (a || !t || !helm.known()) return false;
      a = { id: ctx.s.raid.nextId * 1000 + 1, kind: 'chase', t: 0, lead: 0, ships: [], waves: 0, wave: 0, broken: [], sunk: 0, spared: 0, town: 0, fired: false, over: null, boat: null, loot: l, closed: true, ...(l.by ? { by: l.by } : {}) };
      bag.loot = l;
      [town, spots, world, waited] = [t, stationsOff(ctx, t, 1, ATTACK.reach), ctx.world, 0];
      [hurt, loads, balls, tried, cap] = [new Map(), new Map(), [], new Set(), { n: 0, rate: 0 }];
      claims.clear();
      return true;
    }
    /** The ship that has it, on the water at `p` or as near as its hull fits; none: off the town. No water at all: her gold is given back. */
    function afloatAt(p: { x: number; z: number; heading: number; taken?: number; look?: number } | null): void {
      const l = a?.loot;
      if (!a || !l || l.ship || l.end) return;
      const kind = l.kind, off = spots[0];
      const fit = p && [0, 2, 4, 6, 9, 12].flatMap((d) => Array.from({ length: d ? 12 : 1 }, (_, i) => ({ x: p.x + Math.sin((i / 6) * Math.PI) * d, z: p.z + Math.cos((i / 6) * Math.PI) * d }))).find((q) => helm.fits(kind, q.x, q.z, p.heading));
      const at = fit ? { ...fit, heading: p!.heading } : off ? { x: off.x, z: off.z, heading: headingOf(off.from.x - off.x, off.from.z - off.z) } : null;
      if (!at) return won(town?.at ?? { x: 0, z: 0 });
      const s: Attacker = { id: `${ATTACK_PREFIX}${a.id}-0-0`, kind, wave: 0, ...at, mode: 'runs', hits: l.hits, taken: Math.min(l.hits - 1, p?.taken ?? l.taken), shots: 0, load: 0, turned: 0, t: 0, way: 0, held: 0, spared: 0, reach: 0, at: { x: at.x, z: at.z, from: { x: at.x, z: at.z } }, ...(a.by ? { town: a.by.seed } : {}) };
      a.ships.push(s);
      runs(s, l.gold, l.t, p?.look ?? l.look);
    }

    const strongOf = (t: TownSeen): { n: number; guns: number; fleet: number; had: number } => ({ n: t.targets.length, guns: weightOf(t.guns), fleet: fleetGuns(ctx), had: bag.n });

    const byTown = (id: string | null | undefined): ByTown | null => {
      const q = id ? ctx.townList.find((c) => c.id === id) : undefined;
      return q ? { town: q.id, name: q.name, seed: q.seed } : null;
    };
    /** (Neighbours 10) A town that owes her a ship sends it: from the open sea to a place none of them has. */
    function sendAlly(): void {
      const who = byTown(aidOwed(ctx)), at = who && a ? [...spots].reverse().find((q) => !a!.ships.some((s) => s.at === q)) : undefined;
      if (!a || !who || !at || a.by?.town === who.town) return;
      farOut(at, 'brig');
      a.ally = { ...who, ship: { id: `${ATTACK_PREFIX}${a.id}-ally`, kind: 'brig', wave: 0, x: at.from.x, z: at.from.z, heading: headingOf(at.x - at.from.x, at.z - at.from.z), mode: 'comes', hits: 99, taken: 0, shots: 99, load: 2, turned: 0, t: 0, way: 0, held: 0, spared: 0, reach: ATTACK.ally.reach, at, town: who.seed } };
    }
    function allied(dt: number): void {
      const s = a?.ally?.ship;
      if (!a || !town || !s) return;
      const x = s.x, z = s.z, foes = a.ships.filter((q) => afloat(q) && q.mode !== 'leaves');
      s.t += dt;
      if (s.mode === 'comes') {
        if (helm.sailTo(s.id, s, s.at, ATTACK.ally.pace, 50, dt) < 0.8 || s.t > laneMost(s)) [s.mode, s.t] = ['fires', 0];
      }
      s.way = dt > 0 ? hyp(s.x - x, s.z - z) / dt : 0;
      s.load = Math.max(0, s.load - dt);
      const prey = s.load <= 0 ? nearest(s, foes.filter((q) => q.mode !== 'waits'), s.reach) : null;
      if (!prey) return;
      s.load = ATTACK.ally.reload;
      const n = ballId + 1, r = (k: string): number => rand(seed, 'town-ally', a!.id, n, k), hit = r('hit') < ATTACK.ally.hit, off = hit ? 0 : 1.4 + r('off') * 1.8, way = r('way') * Math.PI * 2;
      shoot({ by: 'tower', fire: false, from: { x: s.x, y: 0.8, z: s.z }, to: { x: prey.x + Math.cos(way) * off, y: hit ? 0.7 : 0.1, z: prey.z + Math.sin(way) * off }, ship: prey.id, cell: null, hit, gun: null });
    }

    function launch(id: number, kind: AttackKind, soft: boolean, lead?: number, by: ByTown | null = null, small = false): boolean {
      const t = townSeen(ctx);
      if (!t || !helm.known()) return false;
      // (Fighting 40) The one her new gun is to meet: a brig alone, and a light one.
      const lone = bag.lone === true && kind === 'shelling' && !by, waves: AttackerKind[][] = small || lone ? [[kind === 'night' ? 'sloop' : 'brig']] : musterOf(kind, strongOf(t));
      const all = Math.max(...waves.map((w) => w.length));
      const at = stationsOff(ctx, t, all + 2, ATTACK.reach);
      if (at.length === 0) return false;
      const l = ATTACK.lead[kind];
      const watch = t.guns.some((g) => g.kind === 'tower') ? ATTACK.watch : 0;
      a = { id, kind, t: 0, lead: lead ?? (soft ? l.away : l.home) + watch, ships: [], waves: waves.length, wave: 0, broken: [], sunk: 0, spared: 0, town: 0, fired: false, over: null, boat: null, loot: null, closed: false, ...(by ? { by } : {}), ...(lone ? { lone } : {}) };
      [town, spots, world, softly] = [t, at, ctx.world, soft];
      tried = new Set();
      hurt = new Map();
      loads = new Map();
      balls = [];
      falls = [];
      claims.clear();
      const rate = t.targets.reduce((n, q) => n + q.rate, 0);
      cap = { n: Math.max(1, Math.min(ATTACK.broken.most[kind], Math.round(t.targets.length * ATTACK.broken.share))), rate: rate * ATTACK.broken.rate };
      const was = new Map(spots.map((q) => [q, hyp(q.from.x - q.x, q.from.z - q.z)]));
      muster(waves[0]!);
      // (Fighting 48: from further out they set off that much sooner, never before she has been told.)
      const later = Math.max(0, ...a.ships.map((s) => (hyp(s.at.from.x - s.at.x, s.at.from.z - s.at.z) - (was.get(s.at) ?? 0)) / SHIPS[s.kind].pace));
      if (later > 0) a.lead = Math.max(Math.min(a.lead, FAR.told), a.lead - later);
      // (Fighting 42) `small`: she has no ship to fight them, and her town's guns can meet it.
      if (small || lone) for (const s of a.ships) s.hits = Math.min(s.hits, ATTACK.lone);
      if (lone) delete bag.lone;
      sendAlly();
      bag.n++;
      if (kind === 'siege') bag.siege = bag.n;
      bag.next = null;
      ctx.emit('changed', null);
      return true;
    }
    /**
     * (Fighting 48) A station's way in begins out of her sight (the one rule: src/empire/lights/shared/births.ts): further out the
     * way it lies, else the nearest such water round there. (Never dropped for it: with the whole sea in her picture, as far out as may be.)
     */
    function farOut(at: Station, kind: AttackerKind): void {
      const f = at.from, d = hyp(f.x - at.x, f.z - at.z) || 1, ux = (f.x - at.x) / d, uz = (f.z - at.z) / d, h = headingOf(-ux, -uz);
      const free = (x: number, z: number): boolean => helm.fits(kind, x, z, h) && !a!.ships.some((o) => afloat(o) && hyp(o.x - x, o.z - z) < SHIPS[o.kind].long / 2 + SHIPS[kind].long / 2 + 1.5);
      if (!inSight(ctx, f.x, f.z, FAR.tall)) return;
      let last = f;
      for (let k = FAR.step; k <= FAR.most; k += FAR.step) {
        const x = f.x + ux * k, z = f.z + uz * k;
        if (!free(x, z)) continue;
        last = { x, z };
        if (inSight(ctx, x, z, FAR.tall)) continue;
        at.from = last;
        return;
      }
      at.from = unseenSpot(ctx, { x: f.x, z: f.z, near: 8, far: FAR.most, way: Math.atan2(uz, ux), tall: FAR.tall, ok: free }) ?? last;
    }
    /** A wave comes up out of the open sea, each to a station of its own. */
    function muster(wave: readonly AttackerKind[]): void {
      if (!a) return;
      const fleet = fleetGuns(ctx);
      // (A place is free once the ship that lay there has turned away. The great ship waits for one: a siege is not over without it.)
      const held = (q: Station): boolean => a!.ships.some((o) => afloat(o) && o.mode !== 'leaves' && o.at === q);
      if (wave[0] === 'great' && spots.every(held)) {
        waveIn = 2;
        return;
      }
      wave.forEach((kind, i) => {
        // (No room for so many off this shore: fewer come.)
        const free = spots.filter((q) => !held(q));
        const at = free[0];
        if (!at) return;
        farOut(at, kind);
        a!.ships.push({ id: `${ATTACK_PREFIX}${a!.id}-${a!.wave}-${i}`, kind, wave: a!.wave, x: at.from.x, z: at.from.z, heading: headingOf(at.x - at.from.x, at.z - at.from.z), mode: a!.lead > a!.t ? 'waits' : 'comes', hits: hullAgainst(kind, fleet, weightOf(town?.guns ?? []), a!.kind === 'siege'), taken: 0, shots: SHIPS[kind].shots, load: 1.5 + rand(seed, 'town-attack-load', a!.id, a!.wave, i) * 3, turned: 0, t: 0, way: 0, held: 0, spared: 0, reach: ATTACK.reach, at, ...(a!.by ? { town: a!.by.seed } : {}) });
      });
      a.wave++;
      waveIn = ATTACK.wave;
    }

    /** Open water off her harbour, room for a ship and clear of every one of them: a station none has, else the nearest such to the first's. */
    function havenNow(): Station | null {
      const l = a!.loot;
      if (l && !l.ship) return null;
      if (l && !l.end && town) {
        // (Fighting 34) Behind the ship that has her gold, on her town's side: near enough to run it down.
        const dx = town.at.x - l.x, dz = town.at.z - l.z, d = hyp(dx, dz) || 1, k = Math.min(CHASE.haven, d * 0.7);
        const p = helm.openNear(l.x + (dx / d) * k, l.z + (dz / d) * k, 3);
        if (p && hyp(p.x - l.x, p.z - l.z) > 9) return { ...p, from: { x: 2 * p.x - l.x, z: 2 * p.z - l.z } };
      }
      const clear = (x: number, z: number): boolean => a!.ships.every((s) => !afloat(s) || hyp(s.x - x, s.z - z) > 8);
      const spare = spots.find((q) => clear(q.x, q.z) && !a!.ships.some((s) => afloat(s) && s.at === q));
      const first = spots[0];
      if (spare || !first) return spare ?? null;
      for (let r = 6; r <= 40; r += 3)
        for (let i = 0; i < 16; i++) {
          const x = first.x + Math.sin((i / 8) * Math.PI) * r, z = first.z + Math.cos((i / 8) * Math.PI) * r;
          if (clear(x, z) && helm.fits('brig', x, z, 0) && helm.fits('brig', x, z, 90)) return { x, z, from: first.from };
        }
      return null;
    }

    const brokenRate = (): number => a!.broken.reduce((n, b) => n + b.rate, 0);
    /** What a ship lying at `s` fires on next: the nearest that earns, then the nearest; never past the caps. */
    function aimOf(s: Attacker): Target | null {
      if (!a || !town || a.broken.length >= cap.n) return null;
      let best: Target | null = null, score = Infinity;
      const lost = brokenRate();
      for (const t of town.targets) {
        const d = hyp(t.x - s.x, t.z - s.z);
        if (d > s.reach || a.broken.some((b) => b.cell === t.cell) || (t.rate > 0 && lost + t.rate > cap.rate)) continue;
        // (One already hit is finished off first.)
        const v = d - (t.rate > 0 ? 11 : 0) - (hurt.has(t.cell) ? 6 : 0);
        if (v < score) [best, score] = [t, v];
      }
      return best;
    }
    const shoot = (b: Omit<AttackBall, 'id' | 'age' | 'flight'>, wait = 0): void => {
      const d = hyp(b.to.x - b.from.x, b.to.z - b.from.z);
      if (b.radius !== undefined) return void balls.push({ ...b, id: ++ballId, age: -wait, flight: SHELL_FLIGHT.least + d * SHELL_FLIGHT.by });
      const flight = 0.7 + d / 16;
      // (Lighthouses 11) No ball passes a lighthouse. (Her walls stop theirs by `wallOnWay`.)
      const on = strikeOf(null, b);
      if (on?.face) balls.push({ ...b, to: { x: on.x, y: on.y, z: on.z }, hit: false, stone: on.face, id: ++ballId, age: -wait, flight: flight * on.u });
      else balls.push({ ...b, id: ++ballId, age: -wait, flight });
    };

    const fires = (s: Attacker): void => {
      s.load = SHIPS[s.kind].reload;
      s.shots--;
      a!.fired = true;
      fireOn(s);
    };
    function fireOn(s: Attacker): void {
      if (!town) return;
      const spec = SHIPS[s.kind];
      for (let i = 0; i < spec.balls; i++) {
        const r = (k: string): number => rand(seed, 'town-attack-shot', a!.id, s.id, s.shots, i, k);
        const from = { x: s.x, y: 0.8, z: s.z };
        const t = aimOf(s);
        if (!t) {
          // Nothing more it may break: its balls fall in the harbour.
          const g = town.at, d = hyp(g.x - s.x, g.z - s.z) || 1, k = Math.min(0.6, 5 / d);
          shoot({ by: 'them', fire: a!.kind === 'night', from, to: { x: s.x + (g.x - s.x) * k + (r('x') - 0.5) * 4, y: 0.3, z: s.z + (g.z - s.z) * k + (r('z') - 0.5) * 4 }, ship: null, cell: null, hit: false, gun: null });
          continue;
        }
        const wall = wallOnWay(town.walls, s, t);
        const hit = r('hit') < spec.hit * (s.mode === 'comes' ? ATTACK.underWay : 1);
        const w = wall === null ? null : topOf(wall);
        const to = hit ? (w ?? { x: t.x, y: t.y, z: t.z }) : { x: t.x + (r('x') - 0.5) * 5, y: 0.6, z: t.z + (r('z') - 0.5) * 5 };
        shoot({ by: 'them', fire: a!.kind === 'night', from, to, ship: null, cell: hit ? (wall ?? t.cell) : null, hit, gun: null });
      }
    }
    /** `t`'s guns on whichever of `prey` each has in reach; `id`: the attack's, for the dice. (A landing's Cannons are not ours.) */
    function townFires(t: TownSeen, id: number, prey: readonly Prey[], dt: number): void {
      for (const g of t.guns) {
        const spec = GUNS[g.kind];
        if (!a && isGun(g.kind) && !spec.shell) continue;
        const left = (loads.get(g.key) ?? 0.6 + rand(seed, 'town-gun', g.key) * spec.reload) - dt;
        loads.set(g.key, Math.max(0, left));
        if (left > 0 || g.cell === held) continue;
        if (spec.shell) {
          const at = shellOn(g, prey, spec);
          if (!at) continue;
          loads.set(g.key, spec.reload);
          shoot({ by: g.kind, fire: false, from: { x: g.x, y: g.y + 0.35, z: g.z }, to: { ...at, y: 0.1 }, ship: null, cell: null, hit: false, gun: g.cell, radius: spec.shell.radius });
          continue;
        }
        const s = nearest(g, prey, spec.reach);
        if (!s) continue;
        loads.set(g.key, spec.reload);
        for (let i = 0; i < spec.balls; i++) {
          const n = ballId + 1, r = (k: string): number => rand(seed, 'town-gun-shot', id, g.key, n, k);
          const hit = r('hit') < spec.hit;
          const off = hit ? 0 : 1.4 + r('off') * 1.8, way = r('way') * Math.PI * 2;
          shoot({ by: g.kind, fire: false, from: { x: g.x, y: g.y + 0.35, z: g.z }, to: { x: s.x + Math.cos(way) * off, y: hit ? 0.7 : 0.1, z: s.z + Math.sin(way) * off }, ship: s.id, cell: null, hit, gun: g.cell }, i * PAIR);
        }
      }
    }
    /**
     * (Fighting 40) Where a Mortar lays its shell: the spot in its reach, and not under it, with the most of them in the
     * burst (one ship, or between two), as far ahead of them as they will have sailed when it comes down.
     */
    function shellOn(g: { x: number; z: number }, prey: readonly Prey[], spec: GunSpec): { x: number; z: number } | null {
      const { least, radius } = spec.shell!;
      const soon = prey.map((s) => {
        const d = hyp(s.x - g.x, s.z - g.z), t = SHELL_FLIGHT.least + d * SHELL_FLIGHT.by, [ux, uz] = directionOf(s.heading ?? 0), k = (s.way ?? 0) * t;
        return { x: s.x + ux * k, z: s.z + uz * k };
      });
      let best: { x: number; z: number } | null = null, score = 0;
      const ask = (x: number, z: number): void => {
        const d = hyp(x - g.x, z - g.z);
        if (d > spec.reach || d < least) return;
        const v = soon.filter((s) => hyp(s.x - x, s.z - z) <= radius * 0.9).length + (1 - d / 1000);
        if (v > score) [best, score] = [{ x, z }, v];
      };
      soon.forEach((s, i) => {
        ask(s.x, s.z);
        for (const q of soon.slice(i + 1)) ask((s.x + q.x) / 2, (s.z + q.z) / 2);
      });
      return score >= 1 ? best : null;
    }
    function nearest<T extends { x: number; z: number }>(g: { x: number; z: number }, prey: readonly T[], reach: number): T | null {
      let best: T | null = null, bd = reach;
      for (const s of prey) {
        const d = hyp(s.x - g.x, s.z - g.z);
        if (d <= bd) [best, bd] = [s, d];
      }
      return best;
    }

    /** (Fighting 40) A shell is down: every ship by it is hurt, the nearer the more. */
    function burst(b: AttackBall): void {
      const spec = GUNS[b.by as GunKind], r = b.radius!, among = (a ? a.ships.filter((s) => afloat(s) && s.mode !== 'waits') : hulls) as readonly Prey[];
      const foes = among.map((s) => ({ id: s.id, d: hyp(s.x - b.to.x, s.z - b.to.z) })).filter((s) => s.d <= r);
      for (const s of foes) for (let i = s.d <= r * 0.5 ? spec.hits : spec.shell!.edge; i > 0; i--) strike(s.id, false);
      falls.push({ n: ++fallN, by: b.by, ...b.to, on: foes.length ? 'ship' : 'miss', cell: null, breaks: false, fire: false, radius: r, foes: foes.map((s) => s.id) });
    }
    function land(b: AttackBall): void {
      if (b.radius !== undefined) return burst(b);
      const f: AttackFall = { n: ++fallN, by: b.by, ...b.to, on: 'miss', cell: b.cell, breaks: false, fire: b.fire, ...(b.stone ? { stone: b.stone } : {}) };
      if (b.by !== 'them' && b.ship?.startsWith(LANDS)) {
        const h = hulls.find((q) => q.id === b.ship);
        if (b.hit && h) {
          Object.assign(f, { on: 'ship', x: h.x, z: h.z });
          for (let i = 0; i < hitsOf(b.by); i++) strike(h.id, false);
        }
      } else if (!a || !town) return;
      else if (b.by !== 'them') {
        const s = a.ships.find((q) => q.id === b.ship);
        if (b.hit && s && afloat(s)) {
          Object.assign(f, { on: 'ship', x: s.x, z: s.z });
          for (let i = 0; i < hitsOf(b.by); i++) strike(s.id, false);
        }
      } else if (b.hit && b.cell !== null) {
        const n = (hurt.get(b.cell) ?? 0) + 1;
        hurt.set(b.cell, n);
        const t = town.targets.find((q) => q.cell === b.cell);
        if (!t) {
          a.spared++;
          Object.assign(f, { on: 'wall', breaks: n >= ATTACK.wall });
          if (f.breaks) for (const [col, c] of town.walls) if (c === b.cell) town.walls.delete(col);
        } else {
          f.on = 'building';
          // (Two balls in the air at the last that may break: the caps are asked again as each comes down.)
          const may = !a.closed && a.broken.length < cap.n && (t.rate <= 0 || brokenRate() + t.rate <= cap.rate);
          if (n >= ATTACK.breaks && may && !a.broken.some((q) => q.cell === t.cell)) {
            f.breaks = true;
            a.broken.push({ cell: t.cell, kind: t.kind, rate: t.rate });
            ctx.emit('changed', null);
          }
        }
      }
      falls.push(f);
      if (falls.length > 48) falls = falls.slice(-32);
    }

    /** (Fighting 42) Her fleet is off before they have fired: they turn back, unless she is on her way to meet them or has hit one. */
    function turnBack(): void {
      if (!a || a.back || a.fired || a.loot || a.boat || a.ships.some((s) => s.taken > 0) || fleetIs(ctx) !== 'away') return;
      const her = atHelmOf(ctx);
      if (her && a.ships.some((s) => hyp(s.x - her.x, s.z - her.z) < 40)) return;
      a.back = true;
      breakOff();
    }
    function step(dt: number): void {
      if (!a || !town) return;
      turnBack();
      a.t += dt;
      const her = atHelmOf(ctx);
      const thief = a.loot && !a.loot.end ? a.loot : null;
      herAt = held !== null || (!!her && (hyp(her.x - town.at.x, her.z - town.at.z) < 40 || (!!thief && hyp(her.x - thief.x, her.z - thief.z) < 40)));
      const home = her ? hyp(her.x - town.at.x, her.z - town.at.z) < 40 : !softly;
      // Seen home in time: they come in soon.
      if (home && a.lead - a.t > ATTACK.lead[a.kind].home + ATTACK.watch) a.lead = a.t + ATTACK.lead[a.kind].home;
      for (const s of a.ships) {
        s.turned = Math.max(0, s.turned - dt);
        s.spared = Math.max(0, s.spared - dt);
        s.t += dt;
        if (s.mode === 'runs') continue;
        const spec = SHIPS[s.kind], x = s.x, z = s.z;
        // Her guns found them where they lie: they do not wait to be sunk.
        if (s.mode === 'waits' && (a.t >= a.lead || s.taken > 0)) {
          a.lead = Math.min(a.lead, a.t);
          [s.mode, s.t] = ['comes', 0];
        } else if (s.mode === 'comes') {
          const d = helm.sailTo(s.id, s, s.at, spec.pace * paceNow(s), spec.turn, dt);
          // (It fires as it comes, once a building is in its reach.)
          s.load = Math.max(0, s.load - dt);
          if (s.load <= 0 && s.turned <= 0) {
            if (aimOf(s)) fires(s);
            else s.load = 0.5;
          }
          // (There, or as near as the hulls before it let it: with something in reach it fires from where it lies.)
          s.held = hyp(s.x - x, s.z - z) < 0.3 * dt ? s.held + dt : 0;
          if (d < 0.8 || s.t > laneMost(s) || (s.held > HELD && aimOf(s))) [s.mode, s.t] = ['fires', 0];
          else if (s.held > HELD) {
            // (Something lies in its way, a ship of hers or a wreck: another place.)
            s.held = 0;
            const other = spots.find((q) => !a!.ships.some((o) => afloat(o) && o.at === q));
            if (other) s.at = other;
            // (None: it fires over what lies in its way.)
            else s.reach = ATTACK.reach + ATTACK.over;
          }
        } else if (s.mode === 'fires') {
          s.heading = turnTo(s.heading, headingOf(town.at.x - s.x, town.at.z - s.z) + 90, spec.turn * 0.5 * dt);
          s.load -= dt;
          if (s.load <= 0 && s.turned <= 0 && s.shots > 0) fires(s);
          if (s.shots <= 0 && !out(s)) [s.mode, s.t] = ['leaves', 0];
        } else if (s.mode === 'leaves') helm.sailTo(s.id, s, { x: s.at.from.x, z: s.at.from.z }, spec.pace * 1.4, spec.turn, dt);
        s.way = dt > 0 ? hyp(s.x - x, s.z - z) / dt : 0;
      }
      if (town.guns.length) townFires(town, a.id, a.ships.filter((s) => afloat(s) && s.mode !== 'waits'), dt);
      allied(dt);
      fly(dt);
      rob(dt);
      if (a.loot) chase(dt);
      else waves(dt);
    }
    /** (Fighting 48) They sail on out to sea till she sees them no more. */
    function sailOff(dt: number): void {
      offs = offs.filter((s) => {
        s.t += dt;
        if (s.mode === 'sunk') return s.t < FAR.sinks;
        const d = hyp(s.at.from.x - s.at.x, s.at.from.z - s.at.z) || 1, x = s.x, z = s.z, spec = SHIPS[s.kind];
        // (Past where it came from, on the same way.)
        if (hyp(s.at.from.x - s.x, s.at.from.z - s.z) < 5) s.at = { ...s.at, from: { x: s.at.from.x + ((s.at.from.x - s.at.x) / d) * 20, z: s.at.from.z + ((s.at.from.z - s.at.z) / d) * 20 } };
        helm.sailTo(s.id, s, s.at.from, spec.pace * 1.4, spec.turn, dt);
        s.way = dt > 0 ? hyp(s.x - x, s.z - z) / dt : 0;
        return !mayGo(ctx, s.x, s.z, FAR.tall);
      });
    }
    function fly(dt: number): void {
      for (const b of balls) b.age += dt;
      const down = balls.filter((b) => b.age >= b.flight);
      if (down.length) {
        balls = balls.filter((b) => b.age < b.flight);
        for (const b of down) land(b);
      }
    }
    /** A landing under way: her towers and castles on its longships. */
    function landed(dt: number): void {
      if (hulls.length === 0) {
        ashore = null;
        if (balls.length) fly(dt);
        return;
      }
      if (!ashore || world !== ctx.world) [ashore, world] = [townSeen(ctx), ctx.world];
      if (ashore) townFires(ashore, ctx.s.raid.under?.id ?? 0, hulls, dt);
      fly(dt);
    }
    function waves(dt: number): void {
      if (!a) return;
      const up = a.ships.filter((s) => afloat(s) && s.mode !== 'leaves');
      if (a.wave < a.waves) {
        if (a.t < a.lead) return;
        waveIn -= dt;
        if (waveIn <= 0 || up.length === 0) muster(musterOf(a.kind, { ...strongOf(town!), had: bag.n - 1 })[a.wave]!);
        return;
      }
      // Most of them sunk: the rest have had enough.
      if (up.length > 0 && a.sunk >= Math.ceil(a.ships.length * ATTACK.breakOff) && !up.some((s) => s.kind === 'great')) breakOff();
      if (a.ships.some((s) => s.kind === 'great' && s.mode === 'sunk') && up.length > 0) breakOff();
      if (a.t > ATTACK.most) breakOff();
      if (up.length > 0 || balls.length > 0) return;
      // The last of them has turned away, or gone under: it is over when they are off.
      if (a.ships.some((s) => s.mode === 'leaves' && s.t < 9 && a!.t < ATTACK.most + 20)) return;
      finish();
    }
    function finish(): void {
      if (!a) return;
      a.over = a.loot ? (a.loot.end === 'won' ? 'beaten' : 'over') : a.broken.length === 0 || a.sunk * 2 > a.ships.length ? 'beaten' : 'over';
      last = a;
      ended++;
      if (a.ally) [a.ally.ship.mode, a.ally.ship.t] = ['leaves', 0];
      offs.push(...[...a.ships, ...(a.ally ? [a.ally.ship] : [])].filter((s) => s.mode === 'leaves' && !mayGo(ctx, s.x, s.z, FAR.tall)));
      const burnt = a.broken.length;
      const open = !a.closed;
      a = null;
      town = null;
      claims.clear();
      held = null;
      if (last.back) {
        // (As though it had not come: the same comes again once she is home.)
        bag.n = Math.max(0, bag.n - 1);
        if (last.kind === 'siege') bag.siege = -99;
        if (last.lone) [bag.next, bag.lone] = ['shelling', true];
        return ctx.callOff(false);
      }
      if (open && ctx.s.raid.under?.id === last.id) ctx.closeRaid({ repelled: last.over === 'beaten', burnt, stolen: false, prize: last.kind === 'siege' ? 'bomb' : 'lightning' });
      else ctx.emit('changed', null);
      if (last.by && open) revengeOver(ctx, last.by.town, last.over === 'beaten');
      if (last.ally) aidGiven(ctx, last.ally.town);
    }

    ctx.claimFoes(OWNER, list, (id) => strike(id, true));
    claimSeaAttacks(ctx, {
      ready: (count) => bag.next !== null || count >= 1,
      fleet: () => fleetIs(ctx),
      rests: (seconds) => void (rest = seconds),
      sighted: (left, from) => void (sails = { left, x: from.x, z: from.z }),
      wants: ({ count, soft, dark, small }) => {
        if (bag.next !== null) return true;
        // (Fighting 42) No ship to fight them and no gun either: one longship lands.
        if (small && !townSeen(ctx)?.guns.length) return false;
        if (ctx.found.length + ctx.homeList.length < ATTACK.least) return false;
        return soft || dark || rand(seed, 'town-attack-comes', count) < ATTACK.share;
      },
      begin(id, { soft, dark, by, small }) {
        const n = ctx.found.length + ctx.homeList.length;
        if (by !== undefined) return !a && n >= ATTACK.least && launch(id, 'shelling', soft, undefined, byTown(by), small);
        const siege = !small && n >= ATTACK.siege.town && bag.n >= ATTACK.siege.after && bag.n - bag.siege >= ATTACK.siege.between;
        return launch(id, bag.next ?? (siege ? 'siege' : dark ? 'night' : 'shelling'), soft, undefined, null, small && bag.next === null);
      },
      under: (id) => a?.id === id,
      leaves: () => underFire(townSeen(ctx)?.guns ?? []),
      robbed(gold) {
        const kind = 'longship', n = hullAgainst(kind, fleetGuns(ctx));
        // (No sea to run on, or another chase on: they drop it, and it is hers.)
        if (!onlyChase({ gold, ship: null, kind, x: NaN, z: NaN, heading: 0, hits: n, taken: 0, t: 0, end: null, since: 0 })) ctx.s.gold += gold;
      },
    });

    let safe: { world: typeof ctx.world; fleet: number; n: number; is: GoldSafety | null } | null = null;
    const api: TownAttack = {
      get now() {
        return a;
      },
      get balls() {
        return balls;
      },
      get falls() {
        return falls;
      },
      get last() {
        return last;
      },
      get offs() {
        return offs;
      },
      get ended() {
        return ended;
      },
      get town() {
        return town?.at ?? null;
      },
      get haven() {
        if (!a) return null;
        // (Asked every frame at a helm: looked for once a second.)
        if (haven.at !== Math.floor(a.t) || haven.id !== a.id) haven = { at: Math.floor(a.t), id: a.id, is: havenNow() };
        return haven.is;
      },
      get rest() {
        return rest;
      },
      get sails() {
        return sails;
      },
      get got() {
        return got;
      },
      next(kind, lone = false) {
        bag.next = kind;
        if (lone) bag.lone = true;
        else delete bag.lone;
      },
      come(kind, lead, { had = 0, near = 0, rob: soon, by } = {}) {
        if (a || ctx.s.raid.under) return false;
        bag.n = Math.max(bag.n, had);
        const id = ctx.s.raid.nextId;
        if (!launch(id, kind, false, lead, byTown(by))) return false;
        for (const s of near > 0 ? a!.ships : []) {
          const x = s.x + (s.at.x - s.x) * near, z = s.z + (s.at.z - s.z) * near;
          if (helm.fits(s.kind, x, z, s.heading) && !a!.ships.some((o) => o !== s && hyp(o.x - x, o.z - z) < SHIPS[s.kind].long * 1.5)) Object.assign(s, { x, z });
        }
        a!.rob = soon;
        ctx.s.raid.nextId++;
        ctx.s.raid.nextAt = null;
        return ctx.raidBegun(id);
      },
      flee(kind, gold) {
        if (a || ctx.s.raid.under || !onlyChase({ gold, ship: null, kind, x: NaN, z: NaN, heading: 0, hits: hullAgainst(kind, fleetGuns(ctx)), taken: 0, t: 0, end: null, since: 0 })) return false;
        afloatAt(null);
        return true;
      },
      hand(gun) {
        held = gun;
      },
      struck: (id) => strike(id, true),
      sure(fn) {
        sure = true;
        try {
          fn();
        } finally {
          sure = false;
        }
      },
      blown(x, z, r) {
        const b = a?.boat;
        if (!a || !b || b.phase === 'gone') return false;
        // (The boat on its way; ashore, the boat on the sand and its men between it and her gold.)
        const mix = (p: { x: number; z: number }, q: { x: number; z: number }, k: number): boolean => hyp(p.x + (q.x - p.x) * k - x, p.z + (q.z - p.z) * k - z) <= r;
        const k = Math.max(0, Math.min(1, b.t / Math.max(0.1, b.lasts)));
        const men = Math.max(0, Math.min(1, Math.min(b.t, b.lasts - b.t) / Math.max(0.1, b.run)));
        if (!(b.phase === 'out' ? mix(b.from, b.shore, k) : b.phase === 'back' ? mix(b.shore, b.from, k) : mix(b.shore, b.gold, 0) || mix(b.shore, b.gold, men))) return false;
        Object.assign(b, { phase: 'gone', t: 0, empty: true });
        tried.add(b.ship);
        ctx.emit('changed', null);
        return true;
      },
      dismast(id) {
        const s = a?.ships.find((q) => q.id === id);
        if (s && afloat(s)) s.split = true;
      },
      slowly(seconds) {
        slowTill = seconds > 0 ? ctx.s.played + seconds : -Infinity;
        // (Still lying off: they do not set out in the first half of it.)
        if (a && seconds > 0 && a.ships.every((s) => s.mode === 'waits')) a.lead = Math.max(a.lead, a.t + seconds / 2);
      },
      landing(now, hit) {
        hitOf = hit;
        if (now.length === 0 && hulls.length === 0) return;
        hulls = now.map((h) => ({ ...h, id: `${LANDS}${h.id}` }));
        if (now.length === 0) told.clear();
      },
      hinder: (id, beach, gold) => ({ folk: rand(seed, 'raid-folk', id) < ROB.folk, walled: wallsBetween(townSeen(ctx)?.walls ?? new Map(), beach, gold) * ROB.wall }),
      putOff: (at) => afloatAt(at),
      sunkAshore() {
        if (a?.loot && !a.loot.ship) won(town?.at ?? { x: 0, z: 0 });
      },
      stake: () => Math.floor(theftOf(ctx, { siege: a?.kind === 'siege' }) * underFire(town?.guns ?? [])),
      safety() {
        if (ctx.s.raid.count === 0) return null;
        const fleet = fleetGuns(ctx);
        if (safe && safe.world === ctx.world && safe.fleet === fleet && safe.n === ctx.found.length) return safe.is;
        const t = ctx.world && ctx.owner ? townSeen(ctx) : null;
        const foes = t ? musterOf('shelling', { ...strongOf(t), had: 9 })[0]! : [];
        const is = t ? safetyOf(t, { hulls: foes.reduce((n, k) => n + hullAgainst(k, fleet, weightOf(t.guns)), 0), ships: ctx.s.ships.filter((s) => s.state === 'idle' && SHIP_WAR.guns[s.kind] > 0).length, power: (g) => powerOfGun(g.kind) }) : null;
        safe = { world: ctx.world, fleet, n: ctx.found.length, is };
        return is;
      },
    };
    return {
      api,
      tick(dt) {
        // Called off by the raids' rules (a save made in it): nothing of it stays.
        if (a && !a.closed && ctx.s.raid.under?.id !== a.id) {
          a = null;
          claims.clear();
        }
        if (offs.length) sailOff(Math.min(dt, 0.25));
        if (a) {
          if (world !== ctx.world) {
            // Her town changed under it (a gun built, a tower fallen): its guns and walls as they stand now.
            world = ctx.world;
            const t = townSeen(ctx);
            if (t && town) [town.guns, town.walls] = [t.guns, t.walls];
          }
          softly = ctx.elsewhere();
          step(Math.min(dt, 0.25));
          return false;
        }
        landed(Math.min(dt, 0.25));
        // (Fighting 34) A save made in a chase: it goes on, once her town and the sea are known; never known, her gold is hers.
        if (bag.loot && (resumeIn += dt) > 1) {
          const l = bag.loot;
          if (onlyChase(l)) afloatAt(Number.isFinite(l.x) && Number.isFinite(l.z) ? { x: l.x, z: l.z, heading: l.heading } : null);
          else if (resumeIn > 60) {
            bag.loot = null;
            ctx.s.gold += l.gold;
          }
        }
        return false;
      },
    };
  },
});

/** What the town's guns are laid on: a ship's place, and its way if it is under way. */
type Prey = { id: string; x: number; z: number; heading?: number; way?: number };
const hitsOf = (by: AttackBall['by']): number => (by === 'them' ? 1 : GUNS[by].hits);

/** Seconds a ship takes to its station at the very most: more from further out. */
const LANE_MOST = 75;
const laneMost = (s: Attacker): number => Math.max(LANE_MOST, (hyp(s.at.from.x - s.at.x, s.at.from.z - s.at.z) / SHIPS[s.kind].pace) * 1.5);
/**
 * (Fighting 48) How much further out than their way in they may begin (columns, a step at a time); how high they stand; the
 * seconds she is told of them before they set off, at the least; the seconds one going down is still drawn.
 */
const FAR = { most: 120, step: 5, tall: 4, told: 14, sinks: 8 } as const;
/** Held up this long, it fires from where it is (seconds). */
const HELD = 3;
function turnTo(from: number, to: number, most: number): number {
  let d = ((((to - from) % 360) + 540) % 360) - 180;
  // (Either side to the town will do.)
  if (Math.abs(d) > 90) d -= Math.sign(d) * 180;
  return (((from + Math.sign(d) * Math.min(Math.abs(d), most)) % 360) + 360) % 360;
}
