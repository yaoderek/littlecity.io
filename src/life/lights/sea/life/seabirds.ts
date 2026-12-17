// The sea's gulls (Look 03): the Free game's own gull, nothing drawn anew. Its body is the 'gull' actor's mesh
// (src/parts/actors/birds/gull.part.ts), its wings the two 'bird-wing' instances that beat about its shoulders
// (src/life/birds/flight.ts `Wings`), and it flies as the harbour's gulls fly (src/life/birds/gull.behaviour.ts):
// a circle that drifts and breathes, banking into the turn through `steer`, gliding with a few slow beats now and
// then, and every so often spiralling down onto the water to sit, bob and look about before it climbs away.
// Travel is smooth; the wing beat and the sitting bird's looks are on twos (src/life/MOTION.md).
//
// The harbour's gull is tied to a town's docks and perches, so its rhythm is written out again here over open water;
// every number is the harbour gull's own (src/style/birds.ts).

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { BIRDS } from '@/style/birds';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { attitude, steer, Wings, type Attitude } from '@/life/birds/flight';
import { arc, easeInOut, lerp } from '@/life/motion/ease';
import { fly } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';

const TAU = Math.PI * 2;
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const spot = { x: 0, y: 0, z: 0 };

type Mode = 'fly' | 'land' | 'sit' | 'rise';

export interface WheelOptions {
  /** May it come down and sit on the water (not over a boiling shoal, not a tern). Default true. */
  sits?: boolean;
  /** Higher or lower than a harbour gull flies (added, world units). */
  lift?: number;
  /** Its circle wider or tighter (a factor on the harbour gull's). */
  wide?: number;
  /** Her ship: it climbs over her masts as a harbour gull climbs over what stands under its circle. */
  over?: { x: number; z: number } | null;
}

/** One gull over the sea. Make it once, `wheel` or `flyTo` it every frame it is seen, `hide` it when it is not. */
export class SeaGull {
  private readonly body: InstanceHandle;
  private readonly wings: Wings;
  private readonly a: Attitude = attitude();
  private readonly m: Mat4 = new Array<number>(16).fill(0);
  private readonly seed: number;
  private readonly phase: number;
  private readonly p1: number;
  private readonly p2: number;
  private readonly p3: number;
  private readonly dir: number;
  private readonly radius: number;
  private readonly height: number;
  private t: number;
  private theta: number;
  private drawn = NaN;
  private wing = 0.16;
  private shown = false;
  private mode: Mode = 'fly';
  private modeT = 0;
  private modeLen: number;
  private n = 0;
  /** Where it sits, and where a climb began. */
  private px = 0;
  private pz = 0;
  private sx = 0;
  private sy = 0;
  private sz = 0;
  private look = 0;
  private lookFrom = 0;
  private lookAt = 0;
  private lookStart = 0;
  private nextLook = 0;
  /** Seconds of hard beating still to come. */
  flurry = 0;

  constructor(stage: LifeStage, seed: number, index = 0, count = 1) {
    this.seed = seed;
    const r = (k: string): number => rand(seed, 'sea-gull', k);
    this.body = stage.spawn({ actor: 'gull' }, HIDDEN);
    this.wings = new Wings(stage, 'gull');
    this.phase = r('twos');
    this.t = r('clock') * 40;
    this.theta = (index / Math.max(1, count) + r('theta') * 0.6) * TAU;
    this.dir = r('dir') < 0.3 ? -1 : 1;
    this.p1 = r('p1') * TAU;
    this.p2 = r('p2') * TAU;
    this.p3 = r('p3') * TAU;
    this.radius = BIRDS.gullRadius + BIRDS.gullRadiusMore * r('radius');
    this.height = BIRDS.gullHeight + BIRDS.gullHeightMore * r('height');
    this.modeLen = BIRDS.gullAloft * (0.25 + r('first'));
  }

  private chance(k: string): number {
    return rand(this.seed, 'sea-gull', k, this.n++);
  }

  /** Where its circle round (cx, cz) is at its clock and angle (into `spot`). */
  private orbit(cx: number, cz: number, o: WheelOptions): void {
    const t = this.t;
    const r = this.radius * (o.wide ?? 1) * (1 + 0.16 * Math.sin(0.21 * t + this.p1));
    spot.x = cx + 0.5 * Math.sin(0.083 * t + this.p2) + r * Math.cos(this.theta) * (1 + 0.12 * Math.sin(0.13 * t + this.p3));
    spot.z = cz + 0.5 * Math.cos(0.061 * t + this.p3) + r * Math.sin(this.theta);
    spot.y = SEA_Y + this.height + (o.lift ?? 0) + 0.2 * Math.sin(0.37 * t + this.p1) + 0.1 * Math.sin(0.9 * t + this.p2);
    if (o.over) {
      const near = Math.max(0, 1 - Math.hypot(spot.x - o.over.x, spot.z - o.over.z) / 4.5);
      spot.y += 3.2 * near * near * (3 - 2 * near);
    }
  }

  /** Seen again after being hidden: it is where it is, with no sweep from where it last was. */
  private appear(yaw: number): void {
    if (this.shown) return;
    this.shown = true;
    this.a.moving = false;
    this.a.yaw = yaw;
    this.a.pitch = this.a.roll = 0;
    this.drawn = NaN;
  }

  /** The wing's lift for this drawing: mostly a glide, with a few slow beats; hard beating when it must work. */
  private wingAt(q: number, working: boolean): number {
    if (working) return 0.1 + 0.62 * Math.sin(TAU * 3 * q + this.p1);
    const cycle = (q + this.p3 * 2) % (5.5 + this.p1 * 0.4);
    if (cycle < 1.15) return 0.14 + 0.48 * Math.sin(TAU * 2.6 * cycle);
    return 0.17 + 0.05 * Math.sin(q * 1.3 + this.p2);
  }

  private draw(working: boolean, scale: number): void {
    const q = onTwos(this.t, this.phase);
    if (q !== this.drawn) {
      this.drawn = q;
      this.wing = this.wingAt(q, working);
    }
    const b = this.a;
    fly(b.x, b.y, b.z, b.yaw, b.pitch, b.roll, scale, this.m);
    this.body.setMatrix(this.m);
    this.wings.show(true);
    this.wings.pose(this.m, this.wing);
  }

  /**
   * Wheels over the water round (cx, cz) as a harbour gull wheels over its dock: its own radius, height and rhythm,
   * and (unless `sits` is false) now and then down onto the water by the middle to sit a while. `still`: the rough
   * levels keep it on the wing.
   */
  wheel(cx: number, cz: number, dt: number, o: WheelOptions = {}, still = false): void {
    this.t += dt;
    this.modeT += dt;
    this.flurry = Math.max(0, this.flurry - dt);
    const speed = BIRDS.gullSpeed * (0.9 + (0.25 * this.p2) / TAU) * (this.flurry > 0 ? 1.25 : 1);
    const b = this.a;
    const round = (this.dir * speed) / (this.radius * (o.wide ?? 1));
    if (!this.shown) {
      this.orbit(cx, cz, o);
      this.appear(Math.atan2(-Math.sin(this.theta) * this.dir, Math.cos(this.theta) * this.dir));
      if (this.mode !== 'fly') {
        this.mode = 'fly';
        this.modeT = 0;
      }
    }
    if (this.mode === 'sit') {
      // (The water it sat on is the shoal's or the shore's: it keeps its place there, wherever the middle has gone.)
      if (this.modeT >= this.modeLen || o.sits === false) {
        this.sx = b.x;
        this.sy = b.y;
        this.sz = b.z;
        this.mode = 'rise';
        this.modeT = 0;
        this.modeLen = BIRDS.gullRise;
        return;
      }
      const q = onTwos(this.t, this.phase);
      if (q === this.drawn) return; // a sitting bird is one drawing until the next
      this.drawn = q;
      if (this.modeT >= this.nextLook) {
        this.lookFrom = this.look;
        this.lookAt = this.look + (this.chance('look') - 0.5) * 2.6;
        this.lookStart = this.modeT;
        this.nextLook = this.modeT + 1.4 + 2.2 * this.chance('wait');
      }
      this.look = lerp(this.lookFrom, this.lookAt, easeInOut((this.modeT - this.lookStart) / 0.3));
      b.yaw = this.look;
      fly(this.px, SEA_Y + 0.012 * Math.sin(q * 1.7 + this.p1), this.pz, this.look, 0, 0.06 * Math.sin(q * 1.3 + this.p2), 1, this.m);
      this.body.setMatrix(this.m);
      this.wings.show(false);
      return;
    }
    if (this.mode === 'fly') {
      this.theta += round * dt;
      this.orbit(cx, cz, o);
      steer(b, spot.x, spot.y, spot.z, dt);
      if (this.modeT >= this.modeLen) {
        this.modeT = 0;
        if (o.sits !== false && !still && this.flurry <= 0) {
          this.mode = 'land';
          this.modeLen = BIRDS.gullLand * (0.85 + 0.3 * this.chance('land'));
          const a = this.chance('at') * TAU, d = 0.4 + this.chance('out') * 1.2;
          this.px = cx + Math.cos(a) * d;
          this.pz = cz + Math.sin(a) * d;
        } else this.modeLen = BIRDS.gullAloft * (0.5 + this.chance('aloft'));
      }
    } else if (this.mode === 'land') {
      const u = Math.min(1, this.modeT / this.modeLen);
      const w = easeInOut(u);
      this.theta += round * (1 - 0.5 * w) * dt;
      this.orbit(cx, cz, o);
      steer(b, lerp(spot.x, this.px, w), lerp(spot.y, SEA_Y, w) + arc(u) * 0.12, lerp(spot.z, this.pz, w), dt);
      if (u >= 1) {
        b.x = this.px;
        b.y = SEA_Y;
        b.z = this.pz;
        b.pitch = b.roll = 0;
        this.mode = 'sit';
        this.modeT = 0;
        this.modeLen = BIRDS.gullSit * (0.5 + this.chance('sit'));
        this.look = this.lookFrom = this.lookAt = b.yaw;
        this.lookStart = 0;
        this.nextLook = 0.8;
        this.drawn = NaN;
        return;
      }
    } else {
      const u = Math.min(1, this.modeT / this.modeLen);
      const w = easeInOut(u);
      this.theta += round * (0.5 + 0.5 * w) * dt;
      this.orbit(cx, cz, o);
      steer(b, lerp(this.sx, spot.x, w), lerp(this.sy, spot.y, w) + arc(Math.min(1, u * 2.5)) * 0.14 * (1 - u), lerp(this.sz, spot.z, w), dt);
      if (u >= 1) {
        this.mode = 'fly';
        this.modeT = 0;
        this.modeLen = BIRDS.gullAloft * (0.5 + this.chance('aloft'));
      }
    }
    const working = this.flurry > 0 || this.mode === 'rise' || (this.mode === 'land' && this.modeT > this.modeLen * 0.72);
    this.draw(working, 1);
  }

  /** Flies to a place of the caller's choosing this frame (a dive's hover, a climb away): turned and banked by the way it goes. */
  flyTo(x: number, y: number, z: number, dt: number, working = false): void {
    this.t += dt;
    this.appear(this.a.yaw);
    this.mode = 'fly';
    steer(this.a, x, y, z, dt);
    this.draw(working, 1);
  }

  /** Up from (x, y, z) heading `yaw` (out of the water after a plunge) and back to its circle, as a harbour gull climbs off its perch: beating hard. */
  riseFrom(x: number, y: number, z: number, yaw: number): void {
    const b = this.a;
    this.shown = true;
    b.x = this.sx = x;
    b.y = this.sy = y;
    b.z = this.sz = z;
    b.yaw = yaw;
    b.pitch = 0.4;
    b.roll = 0;
    b.moving = false;
    this.mode = 'rise';
    this.modeT = 0;
    this.modeLen = BIRDS.gullRise;
    this.flurry = 1.6;
    this.drawn = NaN;
  }

  /** Wings folded, falling (a plunge after a fish): at (x, y, z), nose down by `pitch`, heading as it was. */
  plunge(x: number, y: number, z: number, pitch: number): void {
    const b = this.a;
    b.x = x;
    b.y = y;
    b.z = z;
    b.pitch = pitch;
    b.roll = 0;
    fly(x, y, z, b.yaw, pitch, 0, 1, this.m);
    this.body.setMatrix(this.m);
    this.wings.show(false);
  }

  /** Where it is now. */
  get at(): Readonly<Attitude> {
    return this.a;
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.body.setMatrix(HIDDEN);
    this.wings.show(false);
  }

  release(): void {
    this.body.release();
    this.wings.release();
  }
}
