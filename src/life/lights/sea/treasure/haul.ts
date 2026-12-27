// The moment at the X (Sea 42): the chest comes up, opens, and what lay in it is held up over it. Owner: Sea.
//
//   0.0   the X is rubbed out; her crew heave on their ropes (./dig.show.ts), the water boils (on a shore the sand flies)
//   1.7   the chest breaks up out of it, streaming, and settles on a heave
//   2.9   it bursts open: light stands out of it, a few notes, gold glints fly, her gold is paid
//   3.3   the thing rises out of the light, growing, turned slowly round for her to see. (Sea 45) Its card comes up, and it is
//         held there till she has said where it goes
//   6.6   it flies to her in an arc and is on her as it lands (../../ships/dress.ts takes it up)
//   7.8   the chest sinks back where it came from
//
// The moon is not carried off: it climbs and stays over its pool (./pool.ts). Everything is drawn from what the game has:
// its splashes and rings, its puffs of dust. Made the first time a chest is hauled up, let go of when she has left.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { MeshBuilder, PATTERN } from '@/gen/mesh';
import { airborne } from '@/gen/airborne';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import { facingCamera } from '@/life/lights/view';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { arc, clamp01, easeIn, easeInOut, easeOut, lerp, pop, settle, span } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { firelightMesh } from '@/life/mischief/meshes';
import { cached } from '@/parts/lights/art';
import { dustPuffMesh } from '@/parts/lights/battle';
import { splash } from '../life/splash';
import { keepsakeMesh } from './keepsakes';
import type { Keepsake, MapDef } from './maps';
import { CHEST, chestBodyMesh, chestLidMesh, moonMesh, shineMesh } from './meshes';
import { HIDDEN } from './trail';

export const HAUL = { up: 1.7, open: 2.9, rise: 3.3, held: 4.5, go: 6.6, there: 7.5, down: 7.8, over: 9.2, size: 1.75, high: 4.1, tall: 2.5 } as const;

/** One glint of gold: a fat four-pointed star, 1 across, flat in its X and Y (turned to the eye as it is posed). */
export function glintMesh(): MeshData {
  return cached('treasure-glint', () => {
    const b = new MeshBuilder({ ink: 'treasure-glint' });
    b.setPattern(airborne(PATTERN.glow)).setColor('#ffd65c').setInk('star');
    const p = (i: number): [number, number, number] => {
      const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.19 : 0.5;
      return [Math.sin(a) * r, Math.cos(a) * r, 0];
    };
    for (let i = 0; i < 8; i++) {
      b.tri([0, 0, 0], p(i + 1), p(i));
      b.tri([0, 0, 0], p(i), p(i + 1));
    }
    return b.build();
  });
}

/** How far a drawing reaches: its lowest and highest point, and half its width. */
const sizes = new Map<string, { lo: number; hi: number; wide: number }>();
export function sizeOfMesh(key: string, m: MeshData): { lo: number; hi: number; wide: number } {
  let s = sizes.get(key);
  if (!s) {
    s = { lo: Infinity, hi: -Infinity, wide: 0 };
    for (let i = 0; i < m.position.length; i += 3) {
      s.lo = Math.min(s.lo, m.position[i + 1]!);
      s.hi = Math.max(s.hi, m.position[i + 1]!);
      s.wide = Math.max(s.wide, Math.hypot(m.position[i]!, m.position[i + 2]!));
    }
    sizes.set(key, s);
  }
  return s;
}

const M: Mat4 = new Array<number>(16).fill(0), L: Mat4 = new Array<number>(16).fill(0), W: Mat4 = new Array<number>(16).fill(0);

export interface HaulWorld {
  /** Where she is, and how high her deck stands. */
  her(): { x: number; z: number; y: number };
  /** The way the player's eye looks (radians, as a pose's yaw): what is held up shows its face to it. */
  eye(): number;
  /** It is on her now; it is over. */
  landed(): void;
  named(): void;
  /** (Sea 45) It is burst open; and she has not said yet where it goes: it is held up. */
  open(): void;
  asking(): boolean;
}

export class Haul {
  t = 0;
  private did = 0;
  private spin = 0;
  /** It was held up for her answer. */
  private held = false;
  private body: InstanceHandle;
  private lid: InstanceHandle;
  private shine: InstanceHandle;
  /** By night, what the open chest's light falls on: her crew, the shore. */
  private warm: InstanceHandle | null = null;
  private lit = false;
  private thing: InstanceHandle | null = null;
  private size = { lo: 0, hi: 1, wide: 1 };
  private yaw: number;
  constructor(
    private stage: LifeStage,
    private fx: Fx,
    readonly def: MapDef,
    readonly at: { x: number; y: number; z: number; land: boolean },
    private w: HaulWorld,
  ) {
    this.body = stage.spawnMesh(chestBodyMesh(), HIDDEN);
    this.lid = stage.spawnMesh(chestLidMesh(), HIDDEN);
    this.shine = stage.spawnMesh(shineMesh(), HIDDEN);
    const mesh = def.thing === 'moonpool' ? moonMesh() : def.thing === 'whale' ? null : keepsakeMesh(def.thing as Keepsake);
    if (mesh) {
      this.thing = stage.spawnMesh(mesh, HIDDEN);
      // (In its own light, as if the chest's shone on it: its colours full, by night too.)
      this.thing.setParams(1, 0, 0, 2);
      this.size = sizeOfMesh(def.thing, mesh);
    }
    // The chest opens toward the eye.
    this.yaw = w.eye() + 0.35;
    soundAt(stage, 'rope', at);
    if (!at.land) wakeRing(stage, at.x, at.z, 0.6, 2.4, 1.4);
  }

  private once(n: number, when: number): boolean {
    if (this.did >= n || this.t < when) return false;
    this.did = n;
    return true;
  }

  private glints(n: number, y: number, wide: number, delay = 0): void {
    const { x, z } = this.at;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, out = wide * (0.5 + 0.5 * ((i * 7) % 5) / 4), high = 1.1 + 0.9 * ((i * 3) % 4) / 3, s = 0.34 + 0.2 * ((i * 5) % 3);
      this.fx.play('treasure-glint', glintMesh, 0.9 + 0.12 * (i % 4), (t, m) => {
        const k = easeOut(t);
        facingCamera(x + Math.cos(a) * out * k, y + high * k - 0.9 * t * t, z + Math.sin(a) * out * k, Math.max(0.001, s * (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8)), m);
      }, delay + (i % 5) * 0.04);
    }
  }

  private dust(n: number): void {
    const { x, y, z } = this.at;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4, s = 0.75 + 0.3 * (i % 3);
      this.fx.play('treasure-dust', dustPuffMesh, 0.9 + 0.15 * (i % 3), (t, m) => {
        const out = 0.5 + 1.5 * easeOut(t);
        place(x + Math.cos(a) * out, y + 0.15 + 0.9 * arc(t * 0.8), z + Math.sin(a) * out, a, Math.max(0.001, s * (1 - t * t)), undefined, undefined, m);
      }, (i % 4) * 0.05);
    }
  }

  /** False: it is over. */
  step(dt: number, seconds: number, day: number): boolean {
    const H = HAUL;
    if (this.t < H.held || !this.w.asking()) this.t = Math.max(this.t + dt, this.t > H.held && this.held ? H.go : 0);
    else this.held = true;
    if (this.t > H.held) this.spin += dt * 0.8;
    const t = this.t, { x, y, z, land } = this.at, S = H.size;
    if (this.once(1, 0.5)) {
      if (land) this.dust(7);
      else splash(this.fx, this.stage, x, z, 0.7);
      soundAt(this.stage, 'splash', this.at);
    }
    if (this.once(2, H.up)) {
      if (land) this.dust(11);
      else {
        splash(this.fx, this.stage, x, z, 1.7);
        soundAt(this.stage, 'splash-big', this.at, { gain: 0.8 });
      }
    }
    if (this.once(3, H.open)) {
      soundAt(this.stage, 'creak', this.at);
      momentOf(this.stage, 'wonder');
      this.w.open();
      if (land) this.dust(6);
      else splash(this.fx, this.stage, x, z, 0.9);
      this.glints(18, y + CHEST.rim * S, 3, 0.05);
    }
    if (this.once(4, H.rise + 0.5)) this.w.named();
    if (this.once(5, H.held)) this.glints(6, y + H.high, 1.7);
    // The chest: up with a jerk, a heave as it settles, and back down at the end.
    const up = pop(span(t, H.up, H.up + 0.75)), gone = easeIn(span(t, H.down, H.over));
    const deep = -(CHEST.rim + 0.5) * S;
    const heave = land ? 0 : 0.05 * Math.sin(seconds * 1.9);
    const cy = lerp(deep, land ? 0.02 : -0.16 * S, up) + deep * gone + heave;
    const roll = 0.16 * settle(span(t, H.up, H.up + 1.6), 2) + (land ? 0 : 0.03 * Math.sin(seconds * 1.4));
    const seen = t > H.up && t < H.over;
    if (seen) {
      fly(x, y + cy, z, this.yaw, roll * 0.5, roll, S, M);
      this.body.setMatrix(M);
      const open = pop(span(t, H.open, H.open + 0.55), 1.1) - easeInOut(span(t, H.down - 0.3, H.down + 0.3));
      place(0, CHEST.rim, -CHEST.deep / 2, 0, 1, 1, 1, L);
      const a = -1.95 * open, c = Math.cos(a), s = Math.sin(a);
      L[5] = c; L[6] = s; L[9] = -s; L[10] = c;
      this.lid.setMatrix(mulInto(W, M, L));
    } else {
      this.body.setMatrix(HIDDEN);
      this.lid.setMatrix(HIDDEN);
    }
    const light = easeOut(span(t, H.open + 0.1, H.open + 0.7)) * (1 - easeInOut(span(t, H.go, H.there)));
    if (light > 0.01) this.shine.setMatrix(place(x, y + cy + CHEST.rim * S * 0.8, z, this.yaw + seconds * 0.25, 2.7 * light, 4.6 * light, 2.7 * light, M));
    else this.shine.setMatrix(HIDDEN);
    const warm = light * (1 - day);
    if (warm > 0.01) {
      this.warm ??= this.stage.spawnMesh(firelightMesh(), HIDDEN);
      this.warm.setMatrix(place(x, y + 0.8, z, 0, 3.4, 2.4, 3.4, M));
      this.warm.setParams(0.2 * warm * (1 + 0.05 * Math.sin(seconds * 5)));
    } else this.warm?.setMatrix(HIDDEN);
    // (Lit from inside, it shows its own colours while it stands open.)
    if (light > 0.4 !== this.lit) {
      this.lit = !this.lit;
      this.body.setParams(1, 0, 0, this.lit ? 2 : 0);
      this.lid.setParams(1, 0, 0, this.lit ? 2 : 0);
    }
    if (this.thing) this.drawThing(this.thing, t, y + cy + CHEST.rim * S * 0.7);
    if (this.once(6, H.there)) {
      this.w.landed();
      if (this.def.thing !== 'moonpool') {
        const h = this.w.her();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          this.fx.play('treasure-glint', glintMesh, 0.7, (k, m) => void facingCamera(h.x + Math.cos(a) * 1.7 * easeOut(k), h.y + 0.5 + 0.8 * arc(k), h.z + Math.sin(a) * 1.7 * easeOut(k), Math.max(0.001, 0.6 * (1 - k)), m));
        }
        soundAt(this.stage, 'buy', h);
      }
    }
    return t < H.over;
  }

  private drawThing(h: InstanceHandle, t: number, from: number): void {
    const H = HAUL;
    if (t < H.rise) return;
    const { x, y, z } = this.at, tall = this.size.hi - this.size.lo;
    // Big enough to be the one thing looked at, whatever it is.
    const big = H.tall / Math.max(tall, this.size.wide * 1.25), mid = ((this.size.hi + this.size.lo) / 2) * big;
    const moon = this.def.thing === 'moonpool';
    const k = easeOut(span(t, H.rise, H.held)), off = clamp01(span(t, H.go, H.there));
    if (moon ? t >= H.there : off >= 1) return void h.setMatrix(HIDDEN);
    const s = big * Math.max(0.05, 0.12 + 0.88 * k);
    // It faces the eye a little to one side and turns once round, slowly, before it goes.
    const turn = this.w.eye() + 0.5 - (1 - k) * 2.4 + this.spin;
    let px = x, py = lerp(from, y + H.high, k) + 0.08 * Math.sin(t * 2.2) - mid * (s / big), pz = z, sc = s;
    if (moon) py = lerp(py, y + POOL_MOON.high, easeInOut(off));
    else if (off > 0) {
      const g = this.w.her(), e = easeInOut(off);
      px = lerp(x, g.x, e);
      pz = lerp(z, g.z, e);
      py = lerp(py, g.y, e) + 1.6 * arc(e);
      sc = s * lerp(1, 0.3, e);
    }
    h.setMatrix(place(px, py, pz, turn, sc, sc, sc, M));
  }

  release(): void {
    for (const h of [this.body, this.lid, this.shine, this.warm, this.thing]) h?.release();
  }
}

/** Where the moon hangs over its pool, and its size across there (the haul leaves it there; ./pool.ts keeps it). */
export const POOL_MOON = { high: SEA_Y + 3.9, size: HAUL.tall } as const;
