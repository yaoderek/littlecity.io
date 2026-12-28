// What flies up where an item's change goes over her (Fighting 33; the change itself: src/life/lights/ships/change.ts): for the Heart,
// leaves and petals along both her sides as it runs aft; for the Crest, spray thrown
// up either side of her as it runs aft; for the Bell, the Arm and the Anchor, spray and light, or cloud, at the line it has climbed to.
import { SEA_Y } from '@/core/grid';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { changingOf } from '@/life/lights/ships/fleet.system';
import { soundAt } from '@/life/lights/sound/hooks';
import { place } from '@/life/motion/pose';
import { itemDrawn, itemIndex } from '@/parts/actors/ships/items';
import { goldMesh } from '../wonder-fights/cathedral/choir.meshes';
import { spray } from '../wonder-fights/water';
import { haloMesh, moteMesh } from './adrift.meshes';
import { hullBy, out, type Kit, type P3 } from './draw';
import { puffs } from './floating-isles/isle.draw';
import { leaves } from './world-tree/leaf.draw';

const HEART = itemIndex('living-heart'), SKY = itemIndex('sky-anchor'), BRONZE = itemIndex('bronze-fist'), ARM = itemIndex('krakens-arm'), CREST = itemIndex('serpents-crest'), LAMP = itemIndex('anglers-lamp'), SHELL = itemIndex('sirens-shell');

/** Sparks struck off her plates: up, out and down. */
function sparks(k: Kit, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + x * 3 + z, r = 0.7 + 0.5 * ((i * 7) % 5) / 4;
    k.fx.play('item-mote-living-heart', () => moteMesh('living-heart'), 0.7, (u, m) => {
      const q = 0.16 * (1 - u) + 0.002;
      place(x + Math.sin(a) * r * u, y + 1.6 * u - 2.2 * u * u, z + Math.cos(a) * r * u, 0, q, q, q, m);
    }, i * 0.04);
  }
}

export class ChangingDraw {
  private readonly at = new Map<number, number>();
  private readonly p: P3 = [0, 0, 0];

  draw(k: Kit, ships: readonly number[]): void {
    for (const id of ships) {
      const c = changingOf(k.stage, id)?.now, h = c ? hullBy(k, id) : null;
      if (!c || !h) {
        if (this.at.delete(id)) this.ended(k, id);
        continue;
      }
      const bronze = c.item === BRONZE, green = itemDrawn(c.item)?.sweep === 'aft', wet = c.item === CREST, sky = c.item === SKY, id0 = sky ? 'sky-anchor' : c.item === ARM ? 'krakens-arm' : c.item === LAMP ? 'anglers-lamp' : c.item === SHELL ? 'sirens-shell' : wet ? 'serpents-crest' : 'drowned-bell', was = this.at.get(id) ?? -1, n = Math.floor(c.u * 26), { rig } = h;
      this.at.set(id, n);
      if (was < 0) soundAt(k.stage, bronze ? 'clank' : c.item === HEART ? 'creak' : sky ? 'rope' : 'whale', { x: h.m[12]!, z: h.m[14]! }, { rate: 0.8, gain: 1.6 });
      const z = rig.bow + 0.5 - c.u * (rig.bow - rig.stern + 1), top = Math.max(...rig.masts.map((m) => m.head)), y = 0.1 + c.u * top;
      // A soft light where the change is.
      out(h.m, 0, green ? top * 0.35 : y, green ? z : (rig.bow + rig.stern) / 2, this.p);
      const glow = 0.5 * Math.sin(Math.PI * Math.min(1, c.u * 1.1 + 0.05));
      if (green && !wet) k.cast.put('gold', goldMesh, place(this.p[0], this.p[1], this.p[2], 0, 1.5, 2.4, 1.5, k.m), glow);
      else k.cast.put(`halo-${id0}`, () => haloMesh(id0), place(this.p[0], this.p[1], this.p[2], Math.atan2(h.m[8]!, h.m[10]!), 1.5, wet ? 2.4 : 0.35, wet ? 1.5 : (rig.bow - rig.stern) * 0.55, k.m), glow);
      if (n === was) continue;
      // (Plate after plate rung on to her.)
      if (bronze && n % 4 === 0) soundAt(k.stage, 'clank', { x: this.p[0], z: this.p[2] }, { rate: 0.8 + 0.07 * (n % 5), gain: 1 });
      for (const s of [1, -1]) {
        if (green) {
          out(h.m, s * rig.halfBeam, 0.7 + (n % 4) * top * 0.2, z, this.p);
          if (wet) spray(k.fx, this.p[0], this.p[2], 3, 2.6, 0.9);
          else if (bronze) sparks(k, this.p[0], this.p[1], this.p[2], 3);
          else leaves(k, this.p[0], this.p[1], this.p[2], 3, 1, 0.8, 1.7);
        } else {
          out(h.m, s * rig.halfBeam, y, rig.stern + ((n * 0.618) % 1) * (rig.bow - rig.stern), this.p);
          const [x, yy, zz] = this.p;
          k.fx.play(`item-mote-${id0}`, () => moteMesh(id0), 1.2, (u, m) => {
            const q = 0.15 * Math.min(1, u * 6, (1 - u) * 3) + 0.002;
            place(x, yy + 0.9 * u, zz, 0, q, q, q, m);
          });
          if (sky) puffs(k, x, yy, zz, 2, 0.7, 0.4, 1.1);
          else if (n % 2) spray(k.fx, x, zz, 2, 1.4, 0.6);
        }
      }
    }
  }

  private ended(k: Kit, id: number): void {
    const h = hullBy(k, id), item = changingOf(k.stage, id)?.item ?? 0;
    if (!h || !item) return;
    const x = h.m[12]!, z = h.m[14]!;
    wakeRing(k.stage, x, z, 0.8, 4.6, 2.2);
    if (item === HEART) {
      leaves(k, x, SEA_Y + 2.6, z, 18, 3, 1.8, 3);
      soundAt(k.stage, 'dolphin', { x, z }, { rate: 0.8, gain: 1.2 });
    } else if (item === BRONZE) {
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { out(h.m, s * h.rig.halfBeam, 0.5, h.rig.stern + (i + 0.5) * 0.25 * (h.rig.bow - h.rig.stern), this.p); sparks(k, this.p[0], this.p[1], this.p[2], 3); }
      soundAt(k.stage, 'bell', { x, z }, { rate: 0.55, gain: 1.3 });
    } else if (item === SKY) {
      puffs(k, x, SEA_Y + 0.6, z, 16, 3.6, 0.8);
      soundAt(k.stage, 'clank', { x, z }, { rate: 0.8, gain: 1.3 });
    } else {
      spray(k.fx, x, z, 12, 3.4, 2.6);
      soundAt(k.stage, item === ARM || item === CREST ? 'whale' : 'bell', { x, z }, { rate: item === CREST ? 1.3 : 0.75, gain: 1.4 });
    }
  }
}
