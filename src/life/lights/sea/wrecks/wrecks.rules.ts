// What is in a wreck (Sea 50; Derek, 2026-12-27: "make salvaging wrecks better than just gold and blocks … custom items like
// fishnets … other things and equippables and goodies"). Owner: Sea. Pure.
//
// What the ship was tells what is in her (`SHIP_OF`, `GIVES`). She sails close by and one thing comes up out of the water, always
// one she can use now: the first of that ship's list which the ship she steers has not got and her store has not either; with
// none of them left, rockets or spears. Nothing is drawn by lot: the first wreck of a game is a net for who has none, and every
// WRECKS.rare-th gives a find the Shop never sells (gear.ts RARES), while there are any.
//
// It is hers as it comes up (in her store, open in the Shop too), so nothing is lost by sailing on. E within WRECKS.asks seconds
// puts it on the ship she steers, if it goes there and a slot is free; what needs no place (a map, a chart, rockets) goes aboard by itself.
//
// Which wrecks: every one that stands in the world, and what a captain or a big ship of theirs leaves (`Wreck.ship`,
// ../../fighting/wreckage, whose gold is paid as ever).
//
// Its bag (`state.content.wrecks`): `n`, how many have given her something. Which are empty is where it always was
// (`salvaged`, the places' `done`), so those an older save had emptied stay so.

import { atHelmOf, enemy, foesOf, hideShips, type FoeCraft } from '@/empire/lights/fighting/foes';
import { placesOf, spotOf } from '@/empire/lights/places/places.rules';
import { PLACE_REACH } from '@/empire/lights/places/tuning';
import { boatOf } from '@/empire/lights/sea/boats';
import { fitGear, fitWhy, GEAR, giveGear, hasNet, hasRare, PATCHED, RARES, type GearBag, type GearId, type GearKind, type RareId } from '@/empire/lights/sea/gear';
import { isSold } from '@/empire/lights/sea/items';
import { shipKey } from '@/empire/lights/sea/upgrades';
import { directionOf } from '@/empire/voyage/sailing';
import { defineRules } from '@/empire/lights/shared/content';
import { hash } from '@/core/rand';
import { wrecksTaken, type WreckShip } from '../../fighting/wreckage/wreckage.rules';
import { areasIn } from '../areas/areas.rules';
import { treasureOf } from '../treasure/treasure.rules';

export const WRECKS = {
  /** Columns from a wreck's middle at which she is close enough: one of the near sea's, one of the chart's places. */
  reach: 5.5,
  place: PLACE_REACH + 0.5,
  /** Seconds a thing takes to come up, hangs by her to be put on, and is about in all. */
  up: 1.5,
  asks: 9,
  gone: 13,
  /** Every so many wrecks, a find the Shop never sells. */
  rare: 3,
  rockets: 2,
  spears: 2,
} as const;

/** The pirate's flag: every so often the nearest small raider within `sees` columns (none bigger nearer than `big`) loses all wish to fight, for `gone` seconds. */
export const FLAG = { every: 150, first: 6, sees: 32, big: 60, gone: 25 } as const;
const SMALL: readonly string[] = ['sloop', 'longship'];

/** The wrecks that are always the same ship; the rest by their own names. */
const SHIP_OF: Readonly<Record<string, WreckShip>> = { 'wreck-1': 'fisher', 'wreck-2': 'trader', 'timber-barge': 'trader', 'sunk-schooner': 'explorer', 'burnt-galley': 'warship' };
const ANY: readonly WreckShip[] = ['explorer', 'whaler', 'trader', 'fisher', 'warship'];
export const shipOf = (id: string): WreckShip => SHIP_OF[id] ?? ANY[(hash(0x3eec, id) >>> 0) % ANY.length]!;

/** What each may give, the early things first; and which of the rare finds she had most likely. */
const GIVES: Readonly<Record<WreckShip, readonly GearId[]>> = {
  fisher: ['net', 'bell', 'hold'],
  trader: ['copper', 'rudder', 'lamp', 'spyglass', 'topsails'],
  warship: ['ram', 'long', 'mines', 'heavy', 'chain', 'fire'],
  whaler: [],
  explorer: [],
};
const HAD: Readonly<Record<WreckShip, readonly RareId[]>> = {
  fisher: ['goldnet', 'cat'],
  trader: ['luckycoin', 'patched'],
  warship: ['pirateflag', 'oldbell'],
  whaler: ['cat', 'ghostlamp'],
  explorer: ['ghostlamp', 'wheel'],
};

export type Thing =
  | { kind: 'gear'; id: GearId; n: number }
  | { kind: 'rare'; id: RareId }
  | { kind: 'map' }
  | { kind: 'chart'; area: number }
  /** (Sea 51) Gold, paid already: a chest's on an island's shore. */
  | { kind: 'gold'; n: number };

export interface Raised {
  /** Which one: each later one's is larger. */
  readonly n: number;
  readonly thing: Thing;
  /** Where the wreck lies, and when it came up (seconds of play). */
  readonly x: number;
  readonly z: number;
  readonly at: number;
  /** E would put it on her; it goes aboard by itself; it is in her store, as her slots are full (`full`) or it was let pass; it is on her now. */
  how: 'ask' | 'aboard' | 'full' | 'store' | 'on';
  /** When that was settled. */
  since: number;
  /** The side of her the wreck lay on (+1 starboard). */
  readonly side: 1 | -1;
}

export interface Standing {
  readonly id: string;
  readonly ship: WreckShip;
  readonly x: number;
  readonly z: number;
  /** (Sea 51) One cast up on an island: how near she must come, and how high over the water its deck lies. */
  readonly reach?: number;
  readonly y?: number;
}
/** (Sea 51) Wrecks that others keep (../ashore: cast up on the islands): those with something in them, and one emptied. */
export interface MoreWrecks {
  standing(): readonly Standing[];
  finish(id: string): boolean;
}
/** (Sea 51) What the other rules ask of the wrecks: a thing brought to her as a wreck's is, going aboard by itself; wrecks of theirs. */
export interface WrecksIn {
  bring(thing: Thing, x: number, z: number): void;
  also(more: MoreWrecks): void;
}
const byCtx = new WeakMap<object, WrecksIn>();
export const wrecksIn = (ctx: object): WrecksIn | null => byCtx.get(ctx) ?? null;

export interface Wrecks {
  /** The wrecks standing in the world with something in them. */
  readonly standing: readonly Standing[];
  /** What has come up in the last seconds, the oldest first. */
  readonly raised: readonly Raised[];
  /** The one E is for now, or null. */
  readonly asking: Raised | null;
  /** Seconds of play now. */
  readonly now: number;
  /** When a raider last turned away from the pirate's flag (−1: never). */
  readonly ran: number;
  /** Wrecks that have given her something. */
  readonly n: number;
  /** A net waits for her in a wreck she has seen: none need be bought. */
  readonly netWaits: boolean;
  /** Puts it on the ship she steers. */
  put(): boolean;
  /** (A prepared scene, a test) So many wrecks have given her something. */
  count(n: number): void;
}

const has = (list: readonly unknown[] | undefined, id: unknown): boolean => !!list && list.includes(id);

export default defineRules<{ n: number }, Wrecks>({
  name: 'wrecks',
  read(saved) {
    const n = (saved && typeof saved === 'object' ? (saved as { n?: unknown }) : {}).n;
    return { n: typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0 };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let raised: Raised[] = [], standing: Standing[] = [], look = 0, last = -1, more: MoreWrecks | null = null;
    const seen = new WeakSet<object>();
    const shop = (): GearBag | null => (s.content.shop as GearBag | undefined) ?? null;
    const keyOf = (q: FoeCraft): string => shipKey(q.kind === 'first' || typeof q.ship !== 'number' ? 'first' : q.ship);

    const stand = (): Standing[] => {
      const out: Standing[] = [];
      for (const f of ctx.findsById.values()) if (f.kind === 'wreck' && !s.salvaged.includes(f.id)) out.push({ id: f.id, ship: shipOf(f.id), x: f.x + 0.5, z: f.z + 0.5 });
      const places = placesOf(ctx);
      for (const p of places?.all() ?? []) {
        if (p.kind !== 'wreck' || places!.done(p.id)) continue;
        const at = spotOf(p);
        out.push({ id: p.id, ship: shipOf(p.id), x: at.x + 0.5, z: at.z + 0.5 });
      }
      out.push(...(more?.standing() ?? []));
      return out;
    };

    const choose = (ship: WreckShip, craft: FoeCraft, x: number, z: number): Thing => {
      const b = shop(), key = keyOf(craft), kind = craft.kind as GearKind;
      const want = (id: GearId): boolean => !(b?.store[id] ?? 0) && !has(b?.on[key], id) && (id !== 'net' || (!hasNet(b, key) && !boatOf(craft.kind)?.nets)) && (!GEAR[id].kinds || GEAR[id].kinds!.includes(kind));
      const nets = b && (Object.values(b.on).some((on) => on.includes('net')) || (b.store.net ?? 0) > 0 || hasRare(b, 'goldnet'));
      if (bag.n === 0 && !nets && want('net')) return { kind: 'gear', id: 'net', n: 1 };
      if ((bag.n + 1) % WRECKS.rare === 0) {
        const left = [...HAD[ship], ...RARES].find((id) => !hasRare(b, id) && !isSold(ctx.s.content, id));
        if (left) return { kind: 'rare', id: left };
      }
      if (ship === 'explorer') {
        if (treasureOf(ctx)?.give()) return { kind: 'map' };
        const area = areasIn(ctx)?.chart(x, z) ?? null;
        if (area !== null) return { kind: 'chart', area };
      }
      const next = GIVES[ship].find(want);
      if (next) return { kind: 'gear', id: next, n: 1 };
      if (ship === 'whaler' && (b?.store.spear ?? 0) === 0) return { kind: 'gear', id: 'spear', n: WRECKS.spears };
      return { kind: 'gear', id: 'firework', n: WRECKS.rockets };
    };

    const raise = (thing: Thing, x: number, z: number, her: { x: number; z: number; heading: number }, craft: FoeCraft): void => {
      const [fx, fz] = directionOf(her.heading), side = (x - her.x) * -fz + (z - her.z) * fx >= 0 ? 1 : -1;
      const b = shop(), key = keyOf(craft), kind = craft.kind as GearKind;
      let how: Raised['how'] = 'aboard';
      if (thing.kind === 'rare') {
        b?.rare.push(thing.id);
        how = 'ask';
      } else if (thing.kind === 'gear' && b) {
        giveGear(b, thing.id, thing.n);
        if (thing.id === 'spear') for (let i = 0; i < thing.n; i++) fitGear(b, 'spear', key, kind);
        else if (thing.id !== 'firework') how = fitWhy(b, thing.id, key, kind) === null ? 'ask' : 'full';
      }
      raised = [...raised, { n: (last = Math.max(s.played, last + 0.001)), thing, x, z, at: s.played, how, since: s.played, side }];
      ctx.emit('changed', null);
    };
    /** A wreck's: what is in it is chosen as it comes up. */
    const empty = (ship: WreckShip, x: number, z: number, her: { x: number; z: number; heading: number }, craft: FoeCraft): void => {
      const thing = choose(ship, craft, x, z);
      bag.n++;
      raise(thing, x, z, her, craft);
    };
    byCtx.set(ctx, {
      bring(thing, x, z) {
        const h = atHelmOf(ctx);
        if (h?.craft) raise(thing, x, z, h, h.craft);
      },
      also: (m) => void (more = m),
    });

    // ── the pirate's flag ──
    let ran = -1, flagIn: number = FLAG.first, from = { id: '', taken: 0 }, until = -1;
    hideShips(ctx, 'pirate-flag', () => s.played < until);
    const flag = (dt: number, x: number, z: number): void => {
      if ((flagIn -= dt) > 0 && s.played >= until) return;
      const near = foesOf(ctx).filter((f) => f.afloat && enemy(f)).map((f) => ({ f, d: Math.hypot(f.x - x, f.z - z) })).sort((a, b) => a.d - b.d);
      if (s.played < until) {
        // (It is fired on: it fights again.)
        const f = near.find((q) => q.f.id === from.id)?.f;
        if (f && f.taken > from.taken) until = -1;
        return;
      }
      flagIn = 2;
      const one = near.find((q) => q.f.armed && SMALL.includes(q.f.owner));
      if (!one || one.d > FLAG.sees || one.f.taken > 0 || near.some((q) => q.d < FLAG.big && q.f.armed && !SMALL.includes(q.f.owner))) return;
      from = { id: one.f.id, taken: one.f.taken };
      ran = s.played;
      until = s.played + FLAG.gone;
      flagIn = FLAG.every;
    };

    const api: Wrecks = {
      get standing() {
        return standing;
      },
      get raised() {
        return raised;
      },
      get asking() {
        return raised.find((r) => r.how === 'ask' && s.played - r.at >= WRECKS.up) ?? null;
      },
      get now() {
        return s.played;
      },
      get ran() {
        return ran;
      },
      get n() {
        return bag.n;
      },
      get netWaits() {
        return bag.n === 0 && standing.some((w) => s.seen.includes(w.id));
      },
      put() {
        const r = api.asking, h = atHelmOf(ctx), b = shop();
        if (!r || !h?.craft || !b) return false;
        const key = keyOf(h.craft);
        if (r.thing.kind === 'gear' && !fitGear(b, r.thing.id, key, h.craft.kind as GearKind)) return false;
        if (r.thing.kind === 'rare' && r.thing.id === 'patched') b.looks[key] = { ...b.looks[key], dye: PATCHED };
        r.how = 'on';
        r.since = s.played;
        ctx.emit('changed', null);
        return true;
      },
      count(n) {
        bag.n = n;
      },
    };

    return {
      api,
      tick(dt) {
        let changed = false;
        if ((look -= dt) <= 0) {
          look = 0.5;
          standing = stand();
        }
        const h = atHelmOf(ctx);
        if (h?.craft && h.craft.kind !== 'dinghy') {
          for (const w of standing) {
            const own = ctx.findsById.has(w.id);
            if (Math.hypot(w.x - h.x, w.z - h.z) > (w.reach ?? (own ? WRECKS.reach : WRECKS.place))) continue;
            standing = standing.filter((q) => q !== w);
            if (own) {
              if (!s.seen.includes(w.id)) s.seen.push(w.id);
              s.salvaged.push(w.id);
            } else if (!more?.finish(w.id)) placesOf(ctx)?.finish(w.id);
            empty(w.ship, w.x, w.z, h, h.craft);
            changed = true;
          }
          for (const t of wrecksTaken(ctx)) {
            if (!t.wreck.ship || seen.has(t)) continue;
            seen.add(t);
            empty(t.wreck.ship, t.wreck.x, t.wreck.z, h, h.craft);
            changed = true;
          }
        }
        if (h && hasRare(shop(), 'pirateflag')) flag(dt, h.x, h.z);
        for (const r of raised)
          if (r.how === 'ask' && (s.played - r.at > WRECKS.asks || !h)) {
            // (Let pass: a thing for a slot stays in her store; a find goes up by itself.)
            r.how = r.thing.kind === 'rare' ? 'on' : 'store';
            r.since = s.played;
            changed = true;
          }
        if (raised.length && s.played - raised[0]!.at > WRECKS.gone) raised = raised.slice(1);
        return changed;
      },
    };
  },
});
