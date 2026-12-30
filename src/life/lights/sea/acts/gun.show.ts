// The ship's gun as it is seen (Fighting, order 02b), drawn from the gun's rules (./gun.rules.ts) and nothing
// else: a swivel gun on a post on the first boat's deck, turned to the foe in reach; at a shot a puff of warm
// powder smoke at her rail and the ball on a low arc with a short pencilled trail for its 0.9 s; where it comes
// down a splash and a ring on the water (a miss) or splinters and dust off the foe (a hit; the hole is the
// foe's own to draw). Two of the crew reload at the gun for the 3.6 s, bent to it, and stand clear once it is
// loaded. A hit or a miss is said by the splash and the splinters alone (Platform 13: no word). No bar, no
// number, no timer.
//
// (Home 30: it is bought on her card's Guns row, src/ui/lights/dock.ts, as every ship's are.)
// Caps: one gun, two crew, six balls, about twenty puffs and splinters.

import { talkOf } from '../rescue/talk';
import { hyp } from '@/core/hyp';
import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import type { Voyage } from '@/empire/voyage/voyage';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { cannonBallMesh } from '@/life/cannon/art';
import { empireOf } from '@/life/lights/empire';
import { hullOf } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { sayAtSea, seaOf, type SeaLine } from '@/life/lights/sea/show';
import { rough } from '@/life/lights/view';
import { crewActs } from '@/life/lights/films/hold';
import { Walker } from '@/life/lights/walker';
import { arc, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { dustPuffMesh, powderSmokeMesh, splashMesh, swivelGunMesh, timberMesh } from '@/parts/lights/battle';
import townLines from '@/life/lights/fighting/town-ships/town-ships.lines';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { ARC, FALL_Y } from '@/life/lights/fighting/blast/arc';
import { fleshAt } from '@/life/lights/fighting/kraken/flesh';
import { hitAt, splashAt as bigSplashAt, stoneAt, thudAt, warmHits } from '@/life/lights/fighting/blast/hit';
import gun, { GUN, type Ball, type Fall, type Gun } from './gun.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The gun on her deck: its size, its barrel's height over the post's foot and its length (the swivel gun's own, scaled). */
const DECK = { size: 1.05, barrelY: 0.36 * 1.05, barrel: 0.42 * 1.05, turn: 3.2 } as const;
/** (Fighting 51) Columns between the ironclad's gun ports along her side (src/parts/actors/ships/ironclad.ts, at the size hers is drawn). */
const PORTS = 0.68;
/** Seconds a fall's word stays (fading over its last quarter second). */
/** The ball: a small dark dot (the cannon's own ball, drawn this many times its size). */
const BALL = 0.8;
/** The pencil of the ball's trail: warm and dark, never black. */
const PENCIL = '#4b3f36';

/** (Sea 45) The golden cannon's tenth ball: big enough to be seen all its way. */
function goldBallMesh(): MeshData {
  return cached('gun-gold-ball', () => {
    const b = new MeshBuilder({ ink: 'gun-gold-ball' });
    b.setColor('#ffc83a').setPattern(PATTERN.metal).setInk('ball');
    smoothBall(b, 0, 0, 0, 0.34, 0.34, 0.34, 12, 8);
    return b.build();
  });
}

/** The ball's trail: a short pencilled stroke behind it, tapering to nothing. The ball at the origin, the stroke along −Z. */
function trailMesh(): MeshData {
  return cached('gun-ball-trail', () => {
    const b = new MeshBuilder({ ink: 'gun-trail' });
    b.setColor(PENCIL).setPattern(airborne(PATTERN.none)).setInk('stroke');
    tube(b, [[0, 0, -0.05], [0, 0, -0.3], [0, 0, -0.62]], [0.016, 0.011, 0.002], { seg: 4 });
    return b.build();
  });
}

// ── a small player of passing things (puffs, splashes, splinters), shared with the hulk's drawing ──

interface Passing {
  h: InstanceHandle;
  key: string;
  age: number;
  life: number;
  pose: (t: number, m: number[]) => void;
  /** Its param a at that age (how strong a wash, how far a glow is on). */
  strong?: (t: number) => number;
  kind?: number;
}

/** Plays short-lived drawn things: each a mesh posed by its age (0 to 1), its handle kept for the next of its kind. */
export class Fx {
  private live: Passing[] = [];
  private idle = new Map<string, InstanceHandle[]>();
  private m = new Array<number>(16).fill(0);
  constructor(private stage: LifeStage, private most = 96) {}

  /** `kind`: the drawing's third param (a light seen as it is, over the mist: -1; a round glow: -2). */
  play(key: string, mesh: () => MeshData, life: number, pose: (t: number, m: number[]) => void, delay = 0, strong?: (t: number) => number, kind?: number): void {
    if (this.live.length >= this.most) return;
    const h = this.idle.get(key)?.pop() ?? this.stage.spawnMesh(mesh(), HIDDEN);
    if (key === 'treasure-glint') h.setParams(1, 0.01);   // (Look 11: a mark, not a lamp: it lays no light on the water.)
    this.live.push({ h, key, age: -delay, life, pose, strong, kind });
  }

  /** Has one of a kind ready before it is wanted: a drawing's first use costs a long frame, better spent before the shot than at it. */
  warm(key: string, mesh: () => MeshData): void {
    if (this.idle.has(key)) return;
    this.idle.set(key, [this.stage.spawnMesh(mesh(), HIDDEN)]);
  }

  step(dt: number): void {
    let kept = 0;
    for (const e of this.live) {
      e.age += dt;
      if (e.age >= e.life) {
        e.h.setMatrix(HIDDEN);
        let pool = this.idle.get(e.key);
        if (!pool) this.idle.set(e.key, (pool = []));
        pool.push(e.h);
        continue;
      }
      this.live[kept++] = e;
      if (e.age < 0) continue;
      e.pose(e.age / e.life, this.m);
      e.h.setMatrix(this.m);
      if (e.strong) {
        if (e.kind === undefined) e.h.setParams(e.strong(e.age / e.life));
        else e.h.setParams(e.strong(e.age / e.life), 0, e.kind);
      }
    }
    this.live.length = kept;
  }

  get count(): number {
    return this.live.length;
  }

  release(): void {
    for (const e of this.live) e.h.release();
    for (const pool of this.idle.values()) for (const h of pool) h.release();
    this.live = [];
    this.idle.clear();
  }
}

/** A ball into the sea: a pencilled white column with its crown, and a ring on the water. */
export function splashAt(fx: Fx, stage: LifeStage, x: number, z: number, size = 0.7): void {
  fx.play('splash', splashMesh, 1.3, (t, m) => {
    const up = Math.sin(Math.min(1, t * 1.25) * Math.PI);
    place(x, SEA_Y - 0.05 - t * t * 0.4, z, 0, size * (0.6 + t * 0.6), Math.max(0.01, 1.6 * size * up), size * (0.6 + t * 0.6), m);
  });
  wakeRing(stage, x, z, 0.35, 2.6, 1.6);
}

/** Everything a shot and its fall draw, made ready as the gun is first drawn on her deck. */
function warm(st: State): void {
  st.spare.push({ h: st.stage.spawnMesh(cannonBallMesh(), HIDDEN), trail: st.stage.spawnMesh(trailMesh(), HIDDEN) });
  for (let look = 0; look < 4; look++) st.fx.warm(`smoke${look}`, () => powderSmokeMesh(look));
  for (let look = 0; look < 3; look++) st.fx.warm(`timber${look}`, () => timberMesh(look));
  st.fx.warm('splash', splashMesh);
  st.fx.warm('dust', dustPuffMesh);
  warmHits(st.fx);
}

/** A ball on a hull: splinters thrown up and falling into the sea, and a small puff of dust. */
export function splintersAt(fx: Fx, x: number, z: number, n: number, y = SEA_Y + 0.45): void {
  for (let i = 0; i < n; i++) {
    const a = ((x * 3.7 + z * 1.3 + i * 2.39996) % (Math.PI * 2)), sp = 0.8 + (i % 3) * 0.45, up = 2.1 + (i % 2) * 0.9;
    const look = i % 3;
    fx.play(`timber${look}`, () => timberMesh(look), 1.1, (t, m) => {
      const s = t * 1.1;
      fly(x + Math.cos(a) * sp * s, Math.max(SEA_Y - 0.3, y + up * s - 4.9 * s * s), z + Math.sin(a) * sp * s, a + s * 5, s * 6, s * 4, 1.25, m);
    });
  }
  fx.play('dust', dustPuffMesh, 1.2, (t, m) => {
    const s = (0.5 + t * 1.0) * (1 - t * 0.55);
    place(x, y - 0.1 + t * 0.7, z, 0.4, s, s, s, m);
  });
}

/**
 * A show's line at sea, said through the sea's own `say` (../show.ts, order 10: the sea's pill over a place on the
 * water, moved and ended by the shell) and kept in `back`, so the show's `dispose` takes back what it said.
 */
export function sayKept(back: (() => void)[], stage: LifeStage, line: SeaLine): void {
  back.push(sayAtSea(line, stage));
  if (back.length > 12) back.shift();
}

// ── the gun ──

interface Flight {
  ball: Ball;
  /** (Sea 45) The golden cannon's tenth: a great gold ball drawn over the plain one. */
  gold?: InstanceHandle | null;
  age: number;
  from: { x: number; y: number; z: number };
  h: InstanceHandle;
  trail: InstanceHandle;
}

/** The two at her gun: how each is made (a film's own two are the same people). */
export const GUNNERS = [[0x90b1, 11], [0x90b2, 12]] as const;
const hands = new WeakMap<LifeStage, State>();
/** Where the two at her gun stand now (none: no gun of theirs, or a film's own have their place). */
export const gunnersAt = (stage: LifeStage): readonly { x: number; y: number; z: number; heading: number }[] => (hands.get(stage)?.crew ?? []).filter((w) => w.shown);

interface State {
  stage: LifeStage;
  fx: Fx;
  /** What it has said (taken back when it is disposed). */
  back: (() => void)[];
  deck: InstanceHandle | null;
  /** The gun's turn in her own frame (radians, 0 her bow, + to starboard), and its kick back after a shot (1 to 0). */
  yaw: number;
  kick: number;
  crew: [Walker, Walker] | null;
  /** How far the crew are bent to the gun (1) or standing clear (0), and seconds since the last shot. */
  busy: number;
  since: number;
  /** (Fighting 10b) Seconds the last shot's gun takes to load (her hand's weapon loads in its `handReload`). */
  reload: number;
  /** The foe last fired at. */
  at: string | null;
  flights: Flight[];
  spare: { h: InstanceHandle; trail: InstanceHandle }[];
  seenBalls: WeakSet<Ball>;
  seenFalls: WeakSet<Fall>;
  n: number;
  m: number[];
  m2: number[];
}

/** A point of her own frame in the world. */
function inWorld(m: readonly number[], x: number, y: number, z: number): { x: number; y: number; z: number } {
  return { x: m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, y: m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, z: m[2]! * x + m[6]! * y + m[10]! * z + m[14]! };
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The foe the gun is laid on: the one last fired at while it is in reach, else the nearest in reach. */
function laidOn(g: Gun, st: State, her: { x: number; z: number }): { id: string; x: number; z: number } | null {
  let best: { id: string; x: number; z: number } | null = null, d = Infinity;
  for (const f of g.foes()) {
    // (Platform 33: whether one is in reach is a search of its own; asked only of one that would be taken.)
    const q = hyp(f.x - her.x, f.z - her.z), last = f.id === st.at;
    if ((!last && q >= d) || g.state(f.id) === 'far') continue;
    if (last) return f;
    [best, d] = [f, q];
  }
  return best;
}

/**
 * The smoke of a shot: a puff (order 10: half the size it was, gone in a second and a half), a few warm cream
 * balls rolled out from the muzzle, rising and thinning, drifting downwind.
 */
export function smoke(st: { fx: Fx; n: number }, at: { x: number; y: number; z: number }, dx: number, dz: number, signals: Signals): void {
  const w = signals.wind(at.x, at.z);
  const puffs = rough() ? 3 : 5;
  for (let i = 0; i < puffs; i++) {
    const k = ((st.n++ * 37) % 97) / 97;
    const out = 0.2 + ((k * 3) % 1) * 0.55, rise = 0.06 + ((k * 7) % 1) * 0.22, side = (((k * 13) % 1) - 0.5) * 0.32;
    const size = 0.25 + ((k * 5) % 1) * 0.15;
    const look = st.n % 4;
    st.fx.play(
      `smoke${look}`,
      () => powderSmokeMesh(look),
      SMOKE.life - i * 0.04 - k * 0.25,
      (t, m) => {
        const roll = 1 - (1 - Math.min(1, t * 1.6)) ** 3;
        const drift = t * t * 0.8 * w.strength;
        const s = size * (0.35 + 1.4 * roll) * (1 - Math.max(0, t - 0.7) * 3);
        place(at.x + dx * out * roll - dz * side * roll + w.dirX * drift, at.y - 0.06 + rise * roll + t * 0.3, at.z + dz * out * roll + dx * side * roll + w.dirZ * drift, k * 6, Math.max(0.01, s), Math.max(0.01, s * 0.8), Math.max(0.01, s), m);
      },
      i * 0.04,
    );
  }
}

/** The smoke of a shot is gone in this many seconds (the last ball's start to its end). */
export const SMOKE = { life: 1.5 } as const;
/**
 * (Fighting 19) One of her balls come down, as it is seen: on a hull (her own fleet's or a town's too) the hit at the
 * hull's side nearest where it fell, the ball that sinks it a kill; on blocks a burst over the blast; on land a thud;
 * in the sea the big splash.
 */
function fallSeen(st: State, g: Gun, f: Fall, voyage: Voyage): void {
  if (f.hit) {
    const foe = f.foe ? g.foes().find((o) => o.id === f.foe) : undefined;
    const at = foe ? hullSide(f, foe) : f;
    hitAt(st.fx, st.stage, at.x, f.y ?? SEA_Y + 0.6, at.z, { kill: !!f.sank, flesh: fleshAt(st.stage, f.x, f.z) });
    // (Fighting 19) Her own ship struck by her own ball: said over it.
    if (f.own?.length) sayKept(st.back, st.stage, { ui: 'sea-gun-own', text: townLines.line('town-ships.own'), x: f.x, y: SEA_Y + 3.2, z: f.z, life: 3 });
  } else if (f.stone && f.y !== undefined) stoneAt(st.fx, f.x, f.y, f.z, f.stone);
  else if (f.y !== undefined) thudAt(st.fx, f.x, f.y, f.z);
  else if (voyage.solid(f.x, f.z)) thudAt(st.fx, f.x, SEA_Y + 0.3, f.z);
  else bigSplashAt(st.fx, st.stage, f.x, f.z);
}

/** The point of a hull's side nearest where a ball fell (within its beam of its middle): the hit is drawn on her, not on the water by her. */
export function hullSide(f: { x: number; z: number }, hull: { x: number; z: number; beam?: number; r?: number }): { x: number; z: number } {
  const dx = f.x - hull.x, dz = f.z - hull.z, d = hyp(dx, dz);
  const keep = Math.max(0.2, (hull.beam ?? (hull.r ?? 0.9) * 1.2) / 2);
  if (d <= keep) return f;
  return { x: hull.x + (dx / d) * keep, z: hull.z + (dz / d) * keep };
}

export default defineSystem<State>({
  id: 'lights.sea.gun',
  order: 43,
  create: (ctx) => ({
    stage: ctx.stage, fx: new Fx(ctx.stage), back: [], deck: null, yaw: Math.PI / 2, kick: 0, crew: null, busy: 0, since: Infinity, reload: GUN.reload, at: null,
    flights: [], spare: [], seenBalls: new WeakSet(), seenFalls: new WeakSet(), n: 0,
    m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0),
  }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const g = empire ? contentOf(empire, gun) : null;
    const show = seaOf(st.stage);
    const voyage = show?.voyage;
    const hull = hullOf(st.stage);
    st.fx.step(dt);
    hands.set(st.stage, st);
    if (!g || !voyage) {
      st.deck?.setMatrix(HIDDEN);
      st.crew?.forEach((w) => w.hide());
      return;
    }
    const first = voyage.craft.kind === 'first';
    const helm = voyage.helm;
    st.since += dt;
    st.kick = Math.max(0, st.kick - dt / 0.5);

    // ── the gun on her deck, turned to the foe; her muzzle in the world ──
    const aboard = first && g.fitted && !!hull;
    const gz = (RIG.seat.z + RIG.mastZ) / 2;
    // (Fighting 10b: at a helm it turns to where her hand aims, the cursor's circle, all round her; else to a foe.)
    const hand = helm ? (show?.aim ?? null) : null;
    const foe = hull && helm && !hand ? laidOn(g, st, hull) : null;
    let muzzle: { x: number; y: number; z: number } | null = null;
    let aim = { x: 0, z: 1 };
    if (hull) {
      const laid = hand ?? foe;
      if (laid) {
        // Turned to it, kept within the arc her side bears on (her hand's point: anywhere round her).
        const a = wrap(Math.atan2(laid.x - hull.x, laid.z - hull.z) - hull.yaw);
        const lim = hand ? 0 : (GUN.arc * Math.PI) / 180;
        const to = Math.sign(a || 1) * Math.max(lim, Math.min(Math.PI - lim, Math.abs(a)));
        const d = wrap(to - st.yaw);
        st.yaw = wrap(st.yaw + Math.sign(d) * Math.min(Math.abs(d), DECK.turn * dt));
      }
      const sy = Math.sin(st.yaw), cy = Math.cos(st.yaw);
      const back = 0.1 * st.kick * st.kick;
      if (aboard) {
        if (!st.deck) warm(st);
        const h = (st.deck ??= st.stage.spawnMesh(swivelGunMesh(), HIDDEN));
        h.setMatrix(mulInto(st.m2, hull.m, place(-sy * back, RIG.seat.y, gz - cy * back, st.yaw, DECK.size, DECK.size, DECK.size, st.m)));
        muzzle = inWorld(hull.m, sy * DECK.barrel, RIG.seat.y + DECK.barrelY, gz + cy * DECK.barrel);
      } else {
        st.deck?.setMatrix(HIDDEN);
        // (A shipyard ship's guns are her own drawing's: the smoke and the ball leave her side.)
        muzzle = { x: hull.x, y: hull.y + 0.55, z: hull.z };
      }
      const wy = hull.yaw + st.yaw;
      aim = { x: Math.sin(wy), z: Math.cos(wy) };
    } else st.deck?.setMatrix(HIDDEN);

    // ── the balls: each new one is a shot (smoke at her rail, the gun kicks, the crew fall to) ──
    let fired = false;
    const smoked = new Set<number>();
    for (const b of g.balls) {
      if (st.seenBalls.has(b)) continue;
      st.seenBalls.add(b);
      let from = muzzle ?? { x: b.fromX, y: SEA_Y + 0.6, z: b.fromZ };
      if (b.mount && hull) {
        // (Fighting 51) The ironclad's fore and after guns: each from its own port along her side, its circle's end of her.
        const ax = Math.sin(hull.yaw), az = Math.cos(hull.yaw), dx = b.x - from.x, dz = b.z - from.z;
        const k = PORTS * b.mount * (Math.sign(az * dx - ax * dz) || 1);
        from = { x: from.x + ax * k, y: from.y, z: from.z + az * k };
      }
      const kit = st.spare.pop() ?? { h: st.stage.spawnMesh(cannonBallMesh(), HIDDEN), trail: st.stage.spawnMesh(trailMesh(), HIDDEN) };
      const gold = b.fx?.golden ? st.stage.spawnMesh(goldBallMesh(), HIDDEN) : null;
      gold?.setParams(1, 0, 0, 2);
      st.flights.push({ ball: b, age: 0, from, gold, ...kit });
      // (A ball of her hand's names no foe: the gun stays laid where she aims.)
      if (b.foe) st.at = b.foe;
      if (b.mount && fired && !smoked.has(b.mount)) {
        const d = hyp(b.x - from.x, b.z - from.z) || 1;
        smoke(st, from, (b.x - from.x) / d, (b.z - from.z) / d, signals);
      }
      smoked.add(b.mount ?? 0);
      if (!fired) {
        fired = true;
        const d = hyp(b.x - from.x, b.z - from.z) || 1;
        smoke(st, from, muzzle && aboard ? aim.x : (b.x - from.x) / d, muzzle && aboard ? aim.z : (b.z - from.z) / d, signals);
        st.kick = 1;
        st.since = 0;
        const kind = b.foe ? null : g.kinds.find((k) => k.name === (b.gun ?? 'long-gun'));
        st.reload = kind ? (kind.handReload ?? kind.reload) : GUN.reload;
      }
    }
    for (let i = st.flights.length - 1; i >= 0; i--) {
      const f = st.flights[i]!;
      f.age += dt;
      // (Each ball over its own flight: her hand's are longer the further they go, Fighting 10b.)
      const u = f.age / Math.max(0.05, f.ball.lands - f.ball.fired || GUN.flight);
      if (u >= 1) {
        f.h.setMatrix(HIDDEN);
        f.trail.setMatrix(HIDDEN);
        f.gold?.release();
        st.spare.push({ h: f.h, trail: f.trail });
        st.flights.splice(i, 1);
        continue;
      }
      const b = f.ball;
      // (Slice 02: a ball on blocks comes down where it met them, at their height.)
      const dx = b.x - f.from.x, dz = b.z - f.from.z, dy = (b.y ?? FALL_Y) - f.from.y;
      const far = hyp(dx, dz);
      const high = ARC.base + far * ARC.by + (b.lob ?? 0);
      const x = f.from.x + dx * u, z = f.from.z + dz * u, y = f.from.y + dy * u + arc(u) * high;
      f.h.setMatrix(place(x, y, z, 0, BALL, BALL, BALL, st.m));
      f.gold?.setMatrix(place(x, y, z, f.age * 9, 1, 1, 1, st.m));
      // The stroke lies along the way it has come.
      const vy = dy + high * 4 * (1 - 2 * u);
      const grown = Math.min(1, u * 5) * (far > 2 ? 1 : far / 2);
      f.trail.setMatrix(u < 0.04 ? HIDDEN : fly(x, y, z, Math.atan2(dx, dz), Math.atan2(vy, far || 1), 0, grown, st.m));
    }

    // ── the falls: a splash, or splinters off the foe (they say it: no word, Platform 13) ──
    for (const f of g.falls) {
      if (st.seenFalls.has(f)) continue;
      st.seenFalls.add(f);
      // (Slice 02: one on blocks is the mischief blast's, ../../fighting/blast/blast.show.ts; a ship by it still splinters.)
      // (Fighting 14: a hit on the kraken is its own to draw: no splinters off flesh.)
      // (Fighting 19) Every ball that strikes shows the hit (./../../fighting/blast/hit.ts), a sinking one bigger; a
      // miss into the sea the big splash; on blocks the blast and a burst; on land a thud.
      fallSeen(st, g, f, voyage);
    }

    // ── two of the crew at the gun: bent to it while it is loaded again, standing clear once it is ──
    if (!aboard || !helm || !hull || crewActs() || talkOf(st.stage).beat) {
      st.crew?.forEach((w) => w.hide());
      st.busy = 0;
      return;
    }
    const crew = (st.crew ??= [new Walker(st.stage, ...GUNNERS[0]), new Walker(st.stage, ...GUNNERS[1])]);
    const sunk = (empire ? contentOf(empire, duel) : null)?.hull(voyage.craft).sunk ?? false;
    const loading = !sunk && st.since < st.reload;
    st.busy = Math.max(0, Math.min(1, st.busy + (loading ? dt : -dt) / 0.45));
    const k = easeInOut(st.busy);
    const s = Math.sin(hull.yaw), c = Math.cos(hull.yaw);
    // (They keep to the side away from the muzzle, one before the gun and one abaft it: at her rail when it is
    // loaded, stepped in and bent to it while it is loaded again.)
    const away = -Math.sign(Math.sin(st.yaw) || 1);
    crew.forEach((w, i) => {
      const along = gz + (i === 0 ? 1 : -1) * (0.3 - 0.12 * k), off = away * (0.24 - 0.12 * k);
      const x = hull.x + s * along + c * off, z = hull.z + c * along - s * off;
      const gx = hull.x + s * gz, gzw = hull.z + c * gz;
      // Bent to the gun (one rams, one serves it); clear of it, looking where it points.
      // (Crippled, order 05b: no gun to serve, they sit at her rail.)
      w.still = sunk ? 'sit' : st.busy > 0.5 ? (i === 0 ? 'hammer' : 'tend') : 'stand';
      const toGun = Math.atan2(gx - x, gzw - z), out = hull.yaw + st.yaw;
      w.at({ x, y: hull.y + RIG.seat.y + 0.02, z }, toGun + wrap(out - toGun) * (1 - k));
      w.update(dt);
    });
  },
  dispose(st) {
    st.fx.release();
    for (const b of st.back.splice(0)) b();
    st.deck?.release();
    st.crew?.forEach((w) => w.release());
    for (const f of st.flights) f.gold?.release();
    for (const f of [...st.flights, ...st.spare]) {
      f.h.release();
      f.trail.release();
    }
  },
});
