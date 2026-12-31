// Hunts (Home 44). Derek, 2026-12-30: "have some of them be more dynamic… sinking ships is good, finding animals is good… i could
// go any direction". A few small things to do at sea, three on offer at a time, done anywhere and her own way. Pure. Owner: Home.
//
//   counted    each as she plays, whether she picked it or not. What another's rules count already (fish, wrecks, sharks) is read
//              from their own bags; foes that fall to her are told by foes.ts `onFell`; what she must be near or in (a whale, a
//              storm) is told each frame by ./hunts.show.ts (`look`)
//   paid       on the spot, by her stage of the game as it was offered (PAY.hunts), beside what the thing itself pays
//   the next   another kind at once: never the one just done, never one she cannot do with the ships, gear and waters she has.
//              One she let go is away HUNT.rest seconds before another comes
//   found      an animal she hunts turns up within a few minutes: the deck tries it first (deck.rules.ts `seekInDeck`), a whale
//              comes sooner and stays up for her (../life/sealife.show.ts `wants`)
//
// Its bag (`state.content.hunts`): the hunts on offer (kind, number, how many of how many, its gold), the kinds done or let go last,
// when the empty places are filled again, and how many were ever offered. Broken or not there, it is empty.

import { key } from '@/core/grid';
import { rand } from '@/core/rand';
import { enemy, foesOf, onFell, type Arm, type Foe } from '@/empire/lights/fighting/foes';
import { gunsWith, levelsOf } from '@/empire/lights/sea/upgrades';
import { fitted, hasNet } from '@/empire/lights/sea/gear';
import { at, PAY, stageWith, waterAt, type ByStage, type Stage } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { bagOf, num, whole } from '../met/kit/beast';
import { seekInDeck } from '../met/deck/deck.rules';
import { WHIRLPOOLS } from '../hostile/whirlpool/whirlpool.rules';
import { mayEnter } from '../race/dock';

export const HUNT = {
  on: 3,
  /** Seconds of play before another comes for one she let go. */
  rest: 90,
  /** Kinds done or let go last that others come before. */
  past: 4,
  /** Seconds of play between two looks at what others count. */
  look: 0.4,
  /** An armed foe this near is one she fights (its fight began when it first was), and forgotten this far off. */
  fight: 30,
  off: 60,
  /** A whale or seals this near (columns) are met. */
  near: 7,
  /** A manta this near for `glide` seconds; dolphins at her bow for `ride`. */
  manta: 6.5,
  glide: 2,
  ride: 8,
  /** Seconds in the thick of a storm before being out of it again is having ridden it out. */
  storm: 8,
  /** Seconds this far into a whirlpool's pull (0 its rim, 1 its eye) before sailing clear counts. */
  swirl: 2.5,
  pull: 0.22,
  /** Sails taken before the first hunts are offered: the start is the guide's. */
  voyages: 3,
} as const;

type Group = 'fight' | 'animal' | 'sea';
interface Kind {
  group: Group;
  /** Its pay, in hunts. */
  worth: number;
  /** How many, by her stage. */
  of: ByStage;
  /** The least stage it is offered at. */
  from: Stage;
  /** The deck's entry that brings it. */
  deck?: string;
}
const one: ByStage = [1, 1, 1, 1, 1];
export const KINDS = {
  ships: { group: 'fight', worth: 1, of: [1, 2, 3, 3, 4], from: 2 },
  unhurt: { group: 'fight', worth: 1.2, of: one, from: 2 },
  mortar: { group: 'fight', worth: 1.2, of: one, from: 2 },
  missile: { group: 'fight', worth: 1.5, of: one, from: 2 },
  plane: { group: 'fight', worth: 1.3, of: one, from: 2 },
  towers: { group: 'fight', worth: 1.3, of: [1, 1, 2, 2, 3], from: 2 },
  sharks: { group: 'fight', worth: 0.9, of: [2, 2, 3, 3, 3], from: 1, deck: 'sharks' },
  swordfish: { group: 'fight', worth: 0.9, of: [1, 2, 3, 3, 3], from: 1, deck: 'swordfish' },
  crab: { group: 'fight', worth: 1.2, of: one, from: 2, deck: 'crab' },
  whale: { group: 'animal', worth: 1, of: one, from: 2 },
  dolphins: { group: 'animal', worth: 0.7, of: one, from: 1, deck: 'dolphins' },
  turtle: { group: 'animal', worth: 1.1, of: one, from: 1, deck: 'old-turtle' },
  manta: { group: 'animal', worth: 0.9, of: one, from: 1, deck: 'manta' },
  seals: { group: 'animal', worth: 0.7, of: one, from: 1 },
  fish: { group: 'sea', worth: 0.7, of: [1, 2, 2, 3, 3], from: 1 },
  wrecks: { group: 'sea', worth: 0.9, of: [1, 1, 2, 2, 2], from: 1 },
  chest: { group: 'sea', worth: 0.7, of: one, from: 1 },
  float: { group: 'sea', worth: 0.7, of: [4, 5, 6, 6, 6], from: 1 },
  castaways: { group: 'sea', worth: 0.8, of: one, from: 1, deck: 'castaways' },
  storm: { group: 'sea', worth: 1.2, of: one, from: 2, deck: 'squall' },
  whirlpool: { group: 'sea', worth: 1.5, of: one, from: 3 },
  race: { group: 'sea', worth: 1.3, of: one, from: 1 },
} as const satisfies Record<string, Kind>;
export type HuntKind = keyof typeof KINDS;
export const HUNT_KINDS = Object.keys(KINDS) as HuntKind[];
const kindOf = (k: HuntKind): Kind => KINDS[k];

/** Whose foes are ships to sink. (A town's own at peace are not; nor what swims.) */
const SHIPS: ReadonlySet<string> = new Set(['longship', 'sloop', 'warship', 'warships', 'red-pair', 'iron-fleet', 'grey-navy', 'harpooners', 'town-attack', 'town-guards', 'route-raid', 'raider', 'jobs']);
const isShip = (f: Foe): boolean => f.afloat && !f.passes && SHIPS.has(f.owner);
const ARMS: Readonly<Record<Arm, HuntKind>> = { mortar: 'mortar', missile: 'missile', plane: 'plane' };

export interface Hunt {
  readonly k: HuntKind;
  /** Its number: no two hunts ever have the same. */
  readonly n: number;
  readonly have: number;
  readonly of: number;
  readonly gold: number;
}
/** What only the drawing knows: how many there still are in water her ships are made for, and whether she sails cold water now. */
export interface Around {
  towers: number;
  wrecks: number;
  chests: number;
  /** Island chests opened, ever. */
  opened: number;
  cold: boolean;
}
/** What is by her this frame, she at the helm: columns to it (null: none), how deep in a storm, how far into a whirlpool. */
export interface Near {
  x: number;
  z: number;
  whale: number | null;
  seals: number | null;
  manta: number | null;
  dolphins: boolean;
  storm: number;
  pull: number;
}
export interface Hunts {
  readonly on: readonly Hunt[];
  /** She hunts this kind now. */
  wants(k: HuntKind): boolean;
  /** The hunt of this number was done (this sitting). */
  done(n: number): boolean;
  /** She lets one go. */
  drop(n: number): void;
  around(a: Around): void;
  /** Each frame; null: she is not at the helm. */
  look(dt: number, near: Near | null): void;
}

interface Bag {
  on: { k: HuntKind; n: number; have: number; of: number; gold: number }[];
  past: HuntKind[];
  waits: number[];
  n: number;
}
const isKind = (k: unknown): k is HuntKind => typeof k === 'string' && Object.hasOwn(KINDS, k);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** What the other rules have counted of each kind, ever. */
const TALLY: Partial<Record<HuntKind, (c: Record<string, unknown>) => number>> = {
  towers: (c) => list(bagOf(c.towers).taken).length,
  sharks: (c) => whole(bagOf(c.sharks).beaten),
  swordfish: (c) => whole(bagOf(c.swordfish).shot),
  crab: (c) => whole(bagOf(c.crab).beaten),
  turtle: (c) => whole(bagOf(c['old-turtle']).gifts),
  fish: (c) => whole(bagOf(c.fishing).caught),
  wrecks: (c) => whole(bagOf(c.wrecks).n),
  castaways: (c) => (whole(bagOf(c.castaways).aboard) > 0 ? 1 : 0),
  float: (c) => {
    let n = 0;
    for (const v of Object.values(bagOf(bagOf(c.afloat).took))) for (let m = whole(list(v)[0]); m > 0; m >>>= 1) n += m & 1;
    return n;
  },
  race: (c) => whole(bagOf(c.race).won) + Object.values(bagOf(bagOf(c.race).races)).reduce<number>((n, r) => n + whole(bagOf(r).won), 0),
};

export default defineRules<Bag, Hunts>({
  name: 'hunts',
  read(saved) {
    const o = bagOf(saved), on: Bag['on'] = [];
    for (const v of list(o.on)) {
      const h = bagOf(v), of = whole(h.of), have = whole(h.have), n = whole(h.n);
      if (on.length < HUNT.on && isKind(h.k) && of > 0 && of <= 20 && have < of && !on.some((q) => q.k === h.k || q.n === n)) on.push({ k: h.k, n, have, of, gold: Math.min(1e5, whole(h.gold)) });
    }
    return {
      on,
      past: list(o.past).filter(isKind).slice(0, HUNT.past),
      waits: list(o.waits).filter((t): t is number => typeof t === 'number' && Number.isFinite(t)).slice(0, HUNT.on),
      n: Math.max(whole(o.n), ...on.map((h) => h.n + 1)),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s, done = new Set<number>(), was = new Map<HuntKind, number>(), met = new Map<string, number>();
    let round: Around | null = null, looked = -Infinity, hits = -1, hurtAt = -Infinity;
    const time = { dolphins: 0, manta: 0, storm: 0, pull: 0 };
    let here: { x: number; z: number } | null = null;
    const wants = (k: HuntKind): boolean => bag.on.some((h) => h.k === k);
    const changed = (): void => ctx.emit('changed', null);

    const past = (k: HuntKind): void => void (bag.past = [k, ...bag.past.filter((q) => q !== k)].slice(0, HUNT.past));
    const count = (k: HuntKind, n = 1): void => {
      const h = bag.on.find((q) => q.k === k);
      if (!h || !(n > 0)) return;
      h.have = Math.min(h.of, h.have + n);
      if (h.have >= h.of) {
        bag.on = bag.on.filter((q) => q !== h);
        past(k);
        done.add(h.n);
        const p = here ?? { x: s.fire.x ?? 0, z: s.fire.z ?? 0 };
        ctx.payGold(h.gold, key(Math.max(0, Math.floor(p.x)), 0, Math.max(0, Math.floor(p.z))), 'salvage');
      }
      changed();
    };

    const ships = (): { kind: string; id: string }[] => [...(s.boatRepaired ? [{ kind: 'first', id: 'first' }] : []), ...s.ships.filter((q) => q.state !== 'building').map((q) => ({ kind: q.kind as string, id: String(q.id) }))];
    /** Has she what it takes, now? `fresh`: it is about to be offered. */
    const can = (k: HuntKind, stage: Stage, fresh: boolean): boolean => {
      const c = s.content, mine = ships();
      if (stage < kindOf(k).from) return false;
      const left = (n: number): boolean => n >= (fresh ? at(kindOf(k).of, stage) : 1);
      switch (k) {
        case 'mortar':
          return mine.some((q) => fitted(c.shop, q.id, 'mortar'));
        case 'missile':
          return mine.some((q) => q.kind === 'submersible');
        case 'plane':
          return list(bagOf(c.planes).have).length > 0;
        case 'sharks':
        case 'swordfish':
        case 'crab': {
          const gun = bagOf(c.gun);
          return mine.some((q) => (q.kind === 'first' ? gun.fitted === true : gunsWith((SHIP_WAR.guns as Record<string, number>)[q.kind] ?? 0, levelsOf(s.sea?.up, q.id)) > 0) || list(bagOf(gun.fits)[q.kind === 'first' ? 'first' : `${q.kind}-${q.id}`]).length > 0);
        }
        case 'fish':
          return mine.some((q) => q.kind === 'smack' || hasNet(c.shop, q.id));
        case 'towers':
          return !!round && left(round.towers);
        case 'wrecks':
          return !!round && left(round.wrecks);
        case 'chest':
          return !!round && left(round.chests);
        case 'seals':
          return !fresh || round?.cold === true;
        case 'whirlpool': {
          const seen = list(bagOf(c.whirlpool).seen), f = s.fire;
          return WHIRLPOOLS.some((p) => seen.includes(p.id) && waterAt(Math.hypot(p.x - (f.x ?? 0), p.z - (f.z ?? 0))) <= stage);
        }
        case 'race':
          return bagOf(c.race).seen === true && mine.some((q) => mayEnter(q.kind));
        default:
          return true;
      }
    };

    /** The start is over: she has sailed a few times, and brought the shipwrecked home. */
    const begun = (): boolean => {
      const r = bagOf(s.content.rescue).state;
      return s.boatRepaired && r !== 'waiting' && r !== 'aboard' && (s.chapter >= 4 || whole(bagOf(s.content.deck).voyages) >= HUNT.voyages);
    };
    /** Another in an empty place: of a sort she has none of, and not lately done; never the one just done. */
    const offer = (stage: Stage): boolean => {
      const all = HUNT_KINDS.filter((k) => !wants(k) && k !== bag.past[0] && can(k, stage, true));
      const other = all.filter((k) => !bag.on.some((h) => kindOf(h.k).group === kindOf(k).group));
      const pool = [other.filter((k) => !bag.past.includes(k)), other, all.filter((k) => !bag.past.includes(k)), all].find((p) => p.length > 0);
      if (!pool) return false;
      const n = bag.n++, k = pool[Math.floor(rand(seed, 'hunts', n) * pool.length)]!, q = kindOf(k), pay = at(PAY.hunts, stage) * q.worth;
      const step = pay < 200 ? 5 : pay < 1000 ? 10 : 50;
      bag.on.push({ k, n, have: 0, of: at(q.of, stage), gold: Math.round(pay / step) * step + (k === 'missile' ? PAY.huntMissile : 0) });
      was.delete(k);
      return true;
    };

    onFell(ctx, (f, arm) => {
      if (!isShip(f)) return;
      count('ships');
      if (arm) count(ARMS[arm]);
      readHits();
      if (hurtAt < (met.get(f.id) ?? s.played)) count('unhurt');
      met.delete(f.id);
    });
    /** Her ships' hits as the duel keeps them: more than before, and she was hit just now. */
    function readHits(): void {
      const n = Object.values(bagOf(bagOf(s.content.duel).hits)).reduce<number>((a, v) => a + num(v, 0), 0);
      if (hits >= 0 && n > hits) hurtAt = s.played;
      hits = n;
    }
    seekInDeck(ctx, () => bag.on.flatMap((h) => kindOf(h.k).deck ?? []));

    return {
      tick() {
        if (s.played - looked < HUNT.look && s.played >= looked) return false;
        looked = s.played;
        for (const h of [...bag.on]) {
          const n = h.k === 'chest' ? round?.opened : TALLY[h.k]?.(s.content);
          if (n === undefined) continue;
          const had = was.get(h.k);
          was.set(h.k, n);
          if (had !== undefined && n > had) count(h.k, n - had);
        }
        if (wants('unhurt')) {
          readHits();
          for (const f of here ? foesOf(ctx) : []) {
            if (!isShip(f) || !enemy(f)) continue;
            const d = Math.hypot(f.x - here!.x, f.z - here!.z);
            if (d > HUNT.off) met.delete(f.id);
            else if (d <= HUNT.fight && !met.has(f.id)) met.set(f.id, s.played);
          }
        } else if (met.size) met.clear();
        if (!round || !begun()) return false;
        const stage = stageWith(s.ships), n = bag.on.length;
        bag.on = bag.on.filter((h) => can(h.k, stage, false));
        let moved = bag.on.length !== n;
        bag.waits = bag.waits.filter((t) => t > s.played && t <= s.played + HUNT.rest);
        while (bag.on.length + bag.waits.length < HUNT.on && offer(stage)) moved = true;
        return moved;
      },
      api: {
        get on() {
          return bag.on;
        },
        wants,
        done: (n) => done.has(n),
        drop(n) {
          const h = bag.on.find((q) => q.n === n);
          if (!h) return;
          bag.on = bag.on.filter((q) => q !== h);
          past(h.k);
          bag.waits.push(s.played + HUNT.rest);
          changed();
        },
        around: (a) => void (round = a),
        look(dt, near) {
          here = near && { x: near.x, z: near.z };
          if (!near) return void Object.assign(time, { dolphins: 0, manta: 0, storm: 0, pull: 0 });
          const by = (d: number | null, r: number): boolean => d !== null && d <= r;
          if (by(near.whale, HUNT.near)) count('whale');
          if (by(near.seals, HUNT.near)) count('seals');
          time.dolphins = near.dolphins ? time.dolphins + dt : 0;
          if (time.dolphins >= HUNT.ride) count('dolphins');
          time.manta = by(near.manta, HUNT.manta) ? time.manta + dt : 0;
          if (time.manta >= HUNT.glide) count('manta');
          // (In it long enough, and then out of it, still afloat.)
          if (near.storm > 0.5) time.storm += dt;
          else if (near.storm < 0.05) {
            if (time.storm >= HUNT.storm) count('storm');
            time.storm = 0;
          }
          if (near.pull > HUNT.pull) time.pull += dt;
          else if (near.pull <= 0) {
            if (time.pull >= HUNT.swirl) count('whirlpool');
            time.pull = 0;
          }
        },
      },
    };
  },
});
