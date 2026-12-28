// One way to act at sea (Sea, order 04). Owner: Sea.
//
// An act is one file here, `<name>.act.ts`, found by its name (./index.ts): it says what it may be done to (its
// targets: where each lies, from how far, whether it is a foe), the one word written above the one it is offered
// on (its name, its price, or what is lacking), whether it can be done now, and what doing it does. At the helm
// the nearest target in reach of her wears the one ring and the one word (`ringed`); E, Enter or a click on it
// does it, and a click on another target in reach moves the ring to that one (./start.ts draws and clicks).
//
// Pure: an act reads and calls the `ActWorld` it is handed, never the page.

import { hyp } from '@/core/hyp';
import type { Empire } from '@/empire/lights-api';
import { directionOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { Find } from '@/world/big/finds';

/** Half her hull (columns): a target is in reach of her bow, her middle or her stern. */
const HALF = 1.5;

export interface ActTarget {
  /** Its own name among everything that can be acted on (a find's id, a foe's). */
  id: string;
  /** Where it lies (world columns, its middle). */
  x: number;
  z: number;
  /** Columns from her within which it is offered. */
  reach: number;
  /** (Sea 39) Offered from any distance too, while the player points at it (`offered`'s `far`). */
  point?: boolean;
  /** (Wonders 02) Too big for a ring on the water, a wonder: the word alone, over her. */
  bare?: boolean;
  /** (Home 42) What she is here for (the mission she picked): before what is nearer, as a `first` act is. */
  first?: boolean;
  /** The ring's radius on the water (columns). Left out: 1.5. */
  r?: number;
  /** A foe (a bandit sloop, a serpent): what the gun is offered on. */
  foe?: boolean;
  /**
   * (Order 10) A hull on the water: its length (columns) and the way it lies (degrees; null: no way, it is taken
   * as round). The ring then lies round the hull, `r` beyond its ends, never across it, and the helm's view opens
   * to take it in whole (../fight-view.ts).
   */
  long?: number;
  heading?: number | null;
  /** (Order 10) A foe that is firing at her now: the helm's view keeps it on screen, or a mark at the edge points to it. */
  firing?: boolean;
}

/** What an act is handed: the rules, the boat, the finds, and the town's hands. */
export interface ActWorld {
  empire: Empire;
  voyage: Pick<Voyage, 'boat' | 'craft' | 'reached' | 'offersRelight' | 'relight'> & Partial<Pick<Voyage, 'helm' | 'light'>>;
  /** The world's finds. */
  finds: readonly Find[];
  /** What has become of a find. */
  status(id: string): { found: boolean; done: boolean };
  /** The mist at a column: 0 unknown, 1 seen, 2 a light reaches it. */
  mist(x: number, z: number): number;
  /** The town plays a find's own act (the rowing boat to a wreck, the builders to a ruin, the bottle lifted aboard). */
  town(id: string): boolean;
  /** One short line to the player. */
  tell(line: string): void;
  /** (Sea 35) The dock of hers, or her berth at home, she may moor at from here (the voyage's `dock`), or null. Left out: none. */
  dock?(): { x: number; z: number; heading: number } | null;
  /** (Sea 35) Moors her there: the helm is let go and she comes alongside (the voyage's `moor`). False: no dock in reach. */
  moor?(): boolean;
}

export interface ActDef {
  /** The file's name: `salvage` for `salvage.act.ts`. */
  name: string;
  /** (Platform 37) Done once and for good: while it can be, it wears the ring before what is nearer. (A mooring's place goes along with her: "Moor" hid "Light it" by any dock.) */
  first?: boolean;
  /** (Fighting 51) By its key alone (a finger's tap has none): a mouse's click on it, or on its word, is a shot at it, as at anything. */
  keyed?: boolean;
  /** Everything this act may be done to now, wherever she is. */
  targets(w: ActWorld): ActTarget[];
  /** The one word above it: the act's name, its price, or what is lacking. */
  word(w: ActWorld, t: ActTarget): string;
  /** Can it be done now (false: the word says what is lacking, and doing it does nothing but say so)? */
  can(w: ActWorld, t: ActTarget): boolean;
  /** Do it. True if it was begun. */
  do(w: ActWorld, t: ActTarget): boolean;
}

export interface Act extends ActDef {
  readonly $type: 'act';
}

export function defineAct(a: ActDef): Act {
  if (!/^[a-z][a-z0-9-]*$/.test(a.name)) throw new Error(`defineAct: '${a.name}' is not an act's name (a-z, 0-9, -)`);
  return Object.freeze({ ...a, $type: 'act' as const });
}

export function isAct(x: unknown): x is Act {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'act';
}

/** Every act in a glob's modules, sorted by name; a file whose act is not named as the file is, or two of one name, are refused. */
export function collectActs(modules: Record<string, unknown>): Act[] {
  const out: Act[] = [];
  for (const file of Object.keys(modules).sort()) {
    const named = /([a-z0-9-]+)\.act\.ts$/.exec(file)?.[1];
    for (const v of Object.values((modules[file] ?? {}) as Record<string, unknown>)) {
      if (!isAct(v)) continue;
      if (v.name !== named) throw new Error(`${file}: its act is named '${v.name}'`);
      out.push(v);
    }
  }
  out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (let i = 1; i < out.length; i++) if (out[i]!.name === out[i - 1]!.name) throw new Error(`two acts are named '${out[i]!.name}'`);
  return out;
}

/** An act offered on a target, and how far the target is from her (columns). */
export interface Offer {
  act: Act;
  target: ActTarget;
  d: number;
}

/** Columns from her (the nearest of bow, middle and stern) to a point. */
export function fromHer(boat: { x: number; z: number; heading: number }, x: number, z: number): number {
  const [fx, fz] = directionOf(boat.heading);
  return Math.min(...[-HALF, 0, HALF].map((a) => hyp(x - boat.x - fx * a, z - boat.z - fz * a)));
}

/**
 * Everything in reach of her now, a `first` act that can be done, then the nearest (a target two acts name is offered by the first of them), and
 * every foe the acts name, in reach of her or not (order 10: the helm's view keeps one that fires at her in sight).
 * `far`: what is out of reach but may be pointed at from anywhere (Sea 39).
 */
export function offered(acts: readonly Act[], w: ActWorld): { offers: Offer[]; far: Offer[]; foes: ActTarget[] } {
  const offers: Offer[] = [], far: Offer[] = [];
  const foes: ActTarget[] = [];
  const seen = new Set<string>(), known = new Set<string>();
  for (const act of acts)
    for (const target of act.targets(w)) {
      if (target.foe && !known.has(target.id)) {
        known.add(target.id);
        foes.push(target);
      }
      if (seen.has(target.id)) continue;
      const d = fromHer(w.voyage.boat, target.x, target.z);
      if (d > target.reach) {
        if (target.point) far.push({ act, target, d });
        continue;
      }
      seen.add(target.id);
      offers.push({ act, target, d });
    }
  const first = (o: Offer): number => ((o.act.first || o.target.first) && o.act.can(w, o.target) ? 0 : 1);
  offers.sort((a, b) => first(a) - first(b) || a.d - b.d || (a.target.id < b.target.id ? -1 : 1));
  return { offers, far, foes };
}

/** Everything in reach of her now, the nearest first. */
export function inReach(acts: readonly Act[], w: ActWorld): Offer[] {
  return offered(acts, w).offers;
}

/** The one that wears the ring: the one the player picked while it stays in reach, else the nearest. */
export function ringed(offers: readonly Offer[], picked: string | null): Offer | null {
  return offers.find((o) => o.target.id === picked) ?? offers[0] ?? null;
}
