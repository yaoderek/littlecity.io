// A beaten giant's item coming up out of its wonder and floating till she sails through it (Fighting 33): glowing, over a pool of light
// on the water, a shaft of it standing up so that it is seen from far off; taken, it flies up to her masthead and is gone in a burst.
//
//   the Living Heart   falls from the World Tree, leaves and petals turning after it, and settles over the water
//   the Drowned Bell   the sea boils; it comes up streaming with weed and water, and tolls once for itself
//   the Kraken's Arm   the same way, writhing; the Serpent's Crest, turning; and the Sirens' shell
//   the Sky Anchor     down out of the clouds, hung from the little isle that will ride over her
import { SEA_Y } from '@/core/grid';
import { isItem, type ItemId } from '@/empire/lights/sea/items';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { choirBellMesh, goldMesh } from '../wonder-fights/cathedral/choir.meshes';
import { plunge, spray } from '../wonder-fights/water';
import { bellWeedMesh, haloMesh, heartMesh, moteMesh, shaftMesh } from './adrift.meshes';
import { hullBy, out, type Kit, type P3 } from './draw';
import { drawChain, drawIsle, footOf, puffs } from './floating-isles/isle.draw';
import { anchorMesh } from './floating-isles/isle.meshes';
import type { Giving } from './gift';
import { lampItemMesh } from './angler/lamp.meshes';
import { armItemMesh } from './kraken/arms.meshes';
import { crestItemMesh } from './serpent/crest.meshes';
import { shellItemMesh } from './sirens/shell.meshes';
import { greenMesh, leaves } from './world-tree/leaf.draw';
import type { Adrift } from './wonder-gifts.rules';

/** How high its middle floats over the water, and how large each is there. */
const UP = 2.3, SIZE = 1.65;
/** Seconds it takes to come to her once she has it. */
const TAKEN = 0.9;

/** One item at a point, `size` its size; the bell hangs with its middle there. */
export function drawItem(k: Kit, item: ItemId, x: number, y: number, z: number, yaw: number, size: number, lean = 0): void {
  if (item === 'living-heart') k.cast.put('item-heart', heartMesh, fly(x, y, z, yaw, lean, 0, size, k.m));
  else if (item === 'sky-anchor') {
    const isle = 0.62 * size, up = y + 1.5 * size;
    k.cast.put('item-anchor', anchorMesh, fly(x, y - 0.35 * size, z, yaw, lean, 0, 0.85 * size, k.m));
    drawIsle(k, x, up, z, 0, { size: isle, yaw: yaw * 0.5 });
    drawChain(k, [x, y + 0.36 * size, z], [x, footOf(up, isle), z], 0);
  } else if (item === 'krakens-arm') {
    // (It is not quite dead: it flexes.)
    const w = 1 + 0.04 * Math.sin(k.t * 2.6);
    k.cast.put('item-arm', armItemMesh, mulInto(k.m, fly(x, y, z, yaw, lean, 0.1 * Math.sin(k.t * 1.9), 1.5 * size, k.m2), fly(0, 0, 0, 0, 0, 0, w, k.m3)));
  } else if (item === 'anglers-lamp') k.cast.put('item-lamp', lampItemMesh, fly(x, y - 0.1 * size, z, yaw, lean, 0, 1.15 * size, k.m));
  else if (item === 'sirens-shell') k.cast.put('item-shell', shellItemMesh, fly(x, y, z, yaw, lean, 0, 1.05 * size, k.m));
  else if (item === 'serpents-crest') k.cast.put('item-crest', crestItemMesh, fly(x, y - 0.1 * size, z, yaw, lean, 0, 1.1 * size, k.m));
  else {
    fly(x, y + 0.95 * size, z, yaw, lean, 0, size, k.m);
    k.cast.put('bell', choirBellMesh, k.m, 1, 0, 0, 0);
    k.cast.put('item-bell-weed', bellWeedMesh, k.m);
  }
}
const lightOf = (item: ItemId): [string, () => ReturnType<typeof goldMesh>] => (item === 'living-heart' ? ['gold', goldMesh] : [`halo-${item}`, () => haloMesh(item)]);

export class AdriftDraw {
  private of: Readonly<Giving> | null = null;
  private done = -1;
  private beat = -1;
  private last: { item: ItemId; x: number; z: number } | null = null;
  private flown: { item: ItemId; x: number; z: number; t: number; ship: number | null } | null = null;
  private readonly p: P3 = [0, 0, 0];

  /** Whether it has anything to draw though nothing is given or afloat now. */
  get busy(): boolean {
    return this.flown !== null || this.last !== null;
  }

  draw(k: Kit, g: Readonly<Giving> | null, a: Readonly<Adrift> | null, helm: number | null): void {
    if (g !== this.of) {
      this.of = g;
      this.done = -1;
    }
    if (g && isItem(g.gift)) {
      const s = k.api.now - g.at, was = this.done;
      this.done = s;
      this.comes(k, g, g.gift, s, (at) => was < at && s >= at);
    }
    if (a) {
      this.floats(k, a.item, a.x, a.z, 1);
      this.last = { item: a.item, x: a.x, z: a.z };
    } else if (this.last) {
      // (Taken, not left behind: it is hers now.)
      if (k.api.has(this.last.item)) this.flown = { ...this.last, t: 0, ship: helm };
      this.last = null;
    }
    if (this.flown) this.flies(k, this.flown);
  }

  private comes(k: Kit, g: Readonly<Giving>, item: ItemId, s: number, once: (at: number) => boolean): void {
    const u = clamp01(s / (g.lasts - 0.7)), dx = g.fromX - g.x, dz = g.fromZ - g.z, d = Math.hypot(dx, dz) || 1;
    if (item === 'living-heart') {
      // Down from the Tree in a slow swinging fall (the last of its way, if the Tree is far).
      const far = Math.min(26, d) * (1 - easeInOut(u)), high = 15 * (1 - u) ** 1.4, sway = (1 - u) * 1.8 * Math.sin(s * 2.1);
      const x = g.x + (dx / d) * far - (dz / d) * sway, z = g.z + (dz / d) * far + (dx / d) * sway, y = SEA_Y + UP + high;
      drawItem(k, item, x, y, z, s * 1.1, SIZE, 0.35 * (1 - u) * Math.cos(s * 2.1));
      k.cast.put('gold', goldMesh, place(x, y, z, 0, 2.4, 2.4, 2.4, k.m), 0.16);
      if (Math.floor(s * 9) !== Math.floor((s - k.dt) * 9)) leaves(k, x, y + 0.4, z, 2, 0.7, 0.3, 2.2);
      this.pool(k, item, g.x, g.z, u * u);
      if (once(0)) soundAt(k.stage, 'creak', g, { rate: 0.7, gain: 1.4 });
      if (once(g.lasts - 0.8)) {
        wakeRing(k.stage, g.x, g.z, 0.6, 5, 2.4);
        leaves(k, g.x, SEA_Y + 1, g.z, 14, 2.6, 1.6, 2.8);
        spray(k.fx, g.x, g.z, 8, 2.4, 1.6);
        soundAt(k.stage, 'splash', g);
      }
      return;
    }
    if (item === 'sky-anchor') {
      // Down out of a gap in the clouds, swinging less and less, till it hangs over the water.
      const down = easeOut(u), high = 17 * (1 - down), sway = 0.3 * (1 - down) * Math.sin(s * 1.9), x = g.x + 5 * sway, y = SEA_Y + UP + high;
      drawItem(k, item, x, y, g.z, s * 0.5, SIZE, sway);
      k.cast.put(`halo-${item}`, () => haloMesh(item), place(x, y, g.z, 0, 2.6, 2.6, 2.6, k.m), 0.16);
      this.pool(k, item, g.x, g.z, u);
      if (Math.floor(s * 5) !== Math.floor((s - k.dt) * 5)) puffs(k, x, y + 1.5, g.z, 2, 2.2, 0.5);
      if (once(0)) {
        puffs(k, x, SEA_Y + UP + 17, g.z, 14, 4, 1.3, 2.6);
        soundAt(k.stage, 'rope', g, { rate: 0.7, gain: 1.4 });
      }
      if (once(g.lasts - 0.8)) {
        wakeRing(k.stage, g.x, g.z, 0.6, 5, 2.4);
        puffs(k, g.x, SEA_Y + 0.4, g.z, 10, 3, 0.6);
        soundAt(k.stage, 'clank', g, { rate: 0.8, gain: 1.2 });
      }
      return;
    }
    // Up from below: the water boils and heaps, and it breaks out of it.
    const v = clamp01((s - 1.3) / 1.5), rise = easeOut(v), over = s > 2.8 ? Math.exp(-(s - 2.8) * 1.2) : 1;
    if (s < 1.4 && Math.floor(s * 8) !== Math.floor((s - k.dt) * 8)) spray(k.fx, g.x + Math.sin(s * 40) * 1.4, g.z + Math.cos(s * 31) * 1.4, 3, 2 + s, 0.9);
    this.pool(k, item, g.x, g.z, clamp01(s / 1.6));
    if (s > 1.3) {
      const y = SEA_Y + UP - 4.4 * (1 - rise) + 0.7 * Math.sin(v * Math.PI) * v;
      drawItem(k, item, g.x, y, g.z, 0.6, SIZE, 0.32 * over * Math.sin(s * 4.2));
      k.cast.put(`halo-${item}`, () => haloMesh(item), place(g.x, y, g.z, 0, 2.5, 2.5, 2.5, k.m), 0.16 * rise);
      // The water pouring off its lip.
      if (s < 4.4 && Math.floor(s * 12) !== Math.floor((s - k.dt) * 12)) {
        const a = Math.floor(s * 12) * 2.4;
        spray(k.fx, g.x + Math.cos(a) * 1.1, g.z + Math.sin(a) * 1.1, 2, 1.1, 0.5, 0.9);
      }
    }
    if (once(0)) {
      wakeRing(k.stage, g.x, g.z, 0.5, 5, 2.4);
      soundAt(k.stage, 'whale', g, { rate: 0.7, gain: 1 });
    }
    if (once(1.4)) {
      plunge(k.fx, k.stage, g.x, g.z, 0.7);
      splashAt(k.fx, k.stage, g.x, g.z, 2);
      soundAt(k.stage, 'splash-big', g, { gain: 1.3 });
    }
    if (item === 'drowned-bell' && once(2.9)) soundAt(k.stage, 'bell', g, { rate: 0.75, gain: 1.4 });
  }

  /** Its light on the water, and the shaft standing up from it. */
  private pool(k: Kit, item: ItemId, x: number, z: number, on: number): void {
    if (on <= 0.02) return;
    const green = item === 'living-heart', r = 3.3 + 0.25 * Math.sin(k.t * 1.7);
    k.cast.put(green ? 'green' : `pool-${item}`, green ? greenMesh : () => haloMesh(item), place(x, SEA_Y + 0.05, z, 0, r, green ? 1 : 0.03, r, k.m), (green ? 0.5 : 0.34) * on);
    k.cast.put(`shaft-${item}`, () => shaftMesh(item), place(x, SEA_Y + 0.02, z, k.t * 0.2, 2.1, 15 * on, 2.1, k.m), (0.1 + 0.02 * Math.sin(k.t * 2.3)) * on);
  }

  private floats(k: Kit, item: ItemId, x: number, z: number, on: number): void {
    const y = SEA_Y + UP + 0.16 * Math.sin(k.t * 1.8), [key, mesh] = lightOf(item);
    drawItem(k, item, x, y, z, k.t * 0.7, SIZE, 0.09 * Math.sin(k.t * 1.4));
    k.cast.put(key, mesh, place(x, y, z, 0, 2.5, 2.5, 2.5, k.m), (0.13 + 0.04 * Math.sin(k.t * 2.6)) * on);
    this.pool(k, item, x, z, on);
    // Motes going up out of it, and now and then a ring over the water; a leaf let fall, or a drop.
    const n = Math.floor(k.t * 3.5);
    if (n === this.beat) return;
    this.beat = n;
    this.mote(k, item, x + 1.3 * Math.sin(n * 2.4), SEA_Y + 0.3, z + 1.3 * Math.cos(n * 2.4), 2.6, 2.2);
    if (n % 7 === 0) wakeRing(k.stage, x, z, 1, 3.6, 2);
    if (n % 4 === 0) {
      if (item === 'living-heart') leaves(k, x, y, z, 1, 0.9, 0.2, 2.6);
      else if (item === 'sky-anchor') puffs(k, x, y, z, 1, 1.4, 0.35);
      else spray(k.fx, x + 0.9 * Math.sin(n), z + 0.9 * Math.cos(n), 1, 0.5, 0.3, 0.7);
    }
  }

  private mote(k: Kit, item: ItemId, x: number, y: number, z: number, high: number, life: number): void {
    k.fx.play(`item-mote-${item}`, () => moteMesh(item), life, (u, m) => {
      const s = 0.24 * Math.min(1, u * 6, (1 - u) * 3) + 0.002;
      place(x + 0.2 * Math.sin(u * 7 + x), y + high * u, z + 0.2 * Math.cos(u * 6 + z), 0, s, s, s, m);
    });
  }

  /** Hers: up over her rail to her masthead, smaller as it goes, and a burst there. */
  private flies(k: Kit, f: NonNullable<AdriftDraw['flown']>): void {
    f.t += k.dt;
    const u = clamp01(f.t / TAKEN), h = f.ship === null ? null : hullBy(k, f.ship), m = h?.rig.masts[0];
    if (h && m) out(h.m, 0, m.head + 0.4, m.z, this.p);
    else [this.p[0], this.p[1], this.p[2]] = [f.x, SEA_Y + 5, f.z];
    const e = easeInOut(u), x = f.x + (this.p[0] - f.x) * e, z = f.z + (this.p[2] - f.z) * e, y = SEA_Y + UP + (this.p[1] - SEA_Y - UP) * e + 1.6 * Math.sin(u * Math.PI), s = SIZE * (1 - 0.8 * u * u), [key, mesh] = lightOf(f.item);
    drawItem(k, f.item, x, y, z, k.t * 0.7 + u * 7, s);
    k.cast.put(key, mesh, place(x, y, z, 0, 1.6 * s, 1.6 * s, 1.6 * s, k.m), 0.22);
    if (f.t - k.dt <= 0) {
      soundAt(k.stage, 'ready', f, { rate: 0.8, gain: 1.6 });
      splashAt(k.fx, k.stage, f.x, f.z, 1);
      wakeRing(k.stage, f.x, f.z, 0.8, 5, 2);
    }
    if (u < 1) return;
    this.flown = null;
    for (let i = 0; i < 14; i++) this.mote(k, f.item, x + 0.8 * Math.sin(i * 2.4), y - 0.3 + 0.1 * (i % 5), z + 0.8 * Math.cos(i * 2.4), 1 - (i % 3), 1.3);
    if (f.item === 'living-heart') leaves(k, x, y, z, 14, 1.8, 0.8, 2.6);
    if (f.item === 'sky-anchor') puffs(k, x, y, z, 10, 1.8, 0.5);
  }
}
