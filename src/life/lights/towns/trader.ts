// The trader's boat of chapter 4 (CONTRACTS Stage 3; design 10), as a plain model. Owner: Towns. Pure: no
// stage, no clock: the shell steps it with the rules' word (`visitDue`, `traderHere()`, the town's `route`).
//
//   home     she lies at her town's berth
//   out      she sails her route to the player's shore: for a call, timed so she comes in as the rules say
//            she lands (`visitDue` counting down; a little early or late never shows: she moors when both
//            she is in and the rules have her here); on a friendly town's route, at her cruising pace
//   moored   she lies at the player's pier or landing beach while the rules have her here (the bubble over
//            her, her deals, the crates carried); on a route's run she touches there and goes
//   back     she casts off and sails home
//
// `p` is how far along her route she is, 0 at her berth and 1 at the player's mooring. Nothing jumps: she
// eases out of a berth and into one, and turns about at sea if a call comes while she is going home.

import { berths, HULL, LANE_PAST, onPier, type Lie, type Pier } from '@/empire/lights/sea/berths';
import { layRound } from '@/empire/voyage/keepoff';
import { hullGap, hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';

/**
 * (Sea 06b) Where she lies at the player's pier: her berth from the one rule every hull there keeps
 * (src/empire/lights/sea/berths.ts), alongside, from the pier's end back, never on the pier; `fits` refuses a place
 * (land, the player's own ships lying there). Her route's end at the player's shore is this (Neighbours 04).
 */
export function traderBerth(pier: Pier, fits: (l: Lie<'trader'>) => boolean = () => true): Lie<'trader'> {
  return berths(pier, [{ id: 'trader' as const, kind: 'trader' }], fits)[0]!;
}

/** Water she keeps between her hull and another lying at the pier when she takes her berth (columns, edge to edge). */
export const BERTH_ROOM = 0.8;

/**
 * (Neighbours 04) Her berth at the player's pier where nothing refuses it: her hull clear of anything solid (land, the
 * pier, a quay), in the player's light, and BERTH_ROOM off every hull lying there (`others`: the first boat at her own
 * berth, the player's ships). Null: no berth alongside fits (she would lie at anchor: the old mooring stands).
 */
export function traderLie(pier: Pier, solid: Solid | null, others: readonly HullBox[], lit: (x: number, z: number) => boolean = () => true): Lie<'trader'> | null {
  const [long, beam] = hullOf('cog');
  const lie = traderBerth(pier, (l) => {
    const box: HullBox = { x: l.x, z: l.z, heading: ((((l.yaw * 180) / Math.PI + 180) % 360) + 360) % 360, long, beam };
    if (solid && depthIn(solid, box) > SOLID_TOL) return false;
    if (!lit(l.x, l.z)) return false;
    return others.every((o) => hullGap(box, o) >= BERTH_ROOM);
  });
  return lie.at === 'berth' ? lie : null;
}

/** How far past the pier's end she comes onto her own line before running in to her berth (columns past the lane's end). */
export const RUN_IN = 3;

/** Where she turns onto her berth's line, out past the pier's end, and the berth itself: her way's last two points. */
export function berthApproach(pier: Pier, lie: Lie<'trader'>): RoutePoint[] {
  const out = onPier(pier, pier.n + LANE_PAST + HULL.trader.length / 2 + RUN_IN, lie.across);
  return [out, { x: lie.x, z: lie.z }];
}

/**
 * Her way from her town to her berth: `way` (over open water, already smooth) to the point off the pier's end on her
 * line, then straight in along it, her bow to the shore, to lie alongside. Never smoothed again (the run in stays
 * straight). The way's own last points nearer the pier than the turn are dropped (no hairpin back out to it).
 */
export function berthRoute(way: SeaRoute, pier: Pier, lie: Lie<'trader'>): SeaRoute {
  const [turn, at] = berthApproach(pier, lie) as [RoutePoint, RoutePoint];
  const pts = [...way.points];
  // Along the pier from its land end: the way's points past the turn's u are kept, nearer ones dropped.
  const uOf = (p: RoutePoint): number => (p.x - pier.x) * pier.dx + (p.z - pier.z) * pier.dz;
  const acrossOf = (p: RoutePoint): number => (p.x - pier.x) * -pier.dz + (p.z - pier.z) * pier.dx;
  const turnU = uOf(turn);
  while (pts.length > 1 && uOf(pts[pts.length - 1]!) < turnU && Math.abs(acrossOf(pts[pts.length - 1]!)) < pier.n + 12) pts.pop();
  return new SeaRoute([...pts, turn, at], false);
}

/** (Neighbours 04) How far off her way her town's fishing boats work (columns either side), and how far apart. */
export const FISH_OFF = 4;
export const FISH_APART = 6;

/**
 * (Neighbours 04) Where a friendly town's two fishing boats work off the player's shore: beside her way in, from a
 * few columns out from her berth to about thirty, each FISH_OFF to one side, in open water (clear of anything
 * solid, of the hulls lying there and of her own hull at her way's end) and FISH_APART from each other. Fewer
 * than two where the water is narrow.
 */
export function fishSpots(route: SeaRoute, solid: Solid | null, others: readonly HullBox[] = []): { x: number; z: number; heading: number }[] {
  const out: { x: number; z: number; heading: number }[] = [];
  const L = route.length;
  const end = route.at(L);
  const [long, beam] = hullOf('cog');
  const hulls = [...others, { x: end.x, z: end.z, heading: (end.yaw * 180) / Math.PI, long, beam }];
  for (let back = 10; back <= 32 && out.length < 2; back += 2) {
    const p = route.at(Math.max(0, L - back));
    for (const side of [1, -1]) {
      const x = p.x + Math.cos(p.yaw) * FISH_OFF * side, z = p.z - Math.sin(p.yaw) * FISH_OFF * side;
      const heading = (((((p.yaw * 180) / Math.PI) + 90 * side) % 360) + 360) % 360;
      const box: HullBox = { x, z, heading, long: 2, beam: 1 };
      if (solid && depthIn(solid, box) > SOLID_TOL) continue;
      if (hulls.some((o) => hullGap(box, o) < 1.5)) continue;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < FISH_APART)) continue;
      out.push({ x, z, heading });
      break;
    }
  }
  return out;
}

/** Her cruising pace, columns a second (the skiff's top is 1.5: a cog under all her canvas a little more). */
export const CRUISE = 1.8;
/** Her pace is held between these when she is timed to a call (columns a second). */
export const PACE_MIN = 0.7;
export const PACE_MAX = 4;
/** Seconds she takes to get under way, or to come to rest. */
export const EASE = 2.5;
/** On a friendly town's route: seconds she lies at home between runs, and at the player's shore. */
export const PLY_HOME = 20;
export const PLY_TOUCH = 8;
/** A call due within this many seconds keeps her at the player's shore after a route's run. */
const STAY_FOR = 45;

export type TraderState = 'home' | 'out' | 'moored' | 'back';

/** What the rules say each step. */
export interface TraderWord {
  /** Seconds of play until her call lands, or null (no call coming, or she is here). */
  due: number | null;
  /** The rules have her at the player's shore now. */
  here: boolean;
  /** Her town is friendly: she plies the route between calls. */
  route: boolean;
  /** (Sea 19c) Her way is built across from shore to shore (no way round anywhere on the sea): she does not cast off
   *  from either end, and outward bound she comes about and goes home. */
  walled?: boolean;
}

export interface TraderStep {
  /** She has come in to the player's shore this step (moored). */
  moored: boolean;
  /** She has cast off from the player's shore this step. */
  castOff: boolean;
  /** She is home at her berth again this step. */
  home: boolean;
}

export class TraderBoat {
  state: TraderState = 'home';
  /** 0 at her berth … 1 at the player's mooring. */
  p = 0;
  /** Columns a second now (signed: + outward). */
  speed = 0;
  /** Seconds lying where she is (home or moored). */
  lie = 0;
  /** This run is a friendly route's, not a call. */
  plying = false;
  private first = true;

  constructor(public length: number) {}

  /** Her route was made again (the player's pier moved): she keeps her share of the way. */
  setLength(length: number): void {
    this.length = Math.max(1, length);
  }

  /** Columns along the route from her berth. */
  get along(): number {
    return this.p * this.length;
  }

  step(dt: number, w: TraderWord): TraderStep {
    const out: TraderStep = { moored: false, castOff: false, home: false };
    const L = Math.max(1, this.length);
    // Opened with her already here (a saved game): she lies at the player's shore from the first frame.
    if (this.first) {
      this.first = false;
      if (w.here) {
        this.state = 'moored';
        this.p = 1;
        this.plying = false;
        return out;
      }
    }
    const goingTime = (1 - this.p) * L / CRUISE;
    switch (this.state) {
      case 'home': {
        this.lie += dt;
        this.speed = 0;
        const call = w.here || (w.due !== null && w.due <= goingTime * 1.05 + EASE);
        const ply = w.route && this.lie >= PLY_HOME && (w.due === null || w.due > goingTime + STAY_FOR);
        if ((call || ply) && !w.walled) {
          this.state = 'out';
          this.plying = !call;
          this.lie = 0;
        }
        break;
      }
      case 'out': {
        if (w.walled) {
          this.state = 'back';
          break;
        }
        // For a call, timed to land as the rules say (and never hanging back once they have her here).
        let want = CRUISE;
        if (w.here) want = Math.max(CRUISE, PACE_MAX * 0.6);
        else if (w.due !== null) {
          this.plying = false;
          want = Math.min(PACE_MAX, Math.max(PACE_MIN, ((1 - this.p) * L) / Math.max(0.25, w.due)));
        }
        this.move(dt, want, L, 1);
        if (this.p >= 1) {
          this.p = 1;
          this.speed = 0;
          // In: moored once the rules have her here too (on a route's run, she touches at once).
          if (w.here || this.plying || w.due === null) {
            this.state = 'moored';
            this.lie = 0;
            out.moored = true;
          }
        }
        break;
      }
      case 'moored': {
        this.lie += dt;
        this.speed = 0;
        if (w.here) {
          this.plying = false;
          break;
        }
        // Gone home by the rules' word (`traderLeft`), or a route's run done (unless a call is near).
        const callNear = w.due !== null && w.due <= STAY_FOR;
        if (w.walled) break;
        if ((!this.plying && !callNear) || (this.plying && this.lie >= PLY_TOUCH && !callNear)) {
          this.state = 'back';
          this.lie = 0;
          out.castOff = true;
        }
        break;
      }
      case 'back': {
        // A call coming while she goes home: she comes about and goes out again for it.
        if (!w.walled && (w.here || (w.due !== null && w.due <= ((1 - this.p) * L) / CRUISE * 1.05))) {
          this.state = 'out';
          this.plying = false;
          break;
        }
        this.move(dt, CRUISE, L, -1);
        if (this.p <= 0) {
          this.p = 0;
          this.speed = 0;
          this.state = 'home';
          this.lie = 0;
          out.home = true;
        }
        break;
      }
    }
    return out;
  }

  /** Moves toward `dir`'s end at `want` columns a second, easing up from rest and down into the berth. */
  private move(dt: number, want: number, L: number, dir: 1 | -1): void {
    const left = dir > 0 ? (1 - this.p) * L : this.p * L;
    // Easing in: never faster than she could stop in the room left (but never so slow she does not arrive).
    const stopping = Math.max(0.35, Math.sqrt(2 * (want / EASE) * Math.max(0, left)));
    const target = Math.min(want, stopping);
    const now = Math.abs(this.speed);
    const k = want / EASE;
    const next = now < target ? Math.min(target, now + k * dt) : target;
    this.speed = dir * next;
    this.p += (dir * next * dt) / L;
    this.p = Math.max(0, Math.min(1, this.p));
  }
}

// ──────────────────────────────────────────────────────────────── her route ──

export interface RoutePoint {
  x: number;
  z: number;
}

const laid = new WeakMap<SeaRoute, { solid: Solid; long: number; beam: number; out: SeaRoute }>();

/** A way over the water as a smooth line: where she is at any distance along it, and which way she heads. */
export class SeaRoute {
  readonly points: RoutePoint[];
  readonly lens: number[];
  readonly length: number;

  /** From the columns of a path (column indices of a `size` map), smoothed. */
  static fromColumns(cols: readonly number[], size: number): SeaRoute {
    const pts = cols.map((c) => ({ x: (c % size) + 0.5, z: Math.floor(c / size) + 0.5 }));
    return new SeaRoute(pts);
  }

  /**
   * (Sea 19b) This way laid again round what is solid for a hull `long` × `beam` (keepoff.ts `layRound`): itself when
   * her hull fits all along it. The same way back while the way and the solid are the same. (Sea 19c) `walled`: no
   * way round anywhere on the sea, something is built across it from shore to shore (she stays at her berth).
   */
  static round(way: SeaRoute, solid: Solid | null, long: number, beam: number): SeaRoute {
    if (!solid) return way;
    const had = laid.get(way);
    if (had && had.solid === solid && had.long === long && had.beam === beam) return had.out;
    const by = layRound(way, solid, long, beam);
    const out = by && by.points.length >= 2 ? new SeaRoute(by.points, false, by.walled) : way;
    laid.set(way, { solid, long, beam, out });
    return out;
  }

  /** (Sea 19c) Laid round what is solid and found built across from shore to shore: no way by open water. */
  readonly walled: boolean;

  /** `smooth` false: the points as given (a way already laid round what is solid). */
  constructor(raw: readonly RoutePoint[], smooth = true, walled = false) {
    this.walled = walled;
    // Every third point kept (and both ends), then twice cut at the corners (Chaikin) so she sails curves.
    let pts: RoutePoint[] = smooth ? raw.filter((_, i) => i % 3 === 0 || i === raw.length - 1).map((p) => ({ ...p })) : raw.map((p) => ({ ...p }));
    for (let pass = 0; smooth && pass < 2 && pts.length > 2; pass++) {
      const next: RoutePoint[] = [pts[0]!];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i]!, b = pts[i + 1]!;
        if (i > 0) next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
        if (i < pts.length - 2) next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
      }
      next.push(pts[pts.length - 1]!);
      pts = next;
    }
    if (pts.length === 1) pts.push({ ...pts[0]! });
    this.points = pts;
    this.lens = [0];
    for (let i = 1; i < pts.length; i++) this.lens.push(this.lens[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
    this.length = this.lens[this.lens.length - 1]!;
  }

  /** Where she is `s` columns along, and her heading there (radians, the yaw of a thing whose bow is +Z). */
  at(s: number): { x: number; z: number; yaw: number } {
    const pts = this.points, lens = this.lens;
    const d = Math.max(0, Math.min(this.length, s));
    let i = 1;
    while (i < lens.length - 1 && lens[i]! < d) i++;
    const a = pts[i - 1]!, b = pts[i]!;
    const seg = Math.max(1e-6, lens[i]! - lens[i - 1]!);
    const t = (d - lens[i - 1]!) / seg;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
}
