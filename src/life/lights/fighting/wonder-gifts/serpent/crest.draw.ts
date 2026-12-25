// The Serpent's Crest at work (Fighting 33): the serpent's head rears at her stem; she dashes, and the sea stands up off both her bows in two
// great curling waves that run out from her way, spray flying from them, and break.
import { SEA_Y } from '@/core/grid';
import { splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { crestMesh } from '../../wonder-fights/iron.meshes';
import { spray } from '../../wonder-fights/water';
import { hullBy, out, type Kit, type P3 } from '../draw';
import { riderOf } from '../riders';
import type { Dash } from './dash';

/** Seconds a length of the wave lives, how far out it runs, how high it stands. */
const WAVE = { every: 0.05, life: 1.25, out: 4.2, high: 1.9 } as const;

export class Crest {
  private of: Readonly<Dash> | null = null;
  private beat = 0;
  private n = 0;
  private washed = 0;
  private readonly p: P3 = [0, 0, 0];

  draw(k: Kit, ship: number | null, on: number): void {
    const h = ship === null ? null : hullBy(k, ship), d = k.api.dash;
    if (h && on > 0.03) {
      const r = riderOf('serpents-crest', h.rig)!;
      // (It sways a little; dashing, it stoops forward.)
      const go = d && k.api.now < d.till ? 1 : 0;
      k.cast.put(r.key, r.mesh, mulInto(k.m, h.m, mulInto(k.m3, r.at, fly(0, 0, 0, 0.07 * Math.sin(k.t * 0.9), 0.03 * Math.sin(k.t * 1.3) + 0.22 * go, 0, on, k.m2))));
    }
    if (!d) {
      this.of = null;
      return;
    }
    if (d !== this.of) {
      this.of = d;
      this.washed = 0;
      if (h) {
        soundAt(k.stage, 'splash-big', { x: h.m[12]!, z: h.m[14]! }, { gain: 1.8, rate: 0.85 });
        soundAt(k.stage, 'whale', { x: h.m[12]!, z: h.m[14]! }, { gain: 1.1, rate: 1.5 });
        splashAt(k.fx, k.stage, h.m[12]!, h.m[14]!, 2.4);
      }
    }
    for (; this.washed < d.washed.length; this.washed++) {
      const w = d.washed[this.washed]!, m = h?.m;
      if (m) soundAt(k.stage, 'hit-wood', { x: m[12]!, z: m[14]! }, { gain: 1.5, rate: 0.8 });
      if (m) { const x = m[12]! + w.dx * 3 + m[8]! * 3, z = m[14]! + w.dz * 3 + m[10]! * 3; splashAt(k.fx, k.stage, x, z, 2.2); spray(k.fx, x, z, 12, 6, 2.4, 1.3); }
    }
    if (!h || k.api.now >= d.till) return;
    this.beat += k.dt;
    if (this.beat < WAVE.every) return;
    this.beat = 0;
    const i = this.n++, grown = Math.min(1, (k.api.now - d.at) / 0.35), fade = Math.min(1, (d.till - k.api.now) / 0.3);
    for (const s of [1, -1]) {
      out(h.m, s * h.rig.halfBeam * 0.55, 0, h.rig.bow + 0.6, this.p);
      const [x, , z] = this.p, fx = h.m[8]!, fz = h.m[10]!, fl = Math.hypot(fx, fz) || 1, ox = (h.m[0]! * s) / fl, oz = (h.m[2]! * s) / fl, ux = fx / fl, uz = fz / fl, high = WAVE.high * grown * fade * (0.9 + 0.2 * Math.sin(i * 1.7));
      // (Each faces out and a little ahead, so together they make one long curling wall off her bow.)
      const face = Math.atan2(ox * 0.86 + ux * 0.5, oz * 0.86 + uz * 0.5);
      k.fx.play(`crest-wave${i % 3}`, () => crestMesh(i % 3), WAVE.life, (u, m) => {
        const r = WAVE.out * easeOut(u), up = high * Math.min(1, u * 5 + 0.35) * (1 - u ** 2.2);
        place(x + ox * r, SEA_Y + 0.01, z + oz * r, face, 1.15 * (1 - 0.85 * u ** 5), Math.max(0.01, up), 0.95 * (1 - 0.35 * u), m);
      });
      if (i % 2) {
        const a = i * 2.4;
        spray(k.fx, x + ox * 0.9 + Math.sin(a) * 0.3, z + oz * 0.9 + Math.cos(a) * 0.3, 3, 4.6 * grown, 1.6, 1.1);
      }
    }
    if (i % 5 === 0) splashAt(k.fx, k.stage, this.p[0], this.p[2], 0.9);
  }
}
