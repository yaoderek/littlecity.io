// The missile's pilot (Fighting 36): the player's hands on it, and the eye behind it. Owner: Sea.
//
//   breath   half a second: the hatch, a boil on the water, the view still on the boat
//   flight   it bursts out and the eye, in one move, falls in close behind its tail; ./flight.ts flies it
//   blast    anything touched, or a click: the Free game's nuke where it is (mischief `nukeNow`). The eye is thrown back
//            and up and watches it whole, then the helm takes the view and it glides home (../../../../empire/jobs/helm.ts)
//
// (Fighting 41) The firework rocket is flown by the same hands and the same eye, with numbers of its own (../firework/tune.ts):
// `Flown.kind` says which of the two is up, and `missileOn` answers for the missile alone.
//
// What it does to ships is the rules' (./missile.rules.ts); what is seen and heard of it is ./missile.show.ts, which reads
// `flownOn(stage)`.

import { CELL_H, key, SEA_Y, SIZE_Y, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import type { JobInput } from '@/empire/jobs/types';
import type { LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { airNow, hangCloud } from '@/render/air';
import type { EyePose } from '@/render/api';
import { SLOTS, slotBox, slotOf } from '@/world/big/chart';
import { unpackRuin } from '@/world/damage';
import { inSolid } from '../../fighting/blast/solid';
import { onDome, strikeDome } from '../../fighting/blast/shield';
import { giantOn, inGiant } from '../../fighting/wonder-fights/colossus/felled';
import { blowAt, burstAt, downOn, type Down } from '../../lighthouses/fall/falls';
import { giantCells } from '../../wonders/colossus';
import { RIDE, ROCKET, TUBE, TUBE_OUT, TUBE_ROCKET } from '../firework/tune';
import { treeOn } from '../../wonders/world-tree/body';
import { keysLift, mouseLift } from '../../sky/invert';
import { createZoom, ZOOM } from '../../sky/zoom';
import { cloudFor } from './ahead';
import { flyOn, launched, noseOf, passing, until, type Air, type Flight, type Hull, type Touched } from './flight';

export const PILOT = {
  /** The nuke it carries is this many times the Free game's (the world it goes off in is as much bigger). */
  mega: 1.8,
  breath: 0.5,
  /** The breath is held till what she fires at stands whole, this long at most. */
  hold: 10,
  /** Seconds the eye takes to fall in behind it. */
  join: 0.75,
  /** In the held breath it comes down to her: this far behind her, this high, looking this far down (degrees). */
  dip: { back: 9, up: 4.6, pitch: -17 },
  /** The eye behind it (columns; more at a boost), over it, and its lens (degrees). */
  back: 3.3,
  over: 0.62,
  fov: 68,
  wide: 90,
  /** How much further the eye is left behind as it gathers speed (columns). */
  left: 3,
  /** It slows to this share when it is this near (seconds) to what it will hit. */
  near: 0.2,
  slow: 0.42,
  /** The blast is watched this long, from this far off and this high. */
  watch: 3.5,
  off: 36,
  up: 13,
  /** (Fighting 38) A tower's stones burst this near it, if it goes off this near its wall. */
  stones: 6.5,
  wall: 9,
  short: 5,
  /** A tower coming down: the eye is this many times its height off (this at the least), takes so long to get there, and stays so long after, at most so long. */
  stand: { off: 0.98, least: 19, ease: 2.6, after: 1.8, most: 15 },
} as const;

/** The enemy's guns at it: how near they open (columns), seconds between one gun's shots, a shot's speed, how wide they aim, how near is a hit. */
export const FLAK = { reach: 46, every: 0.85, speed: 85, wide: 3.4, hit: 0.22, most: 24, life: 0.9, tower: { reach: 74, every: 0.17, wide: 5.6, near: 0.85, lead: [0.2, 0.75], hangs: 0.7 } } as const;
export interface Shot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** (A flak tower's) So old it bursts, wherever it is. */
  bursts?: number;
  age: number;
}
export interface Gun {
  id: string;
  /** (Fighting 52) A flak tower, built against just this: it reaches farther, fires faster, and its shells burst ahead of it, and it is for the missile to fly round them. */
  flak?: boolean;
  x: number;
  y: number;
  z: number;
}

export interface Flown {
  kind: 'missile' | 'firework';
  phase: 'breath' | 'flight' | 'blast';
  /** Seconds into the phase. */
  t: number;
  /** The boat it left. */
  from: { x: number; z: number; heading: number };
  f: Flight;
  /** 0 to 1: how near the hit it is; how close it passes something now. */
  near: number;
  close: number;
  /** Where it went off; and whether it struck something that stands (a wall, a tower), not the air, the sea or the ground. */
  at: [number, number, number] | null;
  wall: boolean;
  /** The enemy's shots at it, in the air; and where flak shells have burst ahead of it, `t` seconds ago. */
  shots: Shot[];
  flak?: { x: number; y: number; z: number; t: number; seen?: boolean }[];
  /** Buildings its blast brought down. */
  buildings: number;
  /** (The firework) What it ran into; null: it burst in the open air. */
  struck: Touched | null;
  /** (Fighting 44) From a tube of the Firecracker's: no fuse, and the next may go the moment it has burst. Which of hers it is, by its colours. */
  tube: boolean;
  n: number;
  /** (Fighting 49) How large it is drawn: a little more, the further back the eye. */
  big?: number;
  /** Whose eye is behind it: its own smoke is small so near. */
  eye?: readonly [number, number, number];
}

const flowns = new WeakMap<LifeStage, Flown>();
/** What is flown now, the missile or the firework. */
export const flownOn = (stage: LifeStage): Flown | null => flowns.get(stage) ?? null;
/** The missile, while it is what is flown. */
export const missileOn = (stage: LifeStage): Flown | null => {
  const o = flowns.get(stage);
  return o?.kind === 'missile' ? o : null;
};

export interface PilotHost {
  stage: LifeStage;
  size: number;
  height: ArrayLike<number>;
  world(): World;
  hulls(): readonly Hull[];
  /** The towns' middles. */
  towns(): readonly { x: number; z: number }[];
  /** The enemy's guns afloat and ashore. */
  guns(): readonly Gun[];
  /** Its blast goes off here (before it breaks anything). */
  goesOff(p: { x: number; z: number }): void;
  /** Its blast goes off here. */
  blast(p: { x: number; y: number; z: number }): void;
  /** (Fighting 41) The firework bursts here, flying this way (columns); `struck`: what it ran into. */
  burst(p: { x: number; y: number; z: number; dir: [number, number]; struck: Touched | null }, o: Flown): void;
  /** (Fighting 44) A press while a tube's burst is watched: the next one, toward it. False: none is ready. */
  again?(at: readonly [number, number, number]): boolean;
  /** The world near this point is about to be flown over. */
  ahead(x: number, z: number, far: number): void;
  /** All that `ahead` last asked for stands whole. */
  whole(): boolean;
  /** The flight is over: the view goes home. */
  home(): void;
}

export interface Pilot {
  readonly on: Flown | null;
  launch(from: { x: number; z: number; heading: number }, way: number): void;
  /** (Fighting 41) The firework, stood at `rail` on the ship `from`, its fuse lit. */
  light(from: { x: number; z: number; heading: number }, rail: { x: number; y: number; z: number }, way: number, n: number): void;
  /** (Fighting 44) The same from the mouth of a tube (where it is now: she sails on), away at once. */
  shoot(from: { x: number; z: number; heading: number }, mouth: () => { x: number; y: number; z: number }, way: number, n: number): void;
  /** Sets it off where it is (Escape). False: it is not in the air. */
  setOff(): boolean;
  /** The eye now, or null: nothing flies. */
  step(dt: number, input: JobInput, was: EyePose | null, freed: boolean): EyePose | null;
  /** Called off (the helm was left). */
  stop(): void;
}

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
const DEG = Math.PI / 180;
const NO_HANDS = { x: 0, y: 0, dx: 0, dy: 0, boost: false };

/** (Fighting 38) What the blast leaves as it is: only the blocks inside the Colossus, which nobody sees (its body is drawn, and falls by itself). */
let inside: Set<CellKey> | null = null;
export const spared = (cell: CellKey): boolean => insideGiant().has(cell) || [...others].some((f) => f(cell));
const others = new Set<(cell: CellKey) => boolean>();
/** (Fighting 52) Another's blocks the blast only scorches (a gate of the last ring, till it falls): `fn` says which. Returns the unregister. */
export function spareAlso(fn: (cell: CellKey) => boolean): () => void {
  others.add(fn);
  return () => void others.delete(fn);
}
/** Those blocks. */
export function insideGiant(): ReadonlySet<CellKey> {
  if (!inside) {
    const s = slotOf('colossus'), [x0, z0] = s ? slotBox(s) : [0, 0];
    inside = new Set(s ? giantCells().map(([x, y, z]) => key(x0 + x, y, z0 + z)) : []);
  }
  return inside;
}

/** What a nose laid this way comes to: the nearest wonder or town in its way within a flight, or the sea ahead. */
export function aimedAt(x: number, z: number, heading: number, towns: readonly { x: number; z: number }[]): { x: number; z: number; far: number } {
  const [nx, , nz] = noseOf({ heading, pitch: 0 });
  let best = { x: x + nx * 130, z: z + nz * 130, far: 90 }, near = 420;
  const look = (p: { x: number; z: number }, half: number): void => {
    const dx = p.x - x, dz = p.z - z, along = dx * nx + dz * nz, across = Math.abs(dx * nz - dz * nx);
    if (along < 0 || along > near || across > half + along * 0.35) return;
    near = along;
    best = { x: p.x, z: p.z, far: half + 24 };
  };
  for (const s of SLOTS) look(s, s.across / 2);
  for (const t of towns) look(t, 30);
  return best;
}

/** (Fighting 41) What is flown through over this world: the land, and all that stands (its hulls are set each frame). */
export function airOver(host: Pick<PilotHost, 'stage' | 'size' | 'height' | 'world'>): Air {
  const ground = (x: number, z: number): number => (x >= 0 && z >= 0 && x < host.size && z < host.size ? (host.height[x + z * host.size] ?? 0) : 0);
  return {
    size: host.size,
    ground,
    hulls: [],
    solid(x, y, z) {
      // (Lighthouses 11) A lighthouse's drawn tower.
      if (inSolid(x, y, z)) return true;
      // (Fighting 52) The last ring's shield.
      if (onDome(x, y, z)) return true;
      // (Fighting 38) The Colossus, as it stands: its drawn body, not the arches inside it.
      const giant = giantOn(host.stage);
      if (giant && inGiant(giant, x, y, z)) return true;
      // (World 20) The World Tree's wood and leaves, as they stand.
      if (treeOn(host.stage)?.holds(x, y, z)) return true;
      const cx = Math.floor(x), cy = Math.floor(y / CELL_H), cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cy < 0 || cx >= host.size || cz >= host.size || cy >= SIZE_Y) return false;
      const b = host.world().blocks.get(key(cx, cy, cz));
      if (!b || unpackRuin(b.ruin).stage === 3) return false;
      // (Drawn smaller than their squares: a tree's crown, a flag's pole. An arch is open under its crown.)
      const dx = x - cx - 0.5, dz = z - cz - 0.5, up = y / CELL_H - cy;
      if (b.kind === 'tree') return Math.hypot(dx, dz) < 0.4;
      if (b.kind === 'flag' || b.kind === 'fence') return Math.hypot(dx, dz) < 0.2;
      if (b.kind === 'arch') return up > 0.65;
      return true;
    },
  };
}

export function createPilot(host: PilotHost): Pilot {
  let on: Flown | null = null;
  let joinFrom: EyePose | null = null;
  let camYaw = 0, camPitch = 0, fov: number = PILOT.fov, roll = 0, clock = 0, pace = 1, behind = 0;
  const zoom = createZoom();
  let room = 1;
  let last: EyePose | null = null, first: EyePose | null = null, freedWas = false, told = 0;
  const air: Air = airOver(host), ground = air.ground;
  /** When each gun fires next (seconds of `clock`). */
  const nextShot = new Map<string, number>();
  /** The guns that see it lay ahead of it and miss by a little; one that passes through it sets it off. */
  const flak = (o: Flown, dt: number): boolean => {
    const f = o.f, n = noseOf(f);
    let hit = false;
    o.shots = o.shots.filter((s) => {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.bursts !== undefined && s.age >= s.bursts) {
        (o.flak ??= []).push({ x: s.x, y: s.y, z: s.z, t: 0 });
        return false;
      }
      if (Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z) < FLAK.hit) hit = true;
      return s.age < FLAK.life && s.y > SEA_Y;
    });
    if (o.flak?.length) {
      for (const b of o.flak) {
        b.t += dt;
        if (Math.hypot(b.x - f.x, b.y - f.y, b.z - f.z) < FLAK.tower.near) hit = true;
      }
      o.flak = o.flak.filter((b) => b.t < FLAK.tower.hangs);
    }
    if (f.age < 1.2) return hit;
    for (const g of host.guns()) {
      const d = Math.hypot(g.x - f.x, g.y - f.y, g.z - f.z);
      if (d > (g.flak ? FLAK.tower : FLAK).reach || d < 5 || o.shots.length >= FLAK.most) continue;
      const due = nextShot.get(g.id);
      if (due === undefined || clock - due > 3) {
        nextShot.set(g.id, clock + Math.random() * (g.flak ? FLAK.tower : FLAK).every);
        continue;
      }
      if (clock < due) continue;
      nextShot.set(g.id, clock + (g.flak ? FLAK.tower : FLAK).every * (0.7 + 0.6 * Math.random()));
      const t = d / (FLAK.speed + f.speed * 0.6) + (g.flak ? FLAK.tower.lead[0] + Math.random() * (FLAK.tower.lead[1] - FLAK.tower.lead[0]) : 0), wide = () => (Math.random() + Math.random() - 1) * (g.flak ? FLAK.tower : FLAK).wide;
      const dx = f.x + n[0] * f.speed * t + wide() - g.x, dy = f.y + n[1] * f.speed * t + wide() * 0.7 - g.y, dz = f.z + n[2] * f.speed * t + wide() - g.z, l = Math.hypot(dx, dy, dz) / FLAK.speed;
      o.shots.push({ x: g.x, y: g.y, z: g.z, vx: dx / l, vy: dy / l, vz: dz / l, age: 0, ...(g.flak ? { bursts: l } : {}) });
    }
    return hit;
  };
  /** This one's own numbers. */
  const my = (): typeof PILOT | typeof RIDE | typeof TUBE => (on?.tube ? TUBE : on?.kind === 'firework' ? RIDE : PILOT);
  let asked: { x: number; z: number; t: number } | null = null;
  /** Asks for a place ahead once, and again before it is let go. */
  const ask = (x: number, z: number, far: number): void => {
    if (asked && Math.hypot(x - asked.x, z - asked.z) < 24 && clock - asked.t < 6) return;
    asked = { x, z, t: clock };
    host.ahead(x, z, far);
  };
  const chase = (f: Flight, dt: number): EyePose => {
    const k = 1 - Math.exp(-dt / 0.1), ride = my();
    camYaw = (camYaw + turnTo(camYaw, f.heading) * k + 360) % 360;
    camPitch += (f.pitch - camPitch) * k;
    const fast = Math.max(0, (f.speed - f.how.speed) / (f.how.boost - f.how.speed));
    fov += (ride.fov + (ride.wide - ride.fov) * Math.min(1.35, fast) - fov) * (1 - Math.exp(-dt / 0.18));
    roll += ((f.bank / DEG) * 0.34 - roll) * (1 - Math.exp(-dt / 0.14));
    const n = noseOf({ heading: camYaw, pitch: camPitch });
    // (Gathering speed, it leaves the eye behind for a moment; a boom shakes it.)
    behind += (f.speed - behind) * (1 - Math.exp(-dt / 0.28));
    const boom = Math.max(0, 1 - (f.age - f.boomAt) / 0.45) ** 2;
    const near = ride.back - 0.5 * fast + ride.left * Math.max(0, Math.min(1, (f.speed - behind) / 34)), eyeAt = (z: number): [number, number, number] => [f.x - n[0] * near * z, f.y - n[1] * near * z + ride.over * z * Math.cos(camPitch * DEG), f.z - n[2] * near * z];
    // (Fighting 49) Drawn back once it is clear of its own spray, as close behind it as ever till then.
    const far = (zoom.now - 1) * smooth((f.age - 0.7) / 1.1);
    // Drawn far back, it stays on this side of a wall or a hill: in at once, out again slowly.
    if (far > 0.02) {
      const steps = Math.ceil(far * near);
      let free = 1;
      for (let i = 1; i <= steps; i++) {
        const [ax, ay, az] = eyeAt(1 + (far * i) / steps);
        if (!air.solid(ax, ay - 0.2, az) && ground(Math.floor(ax), Math.floor(az)) * CELL_H < ay - 0.2) continue;
        free = (i - 1) / steps;
        break;
      }
      room += (free - room) * (1 - Math.exp(-dt / (free < room ? 0.05 : 0.6)));
    } else room = 1;
    if (on) on.big = 1 + ZOOM.big * far * room;
    const [ex, ey, ez] = eyeAt(1 + far * room), sh = 0.012 + 0.03 * fast + 0.07 * boom;
    const x = ex + Math.sin(clock * 53) * sh, z = ez + Math.sin(clock * 47 + 1) * sh;
    const floor = Math.max(SEA_Y + 0.3, ground(Math.floor(x), Math.floor(z)) * CELL_H + 0.35);
    const y = Math.max(floor, ey + Math.sin(clock * 61 + 2) * sh);
    const [fx, , fz] = noseOf({ heading: f.heading, pitch: 0 });
    return { eye: [x, y, z], yaw: (camYaw + f.turning * 0.03 + 360) % 360, pitch: camPitch - 2.5 + Math.sin(clock * 43) * sh * 4, fov, roll, stream: [f.x + fx * 42, f.z + fz * 42, 0] };
  };
  const goOff = (struck: Touched | null = null): void => {
    if (!on) return;
    const { x, y, z } = on.f, p: [number, number, number] = [x, Math.max(SEA_Y, y), z];
    Object.assign(on, { phase: 'blast', t: 0, at: p, near: 1, shots: [], struck });
    joinFrom = last;
    if (onDome(x, y, z, 2)) strikeDome(on.f, on.kind === 'firework' ? 0.35 : 1);
    if (on.kind === 'firework') {
      const [fx, , fz] = noseOf({ heading: on.f.heading, pitch: 0 });
      return host.burst({ x: p[0], y: p[1], z: p[2], dir: [fx, fz], struck }, on);
    }
    const [wx, wy, wz] = noseOf(on.f);
    on.wall = [0.4, 0.9, 1.5].some((k) => air.solid(p[0] + wx * k, p[1] + wy * k, p[2] + wz * k));
    const d = mischiefOf(host.stage), town = d.town;
    host.goesOff({ x: p[0], z: p[2] });
    // (On a tower its cloud goes up a little short of it: the stem would hide the fall.)
    const [bx, , bz] = noseOf({ heading: on.f.heading, pitch: 0 }), g = giantOn(host.stage), short = inSolid(x + bx, y, z + bz) || inSolid(x, y, z) || (g && inGiant(g, x + bx, y, z + bz)) ? PILOT.short : 0;
    const was = d.nukeNow([p[0] - bx * short, p[1], p[2] - bz * short], spared, PILOT.mega);
    const down = new Set<number>();
    for (const h of was.hit) {
      const id = h.stage >= 2 ? town?.structureAt.get(h.cell) : undefined;
      if (id !== undefined && town!.structures.get(id)?.kind !== 'tree') down.add(id);
    }
    on.buildings = down.size;
    host.blast({ x: p[0], y: p[1], z: p[2] });
    const [nx, , nz] = noseOf({ heading: on.f.heading, pitch: 0 });
    burstAt(host.stage, { x: p[0], y: p[1], z: p[2], dir: [nx, nz], hit: was.hit });
    blowAt(host.stage, { x: p[0], y: p[1], z: p[2], dir: [nx, nz], near: PILOT.wall, reach: PILOT.stones });
  };
  const watched = (o: Flown): EyePose => {
    const p = o.at!, from = joinFrom!, ride = my(), small = o.kind === 'firework';
    // Thrown back the way it came, and up; it drifts round a little as it watches.
    const k = 1 - (1 - Math.min(1, o.t / 1.25)) ** 3, a = (o.f.heading + o.t * 3) * DEG;
    const x = from.eye[0] + (p[0] + Math.sin(a) * ride.off - from.eye[0]) * k, z = from.eye[2] + (p[2] + Math.cos(a) * ride.off - from.eye[2]) * k;
    let y = from.eye[1] + ((small ? Math.max(SEA_Y, p[1] * 0.5) : Math.max(SEA_Y, p[1] * 0.6)) + ride.up - from.eye[1]) * k;
    while (y < 60 && (air.solid(x, y - 1, z) || y - 1.5 < ground(Math.floor(x), Math.floor(z)) * CELL_H)) y += 0.5;
    const ty = p[1] + (small ? 0.4 : 11) * smooth(o.t / 2), dx = p[0] - x, dz = p[2] - z;
    const yaw = Math.hypot(dx, dz) < 0.5 ? from.yaw : (Math.atan2(-dx, -dz) / DEG + 360) % 360, pitch = Math.atan2(ty - y, Math.hypot(dx, dz)) / DEG;
    // (Look 07) Shaken once, hard, and settling; not at all where less is to move.
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const j = smooth(o.t / 0.5), jolt = Math.exp(-o.t * 3.6) * Math.min(1, o.t * 30) * (still ? 0 : small ? 0.8 : 3.4) * (o.t < 1.6 ? 1 : 0);
    return {
      eye: [x, y, z],
      yaw: from.yaw + turnTo(from.yaw, yaw) * j + Math.sin(o.t * 43) * jolt * 0.7,
      pitch: from.pitch + (pitch - from.pitch) * j - Math.cos(o.t * 37) * jolt,
      fov: from.fov + (66 - from.fov) * smooth(o.t / 1.2),
      roll: (from.roll ?? 0) * (1 - j),
      stream: [p[0], p[2], 0],
    };
  };
  /**
   * (Fighting 38) A tower comes down: from where it was thrown back to, the eye goes round to the side of its fall, far
   * enough off that all of it is in the picture, and follows it to the ground.
   */
  let stand: { eye: [number, number, number]; aim: [number, number, number]; down: number; from: number } | null = null;
  const beside = (o: Flown, base: EyePose, d: Down, dt: number): EyePose => {
    const { off, ease, after } = PILOT.stand, far = Math.max(PILOT.stand.least, d.tall * off), [dx, dz] = d.dir, f = d.foot;
    if (!stand) {
      const spot = (side: number): [number, number, number] => {
        const x = f.x + dx * d.tall * 0.2 - dx * far * 0.42 - dz * side * far * 0.9, z = f.z + dz * d.tall * 0.2 - dz * far * 0.42 + dx * side * far * 0.9;
        let y = SEA_Y + f.y * 0.4 + 4 + d.tall * 0.1;
        // (Over any cliff between it and the tower, its foot and where it comes to lie.)
        const hides = (to: readonly [number, number, number]): boolean => {
          for (let i = 1; i < 28; i++) {
            const k = i / 34;
            if (ground(Math.floor(x + (to[0] - x) * k), Math.floor(z + (to[2] - z) * k)) * CELL_H > y + (to[1] - y) * k) return true;
          }
          return false;
        };
        const seen = [[f.x, f.y + d.tall * 0.12, f.z], [f.x + dx * d.tall * 0.7, f.y + d.tall * 0.12, f.z + dz * d.tall * 0.7]] as const;
        while (y < 60 && (air.solid(x, y - 1, z) || y - 2 < ground(Math.floor(x), Math.floor(z)) * CELL_H || seen.some(hides))) y += 0.5;
        return [x, y, z];
      };
      // (The side it was thrown back to already; the other, if land is in the way there.)
      const lean = (base.eye[0] - f.x) * -dz + (base.eye[2] - f.z) * dx >= 0 ? 1 : -1, a = spot(lean), b = spot(-lean);
      // (Fighting 52) What stands against a wall (the last ring's) falls in where it is: that is watched from where the eye was thrown back to.
      const walled = [6, 8].every((k) => air.solid(f.x + dx * k, f.y + d.tall * 0.5, f.z + dz * k)), back = (o.f.heading + 3) * DEG;
      const eye: [number, number, number] = walled ? [o.at![0] + Math.sin(back) * PILOT.off, Math.max(SEA_Y, o.at![1] * 0.6) + PILOT.up, o.at![2] + Math.cos(back) * PILOT.off] : b[1] < a[1] - 1 ? b : a;
      stand = { eye, aim: [f.x, f.y + d.tall * 0.42, f.z], down: 0, from: o.t };
    }
    // (Its aim goes with what falls, slowly, and never leaves the tower's foot out.)
    const m = d.middle, to = m ? [f.x + (m[0] - f.x) * 0.55, f.y + Math.max(d.tall * 0.16, (m[1] - f.y) * 0.7), f.z + (m[2] - f.z) * 0.55] : null, g = 1 - Math.exp(-dt / 0.7);
    if (to) for (let i = 0; i < 3; i++) stand.aim[i]! += (to[i]! - stand.aim[i]!) * g;
    stand.down = m ? 0 : stand.down + dt;
    if (stand.down > after) stand.down = Infinity;
    const k = smooth((o.t - stand.from) / ease), e = base.eye.map((v, i) => v + (stand!.eye[i]! - v) * k) as [number, number, number];
    const ax = stand.aim[0] - e[0], ay = stand.aim[1] - e[1], az = stand.aim[2] - e[2], j = d.shake * d.shake * 0.5;
    const yaw = (Math.atan2(-ax, -az) / DEG + 360) % 360, pitch = Math.atan2(ay, Math.hypot(ax, az)) / DEG;
    return { ...base, eye: e, yaw: base.yaw + turnTo(base.yaw, yaw) * k + Math.sin(clock * 43) * j, pitch: base.pitch + (pitch - base.pitch) * k + Math.sin(clock * 39 + 1) * j, stream: [f.x, f.z, 0] };
  };
  const stop = (): void => {
    if (!on) return;
    on = last = joinFrom = stand = null;
    flowns.delete(host.stage);
    host.home();
  };
  /** Where the tube it still stands in is now. */
  let stands: (() => { x: number; y: number; z: number }) | null = null;
  const begin = (o: Flown, way: number): void => {
    on = o;
    flowns.set(host.stage, on);
    joinFrom = last = first = null;
    camYaw = way;
    camPitch = o.f.how.rise;
    fov = my().fov;
    zoom.begin(o.kind);
    room = 1;
    roll = 0;
    pace = 1;
    behind = o.f.speed;
    told = 0;
    freedWas = true;
    asked = null;
    air.hulls = host.hulls();
  };
  return {
    get on() {
      return on;
    },
    launch(from, way) {
      begin({ kind: 'missile', phase: 'breath', t: 0, from: { ...from }, f: launched(from.x, from.z, way), near: 0, close: 0, at: null, wall: false, shots: [], buildings: 0, struck: null, tube: false, n: 0 }, way);
      const a = aimedAt(from.x, from.z, way, host.towns());
      ask(a.x, a.z, a.far);
      // (Look 07) A cloud on its line, a new one each time: not where less is to move.
      const cloud = airNow()?.calm === false ? cloudFor(on!.f, air) : null;
      if (cloud) hangCloud(cloud);
    },
    light(from, rail, way, n) {
      begin({ kind: 'firework', phase: 'breath', t: 0, from: { ...from }, f: launched(rail.x, rail.z, way, ROCKET, rail.y), near: 0, close: 0, at: null, wall: false, shots: [], buildings: 0, struck: null, tube: false, n }, way);
    },
    shoot(from, mouth, way, n) {
      const at = mouth(), f = launched(at.x, at.z, way, TUBE_ROCKET, at.y);
      f.speed = TUBE_OUT;
      stands = mouth;
      begin({ kind: 'firework', phase: 'breath', t: 0, from: { ...from }, f, near: 0, close: 0, at: null, wall: false, shots: [], buildings: 0, struck: null, tube: true, n }, way);
    },
    setOff() {
      if (!on) return false;
      if (on.phase === 'flight' && on.t > 0.3) goOff();
      return true;
    },
    stop,
    step(dt, input, was, freed) {
      if (!on) return null;
      const ride = my(), small = on.kind === 'firework';
      clock += dt;
      on.t += dt;
      if (on.phase === 'breath') {
        if (on.tube && stands) Object.assign(on.f, stands());
        first ??= was;
        if (!first) return chase(on.f, dt);
        const { back, up, pitch } = ride.dip, [nx, , nz] = noseOf({ heading: on.f.heading, pitch: 0 }), breath = ride.breath + (on.tube ? Math.min(TUBE.most, Math.hypot(first.eye[0] - on.f.x, first.eye[2] - on.f.z) * TUBE.far) : 0), k = smooth(on.t / breath);
        const by = small ? on.f : on.from, to: [number, number, number] = [by.x - nx * back, SEA_Y + up, by.z - nz * back];
        last = {
          ...first,
          eye: [first.eye[0] + (to[0] - first.eye[0]) * k, first.eye[1] + (to[1] - first.eye[1]) * k, first.eye[2] + (to[2] - first.eye[2]) * k],
          yaw: first.yaw + turnTo(first.yaw, on.f.heading) * k,
          pitch: first.pitch + (pitch - first.pitch) * k,
          fov: first.fov + (ride.fov - first.fov) * k,
        };
        if (on.t >= breath && (on.tube || on.t >= ride.hold || host.whole())) {
          Object.assign(on, { phase: 'flight', t: 0 });
          joinFrom = last;
        }
        return last;
      }
      if (on.phase === 'flight') {
        const f = on.f;
        air.hulls = host.hulls();
        const wait = f.age > 0.9 ? until(f, air, 0.8) : Infinity;
        on.near = wait === Infinity ? 0 : 1 - wait / 0.8;
        pace += ((wait < PILOT.near ? ride.slow : 1) - pace) * Math.min(1, dt * 18);
        const hands = { x: input.moveX, y: keysLift(f, input.moveY), dx: input.dx, dy: mouseLift(input.dy), boost: !!input.boost };
        const hit = flyOn(f, on.t < 0.25 ? NO_HANDS : hands, air, dt * pace);
        const shot = flak(on, dt * pace);
        on.close = passing(f, air);
        // (A press sets it off at once; one that only took the freed mouse back does not. A finger's tap does.)
        const click = (!!input.button && !freed && !freedWas) || !!input.click;
        freedWas = freed;
        if (!small && (told -= dt) <= 0) {
          told = 0.2;
          const a = aimedAt(f.x, f.z, f.heading, host.towns());
          ask(a.x, a.z, a.far);
        }
        zoom.step(input.wheel ?? 0, dt);
        const to = chase(f, dt);
        const k = joinFrom ? smooth(on.t / ride.join) : 1;
        last = k >= 1 || !joinFrom ? to : {
          ...to,
          eye: [joinFrom.eye[0] + (to.eye[0] - joinFrom.eye[0]) * k, joinFrom.eye[1] + (to.eye[1] - joinFrom.eye[1]) * k, joinFrom.eye[2] + (to.eye[2] - joinFrom.eye[2]) * k],
          yaw: joinFrom.yaw + turnTo(joinFrom.yaw, to.yaw) * k,
          pitch: joinFrom.pitch + (to.pitch - joinFrom.pitch) * k,
          fov: joinFrom.fov + (to.fov - joinFrom.fov) * k,
          roll: roll * k,
        };
        on.eye = last!.eye;
        // (Its clock run out sets it off where it is: ./timer.ts.)
        if (hit || shot || f.fuel <= 0 || (click && on.t > 0.3)) goOff(hit);
        return last;
      }
      const d = !small && on.at && downOn(host.stage, on.at[0], on.at[2]), falls = d && d.since < on.t + 0.5 && on.t < PILOT.stand.most ? d : null;
      const press = (!!input.button && !freed && !freedWas) || !!input.click;
      freedWas = freed || (!on.tube && !!input.button && on.t < 0.8);
      const over = falls ? stand?.down === Infinity || (press && on.t > 0.8) : on.t >= ride.watch;
      if (over) {
        stop();
        return null;
      }
      const base = watched(on);
      // (Fighting 44) The next from her tubes, the moment this one has burst: the eye goes back to her from where it is.
      if (on.tube && press && on.t > TUBE.again && host.again?.(on.at!)) return base;
      return falls ? beside(on, base, falls, dt) : base;
    },
  };
}
