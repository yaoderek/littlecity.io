// Rough seas and storms (Sea 30, "a hostile sea"). Pure.
//
// Derek, 2026-12-16: "Sometimes there'll be rough seas: the seas shouldn't always be smooth sailing. Sometimes you go
// into rough seas, then 'watch out, a storm's coming', and lightning might strike some of your boats, and you've got to
// get out of this storm pretty quickly."
//
// Rough water. A few patches of heavy weather (ROUGH.anchors) in the outer, deep waters, far from home, each wandering
// slowly round its anchor (a loop of ROUGH.wander columns every ROUGH.loop seconds of play) and coming and going (its
// strength rises and falls over ROUGH.spell seconds, by the seed): `roughAt(x, z)` is 0 on calm water to 1 in the heart
// of a patch. All of it a function of where and when: nothing is saved. What it does (src/life/lights/sea/start.ts and
// the drawings): big swells pitch and roll her ships, spray over the bows, her helm heavier and her way slower
// (ROUGH.slow at its worst), her aim wobbling with the deck, the sky closing in to a warm dusk.
//
// Storms. Now and then a storm builds over a patch she is sailing in (STORM): after STORM.after seconds in rough water
// (at least STORM.rest seconds of play since the last storm ended, never within STORM.home columns of home) it gathers
// round her (`gathering`, STORM.gather seconds: "Watch out: a storm is coming", the light going), then rages
// (STORM.rage seconds), drifting with its patch. While it rages, lightning strikes her ships inside it: one strike every
// STORM.every seconds or so (by the seed), at one of her ships in it (hers at the helm one time in STORM.helm, and once in a
// storm at most). Each
// strike has its tell, STORM.tell seconds (the air crackles, a glow at the masthead), then the bolt: STORM.hits hull
// hits (the duel's, `hurtShip`: her sails torn, and at her last she sinks). Out of it she is safe. It ends when its
// time is up, or once she is STORM.left columns clear of it.
//
// (Sea 51, Derek: "for sure a bit too weak") What a careless captain feels, and one who reacts does not:
//   the wind      a storm shoves her the way it blows (BLOW: steady, and more in gusts): slower than any ship of hers
//                 sails, so she always gets out, quickest down the wind.
//   great seas    in a storm, and in the heart of rough water, a great wave comes down the wind at her (SEAS), seen and
//                 told seconds before. End on, bow or stern, she rides over it. Side on it throws her: carried off, her bow
//                 swung round, and in a storm a hit. One at a time, never over land.
//   gently        both less toward home (GENTLE); a storm keel, a paddle steamer, the Upside-Down City's light and a star
//                 kite spare her as they do from rough water; the first boat's last hit is never the weather's.
// Its bag (`state.content.rough-sea`): when the last storm
// ended (seconds of play) and the strikes counted; the storm itself is not saved (closing the game, it is gone).

import { keyX, keyZ } from '@/core/grid';
import { rand } from '@/core/rand';
import { atHelmOf, goneOf, shipsSeen, type FoeCraft } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { itemOf } from '@/empire/lights/sea/items';
import { boatOf } from '@/empire/lights/sea/boats';
import { keelShare } from '@/empire/lights/sea/gear';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import { powerOf } from '@/empire/lights/lighthouses/powers';
import { directionOf } from '@/empire/voyage/sailing';
import { siegeOf } from '../../../fighting/siege/siege.rules';
import { WHIRLPOOLS } from '../whirlpool/whirlpool.rules';
import { hullLeft, hurtShip } from '../../../fighting/duel/duel.rules';

export const ROUGH = {
  /** The patches' anchors (columns, World 10's chart): open deep water in the outer seas, every one far from home. */
  anchors: [
    { x: 820, z: 470, r: 44 },
    { x: 630, z: 530, r: 38 },
    // (World 15: east along the sound between the Hanging Crags and Northstrand, home being in the middle now.)
    { x: 655, z: 262, r: 36 },
    { x: 440, z: 830, r: 40 },
    { x: 250, z: 760, r: 42 },
  ] as readonly { x: number; z: number; r: number }[],
  /** Columns a patch wanders from its anchor, and seconds of play to go round once. */
  wander: 30,
  loop: 1500,
  /** Seconds of play a patch takes to come and go (rising, holding, falling, calm), and its share of that it is up. */
  spell: 900,
  up: 0.62,
  /** Its edge: rough from its rim in over this share of its radius. */
  edge: 0.45,
  /** Her way at the heart of rough water (share of her top speed). */
  slow: 0.72,
} as const;

export const STORM = {
  /** Seconds of play in rough water (over `rough`) before a storm builds round her. */
  after: 14,
  rough: 0.45,
  /** Seconds of play between one storm's end and the next, at least. */
  rest: 150,
  /** Never within this many columns of home's berth. */
  home: 160,
  /** Its radius (columns), seconds it gathers, seconds it rages. */
  r: 30,
  gather: 9,
  rage: 95,
  /** Its middle laid this share of the way from her toward the patch's middle (so she is inside it). */
  toward: 0.35,
  /** Columns a second it drifts (its own way by the seed, with its patch's). */
  drift: 0.35,
  /** (Slice 08, Derek's director: "once is a scare, three is a nuisance": rare, and told well ahead.) Seconds between strikes: at least `every`, and up to `spread` more by the seed; the first after `first`. */
  first: 14,
  every: 30,
  spread: 14,
  /** The tell before a bolt, seconds; the share of her whole hull a bolt takes (a hit at least); one time in `helm` it strikes her own ship when others are in it, and never twice in a storm. */
  tell: 3.2,
  hits: 0.15,
  helm: 0.5,
  /** She is this many columns clear of its edge: it ends for her. */
  left: 70,
  /** Seconds it takes to die away. */
  dies: 6,
  /** Seconds a told strike is kept for the drawing. */
  kept: 4,
} as const;

/** The storm's wind on her ship: columns a second it carries her, and as much more at a gust's height; seconds from gust to gust. */
export const BLOW = { steady: 0.45, gust: 0.8, every: 9 } as const;

export const SEAS = {
  /** Seconds to the first and between two (at least, and up to so many more by the seed): in a storm; in rough water this rough. */
  storm: { first: 9, every: 13, spread: 5 },
  rough: { first: 10, every: 20, spread: 10, at: 0.6 },
  /** It stands up this many columns up the wind of her, runs so fast, and is gone this far past her. */
  from: 26,
  pace: 4.8,
  past: 12,
  /** ... and never more than this far past where she was as it stood up. */
  ran: 34,
  /** Half its length, and how high it stands (columns; in rough water, in a storm). */
  half: 17,
  high: { rough: 1.3, storm: 2 },
  /** The share of her length that must lie along its way: `rides` or more, she rides it unharmed; `beam` or less, she has all of it. */
  rides: 0.7,
  beam: 0.4,
  /** Side on: columns a second it carries her at first and degrees a second it swings her, over `for` seconds; the share of her hull it takes in a storm (a hit at least). */
  shove: 5,
  swing: 42,
  for: 1.8,
  hits: 0.12,
} as const;

/** Columns from home: no blow and no great sea nearer than `none`, all of them from `all` on. */
export const GENTLE = { none: 160, all: 260 } as const;

/** A great wave on its way: its crest a line across (dirX, dirZ), `at` columns along that way from (x, z), where she was as it stood up. */
export interface GreatSea {
  n: number;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  at: number;
  high: number;
  storm: boolean;
  /** What it did as it met her: she rode it, or how much of it she took (over 0 to 1). Null: not yet, or it missed her. */
  met: number | null;
  /** Seconds of play as it met her. */
  when: number;
}

/** How much of a great sea she takes, by the way her bow points: 0 end on to 1 side on. */
export function takes(heading: number, dirX: number, dirZ: number): number {
  const [x, z] = directionOf(heading), along = Math.abs(x * dirX + z * dirZ);
  return 1 - smooth((along - SEAS.beam) / (SEAS.rides - SEAS.beam));
}

/** A patch of rough water now. */
export interface RoughPatchNow {
  i: number;
  x: number;
  z: number;
  r: number;
  /** 0 calm to 1 at its fullest. */
  k: number;
}

export type StormPhase = 'gathering' | 'raging';

/** The storm now. */
export interface StormNow {
  n: number;
  x: number;
  z: number;
  r: number;
  phase: StormPhase;
  /** Seconds in its phase. */
  t: number;
  /** 0 to 1: how far it has come (gathering) and is still on (its last seconds of raging fall away). */
  k: number;
  /** (Sea 52) Let go as it gathered: how far it had come, from which it dies away. Left out: all of it. */
  top?: number;
  /** Its patch. */
  patch: number;
}

/** A strike of lightning: its tell, then its bolt. */
export interface Strike {
  n: number;
  key: string;
  kind: string;
  helm: boolean;
  /** Where the ship was at the tell, and where the bolt fell. */
  x: number;
  z: number;
  /** Seconds of play: the tell began; the bolt fell (null: not yet). */
  at: number;
  bolt: number | null;
}

export interface RoughSea {
  /** The patches now (with any strength). */
  patches(): RoughPatchNow[];
  /** 0 calm to 1: how rough the sea is at a point now (a storm over it, 1). */
  roughAt(x: number, z: number): number;
  /** The storm now, or null. */
  readonly storm: Readonly<StormNow> | null;
  /** (Slice 08) Its film has shown it so many seconds on since it began to gather: it is that far on. Its first strike is still STORM.first seconds off. */
  shownTo(t: number): void;
  /** 0 outside the storm to 1 inside it (its edge soft), times how far it has come. */
  stormAt(x: number, z: number): number;
  /** Strikes told in the last few seconds (a tell, and its bolt once fallen). */
  readonly strikes: readonly Strike[];
  /** The great wave on its way, or null. */
  readonly sea: Readonly<GreatSea> | null;
  /** What the wind and a great wave do to her ship at a point now: columns a second, and degrees a second to port. */
  shoveAt(x: number, z: number): { vx: number; vz: number; turn: number };
  /** The way the wind blows there, as it is drawn: the next great wave runs that way. */
  blows(dirX: number, dirZ: number): void;
  /** Storms met and strikes counted, for the tests and the show. */
  readonly storms: number;
  readonly struck: number;
  /** Seconds of play now (the strikes' clock). */
  readonly played: number;
  /** Where a ship of hers is now (its craft's key), or null: not afloat. */
  shipAt(key: string): { x: number; z: number } | null;
  /** A prepared scene: a storm builds round her at once (its middle at `at`, else on her); `soon`: nearly gathered. */
  prepareStorm(at?: { x: number; z: number } | null, soon?: boolean): void;
  /** A prepared scene: the nearest patch to (x, z) is laid over that point at its fullest for a while. */
  prepareRough(x: number, z: number): void;
}

interface Bag {
  /** Seconds of play the last storm ended (-Infinity: none yet). */
  ended: number;
  storms: number;
  struck: number;
  /** Only in a prepared scene's save: a patch laid over a point till `until` (seconds of play), a storm to build at once. */
  held?: { i: number; x: number; z: number; until: number };
  prepStorm?: { at: { x: number; z: number } | null; soon?: boolean };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** How strong patch `i` is at `t` seconds of play (0 to 1): up for ROUGH.up of its spell, easing in and out. */
export function patchStrength(seed: number, i: number, t: number): number {
  const off = rand(seed, 'rough', i, 'phase') * ROUGH.spell;
  const f = (((t + off) % ROUGH.spell) + ROUGH.spell) % ROUGH.spell / ROUGH.spell;
  const ease = 0.12;
  if (f < ease) return smooth(f / ease);
  if (f < ROUGH.up - ease) return 1;
  if (f < ROUGH.up) return smooth((ROUGH.up - f) / ease);
  return 0;
}

/** Where patch `i` lies at `t` seconds of play. */
export function patchAt(seed: number, i: number, t: number): { x: number; z: number; r: number } {
  const a = ROUGH.anchors[i]!;
  const p0 = rand(seed, 'rough', i, 'a') * Math.PI * 2, p1 = rand(seed, 'rough', i, 'b') * Math.PI * 2;
  const w = (t / ROUGH.loop) * Math.PI * 2 * (rand(seed, 'rough', i, 'dir') < 0.5 ? 1 : -1);
  return { x: a.x + Math.cos(w + p0) * ROUGH.wander, z: a.z + Math.sin(w * 1.31 + p1) * ROUGH.wander * 0.8, r: a.r };
}

/** 0 to 1 at `d` columns from a middle of radius `r`, rough from the rim in over ROUGH.edge of it. */
const falloff = (d: number, r: number): number => smooth((r - d) / (r * ROUGH.edge));

/** (For another rules: the kraken) How wild the sea is at a point now: its roughness, a storm's 1. */
const wildBy = new WeakMap<Ctx, (x: number, z: number) => { rough: number; storm: number }>();
export const seaWildAt = (ctx: Ctx, x: number, z: number): { rough: number; storm: number } => wildBy.get(ctx)?.(x, z) ?? { rough: 0, storm: 0 };

export default defineRules<Bag, RoughSea>({
  name: 'rough-sea',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const bag: Bag = { ended: num(o.ended, -Infinity), storms: Math.max(0, Math.floor(num(o.storms, 0))), struck: Math.max(0, Math.floor(num(o.struck, 0))) };
    const h = o.held as Record<string, unknown> | undefined;
    if (h && typeof h === 'object' && [h.i, h.x, h.z, h.until].every((v) => typeof v === 'number' && Number.isFinite(v)) && ROUGH.anchors[h.i as number])
      bag.held = { i: h.i as number, x: h.x as number, z: h.z as number, until: h.until as number };
    const ps = o.prepStorm as Record<string, unknown> | undefined;
    if (ps && typeof ps === 'object') {
      const at = ps.at as Record<string, unknown> | null;
      bag.prepStorm = { at: at && typeof at === 'object' && Number.isFinite(at.x) && Number.isFinite(at.z) ? { x: at.x as number, z: at.z as number } : null, ...(ps.soon === true ? { soon: true } : {}) };
    }
    return bag;
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let storm: StormNow | null = null;
    /** Seconds of play she has sailed in rough water since the last storm (or the helm taken). */
    let inRough = 0;
    /** When the next strike's tell begins (seconds of play). */
    let nextStrike = Infinity;
    let strikeN = 0;
    /** The storm whose lightning has had the ship at the helm. */
    let hadHer = 0;
    const strikes: Strike[] = [];
    let driftX = 0, driftZ = 0;
    const a0 = rand(seed, 'rough', 'wind') * Math.PI * 2;
    let windX = Math.cos(a0), windZ = Math.sin(a0);
    let sea: GreatSea | null = null, seaIn = Infinity, seaN = 0;

    const patches = (): RoughPatchNow[] => {
      const t = s.played;
      return ROUGH.anchors.map((_, i) => {
        const held = bag.held;
        if (held && held.i === i && t < held.until) return { i, x: held.x, z: held.z, r: ROUGH.anchors[i]!.r, k: 1 };
        const p = patchAt(seed, i, t);
        return { i, x: p.x, z: p.z, r: p.r, k: patchStrength(seed, i, t) };
      });
    };
    const stormAt = (x: number, z: number): number => {
      if (!storm) return 0;
      const d = Math.hypot(x - storm.x, z - storm.z);
      return storm.k * smooth((storm.r - d) / 6 + 0.5);
    };
    const roughAt = (x: number, z: number): number => {
      let k = 0;
      for (const p of patches()) {
        if (p.k <= 0) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < p.r) k = Math.max(k, p.k * falloff(d, p.r));
      }
      return Math.max(k, stormAt(x, z));
    };
    wildBy.set(ctx, (x, z) => ({ rough: roughAt(x, z), storm: stormAt(x, z) }));

    /** Home: the landing's fire (else the first home). */
    const home = (): { x: number; z: number } | null =>
      s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : ctx.firstHome === null ? null : { x: keyX(ctx.firstHome), z: keyZ(ctx.firstHome) };
    const gentle = (x: number, z: number): number => {
      const h = home();
      return h ? smooth((Math.hypot(x - h.x, z - h.z) - GENTLE.none) / (GENTLE.all - GENTLE.none)) : 1;
    };
    /** The share of the weather she feels (what carries her asks the same of ../carry.ts). */
    const feels = (c: FoeCraft): number =>
      itemOf(s.content, c) === 'kite' ? 0 : (powerOf(s, 'calm') ?? 1) * (boatOf(c.kind)?.steady ?? 1) * keelShare(s.content.shop, craftUpKey(c));
    /** The weather's blow on a ship of hers: a share of her whole hull; never the first boat's last. */
    const batter = (c: FoeCraft, share: number): void => {
      const h = hullLeft(ctx, c), n = Math.max(1, Math.round((h?.of ?? 1) * share)), left = h ? h.of - h.hits : n;
      const most = c.kind === 'first' ? Math.min(n, left - 1) : n;
      if (most > 0) hurtShip(ctx, c, most);
    };
    /** (Look 12) Whether a great sea from there would run over a whirlpool: it would lie flat across the hole. None stands up. */
    const acrossWhirl = (x: number, z: number): boolean =>
      WHIRLPOOLS.some((p) => {
        const dx = p.x - x, dz = p.z - z, on = dx * windX + dz * windZ, aside = Math.abs(dx * windZ - dz * windX), clear = p.r + 3;
        return aside < SEAS.half + clear && on > -SEAS.from - clear && on < SEAS.ran + clear;
      });
    /** Open water from where a great sea would stand up to past her, as wide as she needs. */
    const open = (x: number, z: number): boolean => {
      if (acrossWhirl(x, z)) return false;
      if (!ctx.isWater) return true;
      for (let d = -SEAS.from; d <= SEAS.past; d += 2) for (const e of [-1, -0.5, 0, 0.5, 1]) if (!ctx.isWater(Math.floor(x + windX * d + windZ * SEAS.half * e), Math.floor(z + windZ * d - windX * SEAS.half * e))) return false;
      return true;
    };
    const stepSea = (dt: number, her: { x: number; z: number; heading: number; craft: FoeCraft } | null): void => {
      if (sea) {
        const w = sea, run = her ? (her.x - w.x) * w.dirX + (her.z - w.z) * w.dirZ : 0, was = w.at;
        w.at += SEAS.pace * dt;
        if (her && w.met === null && was <= run && w.at > run && Math.abs((her.x - w.x) * w.dirZ - (her.z - w.z) * w.dirX) < SEAS.half * 0.8) {
          const k = takes(her.heading, w.dirX, w.dirZ), share = feels(her.craft);
          [w.met, w.when] = [k < 0.1 ? 0 : k, s.played];
          if (w.storm && k > 0.5 && share > 0.5) batter(her.craft, SEAS.hits);
        }
        // (Gone once well past where it met her, or where she was.)
        const end = Math.max(SEAS.past, w.met === null ? Math.min(run, SEAS.ran - 4) + 4 : 0);
        if (w.at > end && s.played - w.when > SEAS.for) sea = null;
        return;
      }
      if (!her || siegeOf(ctx) || storm?.phase === 'gathering') {
        seaIn = Infinity;
        return;
      }
      const raging = !!storm && storm.t < STORM.rage - 8 && stormAt(her.x, her.z) > 0.6;
      const kind = raging ? SEAS.storm : roughAt(her.x, her.z) >= SEAS.rough.at ? SEAS.rough : null;
      if (!kind || gentle(her.x, her.z) < 0.5) {
        seaIn = Infinity;
        return;
      }
      if (seaIn === Infinity) seaIn = kind.first;
      if ((seaIn -= dt) > 0) return;
      seaN++;
      seaIn = kind.every + rand(seed, 'great-sea', seaN) * kind.spread;
      if (open(her.x, her.z)) sea = { n: seaN, x: her.x, z: her.z, dirX: windX, dirZ: windZ, at: -SEAS.from, high: raging ? SEAS.high.storm : SEAS.high.rough, storm: raging, met: null, when: s.played };
    };
    const begin = (her: { x: number; z: number }, patch: RoughPatchNow | null, at: { x: number; z: number } | null): void => {
      const px = patch ? patch.x : her.x, pz = patch ? patch.z : her.z;
      const x = at ? at.x : her.x + (px - her.x) * STORM.toward, z = at ? at.z : her.z + (pz - her.z) * STORM.toward;
      bag.storms++;
      const a = rand(seed, 'storm', bag.storms, 'drift') * Math.PI * 2;
      [driftX, driftZ] = [Math.cos(a) * STORM.drift, Math.sin(a) * STORM.drift];
      storm = { n: bag.storms, x, z, r: STORM.r, phase: 'gathering', t: 0, k: 0, patch: patch?.i ?? -1 };
      strikes.length = 0;
      nextStrike = Infinity;
    };
    /** (Sea 52) It dies away over its last seconds: never gone at once, wherever she looks. */
    const letGo = (st: StormNow): void => {
      if (st.phase === 'gathering') [st.phase, st.top] = ['raging', st.k];
      st.t = Math.max(st.t, STORM.rage - STORM.dies);
      nextStrike = Infinity;
    };
    const end = (): void => {
      storm = null;
      bag.ended = s.played;
      inRough = 0;
      nextStrike = Infinity;
    };
    /** Her ships inside the storm now (alive). */
    const inStorm = (): { craft: FoeCraft; key: string; helm: boolean; x: number; z: number }[] =>
      shipsSeen(ctx)
        .filter((sh) => !goneOf(ctx, sh.craft) && stormAt(sh.x, sh.z) > 0.5)
        .map((sh) => ({ craft: sh.craft, key: sh.key, helm: sh.helm, x: sh.x, z: sh.z }));

    return {
      tick(dt) {
        const now = s.played;
        while (strikes.length && strikes[0]!.bolt !== null && now - strikes[0]!.bolt > STORM.kept) strikes.shift();
        if (bag.held && now >= bag.held.until) delete bag.held;
        const her = atHelmOf(ctx);
        stepSea(dt, her ? { x: her.x, z: her.z, heading: her.heading, craft: her.craft ?? { kind: 'first', ship: null } } : null);
        let changed = false;
        if (!storm) {
          if (!her) {
            inRough = 0;
            return false;
          }
          const h = home();
          const far = !h || Math.hypot(her.x - h.x, her.z - h.z) >= STORM.home;
          if (bag.prepStorm) {
            const p = bag.prepStorm;
            delete bag.prepStorm;
            begin(her, null, p.at);
            // (A scene's storm is nearly gathered as the page comes up.)
            const made = storm as StormNow | null;
            if (p.soon && made) made.t = STORM.gather - 2.5;
            return true;
          }
          if (far && roughAt(her.x, her.z) >= STORM.rough) inRough += dt;
          else inRough = Math.max(0, inRough - dt);
          if (inRough >= STORM.after && !siegeOf(ctx) && now - bag.ended >= STORM.rest && far) {
            let best: RoughPatchNow | null = null;
            for (const p of patches()) if (p.k > 0 && (!best || Math.hypot(her.x - p.x, her.z - p.z) < Math.hypot(her.x - best.x, her.z - best.z))) best = p;
            begin(her, best, null);
            changed = true;
          }
          return changed;
        }
        const st = storm;
        st.t += dt;
        // (Fighting 46) A siege of a great place has begun: the storm does not join it. One still gathering goes, one over her blows itself out.
        if (siegeOf(ctx)) {
          letGo(st);
        }
        // It drifts on its own way and with its patch.
        st.x += driftX * dt;
        st.z += driftZ * dt;
        if (st.phase === 'gathering') {
          st.k = smooth(st.t / STORM.gather);
          if (st.t >= STORM.gather) {
            st.phase = 'raging';
            st.t = 0;
            st.k = 1;
            nextStrike = now + STORM.first;
            changed = true;
          }
        } else {
          st.k = (st.top ?? 1) * (st.t > STORM.rage - STORM.dies ? smooth((STORM.rage - st.t) / STORM.dies) : 1);
          if (st.t >= STORM.rage) {
            end();
            return true;
          }
        }
        if (her && Math.hypot(her.x - st.x, her.z - st.z) > st.r + STORM.left) letGo(st);
        if (!her && st.phase === 'gathering') letGo(st);
        // Strikes: a tell, then its bolt on that ship.
        for (const k of strikes) {
          if (k.bolt !== null || now - k.at < STORM.tell) continue;
          k.bolt = now;
          const sh = shipsSeen(ctx).find((x) => x.key === k.key);
          if (sh && !goneOf(ctx, sh.craft)) {
            [k.x, k.z] = [sh.x, sh.z];
            // (Sea 45: a star kite takes it, and she none.)
            if (itemOf(ctx.s.content, sh.craft) !== 'kite') batter(sh.craft, STORM.hits);
            bag.struck++;
            changed = true;
          }
        }
        if (st.phase === 'raging' && st.t < STORM.rage - STORM.dies && now >= nextStrike) {
          strikeN++;
          const there = inStorm();
          if (there.length) {
            const mine = hadHer === st.n ? undefined : there.find((x) => x.helm);
            const others = there.filter((x) => !x.helm);
            const pickHelm = mine && (others.length === 0 || rand(seed, 'storm', st.n, strikeN, 'helm') < STORM.helm);
            const t = pickHelm ? mine : others[Math.floor(rand(seed, 'storm', st.n, strikeN, 'who') * others.length)];
            if (t?.helm) hadHer = st.n;
            if (t) strikes.push({ n: strikeN, key: t.key, kind: t.craft.kind, helm: t.helm, x: t.x, z: t.z, at: now, bolt: null });
          }
          nextStrike = now + STORM.every + rand(seed, 'storm', st.n, strikeN, 'gap') * STORM.spread;
          changed = true;
        }
        return changed;
      },
      api: {
        patches,
        roughAt,
        stormAt,
        shownTo(t) {
          if (!storm || storm.phase !== 'gathering' || t <= storm.t) return;
          if (t < STORM.gather) [storm.t, storm.k] = [t, smooth(t / STORM.gather)];
          else {
            [storm.phase, storm.t, storm.k] = ['raging', t - STORM.gather, 1];
            nextStrike = s.played + STORM.first;
          }
        },
        get storm() {
          return storm;
        },
        get strikes() {
          return strikes;
        },
        get sea() {
          return sea;
        },
        shoveAt(x, z) {
          const out = { vx: 0, vz: 0, turn: 0 }, near = gentle(x, z);
          if (storm?.phase === 'raging') {
            const g = Math.max(0, Math.sin((storm.t / BLOW.every) * Math.PI * 2)), k = stormAt(x, z) * near * (BLOW.steady + BLOW.gust * g * g);
            [out.vx, out.vz] = [windX * k, windZ * k];
          }
          if (sea?.met) {
            const u = (s.played - sea.when) / SEAS.for;
            if (u >= 0 && u < 1) {
              const k = sea.met * (1 - u) * (1 - u);
              out.vx += sea.dirX * SEAS.shove * k;
              out.vz += sea.dirZ * SEAS.shove * k;
              out.turn += (sea.n % 2 ? 1 : -1) * SEAS.swing * k;
            }
          }
          return out;
        },
        blows(x, z) {
          const l = Math.hypot(x, z);
          if (l > 0.01) [windX, windZ] = [x / l, z / l];
        },
        get storms() {
          return bag.storms;
        },
        get struck() {
          return bag.struck;
        },
        get played() {
          return s.played;
        },
        shipAt(key) {
          const sh = shipsSeen(ctx).find((x) => x.key === key);
          return sh ? { x: sh.x, z: sh.z } : null;
        },
        prepareStorm(at, soon) {
          bag.prepStorm = { at: at ?? null, ...(soon ? { soon: true } : {}) };
          bag.ended = -Infinity;
        },
        prepareRough(x, z) {
          let best = 0;
          ROUGH.anchors.forEach((a, i) => {
            if (Math.hypot(a.x - x, a.z - z) < Math.hypot(ROUGH.anchors[best]!.x - x, ROUGH.anchors[best]!.z - z)) best = i;
          });
          bag.held = { i: best, x, z, until: s.played + 600 };
          // (No storm builds in the prepared rough water's first minutes.)
          bag.ended = s.played;
        },
      },
    };
  },
});
