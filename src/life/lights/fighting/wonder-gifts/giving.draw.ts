// The moment a wonder gives its gift (Fighting 31), each its own way, all where she lies and looking for no click of hers:
//
//   an item          comes up out of its wonder and floats, glowing, till she sails through it: ./adrift.draw.ts
//   the isle ship    comes down out of the sky, hung by her winch from her own isle, and is set on the water
//   the fist         tossed high by the Colossus, turning over and over, down on to her bow, with a clang that rocks the water
import { SEA_Y } from '@/core/grid';
import { GIFT_SCALE } from '@/empire/voyage/sailing';
import { wakeRing } from '@/life/boats/afloat';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { lookOf } from '@/life/lights/ships/director';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { isGift } from '@/empire/lights/sea/gifts';
import { directionOf } from '@/empire/voyage/sailing';
import { WINCH_AT } from '@/parts/actors/ships/gifts/isleship/isleship';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { goldMesh } from '../wonder-fights/cathedral/choir.meshes';
import { spray } from '../wonder-fights/water';
import { FIST_SIZE, fistAt } from './colossus/fist.draw';
import { fistMesh } from './colossus/fist.meshes';
import { hullBy, out, type Kit, type P3 } from './draw';
import { drawChain, drawIsle, footOf, HOME_UP } from './floating-isles/isle.draw';
import type { Giving } from './gift';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

export class GivingDraw {
  private body: ShipBody | null = null;
  private of: Readonly<Giving> | null = null;
  /** Seconds of the giving already played (each thing in it happens once). */
  private done = -1;
  private readonly hull: number[] = new Array<number>(16).fill(0);
  private readonly p: P3 = [0, 0, 0];
  private readonly q: P3 = [0, 0, 0];

  release(): void {
    this.body?.release();
    this.body = null;
    this.of = null;
  }

  draw(k: Kit, nextShip: number, helm: number | null): void {
    const g = k.api.giving;
    if (this.of !== g) {
      this.release();
      this.of = g;
      this.done = -1;
      if (g && isGift(g.gift)) {
        this.body = new ShipBody(k.stage, g.gift, lookOf(nextShip), HIDDEN, 0, { style: EMPIRE_STYLE.hers });
        this.body.setAll(1);
      }
    }
    if (!g) return;
    const s = k.api.now - g.at, was = this.done;
    this.done = s;
    const once = (at: number): boolean => was < at && s >= at;
    if (g.gift === 'isleship') this.comesDown(k, g, s, once);
    else if (g.gift === 'fist') this.tossed(k, g, s, once, helm);
  }

  private pose(k: Kit, g: Readonly<Giving>, y: number, pitch: number, roll: number, size: number, sails: number): void {
    const [fx, fz] = directionOf(g.heading), yaw = Math.atan2(fx, fz), b = this.body!;
    b.setAll(sails);
    b.trim(k.dt, { lee: 0.1, along: 0.9, strength: 0.6 }, 1.4);
    fly(g.x, y, g.z, yaw, pitch, roll, GIFT_SCALE * size, this.hull);
    b.pose(this.hull, yaw, GIFT_SCALE * size);
  }

  private comesDown(k: Kit, g: Readonly<Giving>, s: number, once: (at: number) => boolean): void {
    const down = easeInOut(clamp01(s / 5.6)), sway = (1 - down) * 0.16;
    const y = SEA_Y + 15 * (1 - down) + (s > 5.6 ? 0.18 * Math.exp(-(s - 5.6) * 1.4) * Math.sin((s - 5.6) * -5) : 0);
    this.pose(k, g, y, sway * Math.sin(s * 1.5), sway * Math.cos(s * 1.1), 1, s > 5.9 ? 1 : 0);
    out(this.hull, WINCH_AT[0], WINCH_AT[1] + 0.2, WINCH_AT[2], this.p);
    const over = this.p[1] + HOME_UP + 1.6 * (1 - clamp01((s - 5.8) / 1.6));
    drawIsle(k, this.p[0], over, this.p[2], clamp01((s - 6.6) / 1.2));
    this.q[0] = this.p[0];
    this.q[1] = footOf(over);
    this.q[2] = this.p[2];
    drawChain(k, this.p, this.q, 0);
    if (once(0.2) || once(2.4)) soundAt(k.stage, 'rope', g, { gain: 1.3, rate: 0.7 });
    if (once(5.1)) {
      splashAt(k.fx, k.stage, g.x, g.z, 1.8);
      spray(k.fx, g.x, g.z, 14, 4.5, 2.4, 1.2);
      wakeRing(k.stage, g.x, g.z, 1.2, 6, 2.6);
      soundAt(k.stage, 'splash-big', g, { gain: 1.2 });
    }
  }

  private tossed(k: Kit, g: Readonly<Giving>, s: number, once: (at: number) => boolean, helm: number | null): void {
    const h = helm === null ? null : hullBy(k, helm);
    // Down on to her bow; with no ship of hers there to bear it, into the sea beside her (it waits for one).
    if (h) {
      fistAt(h, this.p);
      out(h.m, this.p[0], this.p[1], this.p[2], this.p);
    } else [this.p[0], this.p[1], this.p[2]] = [g.x + 3, SEA_Y, g.z + 3];
    const u = clamp01((s - 0.3) / 2.7), dx = g.fromX - this.p[0], dz = g.fromZ - this.p[2], d = Math.hypot(dx, dz) || 1, far = Math.min(34, d) * (1 - u);
    const x = this.p[0] + (dx / d) * far, z = this.p[2] + (dz / d) * far, y = this.p[1] + 16 * (1 - u) + 4 * u * (1 - u) * 9;
    const [fx, fz] = h ? [h.m[8]!, h.m[10]!] : [dx, dz], yaw = Math.atan2(fx, fz), spin = (1 - u) * 15;
    if (u < 1 || h) {
      k.cast.put('fist', () => fistMesh(false), fly(x, u < 1 ? y : this.p[1], z, yaw + (1 - u) * 5, u < 1 ? spin : 0.06, 0, FIST_SIZE * (1 + 1.6 * (1 - u)), k.m));
      if (u < 1) k.cast.put('gold', goldMesh, place(x, y, z, 0, 2 - 0.8 * u, 2 - 0.8 * u, 2 - 0.8 * u, k.m), 0.35);
    }
    if (once(0.3)) soundAt(k.stage, 'clank', { x: g.fromX, z: g.fromZ }, { rate: 0.6, gain: 1.4 });
    if (once(3)) {
      soundAt(k.stage, 'clank', { x: this.p[0], z: this.p[2] }, { rate: 0.75, gain: 1.8 });
      soundAt(k.stage, 'bell', { x: this.p[0], z: this.p[2] }, { rate: 0.55, gain: 1 });
      splashAt(k.fx, k.stage, this.p[0], this.p[2], h ? 1.5 : 2.6);
      spray(k.fx, this.p[0], this.p[2], 16, 5, 2.6, 1.3);
      wakeRing(k.stage, this.p[0], this.p[2], 0.8, 6, 2.4);
    }
  }
}
