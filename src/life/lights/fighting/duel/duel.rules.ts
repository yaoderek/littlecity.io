// One ship against one ship (Fighting, order 05a): the armed foe fights back, fairly. Pure. Drawn by 05b.
//
// Every foe that says `armed` (src/empire/lights/fighting/foes.ts) is fought here, against the nearest of her
// ships it sees (`shipsSeen`, order 06a): her ship at the helm, told each tick by the gun's act, and every ship the
// fleet claims out of harbour (src/life/lights/fighting/fleet/). With none seen, no foe fires or moves. Its ring
// lies round that ship, where it will be when the ball lands: DUEL.wide when its side first bears on it within its
// reach (its middle to the ship's), drawn tight to DUEL.tight over its `lay` seconds; every second of the ship's hard
// turn (over DUEL.hard degrees in a second) takes a second of it back; a new ship aimed at opens it again. It fires
// when the ring is tight, or `wait` seconds after it last fired (or first bore) whatever the ring, and reloads in
// `reload`. The ball falls anywhere inside the ring (`rand(seed, 'duel', …)`), DUEL.flight seconds in the air,
// and hits if it lands within DUEL.hit of where she then is.
//
// Her hull: DUEL.hulls hits by her kind, kept for each of her craft; at the last she is crippled: no gun (the gun's act
// says "No gun"), a third of her pace (`craftPace`, for Sea's sailing), and no foe sees her any more: with none of
// her ships left whole, every foe turns away from her at the helm and fires no more. Nothing aboard is lost.
// Tied up at her own pier (the helm left) she is mended (`mendHull`): DUEL.mend blocks crippled, free short of it.
// Where she lies is the shell's to say (`Lying`), and her own pier's rule is ../../../../empire/lights/fighting/pier.ts
// (order 02c); `unmended` says why not, for the tag.
//
// A foe that boards, within DUEL.board of her at the helm, throws grapnels: for DUEL.grapnels seconds she may open the distance
// past DUEL.board, or hit it (it falls off for DUEL.off seconds); else she is boarded: crippled, and the raid's
// share of her gold goes with them (`stolenFrom`, the same spend as a raid's theft). A boarder closes on her to lay
// alongside after each shot it fires, and stands off again once its grapnels are parted, cut or done.
//
// `moves`: `hold` keeps its place and turns its side to her; `hunt` closes to DUEL.stand columns inside its reach
// (a boarder after a shot: DUEL.alongside), never over land, never out of its home circle, never nearer her than
// DUEL.clear, then turns its side; `drift` is left to its owner. Breaking off: DUEL.apart columns apart, or her
// outside its home water: the fight is over, and DUEL.whole seconds of play later the foe's hits are forgotten.
//
// A beaten foe that strikes rather than sinks is a prize (its owner's `hands.prizes`): laid alongside (DUEL.board)
// and taken ("Take her", src/life/lights/sea/acts/take.act.ts) it joins her ships as a cog, free, the way Sea adds a
// raised hull (an idle ship of her first yard; Sea's berths lie her at the pier or at anchor off it).
//
// Its bag (`state.content.duel`): the hits on each of her craft, when each foe's fight was broken off, grapnels
// thrown, and shots fired (the same seed and moves give the same falls after a load). Rings and balls in the air are
// not saved: after a load the rings open wide again.

import { rand } from '@/core/rand';
import { atHelmOf, craftKey, foesOf, keepHull, moveFoe, prizesOf, shipsSeen, takePrize, wholeFoe, type Foe, type FoeCraft, type FoeHer, type Prize, type SeenShip } from '@/empire/lights/fighting/foes';
import { offPier, type Lying, type PierWhy } from '@/empire/lights/fighting/pier';
import { stolenFrom } from '@/empire/lights/fighting/raids';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';

export const DUEL = {
  /** The foe's ring round her ship (radius, columns): when its side first bears, and once laid. */
  wide: 3.0,
  tight: 0.5,
  /** Its side bears when she lies more than this many degrees off its bow and off its stern. */
  arc: 35,
  /** Her hard turn: more than this many degrees in a second. */
  hard: 20,
  /** Seconds a ball is in the air, and how near her it must land to hit (columns). */
  flight: 0.9,
  hit: 0.9,
  /** Hits her hull takes, by her kind (a skiff and the dinghy are not in the order: kept small). */
  hulls: { first: 4, cog: 4, galleon: 10, skiff: 3, dinghy: 1 } as Record<string, number>,
  /** Her share of her pace crippled. */
  pace: 1 / 3,
  /** Blocks to mend her crippled, a galleon's; short of crippled she is mended free. */
  mend: 2,
  mendGalleon: 6,
  /** Grapnels are thrown within this many columns (middle to middle); seconds to get clear; seconds a cut boarder falls off. */
  board: 2.6,
  grapnels: 6.0,
  off: 10,
  /** The fight is over this many columns apart; a broken-off foe is whole this many seconds of play later. */
  apart: 20,
  whole: 300,
  /** A hunter closes to this many columns inside its reach; a boarder after a shot to this many from her; never nearer than `clear`. */
  stand: 2,
  alongside: 2.0,
  clear: 1.8,
  /** Degrees a second a foe turns. */
  turn: 60,
  /** Seconds of play after which where she was told is old (she has left the helm). */
  stale: 0.5,
  /** Seconds a fall and a told thing stay readable for the drawing. */
  kept: 8,
} as const;

/** Half her hull (columns): she is laid alongside a prize from her bow, middle or stern. */
const HALF = 1.5;

export interface DuelBag {
  /** Hits on each of her craft (`first`, `dinghy`, `cog-3`, …). */
  hits: Record<string, number>;
  /** When each foe's fight was broken off with hits on it (seconds of play). */
  broke: Record<string, number>;
  /** Grapnels thrown on her: by which foe, when (seconds of play). */
  grapnels: { foe: string; at: number } | null;
  shots: number;
}

/** A ball in the air at her: from the foe, to where it lands, fired and landing (seconds of play), at which craft. */
export interface DuelBall {
  foe: string;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
  craft: string;
}

export interface DuelFall {
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
}

/** What the drawing says (the lines' keys in ./duel.lines.ts): the grapnels, her crippled, boarded, a foe striking, a prize taken, grapnels parted or cut. */
export interface Told {
  what: 'grapnels' | 'crippled' | 'boarded' | 'strikes' | 'taken' | 'clear' | 'cut';
  at: number;
  foe: string | null;
  /** Boarded: gold gone. Taken: the new ship's id. */
  n?: number;
}

export interface DuelRing {
  foe: string;
  /** The ship of hers it lies round (`first`, `cog-3`). */
  craft: string;
  x: number;
  z: number;
  r: number;
}

export interface Duel {
  /** Her hull: hits taken, hits it takes, crippled (her craft at the helm, else the first boat). */
  hull(craft?: FoeCraft): { hits: number; of: number; crippled: boolean };
  /** A foe's ring round her now (null: it does not bear on her). */
  ring(foe: string): DuelRing | null;
  rings(): DuelRing[];
  readonly balls: readonly DuelBall[];
  readonly falls: readonly DuelFall[];
  /** Grapnels on her now: whose, thrown when, seconds left. */
  readonly grapnels: { foe: string; at: number; left: number } | null;
  /** What happened in the last DUEL.kept seconds. */
  readonly told: readonly Told[];
  /** Her craft's share of its pace: 1, or DUEL.pace crippled. */
  craftPace(craft: FoeCraft): number;
  /** Blocks to mend her (0: whole, or free). */
  mendPrice(craft?: FoeCraft): number;
  /** Why she cannot be mended now, lying so: whole, at a helm, away from her own pier, too few blocks; null: she can. */
  unmended(craft?: FoeCraft, lies?: Lying | null): DuelUnmended | null;
  /** Mends her, tied up at her own pier (not at the helm): pays the blocks. False: `unmended` says why. */
  mendHull(craft?: FoeCraft, lies?: Lying | null): boolean;
  /** Beaten foes lying to be taken. */
  prizes(): Prize[];
  canTake(id: string): boolean;
  /** Takes her: a new cog. Its id, or null. */
  take(id: string): number | null;
  /** A prepared scene: lays `n` hits on her hull. */
  wounded(craft: FoeCraft, n: number): void;
}

/** Why not mended: whole, at a helm, away from her own pier, or too few blocks. */
export type DuelUnmended = 'whole' | PierWhy | 'blocks';

/** One of her ships as a foe sees it (foes.ts's `SeenShip`). */
type Mark = SeenShip;

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const FIRST: FoeCraft = { kind: 'first', ship: null };

/** Her craft's key in the bag (foes.ts's). */
export { craftKey };
/** Hits her kind takes. */
export const hullOf = (kind: string): number => DUEL.hulls[kind] ?? DUEL.hulls.first!;

/** Per foe, not saved: the ship it aims at, seconds its gun has been laid, when it first bore, last fired, is loaded, whether it closes to board, when it may board again, its hits last seen. */
interface Aim {
  on: string | null;
  held: number;
  bore: number | null;
  fired: number | null;
  loaded: number;
  closing: boolean;
  off: number;
  taken: number;
}

export default defineRules<DuelBag, Duel>({
  name: 'duel',
  read(saved) {
    const o = rec(saved);
    const hits: Record<string, number> = {};
    for (const [k, v] of Object.entries(rec(o.hits))) if (num(v, 0) > 0) hits[k] = Math.floor(v as number);
    const broke: Record<string, number> = {};
    for (const [k, v] of Object.entries(rec(o.broke))) if (Number.isFinite(v)) broke[k] = v as number;
    const g = rec(o.grapnels);
    return {
      hits,
      broke,
      grapnels: typeof g.foe === 'string' && Number.isFinite(g.at) ? { foe: g.foe, at: g.at as number } : null,
      shots: Math.max(0, Math.floor(num(o.shots, 0))),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const aims = new Map<string, Aim>();
    /** Each seen ship's headings over the last second, where it was last told, and its way (columns a second). */
    const trails = new Map<string, { t: number; h: number }[]>();
    const wases = new Map<string, { x: number; z: number; t: number }>();
    const ways = new Map<string, { vx: number; vz: number }>();
    /** The ships seen this tick. */
    let seen: SeenShip[] = [];
    let balls: DuelBall[] = [];
    let falls: DuelFall[] = [];
    let told: Told[] = [];
    /** The prizes seen last tick (null until the first: a prize loaded from a save is not news). */
    let prizesSeen: Set<string> | null = null;

    const atHelm = (): FoeHer | null => atHelmOf(ctx);
    const craftOf = (c?: FoeCraft): FoeCraft => c ?? atHelm()?.craft ?? FIRST;
    const hitsOn = (c: FoeCraft): number => bag.hits[craftKey(c)] ?? 0;
    const crippled = (c: FoeCraft): boolean => hitsOn(c) >= hullOf(c.kind);
    const tell = (what: Told['what'], foe: string | null, n?: number): void => {
      told.push({ what, at: s.played, foe, ...(n === undefined ? {} : { n }) });
    };
    const hurt = (c: FoeCraft, n: number): void => {
      const key = craftKey(c), of = hullOf(c.kind);
      const before = bag.hits[key] ?? 0;
      if (before >= of) return;
      bag.hits[key] = Math.min(of, before + n);
      if (bag.hits[key]! >= of) {
        bag.grapnels = null;
        tell('crippled', null);
      }
      ctx.emit('changed', null);
    };
    const water = (x: number, z: number): boolean => !!ctx.isWater && ctx.isWater(Math.floor(x), Math.floor(z));
    const inHome = (f: Foe, x: number, z: number): boolean => !f.home || Math.hypot(x - f.home.x, z - f.home.z) <= f.home.r;
    /** A ship's hard turn in the last second. */
    const hard = (key: string): boolean => {
      const tr = trails.get(key);
      return !!tr && tr.length >= 2 && Math.abs(turnFrom(tr[0]!.h, tr[tr.length - 1]!.h)) > DUEL.hard;
    };
    /** The ship lies off the foe's side (not within DUEL.arc of its bow or stern). */
    const bears = (f: Foe, her: Mark): boolean => {
      const off = Math.abs(turnFrom(f.heading ?? 0, headingOf(her.x - f.x, her.z - f.z)));
      return off > DUEL.arc && off < 180 - DUEL.arc;
    };
    const ringOf = (a: Aim, f: Foe): number => DUEL.wide + (DUEL.tight - DUEL.wide) * Math.min(1, a.held / f.armed!.lay);
    const centre = (her: Mark): { x: number; z: number } => {
      const w = ways.get(her.key) ?? { vx: 0, vz: 0 };
      return { x: her.x + w.vx * DUEL.flight, z: her.z + w.vz * DUEL.flight };
    };
    /** The foe's way may be taken: water under it and under its bow, inside its home, and not nearer any ship of hers than DUEL.clear. */
    const open = (f: Foe, x: number, z: number, h: number): boolean => {
      const [dx, dz] = directionOf(h);
      return water(x, z) && water(x + dx * 0.9, z + dz * 0.9) && inHome(f, x, z) && seen.every((o) => Math.hypot(x - o.x, z - o.z) >= DUEL.clear);
    };
    /** Steps by water to her cell, from every water cell inside the foe's home (or DUEL.apart × 2 of her): kept while she stays in her cell. */
    const fields = new Map<string, { key: string; step: Map<number, number> }>();
    const cell = (x: number, z: number): number => Math.floor(x) * 4096 + Math.floor(z);
    const fieldOf = (f: Foe, her: Mark): Map<number, number> => {
      const hx = Math.floor(her.x), hz = Math.floor(her.z), key = `${hx},${hz}`;
      const had = fields.get(f.id);
      if (had && had.key === key) return had.step;
      const box = f.home ? { x: f.home.x, z: f.home.z, r: f.home.r + 1 } : { x: her.x, z: her.z, r: DUEL.apart * 2 };
      const inBox = (x: number, z: number): boolean => Math.hypot(x + 0.5 - box.x, z + 0.5 - box.z) <= box.r && Math.hypot(x + 0.5 - her.x, z + 0.5 - her.z) <= DUEL.apart * 3;
      const wet = (x: number, z: number): boolean => inBox(x, z) && water(x + 0.5, z + 0.5);
      const step = new Map<number, number>([[cell(hx, hz), 0]]);
      const queue: Array<[number, number]> = [[hx, hz]];
      for (let i = 0; i < queue.length; i++) {
        const [x, z] = queue[i]!, n = step.get(cell(x, z))!;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
          const nx = x + dx, nz = z + dz;
          if (step.has(cell(nx, nz)) || !wet(nx, nz)) continue;
          if (dx && dz && (!wet(x + dx, z) || !wet(x, z + dz))) continue; // no cutting a corner of land
          step.set(cell(nx, nz), n + 1);
          queue.push([nx, nz]);
        }
      }
      fields.set(f.id, { key, step });
      return step;
    };
    /** Toward her by water: the heading to the neighbouring cell nearest her by the path; straight if no path is known. */
    const pathTo = (f: Foe, her: Mark): number | null => {
      const step = fieldOf(f, her);
      const fx = Math.floor(f.x), fz = Math.floor(f.z);
      const here = step.get(cell(fx, fz));
      if (here === undefined || here <= 1) return null;
      let best: [number, number] | null = null, bestN = here;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const n = step.get(cell(fx + dx, fz + dz));
        if (n === undefined || n >= bestN) continue;
        if (dx && dz && (step.get(cell(fx + dx, fz)) === undefined || step.get(cell(fx, fz + dz)) === undefined)) continue;
        [best, bestN] = [[fx + dx, fz + dz], n];
      }
      return best ? headingOf(best[0] + 0.5 - f.x, best[1] + 0.5 - f.z) : null;
    };
    /** Toward her, round land (by the water path), or away: the first heading (straight, then ever wider either way) with three columns of open water ahead. */
    const toward = (f: Foe, her: Mark, away: boolean): number => {
      if (!away) {
        const h = pathTo(f, her);
        if (h !== null) return h;
      }
      const straight = away ? headingOf(f.x - her.x, f.z - her.z) : headingOf(her.x - f.x, her.z - f.z);
      for (const off of [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150]) {
        const h = (straight + off + 360) % 360;
        const [dx, dz] = directionOf(h);
        if ([1, 2, 3].every((k) => water(f.x + dx * k, f.z + dz * k) && inHome(f, f.x + dx * k, f.z + dz * k))) return h;
      }
      return straight;
    };
    /** Its side to her: the nearer of her bearing ± 90. */
    const side = (f: Foe, her: Mark): number => {
      const b = headingOf(her.x - f.x, her.z - f.z), h = f.heading ?? 0;
      const a = (b + 90) % 360, c = (b + 270) % 360;
      return Math.abs(turnFrom(h, a)) <= Math.abs(turnFrom(h, c)) ? a : c;
    };
    function steer(f: Foe, a: Aim, her: Mark, beaten: boolean, dt: number): void {
      if (f.moves !== 'hold' && f.moves !== 'hunt') return;
      const d = Math.hypot(her.x - f.x, her.z - f.z);
      const h0 = f.heading ?? 0;
      let want: number, go = false;
      if (beaten) {
        want = toward(f, her, true);
        go = f.moves === 'hunt' && d < DUEL.apart;
      } else if (f.moves === 'hunt') {
        const near = her.helm && (a.closing || bag.grapnels?.foe === f.id) ? DUEL.alongside : f.armed!.reach - DUEL.stand;
        go = d > near + 0.25;
        want = go ? toward(f, her, false) : side(f, her);
      } else want = side(f, her);
      const turn = turnFrom(h0, want);
      const h = (h0 + Math.sign(turn) * Math.min(Math.abs(turn), DUEL.turn * dt) + 360) % 360;
      let x = f.x, z = f.z;
      if (go && (f.speed ?? 0) > 0) {
        const [dx, dz] = directionOf(h);
        const nx = f.x + dx * f.speed! * dt, nz = f.z + dz * f.speed! * dt;
        if (open(f, nx, nz, h)) [x, z] = [nx, nz];
      }
      if (x !== f.x || z !== f.z || h !== h0) moveFoe(ctx, f.id, x, z, h);
    }
    function fire(f: Foe, a: Aim, her: Mark, t: number): void {
      const c = centre(her), r = ringOf(a, f);
      const ang = rand(seed, 'duel', bag.shots, 'a') * Math.PI * 2;
      const d = Math.sqrt(rand(seed, 'duel', bag.shots, 'r')) * r;
      bag.shots++;
      balls.push({ foe: f.id, fromX: f.x, fromZ: f.z, x: c.x + Math.cos(ang) * d, z: c.z + Math.sin(ang) * d, fired: t, lands: t + DUEL.flight, craft: her.key });
      a.fired = t;
      a.loaded = t + f.armed!.reload;
      if (f.boards && her.helm) a.closing = true;
    }
    function craftPace(c: FoeCraft): number {
      return crippled(c) ? DUEL.pace : 1;
    }
    keepHull(ctx, crippled);
    Object.assign(ctx, { craftPace });

    function ring(id: string): DuelRing | null {
      const a = aims.get(id);
      const her = a?.on ? seen.find((o) => o.key === a.on) : undefined;
      const f = her ? foesOf(ctx).find((x) => x.id === id) : undefined;
      if (!her || !a || !f?.armed || a.bore === null) return null;
      return { foe: id, craft: her.key, ...centre(her), r: ringOf(a, f) };
    }
    function mendPrice(c?: FoeCraft): number {
      const k = craftOf(c);
      return crippled(k) ? (k.kind === 'galleon' ? DUEL.mendGalleon : DUEL.mend) : 0;
    }
    function unmended(c?: FoeCraft, lies?: Lying | null): DuelUnmended | null {
      const k = craftOf(c);
      if (hitsOn(k) === 0) return 'whole';
      if (atHelm()) return 'helm';
      return offPier(lies) ?? (ctx.blocksLeft() < mendPrice(k) ? 'blocks' : null);
    }
    function canTake(id: string): boolean {
      const her = atHelm();
      if (!her || crippled(craftOf(her.craft))) return false;
      const p = prizesOf(ctx).find((x) => x.id === id);
      if (!p) return false;
      const [fx, fz] = directionOf(her.heading);
      return Math.min(...[-HALF, 0, HALF].map((k) => Math.hypot(p.x - her.x - fx * k, p.z - her.z - fz * k))) <= DUEL.board;
    }

    return {
      tick(dt) {
        const t = s.played;
        let changed = false;
        const her = atHelm();
        seen = shipsSeen(ctx);
        // Each seen ship's heading over the last second and its way (the helm's from when she was told).
        const keys = new Set(seen.map((o) => o.key));
        for (const k of [...trails.keys()]) if (!keys.has(k)) [trails, wases, ways].forEach((m) => m.delete(k));
        for (const o of seen) {
          const at = o.helm && her ? her.at : t;
          const tr = trails.get(o.key) ?? [];
          tr.push({ t, h: o.heading });
          while (tr.length > 2 && tr[1]!.t <= t - 1) tr.shift();
          trails.set(o.key, tr);
          const was = wases.get(o.key);
          if (was && t > was.t && at > was.t) ways.set(o.key, { vx: (o.x - was.x) / (t - was.t), vz: (o.z - was.z) / (t - was.t) });
          if (!was || at > was.t) wases.set(o.key, { x: o.x, z: o.z, t });
        }
        const herCraft = craftOf(her?.craft);
        const herMark = seen.find((o) => o.helm);
        const beaten = !!herMark && crippled(herCraft);
        const whole = seen.filter((o) => !crippled(o.craft));
        const foes = foesOf(ctx).filter((f) => f.afloat && f.armed);
        const ids = new Set(foes.map((f) => f.id));
        for (const id of [...aims.keys()]) if (!ids.has(id)) aims.delete(id);
        if (bag.grapnels && !ids.has(bag.grapnels.foe)) bag.grapnels = null;
        for (const id of Object.keys(bag.broke)) if (!ids.has(id)) delete bag.broke[id];
        for (const f of foes) {
          let a = aims.get(f.id);
          if (!a) aims.set(f.id, (a = { on: null, held: 0, bore: null, fired: null, loaded: 0, closing: false, off: 0, taken: f.taken }));
          const hitNow = f.taken > a.taken;
          a.taken = f.taken;
          // The nearest of her whole ships it sees, within DUEL.apart and inside its home water.
          let on: SeenShip | null = null, d = Infinity;
          for (const o of whole) {
            const dd = Math.hypot(o.x - f.x, o.z - f.z);
            if (dd <= DUEL.apart && inHome(f, o.x, o.z) && dd < d) [on, d] = [o, dd];
          }
          const engaged = on !== null;
          if (a.on !== (on?.key ?? null)) {
            a.on = on?.key ?? null;
            a.held = 0;
            a.bore = null;
          }
          const dHer = engaged && on!.helm ? d : Infinity;
          // Broken off: its hits are kept DUEL.whole seconds of play, then forgotten.
          if (engaged || f.taken === 0) delete bag.broke[f.id];
          else if (bag.broke[f.id] === undefined) bag.broke[f.id] = t;
          else if (t - bag.broke[f.id]! >= DUEL.whole) {
            delete bag.broke[f.id];
            wholeFoe(ctx, f.id);
            changed = true;
          }
          // Grapnels (only on her at the helm).
          if (bag.grapnels?.foe === f.id) {
            if (hitNow) {
              bag.grapnels = null;
              a.off = t + DUEL.off;
              a.closing = false;
              tell('cut', f.id);
            } else if (dHer > DUEL.board) {
              bag.grapnels = null;
              a.closing = false;
              if (engaged && on!.helm) tell('clear', f.id);
            } else if (t - bag.grapnels.at >= DUEL.grapnels - 1e-6) {
              bag.grapnels = null;
              a.closing = false;
              const gone = stolenFrom(s.gold, false);
              s.gold -= gone;
              tell('boarded', f.id, gone);
              hurt(herCraft, hullOf(herCraft.kind));
            }
            changed = true;
          } else if (f.boards && !bag.grapnels && dHer <= DUEL.board && t >= a.off) {
            bag.grapnels = { foe: f.id, at: t };
            tell('grapnels', f.id);
            changed = true;
          }
          if (on) steer(f, a, on, false, dt);
          else if (beaten && herMark) steer(f, a, herMark, true, dt);
          // Its gun.
          if (!on || d > f.armed!.reach || !bears(f, on)) {
            a.held = 0;
            a.bore = null;
            continue;
          }
          if (a.bore === null) a.bore = t;
          a.held = Math.max(0, Math.min(f.armed!.lay, a.held + (hard(on.key) ? -dt : dt)));
          const since = Math.max(a.fired ?? -Infinity, a.bore);
          if (t + 1e-6 >= a.loaded && (a.held >= f.armed!.lay - 1e-9 || t - since >= f.armed!.wait - 1e-6)) fire(f, a, on, t);
        }
        // The balls come down.
        const flying: DuelBall[] = [];
        for (const b of balls) {
          if (b.lands > t + 1e-9) {
            flying.push(b);
            continue;
          }
          const now = seen.find((o) => o.key === b.craft);
          const hit = !!now && !crippled(now.craft) && Math.hypot(b.x - now.x, b.z - now.z) <= DUEL.hit;
          falls.push({ foe: b.foe, x: b.x, z: b.z, at: b.lands, hit });
          if (hit) hurt(now!.craft, 1);
          changed = true;
        }
        balls = flying;
        // A foe struck its flag.
        const prizes = prizesOf(ctx);
        if (prizesSeen) for (const p of prizes) if (!prizesSeen.has(p.id)) tell('strikes', p.id);
        prizesSeen = new Set(prizes.map((p) => p.id));
        if (falls.length && falls[0]!.at < t - DUEL.kept) falls = falls.filter((f) => f.at >= t - DUEL.kept);
        if (told.length && told[0]!.at < t - DUEL.kept) told = told.filter((x) => x.at >= t - DUEL.kept);
        return changed;
      },
      api: {
        hull(c) {
          const k = craftOf(c);
          return { hits: hitsOn(k), of: hullOf(k.kind), crippled: crippled(k) };
        },
        ring,
        rings: () => [...aims.keys()].sort().map(ring).filter((r): r is DuelRing => r !== null),
        get balls() {
          return balls;
        },
        get falls() {
          return falls;
        },
        get grapnels() {
          const g = bag.grapnels;
          return g ? { ...g, left: Math.max(0, DUEL.grapnels - (s.played - g.at)) } : null;
        },
        get told() {
          return told;
        },
        craftPace,
        mendPrice,
        unmended,
        mendHull(c, lies) {
          const k = craftOf(c);
          if (unmended(k, lies) !== null) return false;
          const price = mendPrice(k);
          if (price > 0) {
            ctx.writeOff({ blocks: price, squares: 0, special: null });
          }
          delete bag.hits[craftKey(k)];
          ctx.emit('changed', null);
          return true;
        },
        prizes: () => prizesOf(ctx).map(({ id, x, z, heading }) => ({ id, x, z, heading })),
        canTake,
        take(id) {
          if (!canTake(id) || !takePrize(ctx, id)) return null;
          // Sea's own way of adding a hull afloat (a raised one: seaApi's `afloat`): an idle ship of her first yard.
          const ship = s.nextShip++;
          s.ships.push({ id: ship, kind: 'cog', state: 'idle', startedAt: 0, yard: ctx.yardList[0]?.key ?? '', route: null });
          prizesSeen?.delete(id);
          tell('taken', id, ship);
          ctx.emit('changed', null);
          return ship;
        },
        wounded(c, n) {
          if (n > 0) hurt(c, Math.floor(n));
        },
      },
    };
  },
});
