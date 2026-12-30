// The Sirens (Sea 55). Pure. Owner: Sea. Drawn by ./sirens.show.ts; what they sing at her is ./acts.ts.
//
// Derek: "OMG add the Sirens too, on the rocks, and it draws in your fleet, and they have sonic attacks and a moveset."
//
// Where       one ring of rocks (./place.ts) in open water, far from home, chosen once for each empire from SPOTS: the first of
//             them no column of which she has seen. So a save of any age gets them only in water she has not explored, and no land
//             is changed. None left unseen: they come as a meeting, their rocks rising out of a fog (`meet`)
// The song    heard from SIRENS.heard columns; at SIRENS.edge she is told: turn back, or come. Only to a fleet that can stand to them
//             (`worthy`), and never beside the sea's other deceiver (src/empire/lights/shared/lures.ts). To others the rocks are quiet
// The call    from SIRENS.calls her fleet goes dreamy, a ship at a time: it leaves the line for the rocks and hears no order. A shot
//             of her own hand fired or fallen near it, or her hull alongside, wakes it. Then her own helm pulls; she can hold it
// The fight   from SIRENS.fights, or the first ball at them. Each has her voice and what goes with it (REPERTOIRE), every one of
//             them seen before it lands: she rears, wings wide, and only what her ship can get out of is begun (./acts.ts)
//     ring      a round of sound with gaps            tide      three of the low one's, slow, the gap going round with her
//     duet      two at once from two rocks            shriek    a cone: sails loose, guns still for some seconds
//     stones    the high note cracks the rocks        lullaby   one ship of hers falls asleep (alone, her own helm pulls hard)
//             Struck as she draws breath a Siren takes twice as much, and enough of it chokes the song off. Down, her voice is gone and
//             what was hers with it. The last one left sings alone, faster, in anger, and knows all of it
// Won         the fog lifts, the wrecks give up their gold, the ships wake, and (../../fighting/wonder-gifts/sirens) a shell. Then quiet
//             rocks; after SIRENS.back seconds of play they may be there again
//
// Its bag (`state.content.sirens`): `spot`, the place's id, once chosen: saved, never moved; `turn`, the way the ring faces; `won` and
// `last`, how often and when they were last beaten; `heard`; `clock`, to the meeting. A fight going on is not saved.

import { rand } from '@/core/rand';
import { goneOf, leadOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { claimWrecks } from '@/empire/lights/fighting/hulls';
import { settle, shake, shotsHeard } from '@/empire/lights/fighting/shaken';
import { at as paysAt, PAY, stageOf } from '@/empire/lights/sea/pay';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { mayGo, unseenSpot } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { lureFree, lureOut, lureOver } from '@/empire/lights/shared/lures';
import { directionOf, headingOf, type Afloat } from '@/empire/voyage/sailing';
import { slotBox, SLOTS } from '@/world/big/chart';
import { hullLeft } from '../../fighting/duel/duel.rules';
import { strengthOf } from '../../fighting/foes/muster';
import { gripShip } from '../../fighting/kraken/held';
import { claimBattle, claimDangers } from '../../fighting/mate/danger';
import { DODGE, hullFrom, type Sailing } from '../../fighting/serpent/dodge';
import { gunsOn, shipsNow, slowness, Told, Way, type Ship } from '../../fighting/wonder-fights/fights';
import { leaveWreck } from '../../fighting/wreckage/wreckage.rules';
import { WHIRLPOOLS } from '../hostile/whirlpool/whirlpool.rules';
import { bagOf, clamp01, fightNear, nibble, num, TAU, wet, whole, wildWater, wrap } from '../met/kit/beast';
import { dealNow, joinDeck, type Her } from '../met/deck/deck.rules';
import { coneOn, inGap, reachOf, stoneOn, strikes, waysClear, type Act, type ActKind, type Cone, type Ring, type Stone } from './acts';
import { HUNG, PERCHES, RING, ROOM, TEETH, turned, VOICES } from './place';

/** Where they may lie, the one wanted most first: open water ROOM about, clear of every place, light, wonder and whirlpool (the test). Ids are saved: add at the end, never change one. */
export const SPOTS: readonly { id: string; x: number; z: number }[] = [
  // (The first has the most open water about it; the last three lie nearer guarded places: only when the rest is seen.)
  { id: 'far-south', x: 412, z: 808 },
  // (World 26: a little on from where it was, for the port of Kalliste.)
  { id: 'north-east', x: 586, z: 242 },
  { id: 'low-south', x: 576, z: 776 },
  // (World 26: the other corner of the north, for the port of Saint Maren.)
  { id: 'corner', x: 130, z: 50 },
  { id: 'west', x: 244, z: 728 },
  { id: 'far-west', x: 100, z: 756 },
  { id: 'south', x: 440, z: 616 },
  { id: 'east', x: 692, z: 400 },
  { id: 'far-east', x: 796, z: 360 },
];

export const SIRENS = {
  /** Ships they sing to: one of these at the helm, in a fleet of so much strength (../../fighting/kraken/fair.ts). */
  kinds: ['frigate', 'galleon', 'ironclad'] as readonly string[],
  least: 5,
  // ── how near (columns from the ring's middle) ──
  heard: 118,
  edge: 94,
  calls: 64,
  fights: 37,
  leaves: 82,
  /** (Seconds) A fight begins by itself once the call has gone on so long. */
  patient: 75,
  // ── the call ──
  first: 2.5,
  next: [4.5, 7] as readonly [number, number],
  /** Columns a second a dreaming ship makes for the rocks; how near a shot or her hull wakes it; seconds it will not dream again. */
  drifts: 1.75,
  wakes: 9,
  beside: 1.6,
  awake: 14,
  /** Her own helm: this share of her pace at the most, and degrees a second her bow is drawn. */
  pull: 0.42,
  bow: 9,
  // ── health: all three together, and for each gun of her fleet past the first ──
  one: 60,
  more: 38,
  most: 1500,
  /** The last one's, grown when she is left alone. */
  alone: 1.2,
  /** What a ball does as she draws breath; balls then that choke her: a share of all her guns, no fewer than, no more than. */
  breath: 2,
  chokes: [1.5, 5, 18] as readonly [number, number, number],
  choked: 3.2,
  // ── the helm's eye ──
  /** Degrees lower it stands so that all of them is in the picture: all of it within the first, none past the second (columns). */
  tall: 17,
  looks: [66, 108] as readonly [number, number],
  // ── the acts ──
  rest: [2.4, 1.9, 1.1] as readonly [number, number, number],
  sign: 1.9,
  longer: 2.8,
  tries: 9,
  far: 48,
  /** Hull a blow takes: a share of it, hers; a ship of her fleet's loses half a hit at a time, and is never sunk. */
  blow: 5,
  /** Till she has beaten them once, all but the last one's take this much of that: a first meeting teaches before it kills. */
  gently: 0.34,
  stopped: 5,
  loose: 6.5,
  // ── her rocks ──
  scrape: 2.6,
  // ── its end ──
  alonePause: 3.2,
  winning: 6,
  back: 3600,
  kept: 8,
  // ── the meeting ──
  meets: 420,
  near: 62,
  out: 100,
  rises: 9,
} as const;

/** What goes with each voice; a duet wants two. Alone, the last one knows every one but the duet and the lullaby. */
export const REPERTOIRE: readonly (readonly ActKind[])[] = [['tide', 'lullaby'], ['shriek', 'ring'], ['stones', 'ring']];
const ALONE: readonly ActKind[] = ['shriek', 'ring', 'stones', 'tide'];

export interface Siren {
  /** Her rock, in the world; how high she sits. */
  x: number;
  z: number;
  y: number;
  taken: number;
  of: number;
  hitAt: number;
  /** When her rock broke under her (seconds of the fight), or null. */
  down: number | null;
  /** Choked till then. */
  choked: number;
}
export interface Dream {
  key: string;
  since: number;
  x: number;
  z: number;
}
export type Phase = 'call' | 'fight' | 'hush' | 'alone' | 'won';
export interface SirensNow {
  n: number;
  t: number;
  phase: Phase;
  pt: number;
  sirens: Siren[];
  guns: number;
  act: Act | null;
  /** Seconds since it began. */
  at: number;
  /** When the next begins. */
  due: number;
  acts: number;
  last: ActKind | null;
  /** What of it each ship has met already, and how many it struck. */
  met: string[];
  hits: number;
  /** Balls the one drawing breath has taken in this act. */
  caught: number;
  dreams: Dream[];
  /** Where the one a lullaby is sung to is now. */
  to: { x: number; z: number } | null;
  /** How strongly her own helm is drawn (0 to 1). */
  pull: number;
  nextDream: number;
}
export interface SirensTold {
  what: 'heard' | 'edge' | 'begin' | 'dream' | 'wake' | 'pull' | 'sign' | 'loose' | 'struck' | 'crash' | 'stone' | 'miss' | 'choke' | 'hit' | 'crack' | 'down' | 'alone' | 'won' | 'left' | 'rise' | 'scrape';
  at: number;
  x: number;
  z: number;
  by?: number;
  act?: ActKind;
  key?: string;
  /** It was the ship she steers. */
  hers?: boolean;
}
/** Prepared scenes: off the rocks as the call begins; the three awake; the last one, and her last breath. */
export type Prep = 'call' | 'fight' | 'last' | 'won';
interface Bag {
  spot: string | null;
  turn: number | null;
  won: number;
  last: number | null;
  heard: boolean;
  clock: number;
  prep?: { what: Prep; x: number; z: number };
}

export interface Sirens {
  /** The middle of their rocks (columns); null: not chosen yet, or none now. */
  readonly at: Readonly<{ x: number; z: number }> | null;
  /** The way the ring faces, how far its rocks still are under the sea (0 up to 1 under), and what each high rock is worth: 0 to 2 cracked, 3 broken. */
  readonly turn: number;
  readonly sunk: number;
  rock(i: number): 0 | 1 | 2 | 3;
  /** How many degrees lower the helm's eye stands at (x, z), to have all of them in the picture; 0: none there. */
  tall(x: number, z: number): number;
  /** They sit there and sing (else the rocks are quiet). */
  readonly sings: boolean;
  readonly now: Readonly<SirensNow> | null;
  readonly told: readonly SirensTold[];
  readonly won: number;
  /** Heard once, and not beaten since: their row and their mark. */
  readonly known: boolean;
  /** Their rocks as hulls (whatever sails keeps off them). */
  hulls(): readonly Afloat[];
  prepare(what: Prep, x: number, z: number): void;
  /** Scenes and tests: what they sing next. */
  next(a: ActKind): void;
}

/** Has she seen nothing of the water about (x, z)? */
export function unseenRound(seen: (x: number, z: number) => boolean, x: number, z: number, r: number = ROOM): boolean {
  for (let dz = -r; dz <= r; dz += 2) for (let dx = -r; dx <= r; dx += 2) if (dx * dx + dz * dz <= r * r && seen(x + dx, z + dz)) return false;
  return true;
}

const places = new WeakMap<Ctx, () => Sirens['at']>();
/** (For other rules) The middle of the Sirens' rocks in this empire, or null: they have no place. Whatever else lies in wait keeps well clear of it. */
export const sirensAt = (ctx: Ctx): Sirens['at'] => places.get(ctx)?.() ?? null;


/** A ring's gaps: `n` of them, one the way `a`. */
const gapsAt = (a: number, n: number, half: number): Ring['gaps'] => Array.from({ length: n }, (_, i) => ({ a: wrap(a + (i / n) * TAU), half }));

export default defineRules<Bag, Sirens>({
  name: 'sirens',
  read(saved) {
    const o = bagOf(saved), spot = o.spot, p = bagOf(o.prep);
    const prep = (['call', 'fight', 'last', 'won'] as const).find((w) => w === p.what);
    return {
      spot: typeof spot === 'string' && SPOTS.some((s) => s.id === spot) ? spot : null,
      turn: typeof o.turn === 'number' && Number.isFinite(o.turn) ? o.turn : null,
      won: whole(o.won),
      last: typeof o.last === 'number' && Number.isFinite(o.last) ? o.last : null,
      heard: o.heard === true,
      clock: Math.max(0, num(o.clock, 0)),
      ...(prep && Number.isFinite(p.x) && Number.isFinite(p.z) ? { prep: { what: prep, x: p.x as number, z: p.z as number } } : {}),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const told = new Told<SirensTold>();
    let looked = -1, none = false;
    /** The rocks that rose where she sails (no place of the chart's). */
    let meet: { x: number; z: number; at: number } | null = null, tryIn = 0;
    let sings = false, edged = false, now: SirensNow | null = null, asked: ActKind | null = null, met = 0;
    let claims: FoeClaim[] = [], heardTo = 0, scraped = -Infinity;
    const way = new Way(), set = { x: 0, z: 0 }, thrown = new Map<string, { x: number; z: number; till: number }>(), rested = new Map<string, number>();
    let swing = 0;
    /** What her fleet keeps outside of. */
    let round: FoeClaim['round'];
    const r = (...q: (string | number)[]): number => rand(seed, 'sirens', bag.won, met, ...q);
    const tell = (what: SirensTold['what'], x: number, z: number, more: Partial<SirensTold> = {}): void => told.add({ what, at: s.played, x, z, ...more });

    const at = (): Sirens['at'] => meet ?? SPOTS.find((q) => q.id === bag.spot) ?? null;
    places.set(ctx, at);
    const turn = (): number => bag.turn ?? 0;
    const sunk = (): number => (meet ? 1 - clamp01((s.played - meet.at) / SIRENS.rises) : 0);

    // ── who they sing to ──
    const worthy = (her: Readonly<Her>): boolean => SIRENS.kinds.includes(leadOf(ctx)?.craft?.kind ?? her.kind) && strengthOf(ctx) >= SIRENS.least;
    const quiet = (): boolean => bag.won > 0 && bag.last !== null && s.played - bag.last < SIRENS.back;

    // ── her ships ──
    const ships = (): Ship[] => shipsNow(ctx);
    const gunsIn = (all: readonly Ship[]): number => all.reduce((n, o) => n + gunsOn(ctx, o.craft), 0);
    const each = (guns: number): number => Math.round(Math.min(SIRENS.most, SIRENS.one + SIRENS.more * Math.max(0, guns - 1)) / 3);
    const up = (k: SirensNow): number[] => [0, 1, 2].filter((i) => k.sirens[i]!.down === null);
    /** A blow of a voice on a ship: hers a share of her hull; one of her fleet's half a hit, and never her last. */
    const blow = (o: Ship, share: number = SIRENS.blow): void => {
      const h = hullLeft(ctx, o.craft), of = h?.of ?? 4;
      if (o.helm) nibble(ctx, o.craft, Math.max(of >= 8 ? 2 : 1, Math.round(of / share)) * (bag.won > 0 || now?.phase === 'alone' ? 1 : SIRENS.gently));
      else if (!h || h.of - h.hits > 1) nibble(ctx, o.craft, 0.5);
    };
    const throwTo = (o: Ship, x: number, z: number, spin: number): void => {
      if (!wet(ctx, x, z, 3)) [x, z] = [o.x, o.z];
      thrown.set(o.key, { x, z, till: s.played + 1.2 });
      if (!o.helm) gripShip(ctx, o.key, { x, z, spin });
    };

    // ── the dreamers ──
    const wake = (k: SirensNow, d: Dream): void => {
      k.dreams = k.dreams.filter((q) => q !== d);
      rested.set(d.key, s.played + SIRENS.awake);
      if (!thrown.has(d.key)) gripShip(ctx, d.key, null);
      tell('wake', d.x, d.z, { key: d.key });
    };
    const lull = (k: SirensNow, all: readonly Ship[]): Ship | null => {
      const a = at()!;
      let best: Ship | null = null, d = Infinity;
      for (const o of all) {
        if (o.helm || k.dreams.some((q) => q.key === o.key) || (rested.get(o.key) ?? 0) > s.played || thrown.has(o.key)) continue;
        const q = Math.hypot(o.x - a.x, o.z - a.z);
        if (q < d) [best, d] = [o, q];
      }
      return best;
    };
    const dream = (k: SirensNow, o: Ship): void => {
      k.dreams.push({ key: o.key, since: k.t, x: o.x, z: o.z });
      tell('dream', o.x, o.z, { key: o.key });
    };
    const dreaming = (k: SirensNow, all: readonly Ship[]): void => {
      const a = at()!, helm = all.find((o) => o.helm), shots = shotsHeard(ctx, heardTo);
      heardTo = s.played;
      for (const d of [...k.dreams]) {
        const o = all.find((q) => q.key === d.key);
        if (!o || o.helm) {
          k.dreams = k.dreams.filter((q) => q !== d);
          gripShip(ctx, d.key, null);
          continue;
        }
        [d.x, d.z] = [o.x, o.z];
        const slept = k.t - d.since;
        if (slept > 0.6 && (shots.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < SIRENS.wakes) || (helm && hullsApart(helm, o) < SIRENS.beside))) {
          wake(k, d);
          continue;
        }
        const dx = a.x - o.x, dz = a.z - o.z, far = Math.hypot(dx, dz) || 1;
        if (far < RING + 3.4) {
          // On the rocks: that wakes them too.
          blow(o);
          blow(o);
          tell('crash', o.x, o.z, { key: o.key });
          k.dreams = k.dreams.filter((q) => q !== d);
          rested.set(o.key, s.played + SIRENS.awake);
          throwTo(o, o.x - (dx / far) * 9, o.z - (dz / far) * 9, 40);
          continue;
        }
        const v = SIRENS.drifts * clamp01(slept / 2), off = (((headingOf(dx, dz) - o.heading) % 360) + 540) % 360 - 180;
        // (A held ship is eased a third of the way a second to where it is held: ../../fighting/fleet.)
        gripShip(ctx, o.key, { x: o.x + ((dx / far) * v) / 3, z: o.z + ((dz / far) * v) / 3, spin: Math.max(-26, Math.min(26, off * 1.5)) });
      }
    };
    /** Between two hulls' middle lines, about. */
    const hullsApart = (p: Ship, q: Ship): number => Math.min(hullFrom(q.craft.kind, q.x, q.z, q.heading, p.x, p.z), hullFrom(p.craft.kind, p.x, p.z, p.heading, q.x, q.z)) - 1.4;

    // ── what they sing ──
    const begin = (k: SirensNow, her: Ship, all: readonly Ship[]): boolean => {
      const alive = up(k).filter((i) => k.sirens[i]!.choked <= k.t), alone = up(k).length === 1;
      if (!alive.length) return false;
      const may = alone ? [...ALONE] : [...new Set([...alive.flatMap((i) => REPERTOIRE[i]!), ...(alive.length > 1 ? (['duet'] as const) : [])])];
      const order = (asked && (may.includes(asked) || asked === 'lullaby') ? [asked] : []).concat(may.map((m) => ({ m, w: r(k.acts, m) + (m === k.last ? 1 : 0) - (m === 'duet' ? 0.15 : 0) })).sort((p, q) => p.w - q.w).map((q) => q.m));
      for (const kind of order) {
        const a = make(k, her, all, kind, alive, alone);
        if (!a) continue;
        asked = null;
        k.act = a;
        k.at = 0;
        k.acts++;
        k.last = kind;
        k.met = [];
        k.hits = 0;
        k.caught = 0;
        const by = k.sirens[a.by[0]!]!;
        tell('sign', by.x, by.z, { by: a.by[0], act: kind });
        return true;
      }
      return false;
    };
    /** An act of this kind she can get out of, or null. */
    const make = (k: SirensNow, her: Ship, all: readonly Ship[], kind: ActKind, alive: readonly number[], alone: boolean): Act | null => {
      const n = k.acts, q = (...x: (string | number)[]): number => r(n, kind, ...x), sail = way.sailing(her), craft = her.craft.kind as CraftKind;
      const slow = slowness(her.craft.kind), quick = alone ? 0.86 : 1, base = SIRENS.sign * slow * quick;
      const mine = alive.filter((i) => alone || REPERTOIRE[i]!.includes(kind)), one = kind === 'duet' ? alive[Math.floor(q('who') * alive.length)]! : mine[Math.floor(q('who') * mine.length)];
      if (one === undefined) return null;
      const me = k.sirens[one]!, plain = { kind, n, by: [one] as readonly number[], rings: [] as Ring[], cone: null as Cone | null, stones: [] as Stone[], to: null as string | null };
      if (kind === 'lullaby') {
        const o = lull(k, all);
        // (With nobody left to lull it is sung to her: her helm pulls hard for a while.)
        return { ...plain, sign: base + 0.6, lasts: base + 0.6 + (o ? 0.6 : 5), to: o?.key ?? her.key };
      }
      /** Seconds till a ring from there is where she sails, about. */
      const fair = (a: Act): boolean => waysClear(a, sail, craft) > 0;
      /** And it is no gift: sailing on as she goes, she is struck. (The last tries let that be.) */
      const tells = (a: Act, i: number): boolean => i >= SIRENS.tries - 3 || !clearAhead(a, sail);
      for (let i = 0; i < SIRENS.tries; i++) {
        const sign = base + (SIRENS.longer * Math.floor(i / 3)) / 3, side = q('side', i) < 0.5 ? 1 : -1;
        let act: Act;
        if (kind === 'ring' || kind === 'duet') {
          const from = kind === 'duet' ? [one, alive.filter((j) => j !== one)[Math.floor(q('other') * (alive.length - 1))]!] : [one], v = (kind === 'duet' ? 4 : alone ? 5 : 4.4), rings: Ring[] = [];
          for (const [j, by] of from.entries()) {
            const c = k.sirens[by]!, count = kind === 'duet' ? 5 : 4, half = kind === 'duet' ? 0.3 : 0.26;
            const mid = Math.atan2(her.x - c.x, her.z - c.z) + side * (j ? -1 : 1) * (0.2 + 0.36 * q('gap', i, j));
            rings.push({ by, x: c.x, z: c.z, at: sign + j * 1.1, from: 4, v, far: SIRENS.far, gaps: gapsAt(mid, count, half) });
          }
          // (The last one sends a second after it, its gaps between the first one's.)
          if (alone && kind === 'ring') rings.push({ ...rings[0]!, at: sign + 2.6, gaps: gapsAt(rings[0]!.gaps[0]!.a + side * 0.24, 4, 0.26) });
          const end = Math.max(...rings.map((g) => g.at + (g.far - g.from) / g.v));
          act = { ...plain, by: from, sign, lasts: end, rings };
        } else if (kind === 'tide') {
          // Three, slowly: the gap goes round the way she is sailing already, if she is.
          const a0 = Math.atan2(her.x - me.x, her.z - me.z), d = Math.max(12, Math.hypot(her.x - me.x, her.z - me.z)), across = (way.vx * Math.cos(a0) - way.vz * Math.sin(a0)) / d;
          const go = Math.abs(across) > 0.02 && i < 6 ? Math.sign(across) : side, pace = (0.75 * CRAFT[craft].top) / d, v = alone ? 4.2 : 3.4, apart = 2.1, reach = sign + (d - 4) / v;
          const rings = [0, 1, 2].map((j): Ring => ({ by: one, x: me.x, z: me.z, at: sign + j * apart, from: 4, v, far: SIRENS.far, gaps: gapsAt(a0 + go * pace * (reach - 0.8 + j * apart), 3, 0.34) }));
          act = { ...plain, sign, lasts: sign + 2 * apart + (SIRENS.far - 4) / v, rings };
        } else if (kind === 'shriek') {
          // (Led as she sails; the later tries lean to a side of her, for there is always the other.)
          const s1 = sign + 0.7, lead = s1 * [0.85, 0.6, 0.4][i % 3]!, x = her.x + way.vx * lead, z = her.z + way.vz * lead;
          act = { ...plain, sign: s1, lasts: s1 + 1.1, cone: { by: one, x: me.x, z: me.z, yaw: Math.atan2(x - me.x, z - me.z) + side * 0.055 * Math.floor(i / 3), half: 0.21, far: SIRENS.far, at: s1, lasts: 0.9 } };
        } else {
          const many = alone ? 9 : 7, stones = Array.from({ length: many }, (_, j): Stone => {
            const lead = j === 0 ? sign + 1 : 0.6 * sign, x0 = her.x + way.vx * lead, z0 = her.z + way.vz * lead, a = q('sa', i, j) * TAU, d = j === 0 ? 0 : 5.5 + 8 * q('sd', i, j);
            return { x: x0 + Math.sin(a) * d, z: z0 + Math.cos(a) * d, r: 3, from: sign * 0.45 + j * 0.16, at: sign + 1 + j * 0.3 };
          });
          act = { ...plain, sign, lasts: sign + 1.2 + many * 0.3, stones };
        }
        if (fair(act) && tells(act, i)) return act;
      }
      return null;
    };
    /** She sails straight on as she goes, and nothing of it is on her. */
    const clearAhead = (a: Act, sail: Readonly<Sailing>): boolean => {
      const [fx, fz] = directionOf(sail.heading);
      for (let t = 0; t < a.lasts; t += DODGE.step) if (strikes(a, t, { x: sail.x + fx * sail.v * t, z: sail.z + fz * sail.v * t })) return false;
      return true;
    };
    /** The act now, on her ships. */
    const run = (k: SirensNow, all: readonly Ship[], dt: number): void => {
      const a = k.act!, was = k.at;
      k.at += dt;
      const t = k.at, loose = was < a.sign && t >= a.sign;
      if (loose) {
        const by = k.sirens[a.by[0]!]!;
        tell('loose', by.x, by.z, { by: a.by[0], act: a.kind });
        if (a.kind === 'stones') for (const i of up(k)) if (k.sirens[i]!.taken < k.sirens[i]!.of * 0.9) hurtSiren(k, i, k.sirens[i]!.of * 0.04, true);
        if (a.kind === 'lullaby') {
          const o = all.find((q) => q.key === a.to && !q.helm);
          if (o && !k.dreams.some((q) => q.key === o.key)) dream(k, o);
        }
        if (now !== k || k.act !== a) return;
      }
      for (const o of all) {
        const meets = (name: string): boolean => {
          const id = `${name}:${o.key}`;
          if (k.met.includes(id)) return false;
          k.met.push(id);
          return true;
        };
        a.rings.forEach((g, i) => {
          if (t < g.at) return;
          const d = Math.hypot(o.x - g.x, o.z - g.z), q = reachOf(g, t);
          if (d > g.far || d > q || d < q - g.v * dt - 1.2 || !meets(`r${i}`) || inGap(g, o.x, o.z, -0.5)) return;
          blow(o);
          k.hits++;
          tell('struck', o.x, o.z, { act: a.kind, by: g.by, key: o.key, hers: o.helm });
        });
        if (a.cone && coneOn(a.cone, t, o.x, o.z) && meets('c')) {
          blow(o, 9);
          shake(ctx, o.key, { guns: s.played + SIRENS.stopped, sails: s.played + SIRENS.loose });
          k.hits++;
          tell('struck', o.x, o.z, { act: 'shriek', by: a.cone.by, key: o.key, hers: o.helm });
        }
        a.stones.forEach((q, i) => {
          if (stoneOn(q, t, dt, o.x, o.z, 0.4) && meets(`s${i}`)) {
            blow(o);
            k.hits++;
          tell('struck', o.x, o.z, { act: 'stones', key: o.key, hers: o.helm });
          }
        });
      }
      for (const q of a.stones) if (t >= q.at && was < q.at) tell('stone', q.x, q.z);
      // (Over once it has gone by them all: what still runs out over empty water keeps nobody waiting.)
      const past = a.rings.length > 0 && all.every((o) => a.rings.every((g) => reachOf(g, t) > Math.hypot(o.x - g.x, o.z - g.z) + 3));
      if (t < a.lasts && !past) return;
      if (!k.hits && a.kind !== 'lullaby') tell('miss', k.sirens[a.by[0]!]!.x, k.sirens[a.by[0]!]!.z, { act: a.kind });
      stop(k);
    };
    const stop = (k: SirensNow, more = 0): void => {
      k.act = null;
      k.due = k.t + SIRENS.rest[k.phase === 'alone' ? 2 : up(k).length === 2 ? 1 : 0]! + more;
    };

    // ── what a ball does ──
    const id = (i: number): string => `sirens-${now!.n}-${VOICES[i]}`;
    /** She rears, and nothing of it is loose yet. */
    const breathing = (k: SirensNow, i: number): boolean => !!k.act && k.act.by.includes(i) && k.at < k.act.sign;
    const reclaim = (k: SirensNow | null): void => {
      const a = at();
      if (a && (round?.x !== a.x || round.z !== a.z)) round = { x: a.x, z: a.z, r: RING + 2 };
      claims = !k || k.phase === 'won' || k.phase === 'hush' ? [] : up(k).map((i): FoeClaim => {
        const q = k.sirens[i]!;
        return { id: id(i), x: q.x, z: q.z, r: 2.6, hits: Math.ceil(q.of), taken: Math.min(Math.floor(q.taken), Math.ceil(q.of) - 1), afloat: true, passes: true, muzzle: q.y, bulk: 2.6, ...(round ? { round } : {}) };
      });
    };
    const hurtSiren = (k: SirensNow, i: number, n: number, own = false): void => {
      const q = k.sirens[i]!, was = cracked(q);
      q.taken = Math.min(q.of, q.taken + n);
      if (!own) q.hitAt = k.t;
      if (cracked(q) > was) tell('crack', q.x, q.z, { by: i });
      if (q.taken >= q.of) fell(k, i);
    };
    const cracked = (q: Readonly<Siren>): 0 | 1 | 2 => (q.taken >= q.of * 0.67 ? 2 : q.taken >= q.of * 0.34 ? 1 : 0);
    const struck = (which: string, hits = 1): void => {
      const k = now;
      if (!k || k.phase === 'won' || k.phase === 'hush') return;
      const i = VOICES.findIndex((v) => which === `sirens-${k.n}-${v}`), q = k.sirens[i];
      if (!q || q.down !== null) return;
      if (k.phase === 'call') fight(k);
      const b = breathing(k, i);
      tell('hit', q.x, q.z, { by: i });
      if (b) {
        k.caught += hits;
        if (k.caught >= Math.max(SIRENS.chokes[1], Math.min(SIRENS.chokes[2], Math.round(k.guns * SIRENS.chokes[0])))) {
          // It sticks in her throat: nothing comes of it.
          q.choked = k.t + SIRENS.choked;
          tell('choke', q.x, q.z, { by: i, act: k.act!.kind });
          stop(k, 0.8);
        }
      }
      hurtSiren(k, i, hits * (b ? SIRENS.breath : 1));
      reclaim(now);
      ctx.emit('changed', null);
    };
    ctx.claimFoes('sirens', () => claims, (q) => struck(q), { blow: struck });
    const fell = (k: SirensNow, i: number): void => {
      const q = k.sirens[i]!;
      q.down = k.t;
      tell('down', q.x, q.z, { by: i });
      if (k.act?.by.includes(i)) stop(k);
      const left = up(k);
      if (left.length === 1) {
        // One left. It is still, a while; and then she sings alone.
        const l = k.sirens[left[0]!]!, of = l.of * SIRENS.alone;
        l.taken = (l.taken / l.of) * of * 0.75;
        l.of = of;
        k.act = null;
        [k.phase, k.pt] = ['hush', 0];
        for (const d of [...k.dreams]) wake(k, d);
      } else if (!left.length) won(k);
    };

    // ── their beginning and their end ──
    const wakeUp = (all: readonly Ship[]): SirensNow => {
      const a = at()!, guns = gunsIn(all), of = each(guns);
      met++;
      heardTo = s.played;
      return {
        n: met, t: 0, phase: 'call', pt: 0, guns, act: null, at: 0, due: 0, acts: 0, last: null, met: [], hits: 0, caught: 0, dreams: [], to: null, pull: 0, nextDream: SIRENS.first,
        sirens: PERCHES.map((p): Siren => ({ ...turned(p, turn(), a.x, a.z), y: p.h + 2.4, taken: 0, of, hitAt: -Infinity, down: null, choked: 0 })),
      };
    };
    const fight = (k: SirensNow): void => {
      [k.phase, k.pt, k.due] = ['fight', 0, k.t + 1.6];
      const a = at()!;
      tell('begin', a.x, a.z);
    };
    const over = (): void => {
      for (const d of now?.dreams ?? []) gripShip(ctx, d.key, null);
      for (const key of thrown.keys()) gripShip(ctx, key, null);
      thrown.clear();
      settle(ctx);
      now = null;
      set.x = set.z = swing = 0;
      reclaim(null);
    };
    const won = (k: SirensNow): void => {
      const a = at()!, first = bag.won === 0, hoard = first ? PAY.monsters.sirensFirst : PAY.monsters.sirens;
      for (const d of [...k.dreams]) wake(k, d);
      [k.phase, k.pt, k.act] = ['won', 0, null];
      settle(ctx);
      bag.won++;
      bag.last = s.played;
      // Out of the wrecks on the rocks it comes afloat, beside each.
      for (let i = 0; i < hoard.pieces; i++) {
        const h = HUNG[i % HUNG.length]!, w = turned(h, turn()), a1 = Math.atan2(w.x, w.z) + (r('hoard', i) - 0.5) * 0.5, d = RING + 2.5 + 3.5 * r('far', i);
        const x = a.x + Math.sin(a1) * d, z = a.z + Math.cos(a1) * d;
        leaveWreck(ctx, x, z, { gold: paysAt(hoard.gold, stageOf(s, x, z)), blocks: hoard.blocks });
      }
      tell('won', a.x, a.z);
      reclaim(k);
      ctx.emit('changed', null);
    };

    const step = (dt: number, h0: Readonly<Her>): boolean => {
      const k = now, a = at();
      if (!k || !a) return false;
      lureOut(ctx, 'sirens');
      const all = ships(), h: Ship = all.find((o) => o.helm) ?? all[0] ?? { craft: { kind: h0.kind, ship: null }, key: h0.kind, x: h0.x, z: h0.z, heading: h0.heading, helm: true };
      way.step(h, Math.max(1e-3, dt), set);
      set.x = set.z = swing = 0;
      k.t += dt;
      k.pt += dt;
      const dx = a.x - h.x, dz = a.z - h.z, far = Math.hypot(dx, dz) || 1, down = goneOf(ctx, h.craft);
      for (const [key, q] of thrown) {
        const o = all.find((x) => x.key === key);
        if (o && s.played < q.till) continue;
        thrown.delete(key);
        gripShip(ctx, key, null);
      }
      if (k.phase === 'won') {
        if (k.pt < SIRENS.winning) return true;
        over();
        sings = false;
        lureOver(ctx, 'sirens');
        return false;
      }
      if (far > SIRENS.leaves) {
        // She turned back: her ships shake it off as the song falls behind.
        for (const d of [...k.dreams]) wake(k, d);
        tell('left', h.x, h.z);
        over();
        return false;
      }
      // (More of her ships come up: what is left of them grows with it.)
      const guns = gunsIn(all);
      if (guns > k.guns) {
        const by = each(guns) / each(k.guns);
        for (const q of k.sirens) if (q.down === null) [q.taken, q.of] = [q.taken * by, q.of * by];
        k.guns = guns;
      }
      dreaming(k, all);
      const sung = k.act?.to ? all.find((o) => o.key === k.act!.to) : undefined;
      k.to = sung ? { x: sung.x, z: sung.z } : null;
      // Her own helm: drawn once her fleet is, or she is alone; in the fight only by a lullaby sung to her.
      const lulled = k.act?.kind === 'lullaby' && k.act.to === h.key && k.at > k.act.sign;
      const want = k.phase === 'call' ? clamp01((k.t - (all.length > 1 ? 11 : 4)) / 8) * clamp01((far - 20) / 8) : lulled ? 1.5 * clamp01((far - 19) / 5) : 0;
      if (want > 0.15 && k.pull <= 0.15) tell('pull', h.x, h.z);
      k.pull += (want - k.pull) * (1 - Math.exp(-1.5 * dt));
      if (k.pull > 0.01) {
        const v = CRAFT[h.craft.kind as CraftKind].top * SIRENS.pull * k.pull, off = (((headingOf(dx, dz) - h.heading) % 360) + 540) % 360 - 180;
        set.x = (dx / far) * v;
        set.z = (dz / far) * v;
        swing = Math.max(-1, Math.min(1, off / 30)) * SIRENS.bow * Math.min(1, k.pull);
      }
      // Against the rocks.
      if (far < RING + 6 && s.played - scraped > SIRENS.scrape) for (const t0 of [...TEETH, ...PERCHES]) {
        const q = turned(t0, turn(), a.x, a.z);
        if (hullFrom(h.craft.kind, h.x, h.z, h.heading, q.x, q.z) > t0.r + 0.95) continue;
        scraped = s.played;
        blow(h, 8);
        tell('scrape', (h.x + q.x) / 2, (h.z + q.z) / 2, { hers: true });
        break;
      }
      if (k.phase === 'call') {
        if (k.t >= k.nextDream) {
          const o = lull(k, all);
          if (o) dream(k, o);
          k.nextDream = k.t + SIRENS.next[0] + (SIRENS.next[1] - SIRENS.next[0]) * r('next', Math.floor(k.t * 10));
        }
        if (far < SIRENS.fights || k.t > SIRENS.patient) fight(k);
      } else if (k.phase === 'hush') {
        if (k.pt >= SIRENS.alonePause) {
          [k.phase, k.pt, k.due] = ['alone', 0, k.t + 1.6];
          const l = k.sirens[up(k)[0]!]!;
          tell('alone', l.x, l.z, { by: up(k)[0] });
        }
      } else if (k.act) run(k, all, dt);
      else if (!down && k.t >= k.due && far < SIRENS.far + 8 && !begin(k, h, all)) k.due = k.t + 0.5;
      if (now !== k) return false;
      reclaim(k);
      return true;
    };

    // ── the rocks as hulls ──
    let boxes: { key: string; list: Afloat[] } = { key: '', list: [] };
    const hulls = (): readonly Afloat[] => {
      const a = at();
      if (!a || sunk() > 0.6) return [];
      const broken = PERCHES.map((_, i) => rock(i) === 3), key = `${a.x},${a.z},${turn()},${broken.join()}`;
      if (boxes.key !== key) boxes = { key, list: [...PERCHES, ...TEETH].map((p, i) => {
        const q = turned(p, turn(), a.x, a.z), w = p.r * 1.7;
        return { what: `rock:${i}`, x: q.x, z: q.z, heading: (((p.lean + turn()) * 180) / Math.PI) % 360, long: w, beam: w };
      }) };
      return boxes.list;
    };
    claimWrecks(ctx, 'sirens', hulls);
    const rock = (i: number): 0 | 1 | 2 | 3 => {
      const q = now?.sirens[i];
      return q ? (q.down !== null ? 3 : cracked(q)) : quiet() ? 3 : 0;
    };

    // (Fighting 32) What stands on the water, for her mate when nobody is at a helm.
    claimBattle(ctx, 'sirens', () => {
      const a = at();
      return now && now.phase !== 'won' && a ? { at: { x: a.x, z: a.z, r: 25 }, water: { x: a.x, z: a.z, r: SIRENS.leaves } } : null;
    });
    claimDangers(ctx, 'sirens', () => {
      const k = now, a = k?.act;
      if (!k || !a || a.kind === 'lullaby') return [];
      return [{ id: `sirens-${k.n}-${a.n}`, ends: a.lasts - k.at, hits: (t, q) => strikes(a, k.at + t, q) }];
    });

    /** Clear of everything true, for the rocks that rise. */
    const clear = (x: number, z: number, her: Readonly<Her>): boolean => {
      if (!wildWater(ctx, x, z, her, 200) || !wet(ctx, x, z, ROOM - 4)) return false;
      for (const l of ctx.lighthouseList?.() ?? []) if (Math.hypot(x - l.x, z - l.z) < 60) return false;
      for (const w of SLOTS) {
        const [x0, z0, x1, z1] = slotBox(w);
        if (Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < 50) return false;
      }
      return !WHIRLPOOLS.some((w) => Math.hypot(x - w.x, z - w.z) < w.r + 50);
    };

    joinDeck(ctx, {
      name: 'sirens',
      fight: true,
      own: true,
      begin() {
        const all = ships();
        now = wakeUp(all);
        const prep = bag.prep?.what;
        delete bag.prep;
        if (prep && prep !== 'call') {
          const k = now;
          fight(k);
          if (prep !== 'fight') {
            for (const i of [0, 2]) Object.assign(k.sirens[i]!, { down: -9, taken: k.sirens[i]!.of });
            const l = k.sirens[1]!;
            l.of *= SIRENS.alone;
            l.taken = prep === 'won' ? l.of - 1 : l.of * 0.3;
            [k.phase, k.pt] = ['hush', 1];
          }
        }
        reclaim(now);
      },
      step,
      cut: over,
      effect: () => ({ set: { x: set.x, z: set.z }, ...(swing ? { turn: swing } : {}) }),
      always(dt, her) {
        if (now) return;
        if (bag.prep) {
          meet = { x: bag.prep.x, z: bag.prep.z, at: -Infinity };
          bag.turn = Math.atan2(her.x - meet.x, her.z - meet.z);
          sings = edged = true;
          bag.last = null;
        }
        const a = at();
        if (!a) {
          // No water left for them: one day the rocks come up out of a fog of their own.
          if (!none || !her.helm || !(dt > 0) || quiet() || !worthy(her) || !wildWater(ctx, her.x, her.z, her, 200)) return;
          bag.clock += dt;
          if (bag.clock < SIRENS.meets || (tryIn -= dt) > 0) return;
          tryIn = 3;
          if (!lureFree(ctx, 'sirens') || fightNear(ctx, her)) return;
          const spot = unseenSpot(ctx, { x: her.x, z: her.z, near: SIRENS.near, far: SIRENS.out, luck: r('meet', Math.floor(s.played)), tall: 8, wide: RING, ok: (x, z) => clear(x, z, her) });
          if (!spot) return;
          meet = { x: spot.x, z: spot.z, at: s.played };
          bag.turn = Math.atan2(her.x - spot.x, her.z - spot.z);
          bag.clock = 0;
          tell('rise', spot.x, spot.z);
          ctx.emit('changed', null);
          return;
        }
        const d = Math.hypot(her.x - a.x, her.z - a.z);
        if (meet && !sings && d > SIRENS.heard + 25 && mayGo(ctx, a.x, a.z, 8)) {
          meet = null;
          return;
        }
        if (!sings) {
          if (!her.helm || d > SIRENS.heard || quiet() || !worthy(her) || !lureFree(ctx, 'sirens', { again: true })) return;
          // (They are there before she can see so far; the ring faces the way she comes the first time.)
          if (!meet && d < 60 && !mayGo(ctx, a.x, a.z, 8)) return;
          bag.turn ??= Math.atan2(her.x - a.x, her.z - a.z);
          sings = true;
          edged = false;
          bag.heard = true;
          tell('heard', a.x, a.z);
          ctx.emit('changed', null);
        }
        if (d > SIRENS.heard + 14) {
          sings = false;
          lureOver(ctx, 'sirens');
          return;
        }
        lureOut(ctx, 'sirens');
        if (!edged && d < SIRENS.edge && her.helm) {
          edged = true;
          tell('edge', a.x, a.z);
        }
        if (d < SIRENS.calls && her.helm && sunk() < 0.2) dealNow(ctx, 'sirens', a, her);
      },
    });

    return {
      tick() {
        told.forget(s.played, SIRENS.kept);
        const mask = ctx.lastMask;
        // (Only the whole chart has these waters; what she has seen is gone through again only when it has changed and none was free.)
        if (bag.spot || !mask || mask.size < 1024 || mask.version === looked) return false;
        looked = mask.version;
        const free = SPOTS.find((q) => unseenRound((x, z) => mask.seen(x, z), q.x, q.z));
        none = !free;
        if (!free || meet) return false;
        bag.spot = free.id;
        return true;
      },
      api: {
        get at() {
          return at();
        },
        get turn() {
          return turn();
        },
        get sunk() {
          return sunk();
        },
        rock,
        tall(x, z) {
          const a = at(), [all, none] = SIRENS.looks;
          if (!a || quiet() || (!now && !sings)) return 0;
          const u = clamp01((none - Math.hypot(x - a.x, z - a.z)) / (none - all));
          return SIRENS.tall * u * u * (3 - 2 * u) * (1 - sunk());
        },
        get sings() {
          return sings;
        },
        get now() {
          return now;
        },
        get told() {
          return told.list;
        },
        get won() {
          return bag.won;
        },
        get known() {
          return bag.heard && !quiet() && !!at();
        },
        hulls,
        prepare(what, x, z) {
          bag.prep = { what, x, z };
        },
        next(q) {
          asked = q;
        },
      },
    };
  },
});
