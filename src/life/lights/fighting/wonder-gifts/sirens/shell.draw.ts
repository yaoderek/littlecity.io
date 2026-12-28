// The Sirens' Shell on a bow (Sea 55): sung through, notes of light go out of its mouth to the ship it calls, and go round over her masts
// while she dreams.
import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { VOICES } from '@/life/lights/sea/sirens/place';
import { noteMesh } from '@/life/lights/sea/sirens/sirens.meshes';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01 } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { shellPoint } from '@/parts/actors/ships/items/sirens-shell';
import { hullBy, out, type Kit, type P3 } from '../draw';

const TAU = Math.PI * 2;

export class BowShell {
  private was: object | null = null;
  private beat = -1;
  private readonly p: P3 = [0, 0, 0];

  draw(k: Kit, foes: ReturnType<Empire['foes']>): void {
    const c = k.api.called, h = c && hullBy(k, c.ship);
    if (!c || !h) {
      this.was = null;
      return;
    }
    const q = shellPoint(h.rig), [x, y, z] = out(h.m, q[0], q[1], q[2], this.p), s = k.api.now - c.at, on = clamp01(s * 1.5) * clamp01((c.till - k.api.now) * 1.5);
    if (c !== this.was) {
      this.was = c;
      soundAt(k.stage, 'siren-wakes', { x, z }, { rate: 0.8, gain: 1.5 });
    }
    // (A round of its voice on the water, at each breath of it.)
    const n = Math.floor(s / 1.8);
    if (n !== this.beat) wakeRing(k.stage, x, z, 0.8, 5, 1.8);
    this.beat = n;
    const f = foes.find((o) => o.id === c.foe);
    if (!f || f.taken >= f.hits) return;
    const note = (i: number, nx: number, ny: number, nz: number, yaw: number, size: number, light: number): void => {
      if (light > 0.02) k.cast.put(`siren-note-${i}`, () => noteMesh(VOICES[i]!), place(nx, ny, nz, yaw, size, size, size, k.m), 0.95 * light * on, 0, -5);
    };
    const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), top = SEA_Y + 3.6, reached = clamp01(s / 1.2);
    for (const i of [0, 1, 2]) for (let j = 0; j < 5; j++) {
      const u = (j / 5 + s * 0.32 + i * 0.066) % 1, w = Math.sin(u * 9 + (i * TAU) / 3 - k.t) * 1.1 * Math.sin(Math.PI * u);
      if (u < reached) note(i, x + dx * u + (dz / d) * w, y + (top - y) * u + 1.8 * Math.sin(Math.PI * u), z + dz * u - (dx / d) * w, yaw, 0.85, Math.min(1, u * 8, (1 - u) * 8));
    }
    if (reached < 1) return;
    for (let j = 0; j < 5; j++) {
      const a = k.t * 1.1 + (j / 5) * TAU;
      note(j % 3, f.x + Math.sin(a) * 2, top + 0.6 * Math.sin(k.t * 1.3 + j * 2), f.z + Math.cos(a) * 2, a + Math.PI / 2, 0.75, 1);
    }
  }
}
