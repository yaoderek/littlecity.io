// The deck of things met at sea (Sea, order 07a): it deals the entries that say they are dealt. Pure.
//
// An entry (`met/<name>/<name>.rules.ts`) says it is dealt by calling `joinDeck(ctx, entry)` in its install.
// Nobody lists the entries: they join by themselves, in any order.
//
// Once a frame the sea (src/life/lights/sea/start.ts) tells the deck where she is (`step(dt, her)`). While a
// boat is at the helm it deals at most one thing at a time:
//   - after at least DECK.gap seconds of sailing since the last one ended (or since the helm was taken), it
//     tries once every DECK.every seconds, a try dealing one time in 1/DECK.chance;
//   - which entry, by the save's seed, the count of voyages and the count dealt: never the one dealt last;
//   - where: DECK.near to DECK.far columns ahead of her bow (within DECK.cone degrees), on open water, never
//     within DECK.keep columns of a pier (home's, a shipyard's) or a lighthouse (its tower or where a boat lies
//     off it); the entry may refuse the spot (a squall: only in dark water).
//   - never in the picture (Sea 52, src/empire/lights/shared/births.ts): what comes to her begins beside or behind her,
//     out of sight; what lies still (`still`) ahead, as far out as it takes to be a speck, and she sails up to it; weather
//     (`grows`) where it was, for it grows from nothing. No such place now: tried again a second later.
// Two paces (Sea 36: "something to see within about 40 s of open sailing, something to fight about every 2-3 minutes,
// never two fights at once, with quiet between"). An entry that is a fight says so (`fight`): it is dealt only once
// DECK.calm seconds of sailing have passed since the last one ended (a range, by the seed), and never with an armed foe
// near her already; then the fights are tried first. The rest (sights, weather) fill the time between.
// Leaving the helm ends the thing (`off`: it goes as it would, under or away; without one it is cut), but not a fight while a ship of hers is there to fight on (Fighting 32: it goes
// on against the ship that leads them, foes.ts `leadOf`). Closing the game cuts any: only what a thing leaves is saved, in
// the entry's own bag. What the dealt thing does to her (rough patches, a sideways set, her sight) is read
// back by the sea and handed to the voyage.
//
// Its bag (`state.content.deck`): voyages (helm taken, counted), dealt (things dealt, counted), last (the
// entry dealt last), and only in a prepared scene's save `prepared` (the one to deal at once).

import { keyX, keyZ } from '@/core/grid';
import { rand } from '@/core/rand';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { RoughPatch } from '@/empire/lights/sea/water';
import { inSight, SIGHT, unseenSpot } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { calmHome, unarmed } from '../../rescue/early';
import { directionOf } from '@/empire/voyage/sailing';
import { carryLead, leadOf } from '@/empire/lights/fighting/foes';
import { claimBattle, seaTaken } from '../../../fighting/mate/danger';
import { fightNear } from '../kit/beast';

export const DECK = {
  /** Seconds of sailing between one thing ending and the next appearing, at least. */
  gap: 25,
  /** Past the gap, a try every this many seconds of sailing, dealing one time in 1/chance. */
  every: 1,
  chance: 0.3,
  /** A thing first appears this many columns from her, ahead of her bow (within `cone` degrees). */
  near: 20,
  far: 30,
  cone: 35,
  /** (Sea 52) What lies still is laid up to this many columns ahead, if nearer it would be seen coming into being; `step` between two tries. */
  out: 150,
  step: 6,
  /** Columns kept from a pier or a lighthouse. */
  keep: 12,
  /** Open water this many columns all round where it appears. */
  clear: 2,
  tries: 24,
  /** (Sea 36) Seconds of sailing without a fight before the next one (between, by the seed); this many are counted already as the helm is taken. */
  calm: [64, 88] as readonly [number, number],
  begun: 45,
  /** (Home 32) Her first sail in the first boat, armed from the start: nothing hunts her for this many seconds of it. */
  green: 240,
} as const;

/** Where she is and what she sails, as the sea tells the deck once a frame. */
export interface Her {
  x: number;
  z: number;
  heading: number;
  kind: CraftKind;
  /** The player is at the helm. */
  helm: boolean;
  /** Her home berth (the home pier). */
  home: { x: number; z: number };
  /** (Fighting 23) The home harbour's bay as the world plan tells it (World 12), or none (an older landing). */
  bay?: { x: number; z: number; across: number; deep: number; out: { x: number; z: number } } | null;
  /** She lies at the home pier: the helm left within reach of her berth. */
  docked: boolean;
  /** The wind's direction where she is (need not be of length 1). */
  wind: { x: number; z: number };
  /** Columns from the nearest lit water at a point (0 inside it). */
  dark(x: number, z: number): number;
}

/** What the dealt thing does to her now. */
export interface MetEffect {
  /** Rough patches (water.ts: each adds its `adds` to the dark felt inside it). */
  patches: RoughPatch[];
  /** A sideways set (columns a second). */
  set: { x: number; z: number };
  /** (Fighting 27) Her bow drawn round by it (degrees a second, + to port). Left out: not. */
  turn?: number;
  /** Her sight closed to this many columns, or null. */
  sight: number | null;
}

/** An entry of the deck: the rules of one thing met at sea. */
export interface MetEntry {
  /** Its content's name. */
  name: string;
  /** (Sea 36) It is a fight: dealt at a fight's pace, never beside another. Left out: a sight, or weather. */
  fight?: boolean;
  /** (Fighting 27) It says itself when (`dealNow`): never among the chance deals. */
  own?: boolean;
  /** (Sea 52) How high it stands and how far it reaches from its middle (columns), for where it may come into being unseen. */
  tall?: number;
  wide?: number;
  /** It lies still, or nearly: laid ahead, beyond sight. Left out: it comes to her, from beside or behind. */
  still?: boolean;
  /** It grows from nothing over some seconds (weather): it may do so in sight. */
  grows?: boolean;
  /** May it first appear at `at` (columns) with her as she is? Left out: anywhere the deck allows. `prepared`: a prepared scene's deal (only where it may be asked, not when). */
  may?(at: { x: number; z: number }, her: Readonly<Her>, prepared?: boolean): boolean;
  /** It appears at `at`; `n` is the deck's count dealt (for its rand). */
  begin(at: { x: number; z: number }, her: Readonly<Her>, n: number): void;
  /** One step while dealt: false once it is over (it ended, and has left whatever it leaves). */
  step(dt: number, her: Readonly<Her>): boolean;
  /** Cut short: it is gone, leaving nothing. */
  cut(): void;
  /** (Sea 52) The helm is left: it begins to go, under or away, and is stepped till it is gone. Left out: it is cut. */
  off?(): void;
  /** What it does to her now (left out: nothing). */
  effect?(her: Readonly<Her>): Partial<MetEffect>;
  /** Every frame, dealt or not: what it left (a spar to pick up, people aboard to come ashore). */
  always?(dt: number, her: Readonly<Her>): void;
}

interface DeckBag {
  voyages: number;
  dealt: number;
  last: string | null;
  /** A prepared scene's: dealt at once the next time she is at the helm (at `at`, or where the deck says). */
  prepared?: { name: string; at: { x: number; z: number } | null };
}

/** What the deck offers the sea and the drawing: `contentOf(empire, deck)`. */
export interface Deck {
  /** Once a frame. */
  step(dt: number, her: Her): void;
  /** The thing dealt now: its entry's name, or null. */
  readonly now: string | null;
  /** What it does to her now. */
  readonly effect: Readonly<MetEffect>;
  /** The entries that are dealt, by name, sorted. */
  readonly entries: readonly string[];
  /** A prepared scene: the next time she is at the helm, deal this one at once at `at` (null: where the deck says). */
  prepare(name: string, at?: { x: number; z: number } | null): boolean;
  /** Voyages counted (the helm taken). */
  readonly voyages: number;
  /** (Sea 36) The thing dealt now is a fight. */
  readonly fighting: boolean;
}

/** One deck an empire: its entries join it in their install, whichever installs first. */
interface Table {
  entries: Map<string, MetEntry>;
  bound: ((e: MetEntry) => void) | null;
  /** Set by the deck's install: begins this entry now, if nothing is dealt. */
  deal: ((name: string, at: { x: number; z: number }, her: Readonly<Her>, quiet: number) => boolean) | null;
  /** (Home 44) What her hunts look for, by name. */
  sought: (() => readonly string[]) | null;
}
const tables = new WeakMap<object, Table>();
const tableOf = (ctx: Ctx): Table => {
  let t = tables.get(ctx);
  if (!t) tables.set(ctx, (t = { entries: new Map(), bound: null, deal: null, sought: null }));
  return t;
};

/** An entry says it is dealt: call in its rules' install. */
export function joinDeck(ctx: Ctx, entry: MetEntry): void {
  const t = tableOf(ctx);
  t.entries.set(entry.name, entry);
  t.bound?.(entry);
}

/**
 * (Fighting 27) An entry with a clock or a place of its own (a pirate's hunt, its lair) is begun now at `at`, asked from its
 * `always`: false while anything is dealt, or within `quiet` seconds of the last thing.
 */
export const dealNow = (ctx: Ctx, name: string, at: { x: number; z: number }, her: Readonly<Her>, quiet = 0): boolean => tableOf(ctx).deal?.(name, at, her, quiet) ?? false;

/** (Home 44) What her hunts look for (a manta, a swordfish) is tried first when its turn comes, at the deck's own pace and never twice running. */
export const seekInDeck = (ctx: Ctx, names: () => readonly string[]): void => void (tableOf(ctx).sought = names);
/** Her hunts look for this one. */
export const soughtInDeck = (ctx: Ctx, name: string): boolean => tableOf(ctx).sought?.().includes(name) ?? false;

const NONE: MetEffect = Object.freeze({ patches: [], set: { x: 0, z: 0 }, sight: null }) as MetEffect;
const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
function readPrepared(p: unknown): Pick<DeckBag, 'prepared'> {
  const o = p && typeof p === 'object' ? (p as Record<string, unknown>) : null;
  if (!o || typeof o.name !== 'string') return {};
  const at = o.at && typeof o.at === 'object' ? (o.at as Record<string, unknown>) : null;
  const ok = at && Number.isFinite(at.x) && Number.isFinite(at.z);
  return { prepared: { name: o.name, at: ok ? { x: at.x as number, z: at.z as number } : null } };
}

export default defineRules<DeckBag, Deck>({
  name: 'deck',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    return {
      voyages: Math.max(0, Math.floor(num(o.voyages, 0))),
      dealt: Math.max(0, Math.floor(num(o.dealt, 0))),
      last: typeof o.last === 'string' ? o.last : null,
      ...readPrepared(o.prepared),
    };
  },
  install({ ctx, bag, seed }) {
    const table = tableOf(ctx);
    const s = ctx.s;
    // Not saved: a thing cut short when the game closes is gone on load.
    let current: MetEntry | null = null;
    let quiet = 0;
    let tryIn = 0;
    let tries = 0;
    /** Seconds of sailing since the last fight. */
    let calm = 0;
    let helm = false;
    /** Seconds of sailing since the helm was taken. */
    let out = 0;
    const green = (her: Readonly<Her>): boolean => (her.kind === 'first' && bag.voyages <= 1 && out < DECK.green) || unarmed(ctx);
    let effect: MetEffect = NONE;
    /** The helm is left and it is going. */
    let going = false;
    claimBattle(ctx, 'deck', () => (current?.fight ? { at: null } : null));
    const sorted = (): MetEntry[] => [...table.entries.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    /** Columns from the nearest pier (home's, a shipyard's) or lighthouse (its tower, where a boat lies off it). */
    const fromKept = (x: number, z: number, her: Readonly<Her>): number => {
      let d = Math.hypot(x - her.home.x, z - her.home.z);
      for (const y of ctx.yardList) d = Math.min(d, Math.hypot(x - keyX(y.at) - 0.5, z - keyZ(y.at) - 0.5));
      for (const l of ctx.lighthouseList?.() ?? []) d = Math.min(d, Math.hypot(x - l.x - 0.5, z - l.z - 0.5), Math.hypot(x - l.off.x - 0.5, z - l.off.z - 0.5));
      return d;
    };
    const open = (x: number, z: number): boolean => {
      const w = ctx.isWater;
      if (!w) return false;
      for (let dz = -DECK.clear; dz <= DECK.clear; dz++) for (let dx = -DECK.clear; dx <= DECK.clear; dx++) if (!w(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    const mayLie = (e: MetEntry, x: number, z: number, her: Readonly<Her>, prepared: boolean): boolean => fromKept(x, z, her) >= DECK.keep && open(x, z) && (!e.may || e.may({ x, z }, her, prepared));
    /** A spot for `e` ahead of her, or null. */
    const spotFor = (e: MetEntry, her: Readonly<Her>, prepared = false): { x: number; z: number } | null => {
      for (let i = 0; i < DECK.tries; i++) {
        const turn = (rand(seed, 'deck', bag.voyages, bag.dealt, i, 'a') * 2 - 1) * DECK.cone;
        const r = DECK.near + rand(seed, 'deck', bag.voyages, bag.dealt, i, 'r') * (DECK.far - DECK.near);
        const [fx, fz] = directionOf(her.heading + turn);
        const x = Math.floor(her.x + fx * r) + 0.5, z = Math.floor(her.z + fz * r) + 0.5;
        // (Its column's middle may sit a little nearer than `near`: the next one out is taken then.)
        if (Math.hypot(x - her.x, z - her.z) < DECK.near) continue;
        if (!(prepared && e.still) && !e.grows && inSight(ctx, x, z, e.tall, e.wide)) continue;
        if (mayLie(e, x, z, her, prepared)) return { x, z };
      }
      if ((prepared && e.still) || e.grows) return null;
      // (Sea 52) Ahead she would see it come into being.
      if (!e.still) return unseenSpot(ctx, { x: her.x, z: her.z, near: DECK.near, far: DECK.far, luck: rand(seed, 'deck', bag.voyages, bag.dealt, tries, 'way'), tall: e.tall ?? SIGHT.ship, wide: e.wide, ok: (x, z) => mayLie(e, x, z, her, prepared) });
      for (let r: number = DECK.far, i = 0; r <= DECK.out; r += DECK.step, i++) {
        const [fx, fz] = directionOf(her.heading + (rand(seed, 'deck', bag.voyages, bag.dealt, i, 'out') * 2 - 1) * DECK.cone * (DECK.far / r));
        const x = Math.floor(her.x + fx * r) + 0.5, z = Math.floor(her.z + fz * r) + 0.5;
        if (!inSight(ctx, x, z, e.tall, e.wide) && mayLie(e, x, z, her, false)) return { x, z };
      }
      return null;
    };
    const begin = (e: MetEntry, at: { x: number; z: number }, her: Readonly<Her>): void => {
      e.begin(at, her, bag.dealt);
      going = false;
      current = e;
      bag.dealt++;
      bag.last = e.name;
    };
    table.deal = (name, at, her, least) => {
      const e = table.entries.get(name);
      if (!e || current || bag.prepared || !her.helm || !s.boatRepaired || quiet < least || (e.fight && green(her))) return false;
      begin(e, at, her);
      return true;
    };
    /** Try to deal one now, a fight or not: which entry (never the last), and where. */
    const deal = (her: Readonly<Her>, fight: boolean): boolean => {
      const pool = sorted().filter((e) => !e.own && e.name !== bag.last && !!e.fight === fight);
      if (pool.length === 0) return false;
      const k = Math.floor(rand(seed, 'deck', bag.voyages, bag.dealt, 'which') * pool.length);
      // The one chosen first; if it has nowhere to be here, the others in turn.
      const sought = table.sought?.() ?? [], turned = pool.map((_e, j) => pool[(k + j) % pool.length]!);
      for (const e of sought.length ? [...turned.filter((q) => sought.includes(q.name)), ...turned.filter((q) => !sought.includes(q.name))] : turned) {
        const at = spotFor(e, her);
        if (!at) continue;
        begin(e, at, her);
        return true;
      }
      return false;
    };
    /** It is over; `fought`: it was a fight to its last step (a manta is one only once she has shot it). */
    const end = (fought: boolean): void => {
      if (fought) calm = 0;
      current = null;
      quiet = 0;
      tryIn = 0;
      effect = NONE;
    };

    return {
      api: {
        step(dt, her) {
          if (!(dt > 0)) dt = 0;
          // A voyage counted each time the helm is taken.
          if (her.helm && !helm) {
            bag.voyages++;
            quiet = 0;
            tryIn = 0;
            tries = 0;
            calm = DECK.begun;
            out = 0;
          }
          helm = her.helm;
          for (const e of sorted()) e.always?.(dt, her);
          if (!her.helm || !s.boatRepaired) {
            // (Fighting 32) A fight goes on against the ship that leads her fleet by itself.
            const lead = current?.fight && s.boatRepaired ? leadOf(ctx) : null;
            if (current && lead?.craft) {
              const on: Her = { ...her, x: lead.x, z: lead.z, heading: lead.heading, kind: lead.craft.kind as CraftKind, docked: false };
              if (!current.step(dt, on)) end(true);
              else {
                const f = current.effect?.(on);
                effect = NONE;
                carryLead(ctx, 'deck', { x: f?.set?.x ?? 0, z: f?.set?.z ?? 0, turn: f?.turn ?? 0 });
              }
              return;
            }
            if (current) {
              const fought = current.fight === true;
              effect = NONE;
              if (!current.off) current.cut();
              else {
                if (!going) current.off();
                going = true;
                if (current.step(dt, her)) return;
              }
              end(fought);
            }
            return;
          }
          calm += dt;
          out += dt;
          if (current) {
            const fought = current.fight === true;
            if (!current.step(dt, her)) end(fought);
            else {
              const f = current.effect?.(her) ?? {};
              effect = { patches: f.patches ?? [], set: f.set ?? { x: 0, z: 0 }, sight: f.sight ?? null, ...(f.turn ? { turn: f.turn } : {}) };
            }
            return;
          }
          // (The dinghy is a way home: nothing is dealt to her.)
          if (her.kind === 'dinghy') return;
          if (bag.prepared) {
            const p = bag.prepared;
            delete bag.prepared;
            const e = table.entries.get(p.name);
            const at = e ? p.at ?? spotFor(e, her, true) : null;
            if (e && at) {
              begin(e, at, her);
              return;
            }
          }
          // (Sea 46: in a new world's harbour and off it nothing comes by chance.)
          if (calmHome(ctx, her.x, her.z)) return;
          quiet += dt;
          // (Home 33) Nothing sets on her while nobody is at the game.
          if (quiet < DECK.gap || ctx.resting()) return;
          tryIn -= dt;
          if (tryIn > 0) return;
          tryIn = DECK.every;
          tries++;
          if (rand(seed, 'deck', bag.voyages, bag.dealt, tries, 'try') < DECK.chance) {
            const due = DECK.calm[0] + rand(seed, 'deck', bag.dealt, 'calm') * (DECK.calm[1] - DECK.calm[0]);
            // (A fight she is in already, a patrol's or a raider's, is the one: nothing more is dealt till it is over.)
            if (seaTaken(ctx) || fightNear(ctx, her)) {
              calm = 0;
              return;
            }
            if (calm < due || green(her) || !deal(her, true)) deal(her, false);
          }
        },
        get now() {
          return current?.name ?? null;
        },
        get effect() {
          return effect;
        },
        get entries() {
          return sorted().map((e) => e.name);
        },
        prepare(name, at = null) {
          if (!table.entries.has(name)) return false;
          bag.prepared = { name, at };
          return true;
        },
        get voyages() {
          return bag.voyages;
        },
        get fighting() {
          return current?.fight === true;
        },
      },
    };
  },
});
