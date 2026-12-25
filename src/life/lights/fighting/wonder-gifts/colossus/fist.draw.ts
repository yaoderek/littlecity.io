// The fist on her bow as it is seen (Fighting 31): it stands out under her bowsprit. As she runs into an enemy it shoots forward, strikes
// with a clang, a burst and flying splinters, and glows; it cools with little puffs of steam, and is bronze again when it is ready.
import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { hitAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { fly, mulInto, place } from '@/life/motion/pose';
import { fistY } from '@/parts/actors/ships/items/bronze-fist';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { goldMesh } from '../../wonder-fights/cathedral/choir.meshes';
import { spray } from '../../wonder-fights/water';
import { hullBy, out, type Hull, type Kit, type P3 } from '../draw';
import { fistMesh } from './fist.meshes';

/** How large it is in her frame. */
export const FIST_SIZE = 1.7;

/** Where it is fixed on a bow, in the ship's frame. */
export function fistAt(h: Hull, p: P3): P3 {
  const y = fistY(h.rig.hull);
  p[0] = 0;
  p[1] = y;
  p[2] = h.rig.hull.z(1, y) + 0.5 * FIST_SIZE;
  return p;
}
/** Steam off it. */
export function steam(k: Kit, x: number, y: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) k.fx.play(`smoke${i % 4}`, () => powderSmokeMesh(i % 4), 1.3, (u, m) => {
    const s = 0.55 * Math.min(1, u * 5) * (1 - u) + 0.01;
    place(x + 0.3 * Math.sin(i * 2.2 + u), y + 0.3 + 1.5 * u, z + 0.3 * Math.cos(i * 2.2), i, s, s, s, m);
  }, i * 0.08);
}

export class Fist {
  private readonly seen = new WeakSet<object>();
  private kick = 9;
  private puff = 0;
  private readonly at: P3 = [0, 0, 0];
  private readonly w: P3 = [0, 0, 0];

  draw(k: Kit, foes: readonly Foe[]): void {
    const f = k.api.fist();
    this.kick += k.dt;
    for (const p of k.api.punches) {
      if (this.seen.has(p)) continue;
      this.seen.add(p);
      this.kick = 0;
      const foe = foes.find((q) => q.id === p.foe), x = foe ? (p.x * 2 + foe.x) / 3 : p.x, z = foe ? (p.z * 2 + foe.z) / 3 : p.z;
      hitAt(k.fx, k.stage, x, SEA_Y + 0.8, z, { kill: true, ship: true });
      spray(k.fx, x, z, 12, 5.5, 2.2, 1.3);
      soundAt(k.stage, 'clank', p, { gain: 1.8, rate: 0.7 });
      soundAt(k.stage, 'hit-wood', p, { gain: 1.6, rate: 0.7 });
      soundAt(k.stage, 'bell', p, { gain: 0.7, rate: 0.55 });
    }
    if (f.on === null) return;
    const h = hullBy(k, f.on);
    if (!h) return;
    const [x, y, z] = fistAt(h, this.at), out1 = this.kick < 0.9 ? 1.9 * Math.sin(Math.min(1, this.kick / 0.16) * Math.PI * 0.5) * (1 - Math.max(0, this.kick - 0.2) / 0.7) : 0;
    mulInto(k.m, h.m, fly(x, y, z + Math.max(0, out1), 0, 0.06, 0, FIST_SIZE, k.m2));
    k.cast.put(f.heat > 0.45 ? 'fist-hot' : 'fist', () => fistMesh(f.heat > 0.45), k.m);
    if (f.heat <= 0) return;
    out(h.m, x, y, z + 0.3, this.w);
    k.cast.put('gold', goldMesh, place(this.w[0], this.w[1], this.w[2], 0, 1.6, 1.5, 1.6, k.m), 0.55 * f.heat);
    this.puff += k.dt;
    if (this.puff > 1.1) {
      this.puff = 0;
      steam(k, this.w[0], this.w[1], this.w[2], 2);
    }
  }
}
