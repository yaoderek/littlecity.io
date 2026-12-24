// The moment a wonder gives its gift (Fighting 31), each its own way, all where she lies and looking for no click of hers:
//
//   the bell ship    the sea boils off the cathedral's door; bow first she comes up out of it, the water pouring off her deck, rights
//                    herself with a great splash, and tolls once for herself
//   the isle ship    comes down out of the sky, hung by her winch from her own isle, and is set on the water
//   the living ship  a seed of the Tree flies over and falls into the sea; a green light under the water; she grows up out of it,
//                    small, then great, in a cloud of leaves and petals
//   the fist         tossed high by the Colossus, turning over and over, down on to her bow, with a clang that rocks the water
import { SEA_Y } from '@/core/grid';
import { GIFT_SCALE } from '@/empire/voyage/sailing';
import { wakeRing } from '@/life/boats/afloat';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { lookOf } from '@/life/lights/ships/director';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut, easeOut, pop } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { isGift } from '@/empire/lights/sea/gifts';
import { directionOf } from '@/empire/voyage/sailing';
import { WINCH_AT } from '@/parts/actors/ships/gifts/isleship/isleship';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { goldMesh } from '../wonder-fights/cathedral/choir.meshes';
import { plunge, spray } from '../wonder-fights/water';
import { drawBell } from './cathedral/bell.draw';
import { FIST_SIZE, fistAt } from './colossus/fist.draw';
import { fistMesh } from './colossus/fist.meshes';
import { hullBy, out, type Kit, type P3 } from './draw';
import { drawChain, drawIsle, footOf, HOME_UP } from './floating-isles/isle.draw';
import type { Giving } from './gift';
import { greenMesh, leaves } from './world-tree/leaf.draw';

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
    if (g.gift === 'bellship') this.rises(k, g, s, once);
    else if (g.gift === 'isleship') this.comesDown(k, g, s, once);
    else if (g.gift === 'greenship') this.grows(k, g, s, once);
    else this.tossed(k, g, s, once, helm);
  }

  private pose(k: Kit, g: Readonly<Giving>, y: number, pitch: number, roll: number, size: number, sails: number): void {
    const [fx, fz] = directionOf(g.heading), yaw = Math.atan2(fx, fz), b = this.body!;
    b.setAll(sails);
    b.trim(k.dt, { lee: 0.1, along: 0.9, strength: 0.6 }, 1.4);
    fly(g.x, y, g.z, yaw, pitch, roll, GIFT_SCALE * size, this.hull);
    b.pose(this.hull, yaw, GIFT_SCALE * size);
  }

  private rises(k: Kit, g: Readonly<Giving>, s: number, once: (at: number) => boolean): void {
    const up = easeInOut(clamp01((s - 0.9) / 3)), tip = Math.sin(clamp01((s - 0.9) / 3.4) * Math.PI);
    // (Bow first: her stern under water till she rights herself, and a slow roll that dies away.)
    const over = s > 3.9 ? Math.exp(-(s - 3.9) * 1.1) : 0;
    this.pose(k, g, SEA_Y - 6.4 * (1 - up) + 0.25 * over * Math.sin((s - 3.9) * 4), -0.42 * tip + 0.05 * over * Math.sin(s * 3.6), 0.1 * over * Math.sin(s * 3), 1, s > 4.4 ? 1 : 0);
    drawBell(k, this.hull, s > 5 ? s - 5 : 99);
    if (s < 0.9 && Math.floor(s * 7) !== Math.floor((s - k.dt) * 7)) spray(k.fx, g.x + Math.sin(s * 40) * 1.6, g.z + Math.cos(s * 31) * 1.6, 3, 2.4, 0.9);
    if (once(0)) {
      wakeRing(k.stage, g.x, g.z, 0.5, 5, 2.4);
      soundAt(k.stage, 'whale', g, { rate: 0.7, gain: 1 });
    }
    if (once(1.1) || once(2)) {
      splashAt(k.fx, k.stage, g.x, g.z, 2.4);
      spray(k.fx, g.x, g.z, 16, 7, 2.6, 1.4);
      soundAt(k.stage, 'splash-big', g, { gain: 1.3 });
    }
    // The water pouring off her deck.
    if (s > 1.4 && s < 4.6 && Math.floor(s * 12) !== Math.floor((s - k.dt) * 12)) {
      const n = Math.floor(s * 12), side = n % 2 ? 1 : -1;
      out(this.hull, side * 0.95, 0.75, ((n * 1.7) % 5) - 2.5, this.p);
      spray(k.fx, this.p[0], this.p[2], 3, 1.6, 0.8, 1);
    }
    if (once(3.9)) {
      plunge(k.fx, k.stage, g.x, g.z, 0.8);
      soundAt(k.stage, 'splash-big', g, { gain: 1.4, rate: 0.85 });
    }
    if (once(5)) for (let i = 0; i < 2; i++) soundAt(k.stage, 'bell', g, { rate: 0.75, wait: i * 0.8, gain: 1.4 });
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

  private grows(k: Kit, g: Readonly<Giving>, s: number, once: (at: number) => boolean): void {
    if (s < 2.2) {
      // The seed: over from the Tree (the last of its way, high), a leaf turning behind it.
      const u = s / 2.2, dx = g.fromX - g.x, dz = g.fromZ - g.z, d = Math.hypot(dx, dz) || 1, far = Math.min(24, d) * (1 - u);
      const x = g.x + (dx / d) * far, z = g.z + (dz / d) * far, y = SEA_Y + 13 * (1 - u * u);
      k.cast.put('gold', goldMesh, place(x, y, z, 0, 0.75, 0.75, 0.75, k.m), 0.8);
      k.cast.put('gold', goldMesh, place(x, y, z, 0, 0.34, 0.42, 0.34, k.m), 1);
      if (Math.floor(s * 10) !== Math.floor((s - k.dt) * 10)) leaves(k, x, y, z, 2, 0.4, 0.2, 1.4);
      this.pose(k, g, SEA_Y - 40, 0, 0, 0.05, 0);
      return;
    }
    const v = s - 2.2, grown = v < 0.7 ? 0 : v < 3.6 ? pop(clamp01((v - 0.7) / 2.6), 1.1) : 1;
    // A green light under the water, then she comes up through it.
    const light = Math.min(1, v / 0.5) * clamp01((4.4 - v) / 1.4);
    if (light > 0.02) k.cast.put('green', greenMesh, place(g.x, SEA_Y + 0.04, g.z, 0, 1 + 3 * easeOut(clamp01(v / 2)), 1, 1 + 3 * easeOut(clamp01(v / 2)), k.m), 0.45 * light);
    this.pose(k, g, SEA_Y - 1.6 * (1 - clamp01(grown)), 0.05 * Math.sin(v * 3) * Math.exp(-v * 0.5), 0.12 * Math.sin(v * 2.6) * Math.exp(-v * 0.45), Math.max(0.03, grown), v > 3 ? 1 : 0);
    if (once(2.2)) {
      splashAt(k.fx, k.stage, g.x, g.z, 1);
      soundAt(k.stage, 'splash', g);
      soundAt(k.stage, 'dolphin', g, { rate: 0.8, wait: 0.3 });
    }
    if (once(3) || once(3.9) || once(4.8)) {
      leaves(k, g.x, SEA_Y + 1.4, g.z, 16, 3.4, 3.2, 3.2);
      spray(k.fx, g.x, g.z, 8, 3.6, 2.2);
      wakeRing(k.stage, g.x, g.z, 0.8, 5.5, 2.4);
      soundAt(k.stage, 'creak', g, { rate: 1.25, gain: 1.2 });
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
