// The Angler's Lamp on a bow (Fighting 50): it always burns a little; lit, it is the brightest thing on the water, and each ship that has
// looked at it has a thread of the light drawn from her eyes to it.
import { SEA_Y } from '@/core/grid';
import { hullBy, out, type Kit, type P3 } from '../draw';
import { facingCamera } from '@/life/lights/view';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01 } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { lampPoint } from '@/parts/actors/ships/items/anglers-lamp';
import { lampGlowMesh, towerBeamMesh } from '@/parts/lights/lighthouse';
import type { Empire } from '@/empire/lights-api';
import { haloMesh } from '../adrift.meshes';

export class BowLamp {
  private was: object | null = null;
  private bright = 0;
  private readonly p: P3 = [0, 0, 0];

  draw(k: Kit, ship: number | null, on: number, foes: ReturnType<Empire['foes']>): void {
    const b = k.api.beckoned, h = b ? (hullBy(k, b.ship) ?? (ship === null ? null : hullBy(k, ship))) : ship === null ? null : hullBy(k, ship);
    if (!h || on < 0.05) return;
    const lit = b !== null;
    if (b && b !== this.was) soundAt(k.stage, 'ready', { x: h.m[12]!, z: h.m[14]! }, { rate: 0.55, gain: 1.8 });
    this.was = b;
    this.bright += ((lit ? 1 : 0) - this.bright) * (1 - Math.exp(-4 * k.dt));
    const q = lampPoint(h.rig), [x, y, z] = out(h.m, q[0], q[1], q[2], this.p), e = this.bright, breath = 1 + 0.05 * Math.sin(k.t * 2.6);
    k.cast.put('bow-lamp', lampGlowMesh, facingCamera(x, y, z, (0.55 + 1.7 * e) * breath, k.m), (0.55 + 0.45 * e) * on, 0, -2);
    if (e < 0.03) return;
    k.cast.put('halo-anglers-lamp', () => haloMesh('anglers-lamp'), place(x, SEA_Y + 0.05, z, 0, 9 * e, 0.03, 9 * e, k.m), 0.28 * e);
    if (!b) return;
    for (const id of b.foes) {
      const f = foes.find((o) => o.id === id);
      if (!f || f.taken >= f.hits) continue;
      const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz) || 1;
      k.cast.put('bow-beam', towerBeamMesh, place(x, y, z, Math.atan2(dx, dz), 0.35, 0.35, clamp01(d / 46), k.m), 0.9 * e, 0, -1);
    }
  }
}
