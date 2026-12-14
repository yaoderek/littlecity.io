// The fight at sea as a model (design 11.4; CONTRACTS Stage 5a). Owner: Battle. Pure: time comes in through
// `step(dt, …)`, chance from the seed. Drawn by ./battle.system.ts, played from ./expedition.ts, steered at the
// flagship's helm by src/empire/jobs/flagship.ts.
//
//   the fleet   the player's ships: the flagship (steered by the player, or sailing by herself along a course)
//               and those with her, keeping station astern of her in a loose line until there is someone to fight
//   their ships longships that row out of their harbour and close: alongside they throw torches, then grapple and
//               board. A squad aboard beats the boarders off (she draws away to come again); else she is taken.
//               Half of them come out first; the rest a minute on, or when the first are beaten
//   the guns    a click on the water fires the broadside that bears on it (port or starboard by where the point
//               lies; a cog's one gun swivels to either side); a short reload; the ball falls where it was laid
//               (the player's) or near it (the crews'), after a flight that grows with the reach, so a moving
//               ship must be led. A ball within a hull is a hit: three sink a longship; a hit may set her afire
//   the end     a ship sinks (she settles, her crew swim for the nearest friend), is taken, or strikes her colours
//               (hurt and alone: a white flag; E alongside takes her as a prize). The fight is over when one side
//               has no ship fighting
//
// Headings are degrees, as the boat's (src/empire/voyage/sailing.ts: `directionOf`). Every ship moves by the
// boat's own rule (`stepBoat`): she cannot pass through land, and the player's flagship handles as the boat does.

import { SEA_Y } from '@/core/grid';
import { clearAhead, directionOf, headingOf, HELM, hullOf, stepBoat, turnFrom, type Boat, type SeaWind, type Solid } from '@/empire/voyage/sailing';
import { CLOSE, FIRE, GUN, HULL_HITS, PRIZE, RELOAD, SEA, SEA_LONGEST, STATION } from './tuning';

export type Side = 'ours' | 'theirs';
export type HullKind = 'cog' | 'galleon' | 'longship';
export type Board = 'port' | 'starboard';
export type HullState = 'fighting' | 'struck' | 'prize' | 'taken' | 'sinking' | 'sunk' | 'fled';

export interface Hull {
  /** The rules' ship id for the player's; −1, −2… for theirs. */
  id: number;
  side: Side;
  kind: HullKind;
  boat: Boat;
  steer: number;
  hits: number;
  /** Seconds of fire left aboard (0: none), and seconds since it last did harm. */
  afire: number;
  burnt: number;
  state: HullState;
  /** 0 afloat to 1 gone under (sinking). */
  sink: number;
  /** Squads aboard (the player's). */
  squads: number;
  /** Seconds to load again, each side (a cog's one gun: both the same). */
  reload: Record<Board, number>;
  /** Seconds since she last fired, each side (the smoke, the crew's run-out). */
  fired: Record<Board, number>;
  /** Grappled to another (its id) and seconds of boarding. */
  grapple: { with: number; t: number } | null;
  /** Seconds alongside an enemy (their torches, the grapple). */
  near: number;
  /** The player has her helm (her steer and throttle come from the job). */
  helm: boolean;
  /** Her place in the line astern of the flagship (0: the flagship). */
  slot: number;
  /** The one she is fighting now (an id), if any. */
  target: number | null;
  /**
   * A ship moved and drawn by someone else (an assault's longship: the Defence owner's raid): the fight only
   * shoots at her; a hit is passed on (`hit`), and her place is set from outside each frame.
   */
  puppet?: { hit(): void };
  /** Her way round the land to whatever she makes for (when the straight line is blocked), and its age. */
  way?: { pts: { x: number; z: number }[]; tx: number; tz: number; age: number };
  /** Seconds she (theirs) has been out of touch with every ship of ours: long enough, she gives up and rows home. */
  apart?: number;
}

export interface Ball {
  from: number;
  side: Side;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  z1: number;
  t: number;
  dur: number;
  rise: number;
  /** Seconds before it leaves the gun (a galleon's guns go off one after the other). */
  wait: number;
  byPlayer: boolean;
}

export type FightEvent =
  | { type: 'fire'; hull: number; board: Board; x: number; y: number; z: number; dx: number; dz: number; guns: number; byPlayer: boolean }
  | { type: 'splash'; x: number; z: number; byPlayer: boolean }
  | { type: 'thud'; x: number; z: number; byPlayer: boolean }
  | { type: 'hit'; hull: number; x: number; z: number; byPlayer: boolean; sunk: boolean }
  | { type: 'afire'; hull: number }
  | { type: 'torches'; from: number; to: number }
  | { type: 'grapple'; a: number; b: number }
  | { type: 'repelled'; hull: number; by: number }
  | { type: 'taken'; hull: number; by: number }
  | { type: 'struck'; hull: number }
  | { type: 'prize'; hull: number }
  | { type: 'sinking'; hull: number; x: number; z: number; crew: number }
  | { type: 'wave'; n: number }
  | { type: 'fled'; hull: number }
  | { type: 'over'; won: boolean };

/** What firing at a point did, or why it did not. */
export type FireResult = 'fired' | 'loading' | 'bears-not' | 'too-far' | 'too-near' | 'no-guns';

/** The sea-fight's result as the rules take it (`battleOver`). */
export interface SeaResult {
  won: boolean;
  theirsLost: number;
  oursLost: number[];
  prizes: number;
}

// ── the sums: pure, tested ────────────────────────────────────────────────────────────────────────────

/** Her starboard hand at a heading (a unit vector on the water). */
export function starboardOf(heading: number): [number, number] {
  const r = (heading * Math.PI) / 180;
  return [Math.cos(r), -Math.sin(r)];
}

/** Which side of her a point lies on. */
export function boardOf(h: { x: number; z: number; heading: number }, x: number, z: number): Board {
  const [sx, sz] = starboardOf(h.heading);
  return (x - h.x) * sx + (z - h.z) * sz >= 0 ? 'starboard' : 'port';
}

/** Degrees between the line to a point and her beam (0: square abeam; 90: dead ahead or astern). */
export function offBeam(h: { x: number; z: number; heading: number }, x: number, z: number): number {
  const [fx, fz] = directionOf(h.heading);
  const dx = x - h.x, dz = z - h.z;
  const d = Math.hypot(dx, dz) || 1;
  return (Math.asin(Math.min(1, Math.abs((dx * fx + dz * fz) / d))) * 180) / Math.PI;
}

/** Her guns, a side: a cog's one swivel gun serves both sides; a galleon six a side. Longships carry none. */
export function gunsOf(kind: HullKind): number {
  return kind === 'galleon' ? 6 : kind === 'cog' ? 1 : 0;
}

/**
 * The guns that bear on a point: the side it lies on, if it is within the guns' arc of the beam and their reach.
 * Why not, otherwise.
 */
export function bearing(h: { x: number; z: number; heading: number; kind: HullKind }, x: number, z: number): { board: Board } | { why: 'bears-not' | 'too-far' | 'too-near' | 'no-guns' } {
  if (gunsOf(h.kind) === 0) return { why: 'no-guns' };
  const d = Math.hypot(x - h.x, z - h.z);
  if (d > GUN.far) return { why: 'too-far' };
  if (d < GUN.near) return { why: 'too-near' };
  if (offBeam(h, x, z) > (h.kind === 'cog' ? GUN.swivel : GUN.arc)) return { why: 'bears-not' };
  return { board: boardOf(h, x, z) };
}

/** Seconds a ball is in the air over `d` columns. */
export function flightOf(d: number): number {
  return GUN.flight + d / GUN.speed;
}

/** Seconds to load again: the player's guns, or the crews' own. */
export function reloadOf(kind: HullKind, byPlayer: boolean): number {
  if (kind === 'galleon') return byPlayer ? RELOAD.galleon : RELOAD.crewGalleon;
  return byPlayer ? RELOAD.cog : RELOAD.crewCog;
}

/** Where to lay a gun to meet a ship going (vx, vz): where she will be when the ball comes down. */
export function leadPoint(from: { x: number; z: number }, ship: { x: number; z: number; vx: number; vz: number }, share = 1): { x: number; z: number; t: number } {
  let x = ship.x, z = ship.z, t = 0;
  for (let i = 0; i < 5; i++) {
    t = flightOf(Math.hypot(x - from.x, z - from.z));
    x = ship.x + ship.vx * t * share;
    z = ship.z + ship.vz * t * share;
  }
  return { x, z, t };
}

/** (Sea 19b) Her length and beam as she sails (Sea's `hullOf`; a longship as long and wide as she is hit). */
export function hullOfKind(kind: HullKind): readonly [length: number, beam: number] {
  if (kind === 'longship') return [hullSize(kind).half * 2, hullSize(kind).beam * 2];
  return hullOf(kind);
}

/** Half her length and beam (columns), for hits. */
export function hullSize(kind: HullKind): { half: number; beam: number } {
  return kind === 'galleon' ? { half: 2.5, beam: 0.85 } : kind === 'cog' ? { half: 1.75, beam: 0.75 } : { half: 1.9, beam: 0.6 };
}

/** A point within her hull (a little to spare: a ball that strikes her side). */
export function within(h: { x: number; z: number; heading: number; kind: HullKind }, x: number, z: number, spare = 0.3): boolean {
  const [fx, fz] = directionOf(h.heading);
  const dx = x - h.x, dz = z - h.z;
  const along = dx * fx + dz * fz, across = dx * -fz + dz * fx;
  const s = hullSize(h.kind);
  return (along / (s.half + spare)) ** 2 + (across / (s.beam + spare)) ** 2 <= 1;
}

/** A heading near `want` with open water ahead for `look` columns (turned off it as little as will do). */
export function clearHeading(solid: Solid, b: { x: number; z: number }, want: number, look = 7): number {
  let best = want, bestClear = -1;
  for (const off of [0, 20, -20, 40, -40, 65, -65, 90, -90, 120, -120, 150, -150, 180]) {
    const h = want + off;
    const c = clearAhead(solid, b.x, b.z, h, look);
    if (c >= look - 1e-6) return h;
    if (c > bestClear + 0.5) [bestClear, best] = [c, h];
  }
  return best;
}

/**
 * Where one of the player's ships steers to fight `target`: her beam to it (whichever beam is nearer her
 * heading), closing when she is beyond `outer`, opening when she is within `inner`. Readable: she sails round
 * her enemy at gun range, guns out.
 */
export function engageHeading(me: { x: number; z: number; heading: number }, target: { x: number; z: number }, inner: number = STATION.inner, outer: number = STATION.outer): number {
  const b = headingOf(target.x - me.x, target.z - me.z);
  const d = Math.hypot(target.x - me.x, target.z - me.z);
  const a1 = b + 90, a2 = b - 90;
  const one = Math.abs(turnFrom(me.heading, a1)) <= Math.abs(turnFrom(me.heading, a2));
  const adjust = d > outer ? Math.min(60, (d - outer) * 8) : d < inner ? -Math.min(70, (inner - d) * 14) : 0;
  return one ? a1 - adjust : a2 + adjust;
}

/** Where a longship rows to close with `target`: at where she will be, then at her side. */
export function closeHeading(me: { x: number; z: number }, target: { x: number; z: number; heading: number; vx: number; vz: number }, pace: number): number {
  const d = Math.hypot(target.x - me.x, target.z - me.z);
  const t = Math.min(5, d / Math.max(0.5, pace));
  let x = target.x + target.vx * t, z = target.z + target.vz * t;
  if (d < 7) {
    // Her nearer side, a little ahead of her beam.
    const [sx, sz] = starboardOf(target.heading);
    const k = (me.x - target.x) * sx + (me.z - target.z) * sz >= 0 ? 1 : -1;
    x += sx * k * 1.6;
    z += sz * k * 1.6;
  }
  return headingOf(x - me.x, z - me.z);
}

/** Where a ship of the line keeps station: on the flagship's track, `slot × spacing` columns astern of her. */
export function stationOf(trail: readonly { x: number; z: number }[], slot: number, spacing: number = STATION.spacing): { x: number; z: number } | null {
  if (!trail.length) return null;
  let want = slot * spacing;
  for (let i = trail.length - 1; i > 0; i--) {
    const a = trail[i]!, b = trail[i - 1]!;
    const l = Math.hypot(a.x - b.x, a.z - b.z);
    if (want <= l) return { x: a.x + ((b.x - a.x) * want) / (l || 1), z: a.z + ((b.z - a.z) * want) / (l || 1) };
    want -= l;
  }
  return trail[0]!;
}

// ── the fight ─────────────────────────────────────────────────────────────────────────────────────────

export interface FightSetup {
  solid: Solid;
  seed: number;
  /** A way over open water round the land (points), for a ship whose straight line is blocked; optional. */
  route?(from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] | null;
  /** The player's ships (the flagship first): kind, rules id, where, squads aboard. */
  ours: readonly { id: number; kind: 'cog' | 'galleon'; x: number; z: number; heading: number; squads: number }[];
}

/** The player's ships at sea with the flagship, and theirs once they come out. */
export class SeaFight {
  readonly hulls: Hull[] = [];
  readonly balls: Ball[] = [];
  /** What happened since the drawing last took them (./battle.system.ts drains it). */
  events: FightEvent[] = [];
  /** Seconds since their ships came out (−1: not yet). */
  time = -1;
  /** The result, once (null until it is over). */
  result: SeaResult | null = null;
  /** The flagship's course when nobody has her helm (or the player has left it alone): points to sail through. */
  course: { x: number; z: number }[] = [];
  /** The flagship's track (the line astern follows it). */
  trail: { x: number; z: number }[] = [];
  /** Where their ships flee to when beaten off (their harbour). */
  home: { x: number; z: number } | null = null;
  /** Lie still where they are (the landing: the fleet anchored off the beach). */
  anchored = false;
  private rng: () => number;
  private nextTheirs = -1;

  constructor(private setup: FightSetup) {
    let a = setup.seed >>> 0 || 1;
    this.rng = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    setup.ours.forEach((o, i) => this.hulls.push(this.hull(o.id, 'ours', o.kind, o.x, o.z, o.heading, o.squads, i)));
    const f = this.flagship;
    if (f) this.trail.push({ x: f.boat.x, z: f.boat.z });
  }

  private hull(id: number, side: Side, kind: HullKind, x: number, z: number, heading: number, squads: number, slot: number): Hull {
    return {
      id, side, kind, boat: { x, z, heading, speed: 0, throttle: 0 }, steer: 0, hits: 0, afire: 0, burnt: 0, state: 'fighting', sink: 0, squads,
      reload: { port: 0, starboard: 0 }, fired: { port: 99, starboard: 99 }, grapple: null, near: 0, helm: false, slot, target: null,
    };
  }

  get flagship(): Hull | null {
    return this.hulls.find((h) => h.side === 'ours' && h.slot === 0 && h.state === 'fighting') ?? this.hulls.find((h) => h.side === 'ours' && h.state === 'fighting') ?? null;
  }
  get(id: number): Hull | null {
    return this.hulls.find((h) => h.id === id) ?? null;
  }
  fighting(side: Side): Hull[] {
    return this.hulls.filter((h) => h.side === side && h.state === 'fighting');
  }
  /** Their ships are out. */
  get begun(): boolean {
    return this.time >= 0;
  }

  /** Their ships still in harbour, and where they come out (the second wave). */
  private reserve: { n: number; at: { x: number; z: number } } | null = null;

  /**
   * Their ships come out of their harbour, in a loose line abreast: half of them (rounded up) at once, the rest
   * when the first wave has lost a ship or after SEA.wave seconds.
   */
  sortie(n: number, at: { x: number; z: number }, toward: { x: number; z: number }): void {
    const first = Math.ceil(n / 2);
    this.reserve = n > first ? { n: n - first, at } : null;
    this.launch(first, at, toward);
    this.time = 0;
  }

  private launch(n: number, at: { x: number; z: number }, toward: { x: number; z: number }): void {
    const h = headingOf(toward.x - at.x, toward.z - at.z);
    const [sx, sz] = starboardOf(h);
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      let x = at.x + sx * k * 4.5, z = at.z + sz * k * 4.5;
      // Out of the land if the line runs into it: drawn in toward the mouth.
      for (let s = 0; s < 6 && this.setup.solid(x, z); s++) {
        x += (at.x - x) * 0.4;
        z += (at.z - z) * 0.4;
      }
      this.hulls.push(this.hull(this.nextTheirs--, 'theirs', 'longship', x, z, h, 0, i));
    }
  }

  /** A ship of theirs moved and drawn by someone else (see `Hull.puppet`): returns her hull, to be placed each frame. */
  addPuppet(id: number, x: number, z: number, heading: number, puppet: { hit(): void }): Hull {
    const h = this.hull(id, 'theirs', 'longship', x, z, heading, 0, 0);
    h.puppet = puppet;
    this.hulls.push(h);
    if (this.time < 0) this.time = 0;
    return h;
  }

  /** Their ships yet to come out. */
  get waiting(): number {
    return this.reserve?.n ?? 0;
  }

  /**
   * The player fires the flagship's guns that bear on a point on the water (`byPlayer`), or a crew fires
   * theirs. The ball (or a galleon's six, one after the other) falls at the point, within the scatter.
   */
  fire(id: number, x: number, z: number, byPlayer = false): FireResult {
    const h = this.get(id);
    if (!h || h.state !== 'fighting') return 'no-guns';
    const b = bearing({ ...h.boat, kind: h.kind }, x, z);
    if ('why' in b) return b.why;
    const board = h.kind === 'cog' ? 'port' : b.board;
    if (h.reload[board] > 0) return 'loading';
    const n = gunsOf(h.kind);
    const t = reloadOf(h.kind, byPlayer);
    if (h.kind === 'cog') h.reload.port = h.reload.starboard = t;
    else h.reload[b.board] = t;
    h.fired[b.board] = 0;
    const [sx, sz] = starboardOf(h.boat.heading);
    const [fx, fz] = directionOf(h.boat.heading);
    const k = b.board === 'starboard' ? 1 : -1;
    const half = hullSize(h.kind).half;
    const sc = byPlayer ? GUN.scatter : GUN.crewScatter;
    for (let i = 0; i < n; i++) {
      const along = n > 1 ? (i / (n - 1) - 0.5) * half * 1.3 : 0;
      const mx = h.boat.x + sx * k * 0.6 + fx * along, mz = h.boat.z + sz * k * 0.6 + fz * along;
      const a = this.rng() * Math.PI * 2, r = sc * Math.sqrt(this.rng());
      // A broadside falls as a line beside the point, as her guns stand along her side.
      const tx = x + fx * along * 0.8 + Math.cos(a) * r, tz = z + fz * along * 0.8 + Math.sin(a) * r;
      const d = Math.hypot(tx - mx, tz - mz);
      this.balls.push({ from: id, side: h.side, x0: mx, y0: SEA_Y + 0.55, z0: mz, x1: tx, z1: tz, t: 0, dur: flightOf(d), rise: GUN.rise + d * GUN.riseBy, wait: n > 1 ? i * 0.09 + this.rng() * 0.05 : 0, byPlayer });
    }
    this.events.push({ type: 'fire', hull: id, board: b.board, x: h.boat.x + sx * k * 0.6, y: SEA_Y + 0.55, z: h.boat.z + sz * k * 0.6, dx: sx * k, dz: sz * k, guns: n, byPlayer });
    return 'fired';
  }

  /** A struck ship within reach of the flagship, to take as a prize (E). */
  prizeInReach(): Hull | null {
    const f = this.flagship;
    if (!f) return null;
    let best: Hull | null = null, bd: number = PRIZE.reach;
    for (const h of this.hulls) {
      if (h.side !== 'theirs' || h.state !== 'struck') continue;
      const d = Math.hypot(h.boat.x - f.boat.x, h.boat.z - f.boat.z);
      if (d <= bd) [bd, best] = [d, h];
    }
    return best;
  }
  /** Takes a struck ship as a prize. */
  takePrize(id: number): boolean {
    const h = this.get(id);
    if (!h || h.state !== 'struck') return false;
    h.state = 'prize';
    this.events.push({ type: 'prize', hull: id });
    return true;
  }

  /**
   * Once a frame. `helm`: the flagship's steer and throttle while the player has her (null: she sails by
   * herself), `wind` where they are.
   */
  step(dt: number, wind: SeaWind, helm: { steer: number; throttle: number } | null): void {
    if (this.time >= 0) this.time += dt;
    const r = this.reserve;
    if (r && (this.time >= SEA.wave || this.fighting('theirs').length === 0)) {
      this.reserve = null;
      const f = this.flagship;
      this.launch(r.n, r.at, f ? { x: f.boat.x, z: f.boat.z } : r.at);
      this.events.push({ type: 'wave', n: r.n });
    }
    const flag = this.flagship;
    for (const h of this.hulls) h.helm = h === flag && helm !== null;
    for (const h of this.hulls) this.think(h, helm, dt);
    for (const h of this.hulls) this.move(h, wind, dt);
    this.close(dt);
    this.stepBalls(dt);
    this.burn(dt);
    // The flagship's track, a point a column.
    const f = this.flagship;
    if (f) {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(f.boat.x - last.x, f.boat.z - last.z) >= 1) this.trail.push({ x: f.boat.x, z: f.boat.z });
      if (this.trail.length > 120) this.trail.splice(0, this.trail.length - 120);
    }
    this.judge();
  }

  /** Each ship's steer and throttle: the player's, the course, station, or the fight. */
  private think(h: Hull, helm: { steer: number; throttle: number } | null, dt: number): void {
    const b = h.boat;
    if (h.puppet) return;
    if (h.state === 'fled' && this.home) {
      // Home to their harbour, and she lies there.
      b.throttle = Math.hypot(this.home.x - b.x, this.home.z - b.z) > 4 ? SEA.rowing : 0;
      h.steer = steerFor(b, this.around(h, this.home.x, this.home.z, headingOf(this.home.x - b.x, this.home.z - b.z), dt));
      return;
    }
    if (h.state !== 'fighting' || h.grapple) {
      b.throttle = 0;
      h.steer = 0;
      return;
    }
    if (h.helm && helm) {
      h.steer = helm.steer;
      b.throttle = helm.throttle;
      return;
    }
    const solid = this.setup.solid;
    if (this.anchored) {
      b.throttle = 0;
      h.steer = 0;
      return;
    }
    if (h.side === 'theirs') {
      const target = this.nearest(h, 'ours');
      h.target = target?.id ?? null;
      if (!target) {
        // Nobody left to fight: home to their harbour.
        const home = this.home;
        b.throttle = home && Math.hypot(home.x - b.x, home.z - b.z) > 4 ? SEA.rowing : 0;
        h.steer = home ? steerFor(b, clearHeading(solid, b, headingOf(home.x - b.x, home.z - b.z))) : 0;
        return;
      }
      const [vx, vz] = velocity(target.boat);
      if (h.near < 0) {
        // Beaten off: she draws away a while before she comes on again.
        h.near = Math.min(0, h.near + dt);
        h.steer = steerFor(b, clearHeading(solid, b, headingOf(b.x - target.boat.x, b.z - target.boat.z)));
        b.throttle = SEA.rowing;
        return;
      }
      const want = closeHeading(b, { ...target.boat, vx, vz }, HELM.top * SEA.rowing);
      const d = Math.hypot(target.boat.x - b.x, target.boat.z - b.z);
      // Under the guns they weave a little, so a ball must be laid with care; close in, straight for her side.
      const weave = d > 5 && d < GUN.far ? SEA.weave * Math.sin(this.time * 0.9 + h.id * 1.7) : 0;
      h.steer = steerFor(b, d < 5 ? want : this.around(h, target.boat.x, target.boat.z, want + weave, dt));
      b.throttle = SEA.rowing * (d < 3 ? 0.6 : 1);
      // Out of touch long enough (none of ours within reach of a gun for a while), she gives up and rows home.
      h.apart = d > GUN.far + 14 ? (h.apart ?? 0) + dt : 0;
      if (h.apart > SEA.giveUp) {
        h.state = 'fled';
        this.events.push({ type: 'fled', hull: h.id });
      }
      return;
    }
    // The player's ships: fight the nearest within reach; else keep station (the flagship: her course).
    const flag = this.flagship;
    const foe = this.nearest(h, 'theirs');
    const df = foe ? Math.hypot(foe.boat.x - b.x, foe.boat.z - b.z) : Infinity;
    if (foe && df < STATION.engage) {
      h.target = foe.id;
      h.steer = steerFor(b, df > STATION.outer + 6 ? this.around(h, foe.boat.x, foe.boat.z, engageHeading(b, foe.boat), dt) : clearHeading(solid, b, engageHeading(b, foe.boat)));
      b.throttle = h === flag ? 1 : SEA.escort;
      // Fire when a gun bears on where she will be.
      const [vx, vz] = velocity(foe.boat);
      const p = leadPoint(b, { x: foe.boat.x, z: foe.boat.z, vx, vz }, GUN.crewLead);
      if (df < GUN.far - 2) this.fire(h.id, p.x, p.z, false);
      return;
    }
    h.target = null;
    if (h === flag) {
      // Her course, point by point; at its end she lies still.
      while (this.course.length && Math.hypot(this.course[0]!.x - b.x, this.course[0]!.z - b.z) < 3) this.course.shift();
      const next = this.course[0];
      if (!next) {
        b.throttle = 0;
        h.steer = 0;
        return;
      }
      const left = this.course.reduce((s, p, i, a) => s + (i ? Math.hypot(p.x - a[i - 1]!.x, p.z - a[i - 1]!.z) : Math.hypot(p.x - b.x, p.z - b.z)), 0);
      h.steer = steerFor(b, clearHeading(solid, b, headingOf(next.x - b.x, next.z - b.z)));
      b.throttle = Math.min(1, 0.25 + left / 8);
      return;
    }
    const at = flag ? stationOf(this.trail, this.lineSlot(h)) : null;
    if (!at || !flag) {
      b.throttle = 0;
      h.steer = 0;
      return;
    }
    const d = Math.hypot(at.x - b.x, at.z - b.z);
    // Close up when behind, ease off when up with her station; never past the flagship's way by much.
    const fs = Math.max(0, flag.boat.speed) / HELM.top;
    b.throttle = Math.max(0, Math.min(1, d < 1.5 ? fs * 0.9 : fs + (d - 1.5) / 6));
    h.steer = d < 1 ? steerFor(b, flag.boat.heading) : steerFor(b, clearHeading(solid, b, headingOf(at.x - b.x, at.z - b.z), 5));
  }

  /**
   * The heading toward (tx, tz) round the land: `want` when the water is open that way; else along a way over
   * open water (worked out again every few seconds, or when the point has moved on).
   */
  private around(h: Hull, tx: number, tz: number, want: number, dt: number): number {
    const b = h.boat;
    const d = Math.hypot(tx - b.x, tz - b.z);
    const direct = headingOf(tx - b.x, tz - b.z);
    if (!this.setup.route || clearAhead(this.setup.solid, b.x, b.z, direct, Math.min(d, 18)) >= Math.min(d, 18) - 0.5) {
      h.way = undefined;
      return clearHeading(this.setup.solid, b, want);
    }
    const w = h.way;
    if (w) w.age += dt;
    if (!w || w.age > 4 || Math.hypot(w.tx - tx, w.tz - tz) > 8) {
      h.way = { pts: this.setup.route({ x: b.x, z: b.z }, { x: tx, z: tz }) ?? [], tx, tz, age: 0 };
    }
    const pts = h.way!.pts;
    while (pts.length > 1 && Math.hypot(pts[0]!.x - b.x, pts[0]!.z - b.z) < 3) pts.shift();
    const next = pts[0];
    return clearHeading(this.setup.solid, b, next ? headingOf(next.x - b.x, next.z - b.z) : want);
  }

  /** Her place in the line now (the ships still fighting, in their order). */
  private lineSlot(h: Hull): number {
    let n = 0;
    for (const o of this.hulls) {
      if (o.side !== 'ours' || o.state !== 'fighting') continue;
      if (o === h) return n;
      n++;
    }
    return n;
  }

  private nearest(h: Hull, side: Side): Hull | null {
    let best: Hull | null = null, bd = Infinity;
    for (const o of this.hulls) {
      if (o.side !== side || o.state !== 'fighting') continue;
      const d = Math.hypot(o.boat.x - h.boat.x, o.boat.z - h.boat.z) + (o.grapple && o.grapple.with !== h.id ? 6 : 0);
      if (d < bd) [bd, best] = [d, o];
    }
    return best;
  }

  private move(h: Hull, wind: SeaWind, dt: number): void {
    const b = h.boat;
    if (h.puppet) return;
    if (h.state === 'sinking') {
      h.sink = Math.min(1, h.sink + dt / 6);
      b.speed *= 1 - Math.min(1, dt * 1.5);
      if (h.sink >= 1) h.state = 'sunk';
      return;
    }
    if (h.state === 'sunk') return;
    if (h.grapple) {
      b.speed *= 1 - Math.min(1, dt * 2.5);
      return;
    }
    // (Sea 19b) Her whole hull keeps out of land and of everything built on the water, not the first boat's points.
    stepBoat(b, h.steer, wind, this.setup.solid, dt, { hull: hullOfKind(h.kind) });
  }

  /** Alongside: torches, the grapple, the boarders; hurt and alone, a longship strikes. */
  private close(dt: number): void {
    for (const h of this.hulls) {
      if (h.side !== 'theirs' || h.state !== 'fighting' || h.puppet) continue;
      if (h.grapple) {
        const o = this.get(h.grapple.with);
        if (!o || o.state !== 'fighting') {
          h.grapple = null;
          if (o) o.grapple = null;
          continue;
        }
        h.grapple.t += dt;
        if (o.grapple) o.grapple.t = h.grapple.t;
        // Held side by side.
        const [sx, sz] = starboardOf(o.boat.heading);
        const k = (h.boat.x - o.boat.x) * sx + (h.boat.z - o.boat.z) * sz >= 0 ? 1 : -1;
        const wx = o.boat.x + sx * k * 1.7, wz = o.boat.z + sz * k * 1.7;
        h.boat.x += (wx - h.boat.x) * Math.min(1, dt * 1.5);
        h.boat.z += (wz - h.boat.z) * Math.min(1, dt * 1.5);
        h.boat.heading += turnFrom(h.boat.heading, o.boat.heading) * Math.min(1, dt * 1.2);
        if (h.grapple.t >= CLOSE.board) {
          h.grapple = null;
          o.grapple = null;
          if (o.squads > 0) {
            // Beaten off by the squad aboard: she casts off and draws away to come again.
            h.near = -CLOSE.drawOff;
            this.events.push({ type: 'repelled', hull: o.id, by: h.id });
          } else {
            o.state = 'taken';
            this.events.push({ type: 'taken', hull: o.id, by: h.id });
          }
        }
        continue;
      }
      const t = h.target !== null ? this.get(h.target) : null;
      if (!t || t.state !== 'fighting' || t.grapple) {
        h.near = 0;
        continue;
      }
      const d = Math.hypot(t.boat.x - h.boat.x, t.boat.z - h.boat.z);
      if (h.near < 0) continue;
      if (d > CLOSE.alongside) {
        h.near = Math.max(0, h.near - dt);
        continue;
      }
      const was = h.near;
      h.near += dt;
      if (was < CLOSE.torches && h.near >= CLOSE.torches) {
        this.events.push({ type: 'torches', from: h.id, to: t.id });
        this.setAfire(t);
      }
      if (h.near >= CLOSE.grapple) {
        h.grapple = { with: t.id, t: 0 };
        t.grapple = { with: h.id, t: 0 };
        this.events.push({ type: 'grapple', a: h.id, b: t.id });
      }
    }
    // Hurt and alone: a longship strikes her colours.
    for (const h of this.hulls) {
      if (h.side !== 'theirs' || h.state !== 'fighting' || h.grapple || h.puppet || h.hits < CLOSE.strikeHits || this.waiting > 0) continue;
      const friend = this.hulls.some((o) => o !== h && o.side === 'theirs' && o.state === 'fighting' && Math.hypot(o.boat.x - h.boat.x, o.boat.z - h.boat.z) < CLOSE.alone);
      if (friend) continue;
      h.state = 'struck';
      h.afire = 0;
      this.events.push({ type: 'struck', hull: h.id });
    }
  }

  private setAfire(h: Hull): void {
    if (h.afire > 0 || h.state === 'sinking' || h.state === 'sunk') return;
    h.afire = FIRE.lasts;
    h.burnt = 0;
    this.events.push({ type: 'afire', hull: h.id });
  }

  private burn(dt: number): void {
    for (const h of this.hulls) {
      if (h.afire <= 0) continue;
      if (h.state === 'sinking' || h.state === 'sunk') {
        h.afire = 0;
        continue;
      }
      h.afire = Math.max(0, h.afire - dt);
      h.burnt += dt;
      if (h.burnt >= FIRE.every) {
        h.burnt = 0;
        this.harm(h, h.boat.x, h.boat.z, false, false);
      }
    }
  }

  private stepBalls(dt: number): void {
    let kept = 0;
    for (const b of this.balls) {
      if (b.wait > 0) {
        b.wait -= dt;
        this.balls[kept++] = b;
        continue;
      }
      b.t += dt;
      if (b.t < b.dur) {
        this.balls[kept++] = b;
        continue;
      }
      this.land(b);
    }
    this.balls.length = kept;
    for (const h of this.hulls) {
      h.reload.port = Math.max(0, h.reload.port - dt);
      h.reload.starboard = Math.max(0, h.reload.starboard - dt);
      h.fired.port += dt;
      h.fired.starboard += dt;
    }
  }

  /** Where a ball is now (for the drawing). */
  ballAt(b: Ball, out: [number, number, number]): [number, number, number] {
    const k = Math.max(0, Math.min(1, b.t / b.dur));
    out[0] = b.x0 + (b.x1 - b.x0) * k;
    out[2] = b.z0 + (b.z1 - b.z0) * k;
    out[1] = b.y0 + (SEA_Y - b.y0) * k + 4 * b.rise * k * (1 - k);
    return out;
  }

  /** A ball comes down: on a hull of the other side, on the land, or in the sea. */
  onShore: ((x: number, z: number, byPlayer: boolean) => void) | null = null;

  private land(b: Ball): void {
    for (const h of this.hulls) {
      if (h.side === b.side || (h.state !== 'fighting' && h.state !== 'struck')) continue;
      if (h.state === 'struck') continue;
      if (!within({ ...h.boat, kind: h.kind }, b.x1, b.z1)) continue;
      this.harm(h, b.x1, b.z1, b.byPlayer, true);
      return;
    }
    if (this.setup.solid(b.x1, b.z1)) {
      this.events.push({ type: 'thud', x: b.x1, z: b.z1, byPlayer: b.byPlayer });
      this.onShore?.(b.x1, b.z1, b.byPlayer);
      return;
    }
    this.events.push({ type: 'splash', x: b.x1, z: b.z1, byPlayer: b.byPlayer });
  }

  private harm(h: Hull, x: number, z: number, byPlayer: boolean, ball: boolean): void {
    if (h.puppet) {
      // Her hull is counted by whoever draws her (the raid: three hits and she sinks).
      h.puppet.hit();
      h.hits++;
      this.events.push({ type: 'hit', hull: h.id, x, z, byPlayer, sunk: false });
      return;
    }
    h.hits++;
    const sunk = h.hits >= HULL_HITS[h.kind];
    this.events.push({ type: 'hit', hull: h.id, x, z, byPlayer, sunk });
    if (sunk) {
      h.state = 'sinking';
      h.afire = 0;
      if (h.grapple) {
        const o = this.get(h.grapple.with);
        if (o) o.grapple = null;
        h.grapple = null;
      }
      this.events.push({ type: 'sinking', hull: h.id, x: h.boat.x, z: h.boat.z, crew: h.side === 'theirs' ? 5 : 4 + h.squads * 2 });
      return;
    }
    if (ball && this.rng() * FIRE.oneIn < 1) this.setAfire(h);
  }

  /** Over when one side has no ship fighting (once their ships are out), or after the longest a fight lasts. */
  private judge(): void {
    if (this.result || this.time < 0) return;
    const ours = this.fighting('ours').length, theirs = this.fighting('theirs').length + this.waiting;
    if (ours > 0 && theirs > 0 && this.time < SEA_LONGEST) return;
    if (this.balls.some((b) => b.side === 'ours') && ours > 0 && theirs > 0) return;
    const won = ours > 0 && (theirs === 0 || ours >= theirs);
    const lost = (h: Hull): boolean => h.state === 'sinking' || h.state === 'sunk' || h.state === 'taken';
    this.result = {
      won,
      theirsLost: this.hulls.filter((h) => h.side === 'theirs' && h.state !== 'fighting' && h.state !== 'fled').length,
      oursLost: this.hulls.filter((h) => h.side === 'ours' && lost(h)).map((h) => h.id),
      // (Struck ships left at the end are taken by the fleet: prizes too.)
      prizes: this.hulls.filter((h) => h.state === 'prize' || h.state === 'struck').length,
    };
    this.events.push({ type: 'over', won });
  }
}

/** Her way on the water (columns a second). */
export function velocity(b: Boat): [number, number] {
  const [dx, dz] = directionOf(b.heading);
  return [dx * b.speed, dz * b.speed];
}

/** The helm (−1 … 1) that turns her toward a heading (as the boat's own helmsman, eased near it). */
export function steerFor(b: { heading: number }, want: number): number {
  return Math.max(-1, Math.min(1, -turnFrom(b.heading, want) / 20));
}
