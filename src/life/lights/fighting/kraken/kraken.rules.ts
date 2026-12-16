// The kraken (Fighting, order 14; Derek, 2026-12-16: "After you get guns, sometimes there'll be sea monsters … an
// octopus comes out of the water, or a kraken, and you have to shoot it to kill it, and it'll go away"). Pure.
//
// A thing met at sea, dealt by the deck (../../sea/met/deck/deck.rules.ts) like the squall, but only when:
//   - she sails a ship with a gun aboard (the first boat's fitted long gun, any shipyard ship's built-in guns);
//   - it is not her first sail out (her helm taken KRAKEN.sails times at least, counted here);
//   - she is KRAKEN.away columns or more from her home berth;
//   - the last kraken ended KRAKEN.rest seconds of play ago or more;
//   - she has KRAKEN.lampRoom columns of her lamp's reach left past where she is (no fight in the heavy sea);
//   - there is open water round her for it.
// It rises round her where she is, not ahead: the water darkens and churns (KRAKEN.churn seconds), then four to six
// arms rise in a ring KRAKEN.ring columns round her (one more for each ship of her fleet seen, to six), and its head
// lies KRAKEN.headOff columns off her bow, only its brow and eyes out of the water.
//
// The fight is the game's own: each arm is a foe (src/empire/lights/fighting/foes.ts) her hand's gun, her fleet's
// guns and any gun at all fire at, KRAKEN.armHits hits each. Every KRAKEN.every seconds the arm nearest where she
// is rears up for KRAKEN.rear seconds over a spot, a red ring drawing tight on the water (where she lies as it rears;
// the first blow and every other one KRAKEN.near short of her, a warning that hurts nobody), then slams down on it: a
// ship of hers whose middle lies within KRAKEN.blow columns of the spot takes a hit as a ball's
// (the duel's hull, her Hull upgrades and all: `hurtShip`). A ship under way is out from under it; one lying still
// to aim must get under way. A hit on the rearing arm
// makes it flinch and drop the blow. An arm left more than KRAKEN.leash columns behind her dives and rises again
// round her (KRAKEN.diving at most at once), never farther than KRAKEN.tether from its head, and its head swims
// after her at KRAKEN.swim columns a second: she cannot stand off and shoot, but she can outsail it.
// With every arm beaten its head rears out of the water (KRAKEN.headRise seconds) and is a foe too, KRAKEN.headHits
// hits; the last drives it under (KRAKEN.headSink seconds) and the water clears: the kraken is driven off. It leaves
// its hoard floating where its head went down, wreckage of the ships it took (the pickup: ../wreckage, sailed
// through for gold and Blocks), and the first time it is driven off every ship of hers that fought takes
// KRAKEN.hull more level of Hull, free (the kraken's hide; Sea's upgrades, `s.sea.up`, to the top at most).
//
// Fleeing ends it too: the head KRAKEN.flee columns behind her gives up and every arm goes under (no hoard). Her
// ship sunk (the duel's, order 12) or the helm left, the deck cuts it short.
//
// Its bag (`state.content.kraken`): her sails counted, krakens met and driven off, when the last ended (seconds of
// play), and only in a prepared scene's save `prep` ('won': it is dealt at its last moment). The fight itself is not
// saved: closing the game, it is gone.

import { rand } from '@/core/rand';
import { atHelmOf, shipsSeen, type FoeCraft, type FoeClaim } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { craftUpKey, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { lampOf } from '@/empire/lights/sea/water';
import { directionOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { hurtShip } from '../duel/duel.rules';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { joinDeck, type Her } from '../../sea/met/deck/deck.rules';

export const KRAKEN = {
  /** Never on her first sail out: her helm taken this many times at least. */
  sails: 2,
  /** Seconds of play between one kraken's end and the next, at least. */
  rest: 300,
  /** Columns from her home berth, at least. */
  away: 45,
  /** Arms: this many with her ship alone, one more for each ship of her fleet seen, this many at most. */
  arms: 4,
  most: 6,
  /** Arms rise this many columns from her middle (between), at least `apart` apart, and `clear` from the head. */
  ring: [3.8, 5.4] as readonly [number, number],
  apart: 2.4,
  clear: 2.6,
  /** The head lies this many columns off her bow. */
  headOff: 7.5,
  /** Seconds: the water churns before the first arm; one arm after another; an arm rising. */
  churn: 1.2,
  stagger: 0.45,
  rise: 1.5,
  /** Seconds an arm rears over its spot, comes down on it, lies there, and lifts again. */
  rear: 1.6,
  slam: 0.3,
  lie: 0.9,
  lift: 0.8,
  /** Seconds an arm takes to dive, and lies under before it rises again round her. */
  dive: 1.0,
  under: 1.6,
  /** Seconds a beaten arm sinks; the head rears out, and sinks at the last. */
  beaten: 1.8,
  headRise: 2.0,
  headSink: 2.6,
  /** Hits an arm takes, and the head. */
  armHits: 2,
  headHits: 2,
  /** Its radius as a foe: an arm's, the head's (columns). */
  armR: 0.95,
  headR: 1.7,
  /** Seconds after the first arm stands before the first blow, and between blows. */
  first: 2.5,
  every: 7,
  /** Seconds a hit on the rearing arm holds the next blow off. */
  flinch: 1.5,
  /** Columns from its foot an arm reaches. */
  reach: 6.5,
  /** Columns from her ship's middle within which the blow hits: it falls where she lay as the arm reared, so a ship under way is out from under it, one lying still must get under way. */
  blow: 1.1,
  /** Every other blow (the first of all too) falls this many columns short of her, toward its arm: a warning, a splash over her. */
  near: 2.6,
  /** An arm farther than this from her dives and rises round her; at most `diving` under at once. */
  leash: 11,
  diving: 2,
  /** Columns a second its head swims after her, to lie `headOff` from her (slower than any ship under full sail). */
  swim: 1.4,
  /** Its arms rise again no farther than this from its head. */
  tether: 13,
  /** She is this many columns from its head: it gives up. Seconds till it is all under then (its dive's and a little). */
  flee: 26,
  fled: 1.2,
  /** Its hoard: pieces of wreckage round where its head went down, each this much; more the first time. */
  hoard: { pieces: 3, gold: 40, blocks: 4 },
  firstHoard: { pieces: 4, gold: 50, blocks: 6 },
  /** Columns from the head its hoard floats. */
  spread: 2.2,
  /** Hull levels each ship of hers that fought takes the first time it is driven off (the kraken's hide). */
  hull: 1,
  /** Columns of her lamp's reach she must have left past where she is (room to fight without the heavy sea). */
  lampRoom: 15,
  /** Open water this many columns round her for it to rise (sampled on rings). */
  room: 7,
  tries: 24,
  /** Seconds a told thing stays readable for the drawing. */
  kept: 8,
} as const;

export type ArmPhase = 'wait' | 'rise' | 'up' | 'rear' | 'slam' | 'lie' | 'lift' | 'dive' | 'under' | 'beaten' | 'gone';
export type HeadPhase = 'lurk' | 'dive' | 'rise' | 'up' | 'sink' | 'gone';

export interface Arm {
  i: number;
  /** Its foot on the water (columns). */
  x: number;
  z: number;
  phase: ArmPhase;
  /** Seconds in its phase. */
  pt: number;
  taken: number;
  /** Seconds of the fight it was last hit (-Infinity: never). */
  hitAt: number;
  /** Where it rears over and comes down (columns), while it rears, slams, lies there and lifts from it; `short`: a warning, short of her. */
  aim: { x: number; z: number; short?: boolean } | null;
}

export interface Head {
  x: number;
  z: number;
  phase: HeadPhase;
  pt: number;
  taken: number;
  hitAt: number;
}

/** The kraken up now (not saved). */
export interface KrakenNow {
  /** Krakens met, counted, this one included (its foes' ids: `kraken-<n>-…`). */
  n: number;
  /** Seconds since it was dealt. */
  t: number;
  arms: Arm[];
  head: Head;
  /** It is ending: driven off (its head going under) or given up (she fled); since when (seconds of the fight). */
  ending: 'won' | 'fled' | null;
  endAt: number;
  /** Blows struck, counted (the first, and every other one, falls short of her). */
  blows: number;
}

/** What the drawing says: the rising, a blow on her (or a miss), an arm or the head hit and beaten, the end, the hide. */
export interface KrakenTold {
  what: 'up' | 'blow' | 'miss' | 'hit' | 'arm-beaten' | 'head' | 'won' | 'fled' | 'hide';
  /** Seconds of play. */
  at: number;
  x: number;
  z: number;
  /** Which ship took the blow (her craft's key), or how many ships took the hide. */
  ship?: string;
  n?: number;
}

interface KrakenBag {
  sails: number;
  met: number;
  won: number;
  /** When the last ended (seconds of play), or null: never met. */
  last: number | null;
  /** A prepared scene's: the next dealt is at its last moment ('won'), or with its arms beaten and its head rearing up ('head'). */
  prep?: 'won' | 'head';
}

export interface Kraken {
  /** The kraken up now, or null. */
  readonly now: Readonly<KrakenNow> | null;
  /** Driven off, counted (0: the next is the first: the hand shows, the hide is given). */
  readonly won: number;
  readonly met: number;
  /** Seconds of play when the last ended, or null. */
  readonly last: number | null;
  /** What happened in the last KRAKEN.kept seconds. */
  readonly told: readonly KrakenTold[];
  /** Whether it would be dealt to her as she is (the deck's word, for the scenes and the tests). */
  may(her: Readonly<Her>): boolean;
  /** A prepared scene: the next kraken dealt is at its last moment (its last arm going under, its hoard afloat). */
  prepareWon(): void;
  /** A prepared scene: the next kraken dealt has its arms beaten already, its head rearing up out of the sea. */
  prepareHead(): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const ARMED_KINDS = SHIP_WAR.guns as Record<string, number>;

/** The arm's ids, and the head's, as foes. */
export const armId = (n: number, i: number): string => `kraken-${n}-arm-${i}`;
export const headId = (n: number): string => `kraken-${n}-head`;

/** An arm may be fired at: risen out of the water and not beaten. */
export const armStands = (a: Arm): boolean => (a.phase === 'rise' && a.pt >= KRAKEN.rise * 0.4) || a.phase === 'up' || a.phase === 'rear' || a.phase === 'slam' || a.phase === 'lie' || a.phase === 'lift';

export default defineRules<KrakenBag, Kraken>({
  name: 'kraken',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const whole = (v: unknown): number => Math.max(0, Math.floor(num(v, 0)));
    return {
      sails: whole(o.sails),
      met: whole(o.met),
      won: whole(o.won),
      last: typeof o.last === 'number' && Number.isFinite(o.last) ? o.last : null,
      ...(o.prep === 'won' || o.prep === 'head' ? { prep: o.prep } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let now: KrakenNow | null = null;
    let told: KrakenTold[] = [];
    let helm = false;
    /** Her last place and her way (columns a second), smoothed. */
    let was: { x: number; z: number } | null = null;
    let way = { x: 0, z: 0 };
    /** Seconds of the fight the next blow falls due (rearing begins). */
    let nextBlow = Infinity;
    /** The ships of hers that fought it (their crafts, by key). */
    const fought = new Map<string, FoeCraft>();

    const tell = (what: KrakenTold['what'], x: number, z: number, more: Partial<KrakenTold> = {}): void => {
      told.push({ what, at: s.played, x, z, ...more });
      if (told.length && told[0]!.at < s.played - KRAKEN.kept) told = told.filter((t) => t.at >= s.played - KRAKEN.kept);
    };
    const sea = (): ((x: number, z: number) => boolean) | null => craftSea(ctx.isWater, ctx.world);
    /** Open water at (x, z) and `r` columns round (sampled). */
    const wet = (x: number, z: number, r = 1): boolean => {
      const w = sea();
      if (!w) return !ctx.isWater; // (no sea told: tests' open water)
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!w(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    /** She has a gun aboard the ship she sails. */
    const armed = (her: Readonly<Her>): boolean => {
      const g = s.content.gun as { fitted?: boolean; fits?: Record<string, unknown> } | undefined;
      const craft = atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null };
      const key = craft.kind === 'first' || craft.kind === 'dinghy' ? craft.kind : `${craft.kind}-${craft.ship ?? 0}`;
      const fits = g && typeof g === 'object' && g.fits && typeof g.fits === 'object' ? g.fits[key] : null;
      if (Array.isArray(fits) && fits.length > 0) return true;
      if (her.kind === 'first') return !!g && g.fitted === true;
      if (her.kind === 'dinghy' || her.kind === 'skiff') return levelsOf(s.sea?.up, craftUpKey(craft)).guns > 0;
      return (ARMED_KINDS[her.kind] ?? 0) > 0;
    };
    /** Her craft at the helm (with its shipyard id, as the gun's act tells it). */
    const herCraft = (her: Readonly<Her>): FoeCraft => atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null };
    /** Her ships a blow may fall on: hers at the helm (always, as the deck tells her), and her fleet's afloat. */
    const ships = (her: Readonly<Her>): { craft: FoeCraft; key: string; x: number; z: number; heading: number }[] => {
      const mine = herCraft(her);
      const key = (c: FoeCraft): string => (c.kind === 'first' || c.kind === 'dinghy' ? c.kind : `${c.kind}-${c.ship ?? 0}`);
      const out = [{ craft: mine, key: key(mine), x: her.x, z: her.z, heading: her.heading }];
      for (const o of shipsSeen(ctx)) if (o.key !== out[0]!.key) out.push({ craft: o.craft, key: o.key, x: o.x, z: o.z, heading: o.heading });
      return out;
    };

    /** Where its arms and head may lie round her now (null: not water enough). `count`: arms wanted. */
    const layOut = (her: Readonly<Her>, count: number, k: number): { head: { x: number; z: number }; arms: { x: number; z: number }[] } | null => {
      const [fx, fz] = directionOf(her.heading);
      let head: { x: number; z: number } | null = null;
      for (const [a, sd] of [[1, 0], [0.85, 0.5], [0.85, -0.5], [0.5, 0.85], [0.5, -0.85], [0, 1], [0, -1], [-0.7, 0.7], [-0.7, -0.7], [-1, 0]] as const) {
        const x = her.x + (fx * a - fz * sd) * KRAKEN.headOff, z = her.z + (fz * a + fx * sd) * KRAKEN.headOff;
        if (wet(x, z, 2)) {
          head = { x, z };
          break;
        }
      }
      if (!head) return null;
      const arms: { x: number; z: number }[] = [];
      // (Over her bow and her beams, not astern: where she looks from her helm. Further tries anywhere.)
      const a0 = Math.atan2(fz, fx), arc = (Math.PI * 4) / 3;
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < KRAKEN.tries; j++) {
          const a = j >= 3 ? rand(seed, 'kraken', k, i, j, 'aa') * Math.PI * 2 : a0 - arc / 2 + (arc * (i + 0.5 + (j === 0 ? (rand(seed, 'kraken', k, i, 'j') - 0.5) * 0.5 : (j - 1.5) * 0.4))) / count;
          const r = KRAKEN.ring[0] + rand(seed, 'kraken', k, i, j, 'r') * (KRAKEN.ring[1] - KRAKEN.ring[0]);
          const x = her.x + Math.cos(a) * r, z = her.z + Math.sin(a) * r;
          if (!wet(x, z, 1)) continue;
          if (Math.hypot(x - head.x, z - head.z) < KRAKEN.clear) continue;
          if (arms.some((p) => Math.hypot(p.x - x, p.z - z) < KRAKEN.apart)) continue;
          arms.push({ x, z });
          break;
        }
      }
      return arms.length >= 3 ? { head, arms } : null;
    };
    const armsFor = (her: Readonly<Her>): number => Math.min(KRAKEN.most, KRAKEN.arms + Math.max(0, ships(her).length - 1));

    const may = (her: Readonly<Her>): boolean => {
      if (bag.sails < KRAKEN.sails || her.kind === 'dinghy') return false;
      if (bag.last !== null && s.played - bag.last < KRAKEN.rest) return false;
      if (Math.hypot(her.x - her.home.x, her.z - her.home.z) < KRAKEN.away) return false;
      if (!armed(her)) return false;
      if (her.dark(her.x, her.z) > lampOf(her.kind) - KRAKEN.lampRoom) return false;
      return layOut(her, armsFor(her), bag.met + 1) !== null;
    };

    const setArm = (a: Arm, phase: ArmPhase): void => {
      a.phase = phase;
      a.pt = 0;
      if (phase !== 'rear' && phase !== 'slam' && phase !== 'lie' && phase !== 'lift') a.aim = null;
    };
    const setHead = (h: Head, phase: HeadPhase): void => {
      h.phase = phase;
      h.pt = 0;
    };

    /** It is driven off: its hoard floats where its head went down, and the first time, the hide. */
    const won = (her: Readonly<Her>): void => {
      const k = now!;
      const first = bag.won === 0;
      bag.won++;
      const hoard = first ? KRAKEN.firstHoard : KRAKEN.hoard;
      for (let i = 0; i < hoard.pieces; i++) {
        const a = rand(seed, 'kraken', k.n, i, 'hoard') * Math.PI * 2 + (i * Math.PI * 2) / hoard.pieces;
        let x = k.head.x + Math.cos(a) * KRAKEN.spread * (i === 0 ? 0.3 : 1), z = k.head.z + Math.sin(a) * KRAKEN.spread * (i === 0 ? 0.3 : 1);
        if (!wet(x, z, 0)) [x, z] = [k.head.x, k.head.z];
        leaveWreck(ctx, x, z, { gold: hoard.gold, blocks: hoard.blocks });
      }
      tell('won', k.head.x, k.head.z);
      if (first) {
        // (The kraken's hide: every ship of hers that fought takes a level of Hull, free, to the top at most.)
        fought.set(ships(her)[0]!.key, herCraft(her));
        let n = 0;
        const up = s.sea?.up;
        if (up) {
          for (const c of fought.values()) {
            const key = craftUpKey(c);
            if (key === null) continue;
            const l = levelsOf(up, key);
            if (l.hull >= UPGRADE_TOP) continue;
            up[key] = { ...l, hull: Math.min(UPGRADE_TOP, l.hull + KRAKEN.hull) };
            n++;
          }
        }
        tell('hide', k.head.x, k.head.z, { n });
      }
      ctx.emit('changed', null);
    };
    const end = (): void => {
      now = null;
      bag.last = s.played;
      nextBlow = Infinity;
      fought.clear();
    };

    /** A new spot for an arm round where she will be (spread from the others), or null. */
    const spotNear = (k: KrakenNow, a: Arm, her: Readonly<Her>, ahead: number): { x: number; z: number } | null => {
      let px = her.x + way.x * ahead, pz = her.z + way.z * ahead;
      // (Tethered to its head: round the nearest point to her it may reach.)
      const off = Math.hypot(px - k.head.x, pz - k.head.z), most = KRAKEN.tether - KRAKEN.ring[1];
      if (off > most) [px, pz] = [k.head.x + ((px - k.head.x) * most) / off, k.head.z + ((pz - k.head.z) * most) / off];
      let best: { x: number; z: number; d: number } | null = null;
      for (let j = 0; j < 12; j++) {
        const ang = rand(seed, 'kraken', k.n, a.i, Math.floor(k.t * 10), j, 'spot') * Math.PI * 2;
        const r = KRAKEN.ring[0] + rand(seed, 'kraken', k.n, a.i, Math.floor(k.t * 10), j, 'spot-r') * (KRAKEN.ring[1] - KRAKEN.ring[0]);
        const x = px + Math.cos(ang) * r, z = pz + Math.sin(ang) * r;
        if (!wet(x, z, 1)) continue;
        let d = Math.hypot(x - k.head.x, z - k.head.z) - KRAKEN.clear;
        for (const o of k.arms) if (o !== a && o.phase !== 'gone' && o.phase !== 'under') d = Math.min(d, Math.hypot(x - o.x, z - o.z) - KRAKEN.apart);
        if (!best || d > best.d) best = { x, z, d };
      }
      return best && best.d > -1 ? best : null;
    };

    /**
     * One blow: the arm nearest where it falls rears over that spot. (Fighting 17) Its blows go round her ships, two
     * at each (the warning, then the one that hurts): hers at the helm first, then each ship of her fleet an arm
     * reaches, so her fleet is struck too. One no arm reaches is passed over for her.
     */
    const blow = (k: KrakenNow, her: Readonly<Her>): boolean => {
      const armNear = (x: number, z: number): { a: Arm; d: number } | null => {
        let best: { a: Arm; d: number } | null = null;
        for (const a of k.arms) {
          if (a.phase !== 'up') continue;
          const e = Math.hypot(a.x - x, a.z - z);
          if (e <= KRAKEN.reach && (!best || e < best.d)) best = { a, d: e };
        }
        return best;
      };
      const all = ships(her);
      const turn = all[Math.floor(k.blows / 2) % all.length]!;
      const on = armNear(turn.x, turn.z) ? turn : all[0]!;
      const tx = on.x, tz = on.z;
      const pick = armNear(tx, tz)?.a ?? null;
      if (!pick) return false;
      setArm(pick, 'rear');
      // (The first blow, and every other one, falls short of her toward its arm: the sea leaps beside her.)
      const short = k.blows % 2 === 0;
      k.blows++;
      const ux = pick.x - tx, uz = pick.z - tz, ul = Math.hypot(ux, uz) || 1;
      pick.aim = short ? { x: tx + (ux / ul) * Math.min(KRAKEN.near, ul * 0.6), z: tz + (uz / ul) * Math.min(KRAKEN.near, ul * 0.6), short: true } : { x: tx, z: tz };
      return true;
    };
    /** The blow comes down: every ship of hers whose middle lies within KRAKEN.blow of the spot takes a hit (a warning, none). */
    const land = (a: Arm, her: Readonly<Her>): void => {
      const p = a.aim!;
      let hit = false;
      for (const o of ships(her)) {
        if (p.short || Math.hypot(o.x - p.x, o.z - p.z) > KRAKEN.blow) continue;
        hit = true;
        fought.set(o.key, o.craft);
        hurtShip(ctx, o.craft, 1);
        tell('blow', p.x, p.z, { ship: o.key });
      }
      if (!hit) tell('miss', p.x, p.z);
    };

    const step = (dt: number, her: Readonly<Her>): boolean => {
      const k = now;
      if (!k) return false;
      k.t += dt;
      // Her way, from where she was (smoothed over about half a second).
      if (was && dt > 0) {
        const vx = (her.x - was.x) / dt, vz = (her.z - was.z) / dt;
        const f = Math.min(1, dt / 0.5);
        if (Math.hypot(vx, vz) < 20) way = { x: way.x + (vx - way.x) * f, z: way.z + (vz - way.z) * f };
      }
      was = { x: her.x, z: her.z };
      for (const o of ships(her)) if (!fought.has(o.key) && k.arms.some((a) => a.phase !== 'gone' && Math.hypot(a.x - o.x, a.z - o.z) < KRAKEN.reach + 4)) fought.set(o.key, o.craft);
      const h = k.head;
      h.pt += dt;
      for (const a of k.arms) a.pt += dt;

      // ── the end: given up, or driven off ──
      if (k.ending === 'fled') {
        for (const a of k.arms) if (a.phase === 'dive' && a.pt >= KRAKEN.dive) setArm(a, 'gone');
        if (h.phase === 'dive' && h.pt >= KRAKEN.dive) setHead(h, 'gone');
        if (k.t - k.endAt >= KRAKEN.fled && k.arms.every((a) => a.phase === 'gone')) {
          end();
          return false;
        }
        return true;
      }
      if (h.phase === 'sink' && h.pt >= KRAKEN.headSink) {
        setHead(h, 'gone');
        for (const a of k.arms) if (a.phase === 'beaten' && a.pt >= KRAKEN.beaten) setArm(a, 'gone');
      }
      if (h.phase === 'gone' && k.ending === 'won') {
        if (k.arms.every((a) => a.phase === 'gone' || (a.phase === 'beaten' && a.pt >= KRAKEN.beaten))) {
          end();
          return false;
        }
        for (const a of k.arms) if (a.phase === 'beaten' && a.pt >= KRAKEN.beaten) setArm(a, 'gone');
        return true;
      }
      if (h.phase !== 'sink' && h.phase !== 'gone' && Math.hypot(her.x - h.x, her.z - h.z) > KRAKEN.flee) {
        k.ending = 'fled';
        k.endAt = k.t;
        for (const a of k.arms) if (a.phase !== 'gone' && a.phase !== 'under') setArm(a, a.phase === 'beaten' ? 'gone' : 'dive');
        for (const a of k.arms) if (a.phase === 'under' || a.phase === 'wait') setArm(a, 'gone');
        setHead(h, 'dive');
        tell('fled', h.x, h.z);
        return true;
      }

      // ── its arms ──
      let under = k.arms.filter((a) => a.phase === 'dive' || a.phase === 'under').length;
      for (const a of k.arms) {
        switch (a.phase) {
          case 'wait':
            if (a.pt >= 0) setArm(a, 'rise');
            break;
          case 'rise':
            if (a.pt >= KRAKEN.rise) {
              setArm(a, 'up');
              if (!Number.isFinite(nextBlow)) nextBlow = k.t + KRAKEN.first;
            }
            break;
          case 'rear':
            if (a.pt >= KRAKEN.rear) setArm(a, 'slam');
            break;
          case 'slam':
            if (a.pt >= KRAKEN.slam) {
              land(a, her);
              setArm(a, 'lie');
            }
            break;
          case 'lie':
            if (a.pt >= KRAKEN.lie) setArm(a, 'lift');
            break;
          case 'lift':
            if (a.pt >= KRAKEN.lift) setArm(a, 'up');
            break;
          case 'up':
            if (Math.hypot(a.x - her.x, a.z - her.z) > KRAKEN.leash && under < KRAKEN.diving) {
              setArm(a, 'dive');
              under++;
            }
            break;
          case 'dive':
            if (a.pt >= KRAKEN.dive) setArm(a, 'under');
            break;
          case 'under':
            if (a.pt >= KRAKEN.under) {
              const p = spotNear(k, a, her, KRAKEN.rise);
              if (p) {
                a.x = p.x;
                a.z = p.z;
                setArm(a, 'rise');
              } else a.pt = KRAKEN.under * 0.5;
            }
            break;
          case 'beaten':
            if (a.pt >= KRAKEN.beaten) setArm(a, 'gone');
            break;
          default:
            break;
        }
      }

      // ── a blow, now and then (none while her ship goes down) ──
      const mine = herCraft(her);
      const going = (s.content.duel as { sinking?: { key?: string } | null } | undefined)?.sinking;
      const down = !!going && going.key === (mine.kind === 'first' || mine.kind === 'dinghy' ? mine.kind : `${mine.kind}-${mine.ship ?? 0}`);
      if (!down && k.t >= nextBlow && !k.arms.some((a) => a.phase === 'rear' || a.phase === 'slam')) {
        if (blow(k, her)) nextBlow = k.t + KRAKEN.every;
        else nextBlow = k.t + 0.5;
      }

      // ── its head ──
      const standing = k.arms.some((a) => a.phase !== 'beaten' && a.phase !== 'gone');
      // It swims after her, to lie KRAKEN.headOff from her (lurking, or reared up), over water only.
      if (h.phase === 'lurk' || h.phase === 'up') {
        const dx = her.x - h.x, dz = her.z - h.z, d = Math.hypot(dx, dz);
        const go = Math.min(Math.max(0, d - KRAKEN.headOff), KRAKEN.swim * dt * (h.phase === 'up' ? 0.7 : 1));
        if (go > 0 && wet(h.x + (dx / d) * go, h.z + (dz / d) * go, 2)) {
          h.x += (dx / d) * go;
          h.z += (dz / d) * go;
        }
      }
      if (h.phase === 'lurk' && !standing) {
        setHead(h, 'rise');
        tell('head', h.x, h.z);
      } else if (h.phase === 'rise' && h.pt >= KRAKEN.headRise) setHead(h, 'up');
      return true;
    };

    /** One ball hit an arm or the head (its gun's owner told the foes: `strikeFoe`). */
    const struck = (id: string): void => {
      const k = now;
      if (!k) return;
      if (id === headId(k.n)) {
        const h = k.head;
        if (h.phase !== 'up' && h.phase !== 'rise') return;
        h.taken++;
        h.hitAt = k.t;
        tell('hit', h.x, h.z);
        if (h.taken >= KRAKEN.headHits) {
          setHead(h, 'sink');
          k.ending = 'won';
          k.endAt = k.t;
          won(herNow!);
        }
        ctx.emit('changed', null);
        return;
      }
      const a = k.arms.find((x) => armId(k.n, x.i) === id);
      if (!a || !armStands(a)) return;
      a.taken++;
      a.hitAt = k.t;
      tell('hit', a.x, a.z);
      if (a.taken >= KRAKEN.armHits) {
        setArm(a, 'beaten');
        tell('arm-beaten', a.x, a.z);
      } else if (a.phase === 'rear') {
        // (A hit on the rearing arm: it flinches and drops the blow.)
        setArm(a, 'up');
        nextBlow = Math.max(nextBlow, k.t + KRAKEN.flinch);
      }
      ctx.emit('changed', null);
    };
    /** Her as the deck last told her (the hide is given to the ships round her then). */
    let herNow: Readonly<Her> | null = null;

    ctx.claimFoes(
      'kraken',
      () => {
        const k = now;
        if (!k || k.ending === 'fled') return [];
        const out: FoeClaim[] = [];
        for (const a of k.arms) if (armStands(a)) out.push({ id: armId(k.n, a.i), x: a.x, z: a.z, r: KRAKEN.armR, long: KRAKEN.armR * 2, beam: KRAKEN.armR * 2, hits: KRAKEN.armHits, taken: a.taken, afloat: true });
        const h = k.head;
        if (h.phase === 'up' || (h.phase === 'rise' && h.pt >= KRAKEN.headRise * 0.5)) out.push({ id: headId(k.n), x: h.x, z: h.z, r: KRAKEN.headR, long: KRAKEN.headR * 2, beam: KRAKEN.headR * 2, hits: KRAKEN.headHits, taken: h.taken, afloat: true });
        return out;
      },
      struck,
    );

    joinDeck(ctx, {
      name: 'kraken',
      may: (_at, her) => may(her),
      begin(_at, her) {
        herNow = her;
        bag.met++;
        const lay = layOut(her, armsFor(her), bag.met) ?? { head: { x: her.x, z: her.z - KRAKEN.headOff }, arms: [] };
        const k: KrakenNow = {
          n: bag.met,
          t: 0,
          head: { x: lay.head.x, z: lay.head.z, phase: 'lurk', pt: 0, taken: 0, hitAt: -Infinity },
          arms: lay.arms.map((p, i) => ({ i, x: p.x, z: p.z, phase: 'wait' as ArmPhase, pt: -(KRAKEN.churn + i * KRAKEN.stagger), taken: 0, hitAt: -Infinity, aim: null })),
          ending: null,
          endAt: 0,
          blows: 0,
        };
        now = k;
        was = { x: her.x, z: her.z };
        way = { x: 0, z: 0 };
        nextBlow = Infinity;
        fought.clear();
        for (const o of ships(her)) fought.set(o.key, o.craft);
        tell('up', her.x, her.z);
        if (bag.prep === 'won') {
          // (A prepared scene: its last moment. Every arm beaten, the last just going under; its head too.)
          delete bag.prep;
          const last = k.arms.length - 1;
          for (const a of k.arms) {
            a.taken = KRAKEN.armHits;
            a.phase = a.i === last ? 'beaten' : 'gone';
            a.pt = 0;
          }
          k.head.phase = 'sink';
          k.head.taken = KRAKEN.headHits;
          k.ending = 'won';
          won(her);
        } else if (bag.prep === 'head') {
          // (A prepared scene: its arms beaten, the last going under, its head rearing up.)
          delete bag.prep;
          const last = k.arms.length - 1;
          for (const a of k.arms) {
            a.taken = KRAKEN.armHits;
            a.phase = a.i === last ? 'beaten' : 'gone';
            a.pt = 0;
          }
          k.head.phase = 'rise';
          tell('head', k.head.x, k.head.z);
        }
      },
      step(dt, her) {
        herNow = her;
        return step(dt, her);
      },
      cut() {
        if (now) end();
      },
      always(_dt, her) {
        if (her.helm && !helm) bag.sails++;
        helm = her.helm;
      },
    });

    return {
      tick() {
        if (told.length && told[0]!.at < s.played - KRAKEN.kept) told = told.filter((t) => t.at >= s.played - KRAKEN.kept);
        return false;
      },
      api: {
        get now() {
          return now;
        },
        get won() {
          return bag.won;
        },
        get met() {
          return bag.met;
        },
        get last() {
          return bag.last;
        },
        get told() {
          return told;
        },
        may,
        prepareWon() {
          bag.prep = 'won';
        },
        prepareHead() {
          bag.prep = 'head';
        },
      },
    };
  },
});
