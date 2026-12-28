// Raiders (design 11.1, 11.2): how big a raid is and what it may carry off. Owner: Rules. Pure.
// When raids come is the empire's (empire.ts): only while the game is played, never an idle game.

import { rand } from '@/core/rand';
import type { NationId } from '../../lights-api';
import { defineRules, type ContentRules } from '../shared/content';
import type { Ctx } from '../shared/context';
import { RAID } from '../tuning';
import { foesOf, shipsSeen } from './foes';
import type { RaidShape } from './raid-plan';

/** A raid's size: one raider per RAID.peoplePerRaider people (2 to 12), one longship per four (1 to 3); the first is small. */
export function raidSize(people: number, first: boolean): { raiders: number; ships: number } {
  let raiders = Math.max(RAID.raidersMin, Math.min(RAID.raidersMax, Math.ceil(people / RAID.peoplePerRaider)));
  if (first) raiders = Math.min(raiders, RAID.firstRaiders);
  return { raiders, ships: Math.max(1, Math.min(RAID.shipsMax, Math.ceil(raiders / 4))) };
}

/** (Fighting 34) The gold a raid or attack that gets through carries off: its share of what she holds, by her town's size; the first raid ever gentle. */
export function theftOf(ctx: Pick<Ctx, 's' | 'found' | 'homeList'>, o: { first?: boolean; siege?: boolean } = {}): number {
  const t = RAID.theft, n = ctx.found.length + ctx.homeList.length;
  const gold = Math.max(0, Math.floor(ctx.s.gold * (o.siege ? t.siege : n < t.town ? t.small : t.share)));
  return o.first ? Math.min(gold, RAID.firstStealMax) : gold;
}

/** What boarders at sea carry off (the duel's): a share of her gold, capped. */
export function stolenFrom(gold: number, first: boolean): number {
  return Math.floor(Math.min(gold * RAID.stealShare, RAID.stealMax, first ? RAID.firstStealMax : Infinity));
}

// ── The raiders' slot (Fighting 07a) ──────────────────────────────────────────────────────────────────────────
// A kind of raider is one folder, src/life/lights/fighting/raiders/<name>/, whose `<name>.rules.ts` default-exports
// `defineRaider({...})`: content rules (content.ts) that tell the rules of the kind when installed. When a raid
// sets out the rules draw its kind among those installed (`chooseRaider`); a nation's assault is its nation's kind.
// Nothing here names a kind. With none installed, raids are as they were before (raidSize, stolenFrom).

/** One kind of raider (a raiders/<name>/ folder's numbers). */
export interface RaiderKind {
  /** Its folder's name. */
  name: string;
  /** How it comes: drawn when a raid sets out (`raid`), or as a nation's assault. */
  comes: 'raid' | { assault: NationId };
  /** How likely it is drawn for a raid, against the other kinds that come as raids (0: never). `count`: raids before this one. */
  odds(at: { count: number; first: boolean }): number;
  /** Its ships and crews for a town of `people`. */
  size(people: number, first: boolean): { raiders: number; ships: number };
  /** What the plan needs of it (raid-plan.ts): its numbers of men and ships, the hull's hits, what it goes for, its time ashore. */
  shape: RaidShape;
  /** What she hears when they are sighted: the bell, or their own war horn. */
  call: 'bell' | 'horn';
  /** Its lines (keys of its own `<name>.lines.ts`): the sighting, by her building nearest the shore ({piece}, {n} ships) or by an empty shore. */
  lines: { coming: string; comingEmpty: string };
  /** A nation's kind: beaten off, their fort is weakened as an assault's. */
  nation?: NationId;
}

/** A raider's content rules: installed, the kind is known to the rules; `api` says which raid is of it. */
export interface RaiderApi {
  readonly kind: RaiderKind;
  /** Raid (or assault) `id` is of this kind. */
  of(id: number): boolean;
  /** The next raid that sets out is of this kind (a prepared scene); saved until it does. */
  next(): void;
}
export type RaiderRules = ContentRules<object, RaiderApi> & { readonly kind: RaiderKind; readonly $raider: true };

export function defineRaider(kind: RaiderKind): RaiderRules {
  const rules = defineRules<object, RaiderApi>({
    name: kind.name,
    read: () => ({}),
    install({ ctx }) {
      addRaider(ctx, kind);
      return {
        api: {
          kind,
          of: (id) => raiderOfRaid(ctx, id)?.name === kind.name,
          next: () => {
            fightingBag(ctx.s).next = kind.name;
          },
        },
      };
    },
  });
  return Object.freeze({ ...rules, kind, $raider: true as const });
}

export function isRaiderRules(x: unknown): x is RaiderRules {
  return typeof x === 'object' && x !== null && (x as { $raider?: unknown }).$raider === true;
}

/** Fighting's own bag of the save (`s.content['@fighting']`). */
export const FIGHTING_BAG = '@fighting';
export interface FightingBag {
  /** A raid has burnt something (the end line's Mend hint). */
  burnt?: boolean;
  /** The next raid's kind (a prepared scene asked for it). */
  next?: string;
  /** (Fighting 34) Seconds of play when she first sailed (0: long ago, in a save already raided). */
  sailedAt?: number;
  /** (26b) Written by a prepared scene only: the next raid's first keel touches this many seconds after its sails are seen. */
  soon?: number;
  /** (Fighting 30) The last attack broke something: if she can pay for no mend at all, her first is free. */
  grace?: boolean;
  /** (Fighting 42) She was told once that raids come while her fleet is home. */
  rested?: boolean;
  /** (Home 41) Her first raid was told of beforehand. */
  sighted?: boolean;
  /** The kinds of the raids and assaults under way, by id. */
  kinds?: Record<string, string>;
}
/** The bag, made whole in the save if it was missing or broken (its good parts kept). */
export function fightingBag(s: Ctx['s']): FightingBag {
  const b = s.content[FIGHTING_BAG];
  if (typeof b === 'object' && b !== null && !Array.isArray(b)) return b as FightingBag;
  const fresh: FightingBag = {};
  s.content[FIGHTING_BAG] = fresh;
  return fresh;
}
/** The bag as it reads, never changing the save. */
export function readFightingBag(s: Ctx['s']): FightingBag {
  const b = s.content[FIGHTING_BAG];
  return typeof b === 'object' && b !== null && !Array.isArray(b) ? (b as FightingBag) : {};
}

const kindsOf = new WeakMap<Ctx, RaiderKind[]>();
/** A kind installed (its rules' install): known to the rules from now on. */
export function addRaider(ctx: Ctx, kind: RaiderKind): void {
  const list = kindsOf.get(ctx) ?? [];
  if (!list.some((k) => k.name === kind.name)) list.push(kind);
  list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  kindsOf.set(ctx, list);
}
/** Every kind installed, by name. */
export function raidersOf(ctx: Ctx): readonly RaiderKind[] {
  return kindsOf.get(ctx) ?? [];
}

/** The kind of raid (or assault) `id`, or null: none was installed when it set out, or it is over. */
export function raiderOfRaid(ctx: Ctx, id: number): RaiderKind | null {
  const name = readFightingBag(ctx.s).kinds?.[String(id)];
  return typeof name === 'string' ? (raidersOf(ctx).find((k) => k.name === name) ?? null) : null;
}

/**
 * The kind of raid `id` (`count` raids before it), and it is remembered: one a scene asked for, else drawn by the
 * kinds' odds among those that come as raids. Null: none installed (raids are as they were).
 */
export function chooseRaider(ctx: Ctx, id: number, count: number, first: boolean): RaiderKind | null {
  const kinds = raidersOf(ctx).filter((k) => k.comes === 'raid');
  const wanted = readFightingBag(ctx.s).next;
  const asked = typeof wanted === 'string' ? raidersOf(ctx).find((k) => k.name === wanted) : undefined;
  if (asked) delete fightingBag(ctx.s).next;
  let kind = asked ?? null;
  if (!kind) {
    const odds = kinds.map((k) => {
      const o = k.odds({ count, first });
      return typeof o === 'number' && Number.isFinite(o) && o > 0 ? o : 0;
    });
    const total = odds.reduce((a, o) => a + o, 0);
    if (total <= 0) return null;
    let r = rand(ctx.s.seed, 'raid-kind', id) * total;
    kind = kinds[kinds.length - 1]!;
    for (let i = 0; i < kinds.length; i++) {
      if (r < odds[i]!) {
        kind = kinds[i]!;
        break;
      }
      r -= odds[i]!;
    }
  }
  remember(ctx, id, kind);
  return kind;
}

/** (26b) Seconds to the first keel for the raid setting out now: `usual`, or what a scene asked for (used once). */
export function leadOf(ctx: Ctx, usual: number): number {
  const soon = readFightingBag(ctx.s).soon;
  if (soon === undefined) return usual;
  delete fightingBag(ctx.s).soon;
  return typeof soon === 'number' && soon > 0 ? Math.min(usual, soon) : usual;
}

/** The kind of nation `nation`'s assault `id` (null: none installed). */
export function assaultRaider(ctx: Ctx, id: number, nation: NationId): RaiderKind | null {
  const kind = raidersOf(ctx).find((k) => typeof k.comes === 'object' && k.comes.assault === nation) ?? null;
  if (kind) remember(ctx, id, kind);
  return kind;
}

function remember(ctx: Ctx, id: number, kind: RaiderKind): void {
  const bag = fightingBag(ctx.s);
  const kinds = typeof bag.kinds === 'object' && bag.kinds !== null && !Array.isArray(bag.kinds) ? bag.kinds : {};
  kinds[String(id)] = kind.name;
  // Only the last few: a raid's kind matters while it is under way.
  const ids = Object.keys(kinds).sort((a, b) => Number(a) - Number(b));
  for (const old of ids.slice(0, Math.max(0, ids.length - 4))) delete kinds[old];
  bag.kinds = kinds;
}

// ── The attacks from the sea (Fighting 30) ────────────────────────────────────────────────────────────────────
// Ships that lie off her town and fire on it (src/life/lights/fighting/town-attack/) are raids to these rules: the same
// clock sends them, one attack at a time, closed the same way. A landing needs her at home by day to be seen; these do
// not, so while she is at a helm off her harbour, or by night, they are the ones that come. (Fighting 42: with her fleet gone nothing comes.)

export interface SeaAttacks {
  /** Her town is one they come for now (after her first raid). */
  ready(count: number): boolean;
  /** One due now: does an attack from the sea come (else a landing)? `soft`: she is at sea or looks elsewhere; `dark`: dusk or night. */
  wants(o: { count: number; soft: boolean; dark: boolean; small: boolean }): boolean;
  /** It sets out (`by`: this town's own ships, come for revenge: Neighbours 10). False: there is no water off her town to lie in. */
  begin(id: number, o: { soft: boolean; dark: boolean; by?: string; small: boolean }): boolean;
  /** (Fighting 42) Whether her fighting ships are home; none: only small raids come (`small`). */
  fleet(): 'home' | 'away' | 'none';
  /** (Fighting 42) Her fleet is home for the first time with a raid due in so many seconds. */
  rests(seconds: number): void;
  /** (Home 41) The first raid's sails are seen from there, so many seconds before it. */
  sighted?(seconds: number, from: { x: number; z: number }): void;
  /** The attack of this id is one of these: they close it themselves. */
  under(id: number): boolean;
  /** (Fighting 34) Raiders got off with this much of her gold: they run for the open sea with it. */
  robbed(gold: number): void;
  /** (Fighting 40) The share of a robbery a landing gets off with under the guns of her town. */
  leaves?(): number;
}
/** (Fighting 34) Seconds of play from the end of raid `id`, of whatever kind, to the next. */
export const nextIn = (ctx: Pick<Ctx, 's'>, id: number): number => RAID.every + (rand(ctx.s.seed, 'raid-every', id) * 2 - 1) * RAID.spread;

/** (Fighting 34) Foes that are a boss's: no attack on her town begins while a ship of hers is in a fight with one. */
const BOSS = /^(kraken|serpent|harpooners|warships|wonder-guns|iron-city|fight-)/;
const BOSS_NEAR = 70;
/** She fights a boss now: one of its parts has been hit and still stands, with a ship of hers near. */
export function bossFight(ctx: Ctx): boolean {
  const ships = shipsSeen(ctx);
  return ships.length > 0 && foesOf(ctx).some((f) => BOSS.test(f.owner) && f.taken > 0 && f.taken < f.hits && ships.some((o) => Math.hypot(o.x - f.x, o.z - f.z) < BOSS_NEAR));
}

const seaAttacks = new WeakMap<Ctx, SeaAttacks>();
export const claimSeaAttacks = (ctx: Ctx, a: SeaAttacks): void => void seaAttacks.set(ctx, a);
export const seaAttacksOf = (ctx: Ctx): SeaAttacks | null => seaAttacks.get(ctx) ?? null;

/**
 * What stops the clock of every attack: a fight, a card, a scene. (Fighting 42) And the view on another island. Not a helm by
 * itself: how far her ships are says that (`SeaAttacks.fleet`).
 */
export const heldHard = (why: ReadonlySet<string>): boolean => {
  for (const w of why) if (w !== 'helm' && !(w === 'away' && why.has('helm'))) return true;
  return false;
};
