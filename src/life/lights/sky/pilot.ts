// Flying one of her planes (Fighting 48): a Job for the shared frame (src/empire/jobs/frame.ts), from the runway's card.
// Owner: Fighting. How she flies: ./fly.ts. What is hers and when: ./planes.rules.ts. What is seen and heard: ./sky.show.ts.
//
//   stand    on the strip; as the view comes in behind her she runs up by herself (after a landing: W, or a click)
//   run      down the strip, her wheels off near its end
//   flight   the missile's hands: WASD or the mouse. Click: a bomb (the biplane: her guns); Space: a bomb; Shift: the biplane's push
//   land     low over the strip from any side she sets down by herself, rolls up to the hangar and turns: whole again
//   down     set down on a meadow or the water, or called home with Escape: she is fetched
//   fall     shot through once too often: a wing goes, she spins down burning, and ends where she meets something
//   lost     a wall, a hill, the sea nose first: a fireball and her pieces; built anew in a while
//
// What the enemy's guns do to her: ./guns.ts. Her first flight teaches itself: ./lesson.ts.
//
// Bombs in the air when she is down fall on: `tick` runs every frame.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Job, JobId, JobContext, JobInput } from '@/empire/jobs/types';
import type { LifeStage } from '@/life/api';
import { RUNWAY_FLOOR } from '@/parts/lights/planes/runway';
import { PLANES, type PlaneKind } from '@/parts/lights/planes/planes';
import type { EyePose } from '@/render/api';
import { noseOf, touches, type Air, type Hull, type Touched } from '../sea/missile/flight';
import { airOver, type PilotHost } from '../sea/missile/pilot';
import { setHelps } from '@/render/air';
import { DRIFT_CALM } from './calm';
import { liftsOver, type Lift, type Sky } from './clouds';
import { bombOn, flyPlane, found, letGo, lifted, planeAt, setsDown, toward, turnTo, wouldLand, type Bomb, type Plane } from './fly';
import { Gunners, GUNNERY, type Gunner } from './guns';
import { learns, lessonBomb, lessonFor, STEPS, type Lesson } from './lesson';
import type { Back } from './planes.rules';
import { keysLift, mouseLift } from './invert';
import { createZoom, ZOOM } from './zoom';
import { alongStrip, offStrip, onStrip, STRIP, type Strip } from './strip';

/** The eye behind each: how far back, how high over, its lens (degrees; pushed). */
const EYE: Readonly<Record<PlaneKind, { back: number; over: number; fov: number; wide: number }>> = {
  glider: { back: 4.7, over: 1.9, fov: 66, wide: 80 },
  biplane: { back: 5.2, over: 1.9, fov: 68, wide: 88 },
  blimp: { back: 9.5, over: 3.6, fov: 62, wide: 66 },
};
export const PILOTING = {
  /** Seconds between two bombs, and between two bullets; how fast a bullet flies, how long. */
  drops: 0.28,
  bullets: 0.09,
  bullet: { speed: 70, life: 0.75 },
  /** Low over the strip (world units over its ground; columns from its edge) she sets down, once she has been this far off or this long up. */
  land: { high: 5.2, near: 1.4, off: 16, after: 4 },
  /** Seconds to come down onto it, to roll in, and to turn round. */
  down: 1.7,
  roll: 1.5,
  turn: 1.1,
  /** Seconds a meadow or the water, and her coming apart, are watched. */
  rests: 1.7,
  watch: 2.6,
} as const;
/** Coming down out of control: how steep (degrees), how fast (columns a second), how quick she spins (degrees a second), and seconds at most. */
const FALL = { nose: -58, speed: { glider: 12, biplane: 15, blimp: 7 }, spins: { glider: 250, biplane: 300, blimp: 45 }, most: 6 } as const;
const NO_GUNS: readonly Gunner[] = [];

export interface Dropped {
  b: Bomb;
  t: number;
  dir: [number, number];
  /** The gun or ship it finds. */
  to?: string;
}
export interface Bullet {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
}
export interface Aloft {
  kind: PlaneKind;
  strip: Strip;
  phase: 'stand' | 'run' | 'flight' | 'land' | 'down' | 'fall' | 'lost';
  /** Seconds into the phase. */
  t: number;
  p: Plane;
  /** How large she is drawn (1: as she is). */
  big: number;
  bombs: number;
  /** Hits she can still take. */
  whole: number;
  /** Where a bomb let go now would come down (`to`: on this gun or ship); null: none left, or not flying. */
  mark: { x: number; y: number; z: number; to?: string } | null;
  /** (Fighting 49) What is shot at her: the rings, the shells and the bursts. */
  flak: Gunners;
  guns: readonly Gunner[];
  /** Where the eye is. */
  eye: readonly [number, number, number];
  /** Her first flight's steps; null: she knows. */
  lesson: Lesson | null;
  bullets: Bullet[];
  /** Bullets fired and hits taken so far (heard as they grow); where the last bullet struck. */
  fired: number;
  hurt: number;
  struck: { x: number; y: number; z: number; n: number } | null;
  /** Clouds that lifted her so far, the seconds the last one gave, and how long ago. */
  lifts: number;
  gave: number;
  since: number;
  /** The clouds that lift, near her. */
  clouds: readonly Lift[];
  /** What she met as she came down. */
  met: Touched | null;
  /** (A landing) From where and how she came. */
  from: { x: number; y: number; z: number; heading: number; speed: number; pitch: number; bank: number; toward: 1 | -1 } | null;
}
export interface SkyNow {
  on: Aloft | null;
  drops: Dropped[];
}
const skies = new WeakMap<LifeStage, SkyNow>();
/** The plane she flies now, or null; and bombs falling. */
export const flyingOn = (stage: LifeStage): Aloft | null => skies.get(stage)?.on ?? null;
export const fallingOn = (stage: LifeStage): readonly Dropped[] => skies.get(stage)?.drops ?? [];

export interface SkyHost extends Pick<PilotHost, 'stage' | 'size' | 'height' | 'world' | 'ahead'> {
  hulls(): readonly Hull[];
  guns(): readonly Gunner[];
  launch(kind: PlaneKind): boolean;
  back(kind: PlaneKind, how: Back): void;
  bomb(p: { x: number; y: number; z: number; dir: [number, number]; struck: Touched }): void;
  bullet(p: { x: number; y: number; z: number }): string | null;
  /** The mouse was let go by the player: its next press only takes it back. */
  freed(): boolean;
  /** She has not flown before: she is shown how. And: it is over, never again. */
  learns(): boolean;
  taught(): void;
  /** The keys, said for a moment (her first flights), or null. */
  keys(kind: PlaneKind): string | null;
  /** She flew from her carrier: the way back to its helm, or null (it is gone). */
  aboard?(): { id: JobId; target: unknown } | null;
  again: string;
}
export interface PlaneJob extends Job<{ kind: PlaneKind; strip: Strip }> {
  readonly on: Aloft | null;
  tick(dt: number): void;
  /** A bomb, from the picture of them (a phone). */
  drop(): void;
  /** Leaves the lesson. False: there is none. */
  skip(): boolean;
}

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const DEG = Math.PI / 180;
/** A finger's tap (the mouse's own click is its press). */
const touching = (i: JobInput): boolean => (i as { touch?: boolean }).touch === true;
const zoom = createZoom();
const NO_HANDS = { x: 0, y: 0, dx: 0, dy: 0, boost: false };

export function createPlaneJob(host: SkyHost): PlaneJob {
  const sky: SkyNow = { on: null, drops: [] };
  skies.set(host.stage, sky);
  const over = airOver(host);
  /** (The strip is open air down to its paving, the hangar a wall as high as its square.) */
  const air: Air = { ...over, solid: (x, y, z) => over.solid(x, y, z) && !(sky.on && offStrip(sky.on.strip, x, z) === 0 && alongStrip(sky.on.strip, x, z).along > STRIP.shed - 0.5) };
  let ctx: JobContext | null = null;
  let camYaw = 0, camPitch = 0, beside = 1, aside = 0, fov = 66, roll = 0, clock = 0, sinceDrop = 9, sinceBullet = 9, pressed = true, looked = -9, away = false, asked = false, joinFrom: EyePose | null = null, last: EyePose | null = null, joinT = 9;
  let lifts: Sky | null = null;
  /** What of its way back the eye has free of walls and hills. */
  let room = 1;
  const gunners = new Gunners();
  /** How hard she is shaken (0 to 1), and thrown aside (columns a second). */
  let shaken = 0, thrown: [number, number, number] = [0, 0, 0];

  const to = (o: Aloft, phase: Aloft['phase']): void => void Object.assign(o, { phase, t: 0, mark: null });
  const floorOf = (o: Aloft): number => o.strip.y + RUNWAY_FLOOR + PLANES[o.kind].stands;
  const drop = (o: Aloft): void => {
    if (o.phase !== 'flight' || o.bombs <= 0 || sinceDrop < PILOTING.drops || o.t < 0.3) return;
    o.bombs--;
    sinceDrop = 0;
    const [fx, , fz] = noseOf({ heading: o.p.heading, pitch: 0 });
    sky.drops.push({ b: letGo(o.p), t: 0, dir: [fx, fz], ...(o.mark?.to ? { to: o.mark.to } : {}) });
  };
  /** (Fighting 49) The enemy's guns at her: what bursts near her costs her, throws her aside and shakes the eye. */
  const flak = (o: Aloft, dt: number): void => {
    const p = o.p, open = o.phase === 'flight' && p.age > GUNNERY.from && !o.lesson, hit = gunners.step(p, (o.guns = o.phase === 'flight' || gunners.rounds.length ? host.guns() : NO_GUNS), open, dt);
    if (hit && o.phase === 'flight') {
      const was = Math.ceil(o.whole - 1e-6);
      o.whole = Math.max(0, o.whole - hit.harm);
      if (o.whole < 1e-6) o.whole = 0;
      o.hurt += was - Math.ceil(o.whole - 1e-6);
      shaken = Math.max(shaken, hit.shake);
      thrown = [thrown[0] + hit.x, thrown[1] + hit.y, thrown[2] + hit.z];
      const h = p.heading * DEG, side = hit.x * Math.cos(h) - hit.z * Math.sin(h), heavy = o.kind === 'blimp' ? 0.35 : 1;
      p.bank += Math.max(-0.7, Math.min(0.7, side * 0.12)) * heavy;
      p.turning -= Math.max(-40, Math.min(40, side * 6)) * heavy;
      p.lifting += Math.max(-40, Math.min(40, hit.y * 6)) * heavy;
    }
    const k = Math.exp(-dt / 0.22), l = Math.hypot(...thrown);
    shaken *= Math.exp(-dt / 0.28);
    if (l < 0.05) return;
    // (Thrown aside, never into a wall.)
    const to = Math.min(1, 7 / l) * dt * (o.kind === 'blimp' ? 0.5 : 1), x = p.x + thrown[0] * to, y = Math.min(p.how.high, p.y + thrown[1] * to), z = p.z + thrown[2] * to;
    if (o.phase === 'flight' && !touches(air, x, y, z)) Object.assign(p, { x, y, z });
    thrown = [thrown[0] * k, thrown[1] * k, thrown[2] * k];
  };
  /** Her guns: two streams that meet ahead of her nose. */
  const shoot = (o: Aloft): void => {
    if (!o.p.how.guns || sinceBullet < PILOTING.bullets) return;
    sinceBullet = 0;
    const p = o.p, n = noseOf(p), h = p.heading * DEG, s = o.fired++ % 2 ? 1 : -1, v = PILOTING.bullet.speed + p.speed;
    o.bullets.push({ x: p.x + n[0] * 1.1 + Math.cos(h) * 0.14 * s, y: p.y + n[1] * 1.1 + 0.2, z: p.z + n[2] * 1.1 - Math.sin(h) * 0.14 * s, vx: n[0] * v, vy: n[1] * v - 1.2, vz: n[2] * v, t: 0 });
  };
  const bullets = (o: Aloft, dt: number): void => {
    if (!o.bullets.length) return;
    o.bullets = o.bullets.filter((b) => {
      b.t += dt;
      const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy, b.vz) * dt) / 0.8));
      for (let i = 0; i < n; i++) {
        b.x += (b.vx * dt) / n;
        b.y += (b.vy * dt) / n;
        b.z += (b.vz * dt) / n;
        if (host.bullet(b) !== null || b.y < SEA_Y || air.solid(b.x, b.y, b.z) || b.y < air.ground(Math.floor(b.x), Math.floor(b.z)) * CELL_H) {
          o.struck = { x: b.x, y: Math.max(SEA_Y, b.y), z: b.z, n: (o.struck?.n ?? 0) + 1 };
          return false;
        }
      }
      return b.t < PILOTING.bullet.life;
    });
  };
  const chase = (o: Aloft, dt: number): EyePose => {
    const p = o.p, e = EYE[o.kind], k = 1 - Math.exp(-dt / (o.kind === 'blimp' ? 0.3 : 0.15)), calm = DRIFT_CALM();
    const ground = o.phase === 'stand' || o.phase === 'run' || o.phase === 'land', stays = o.phase === 'lost' || o.phase === 'down' || o.phase === 'fall';
    if (!stays) camYaw = (camYaw + turnTo(camYaw, p.heading) * k * (o.phase === 'land' ? 0.45 : 1) + 360) % 360;
    camPitch += ((stays || ground ? -4 : p.pitch) - camPitch) * k;
    const fast = Math.max(0, Math.min(1.2, (p.speed - p.how.pace) / Math.max(4, p.how.dive - p.how.pace)));
    fov += (e.fov + (e.wide - e.fov) * fast - fov) * (1 - Math.exp(-dt / 0.35));
    roll += ((stays || ground || calm ? 0 : (p.bank / DEG) * 0.32) - roll) * (1 - Math.exp(-dt / 0.2));
    const n = noseOf({ heading: camYaw, pitch: camPitch * 0.8 }), high = Math.max(0, p.y - SEA_Y);
    const eyeAt = (off: number, z = 1 + (zoom.now - 1) * room): [number, number, number] => {
      const back = (e.back + 0.8 * fast) * z + 5 * off;
      return [p.x - n[0] * back, p.y - n[1] * back + (e.over + Math.min(1.6, 0.07 * Math.max(0, high - 6))) * z + 3 * off, p.z - n[2] * back];
    };
    // (Drawn far back, it stays on her side of a wall or a hill: in at once, out again slowly.)
    if (zoom.now > 1.02) {
      const steps = Math.ceil((zoom.now - 1) * e.back);
      let free = 1;
      for (let i = 1; i <= steps; i++) {
        const [ax, ay, az] = eyeAt(0, 1 + ((zoom.now - 1) * i) / steps);
        if (!over.solid(ax, ay - 0.3, az) && air.ground(Math.floor(ax), Math.floor(az)) * CELL_H < ay - 0.4) continue;
        free = (i - 1) / steps;
        break;
      }
      room += (free - room) * (1 - Math.exp(-dt / (free < room ? 0.07 : 0.7)));
    } else room = 1;
    // (Far off she is drawn a little larger, so that she still reads over a busy town.)
    o.big = 1 + ZOOM.big * (zoom.now - 1) * room * (ground ? 0 : 1);
    // (As she ends the eye draws back from her, and stops where a wall would come between.)
    if (!stays) aside = 0;
    else if (aside < 1) {
      const next = Math.min(1, aside + dt * 0.62), [ax, ay, az] = eyeAt(Math.min(1, next + 0.14));
      if (!over.solid(ax, ay, az) && !over.solid(ax, ay - 0.6, az)) aside = next;
    }
    const [x, y0, z] = eyeAt(aside);
    let y = y0, rose = 0;
    // (On a deck, over her bridge and funnel, never in or behind them.)
    if (o.strip.deck && ground) {
      const q = alongStrip(o.strip, x, z), near = smooth((q.side - 0.2) / 1.6) * smooth((q.along + 5) / 4) * smooth((16 - q.along) / 4);
      rose = 3.4 * near;
    }
    const low = y;
    y += rose;
    y = Math.max(y, SEA_Y + 0.6, air.ground(Math.floor(x), Math.floor(z)) * CELL_H + 0.8);
    for (let i = 0; i < 24 && over.solid(x, y - 0.3, z); i++) y += 0.4;
    const [fx, , fz] = noseOf({ heading: p.heading, pitch: 0 }), look = ground ? 9 : 8 + 7 * Math.min(1, high / 14);
    // (A burst near her shakes the eye, not where less is to move.)
    const jolt = calm ? 0 : shaken * shaken, jy = Math.sin(clock * 71) * jolt * 2.2, jp = Math.cos(clock * 59) * jolt * 2.6;
    const flat = Math.max(1, Math.hypot(x - p.x, z - p.z)), lookDown = (from: number, by: number): number => (Math.atan2(from + by - p.y, flat) - Math.atan2(from - p.y, flat)) / DEG;
    const behind: EyePose = { eye: [x, y, z], yaw: camYaw + jy, pitch: camPitch * 0.8 - look - lookDown(low, rose) - (stays ? Math.min(12, o.t * 8) : 0) + jp, fov, roll: roll + Math.sin(clock * 47) * jolt * 5, stream: [p.x + fx * 30, p.z + fz * 30, 0] };
    // (By the hangar there is no room behind her: she is seen from her side, and the eye swings in behind her as she runs.)
    const at = alongStrip(o.strip, p.x, p.z).along, want = o.phase === 'stand' ? 1 : o.phase === 'run' ? 1 - Math.min(1, Math.max(0, (at - STRIP.stand) / 4.2)) : o.phase === 'land' && o.t > PILOTING.down + PILOTING.roll * 0.4 ? 1 : 0;
    beside += (want - beside) * (1 - Math.exp(-dt / (o.phase === 'land' ? 0.5 : 0.16)));
    if (beside < 0.004) return behind;
    const s = o.strip, big = o.kind === 'blimp' ? 1.9 : 1, k1 = smooth(beside), mid = PLANES[o.kind].top * 0.4;
    const off = (s.deck ? -4 : 4) * big, ex = p.x + s.ax * 1.2 * big - s.az * off, ez = p.z + s.az * 1.2 * big + s.ax * off, ey = p.y + 1.5 * big;
    const dx = p.x + s.ax * 1.3 * big - ex, dz = p.z + s.az * 1.3 * big - ez, side: number = Math.atan2(-dx, -dz) / DEG, down = Math.atan2(p.y + mid - ey, Math.hypot(dx, dz)) / DEG;
    // (Round her, never through her.)
    const a0 = Math.atan2(x - p.x, z - p.z), a1 = Math.atan2(ex - p.x, ez - p.z), d0 = Math.hypot(x - p.x, z - p.z), d1 = Math.hypot(ex - p.x, ez - p.z);
    const a = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * k1, d = d0 + (d1 - d0) * k1;
    return { ...behind, eye: [p.x + Math.sin(a) * d, y + (ey - y) * k1, p.z + Math.cos(a) * d], yaw: camYaw + turnTo(camYaw, side) * k1, pitch: behind.pitch + (down - behind.pitch) * k1, fov: fov + (54 - fov) * k1, roll: roll * (1 - k1) };
  };
  const show = (o: Aloft, dt: number): void => {
    let pose = chase(o, dt);
    joinT += dt;
    if (joinFrom && joinT < 0.6) {
      const f = joinFrom, k = smooth(joinT / 0.6), to_ = pose;
      pose = { ...to_, eye: [0, 1, 2].map((i) => f.eye[i]! + (to_.eye[i]! - f.eye[i]!) * k) as [number, number, number], yaw: f.yaw + turnTo(f.yaw, to_.yaw) * k, pitch: f.pitch + (to_.pitch - f.pitch) * k, fov: f.fov + (to_.fov - f.fov) * k };
    }
    last = pose;
    o.eye = pose.eye;
    ctx?.eye(pose);
  };
  const cut = (): void => void ((joinFrom = last), (joinT = 0));

  /** She sets down on the strip: whichever way along it is nearer her own. */
  const land = (o: Aloft): void => {
    const p = o.p, toward = Math.abs(turnTo(p.heading, o.strip.heading)) <= 90 ? 1 : -1;
    o.from = { x: p.x, y: p.y, z: p.z, heading: p.heading, speed: p.speed, pitch: p.pitch, bank: p.bank, toward };
    to(o, 'land');
    host.back(o.kind, 'strip');
    // (Landed, however far she got: that was the lesson.)
    if (o.lesson) {
      Object.assign(o.lesson, { step: 'land', done: STEPS.length, since: 0 });
      host.taught();
    }
  };
  const landing = (o: Aloft, dt: number): void => {
    const p = o.p, f = o.from!, s = o.strip, floor = floorOf(o), way = f.toward > 0 ? s.heading : (s.heading + 180) % 360;
    // Her wheels meet the paving in its middle; she rolls out her way, then in to where she stands, and turns to the open strip.
    const touch = onStrip(s, f.toward > 0 ? 5.2 : 8.4), end = onStrip(s, f.toward > 0 ? 9.6 : 5), stand = onStrip(s, STRIP.stand), was = { x: p.x, z: p.z };
    if (o.t < PILOTING.down) {
      const u = o.t / PILOTING.down, d = Math.hypot(touch.x - f.x, touch.z - f.z), l = Math.max(4, d), h = f.heading * DEG;
      const m0 = [-Math.sin(h) * l, -Math.cos(h) * l], m1 = [s.ax * f.toward * l * 0.9, s.az * f.toward * l * 0.9];
      const a = 2 * u ** 3 - 3 * u ** 2 + 1, b = u ** 3 - 2 * u ** 2 + u, c = -2 * u ** 3 + 3 * u ** 2, e = u ** 3 - u ** 2;
      p.x = a * f.x + b * m0[0]! + c * touch.x + e * m1[0]!;
      p.z = a * f.z + b * m0[1]! + c * touch.z + e * m1[1]!;
      p.y = f.y + (floor - f.y) * smooth(u);
      const dx = p.x - was.x, dz = p.z - was.z;
      if (Math.hypot(dx, dz) > 1e-3) p.heading = (p.heading + turnTo(p.heading, Math.atan2(-dx, -dz) / DEG) * Math.min(1, dt * 9) + 360) % 360;
      p.pitch += ((u < 0.6 ? -8 : 5) - p.pitch) * Math.min(1, dt * 6);
      p.bank += (0 - p.bank) * Math.min(1, dt * 5);
      p.speed = f.speed + (6 - f.speed) * u;
      return;
    }
    const r = (o.t - PILOTING.down) / PILOTING.roll;
    p.y = floor;
    p.pitch += (0 - p.pitch) * Math.min(1, dt * 7);
    p.bank += (0 - p.bank) * Math.min(1, dt * 7);
    if (r < 1) {
      const k = 1 - (1 - r) ** 2;
      p.x = touch.x + (end.x - touch.x) * k;
      p.z = touch.z + (end.z - touch.z) * k;
      p.heading = (p.heading + turnTo(p.heading, way) * Math.min(1, dt * 8) + 360) % 360;
      p.speed = 6 * (1 - r);
      return;
    }
    // Back to her place by the hangar, her nose to the open strip.
    const q = smooth((o.t - PILOTING.down - PILOTING.roll) / PILOTING.turn);
    p.speed = 0;
    p.x = end.x + (stand.x - end.x) * q;
    p.z = end.z + (stand.z - end.z) * q;
    p.heading = (way + (f.toward > 0 ? 0 : 180 * q) + 360) % 360;
    if (q >= 1) {
      p.heading = s.heading;
      stands(o, false);
    }
  };
  const stands = (o: Aloft, first: boolean): void => {
    const at = onStrip(o.strip, STRIP.stand);
    o.p = planeAt(o.kind, at.x, floorOf(o), at.z, o.strip.heading);
    Object.assign(o, { bombs: o.p.how.bombs, whole: o.p.how.hits, bullets: [], met: null, from: null });
    gunners.clear();
    to(o, 'stand');
    asked = first;
    o.lesson = null;
    away = false;
    if (!first) ctx?.hint(host.again);
  };
  /** Shot through: she is hers no more, and comes down where she will. */
  const falls = (o: Aloft): void => {
    cut();
    to(o, 'fall');
    host.back(o.kind, 'lost');
  };
  const falling = (o: Aloft, dt: number): void => {
    const p = o.p, k = 1 - Math.exp(-dt / 0.55), spin = FALL.spins[o.kind];
    p.pitch += (FALL.nose - p.pitch) * k;
    p.speed += (FALL.speed[o.kind] - p.speed) * k;
    p.bank += ((spin * Math.PI) / 180) * Math.min(1, o.t / 0.6) * dt;
    p.heading = (p.heading + spin * 0.12 * dt + 360) % 360;
    const n = noseOf(p), way = p.speed * dt, m = Math.max(1, Math.ceil(way / 0.3));
    for (let i = 0; i < m; i++) {
      p.x += (n[0] * way) / m;
      p.y += (n[1] * way) / m;
      p.z += (n[2] * way) / m;
      const met = touches(air, p.x, p.y, p.z);
      if (met || o.t > FALL.most) {
        o.met = met ?? 'sea';
        return to(o, 'lost');
      }
    }
  };
  const goes = (o: Aloft, how: Back, phase: 'down' | 'lost', met: Touched | null): void => {
    o.met = met;
    cut();
    to(o, phase);
    host.back(o.kind, how);
  };

  const api: PlaneJob = {
    id: 'plane',
    freePointer: true,
    keyLeaves: true,
    get on() {
      return sky.on;
    },
    drop: () => void (sky.on && drop(sky.on)),
    skip() {
      const o = sky.on;
      if (!o?.lesson) return false;
      o.lesson = null;
      host.taught();
      ctx?.hint(host.keys(o.kind));
      return true;
    },
    then: () => (sky.on?.strip.deck ? (host.aboard?.() ?? null) : null),
    start(c, { kind, strip }) {
      ctx = c;
      const at = onStrip(strip, STRIP.stand);
      const o: Aloft = { kind, strip, phase: 'stand', t: 0, p: planeAt(kind, at.x, 0, at.z, strip.heading), big: 1, bombs: 0, whole: 1, mark: null, flak: gunners, guns: NO_GUNS, eye: [at.x, 0, at.z], lesson: null, bullets: [], fired: 0, hurt: 0, struck: null, lifts: 0, gave: 0, since: 99, clouds: [], met: null, from: null };
      sky.on = o;
      lifts = liftsOver(host.size, air.ground, strip);
      setHelps(lifts.near);
      stands(o, true);
      zoom.begin('plane');
      room = 1;
      camYaw = strip.heading;
      camPitch = -4;
      fov = EYE[kind].fov;
      roll = 0;
      beside = 1;
      joinFrom = null;
      pressed = true;
      looked = -9;
      shaken = 0;
      thrown = [0, 0, 0];
      host.ahead(at.x + strip.ax * 30, at.z + strip.az * 30, 40);
      show(o, 0);
      return true;
    },
    step(dt, input: JobInput) {
      const o = sky.on;
      if (!o || !ctx) return;
      const p = o.p, freed = host.freed();
      clock += dt;
      o.t += dt;
      sinceDrop += dt;
      sinceBullet += dt;
      // A press (one that only takes the freed mouse back is none).
      const press = !!input.button && !freed, click = (press && !pressed) || (!!input.click && touching(input));
      pressed = !!input.button || freed;
      if (o.phase === 'stand') {
        // (On a deck she goes where the ship goes.)
        if (o.strip.deck) Object.assign(p, onStrip(o.strip, STRIP.stand), { y: floorOf(o), heading: o.strip.heading });
        // (Her first run waits for the view to come down behind her.)
        if (asked ? o.t > 1.35 : o.t > 0.4 && (input.moveY > 0.4 || click || !!input.space)) {
          if (!host.launch(o.kind)) return ctx.leave();
          if (host.learns() && !o.strip.deck) o.lesson = lessonFor(p, o.strip, air.ground, host.size);
          ctx.hint(o.lesson ? null : host.keys(o.kind));
          to(o, 'run');
        }
      } else if (o.phase === 'run') {
        const how = p.how, u = Math.min(1, o.t / how.run), at = onStrip(o.strip, STRIP.stand + (how.off - STRIP.stand) * u * u);
        p.speed = (2 * (how.off - STRIP.stand) * u) / how.run;
        p.x = at.x;
        p.z = at.z;
        // (Her tail comes up; a blimp lifts as she gathers way.)
        p.y = floorOf(o) + (o.kind === 'blimp' ? 1.2 * u * u : 0);
        p.pitch = o.kind === 'blimp' ? 8 * u : -2 * Math.sin(u * Math.PI);
        if (u >= 1) {
          p.pitch = 4;
          to(o, 'flight');
        }
      } else if (o.phase === 'flight') {
        air.hulls = host.hulls();
        if (clock - looked > 0.5) {
          looked = clock;
          const [fx, , fz] = noseOf({ heading: p.heading, pitch: 0 });
          host.ahead(p.x + fx * 34, p.z + fz * 34, 44);
        }
        if (o.t > 9) ctx.hint(null);
        // (While she learns, her time stands still and her bombs do not run out.)
        if (o.lesson && o.lesson.step !== 'land') {
          p.left = Math.max(p.left, p.how.time);
          p.helped = 0;
          if (o.bombs === 0) o.bombs = p.how.bombs;
        }
        if (o.lesson) learns(o.lesson, p, o.lifts, dt);
        const met = flyPlane(p, freed ? NO_HANDS : { x: input.moveX, y: keysLift(p, input.moveY), dx: input.dx, dy: mouseLift(input.dy), boost: !!input.push }, air, dt);
        const was = o.whole;
        flak(o, dt);
        if (input.space || (click && !p.how.guns)) drop(o);
        if (p.how.guns && input.fire && !freed && !met) shoot(o);
        o.mark = o.bombs > 0 ? wouldLand(p, air) : null;
        const it = o.mark && !o.lesson ? found(o.mark, o.guns) : null;
        if (it) o.mark = { x: it.x, y: it.deck ? SEA_Y : it.y, z: it.z, to: it.id };
        const off = offStrip(o.strip, p.x, p.z);
        away ||= off > PILOTING.land.off || p.age > PILOTING.land.after;
        if (o.whole <= 0 && was > 0) falls(o);
        else if (away && off < PILOTING.land.near && p.y < o.strip.y + PILOTING.land.high && alongStrip(o.strip, p.x, p.z).along > 0) land(o);
        else if (met) {
          const soft = setsDown(p, met, air.ground(Math.floor(p.x), Math.floor(p.z)));
          goes(o, soft ? 'fetched' : 'lost', soft ? 'down' : 'lost', met);
        }
      } else if (o.phase === 'land') landing(o, dt);
      else if (o.phase === 'fall') falling(o, dt);
      else if (o.phase === 'down') {
        const [fx, , fz] = noseOf({ heading: p.heading, pitch: 0 }), run = p.speed * dt, floor = Math.max(SEA_Y, air.ground(Math.floor(p.x), Math.floor(p.z)) * CELL_H), k = 1 - Math.exp(-dt / 0.2);
        if (!air.solid(p.x + fx * run, p.y + 0.4, p.z + fz * run) && air.ground(Math.floor(p.x + fx * run), Math.floor(p.z + fz * run)) * CELL_H <= p.y + 0.2) {
          p.x += fx * run;
          p.z += fz * run;
        }
        p.y += (floor + (floor > SEA_Y ? PLANES[o.kind].stands : 0.12 + 0.05 * Math.sin(o.t * 4)) - p.y) * k;
        p.speed *= Math.exp(-dt * 2.6);
        p.pitch += (0 - p.pitch) * k;
        p.bank += ((floor > SEA_Y ? 0 : 0.07 * Math.sin(o.t * 3)) - p.bank) * k;
        if (o.t > PILOTING.rests) return ctx.leave();
      } else if (o.t > PILOTING.watch) return ctx.leave();
      if (lifts) {
        const met = lifts.step(p, clock, dt, o.phase === 'flight');
        o.since += dt;
        if (met) Object.assign(o, { lifts: o.lifts + 1, gave: Math.round(lifted(p)), since: 0 });
        if (o.clouds !== lifts.near) setHelps((o.clouds = lifts.near));
      }
      if (o.phase !== 'flight') flak(o, dt);
      bullets(o, dt);
      zoom.step(input.wheel ?? 0, dt);
      show(o, dt);
    },
    tick(dt) {
      if (!sky.drops.length) return;
      air.hulls = host.hulls();
      const guns = sky.drops.some((d) => d.to) ? host.guns() : NO_GUNS;
      sky.drops = sky.drops.filter((d) => {
        d.t += dt;
        const it = d.to ? guns.find((g) => g.id === d.to) : null;
        if (it) toward(d.b, it);
        const n = Math.max(1, Math.ceil(dt / 0.02));
        for (let i = 0; i < n; i++) {
          const met = bombOn(d.b, air, dt / n);
          if (!met) continue;
          if (sky.on?.lesson) lessonBomb(sky.on.lesson, d.b.x, d.b.z);
          host.bomb({ x: d.b.x, y: Math.max(SEA_Y, d.b.y), z: d.b.z, dir: d.dir, struck: met });
          return false;
        }
        return d.t < 9;
      });
    },
    end() {
      const o = sky.on;
      sky.on = null;
      lifts = null;
      setHelps(null);
      ctx = null;
      last = joinFrom = null;
      // (Called home out of the air: she is fetched.)
      if (o?.lesson) host.taught();
      if (o && (o.phase === 'run' || o.phase === 'flight')) host.back(o.kind, o.phase === 'run' ? 'strip' : 'fetched');
    },
  };
  return api;
}
