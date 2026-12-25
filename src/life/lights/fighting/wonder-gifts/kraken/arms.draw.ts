// The Kraken's Arm at work (Fighting 33): the two arms slip off her sides into the water, a dark goes under the waves to the enemy, and they
// burst up either side of it, close over its deck and draw tight, their tips curled up out of the water; it heels and shudders at each squeeze, splinters flying; then they let
// go, sink, and come up along her sides again. The kraken's own arms: its pieces, its weight (../../kraken/limb.ts).
import { SEA_Y } from '@/core/grid';
import { hitAt, splashAt } from '@/life/lights/fighting/blast/hit';
import { soundAt } from '@/life/lights/sound/hooks';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { spine, type Spine } from '../../kraken/arm';
import { along, chain, CUTS, follow, girth, LIMB, pin, settle, Skin, type Chain } from '../../kraken/limb';
import { pieceMesh, WHOLE } from '../../kraken/kraken.meshes';
import { discMesh } from '../../serpent/serpent.meshes';
import { plunge, spray } from '../../wonder-fights/water';
import { hullBy, type Kit } from '../draw';
import { riderOf } from '../riders';
import { SEIZE, type Seized } from './seize';

const N = LIMB.joints, P = LIMB.pieces;
/** Longer and thicker than she carries them: they are the kraken's own, and must be seen over a ship's sails. */
const LEN = 10, THICK = 0.6;
const PATH = 72, path = new Float64Array((PATH + 1) * 3);

/** An arm clasping a hull: up out of the sea on its near side, over the deck, down the far side to the water, its tip curled up there. (cx, cz) points to its near side. */
function clasp(out: Spine, x: number, z: number, cx: number, cz: number, ax: number, az: number, beam: number, squeeze: number, t: number): void {
  const wide = beam / 2 + 0.95 - 0.28 * squeeze, high = 2.35 - 0.35 * squeeze;
  for (let i = 0; i <= PATH; i++) {
    const u = i / PATH;
    let c: number, y: number;
    if (u < 0.6) {
      const a = -0.45 + (u / 0.6) * (Math.PI + 0.62);
      [c, y] = [wide * Math.cos(a) * (a < 0 ? 1.25 : 1), 0.25 + high * Math.sin(a)];
    } else {
      // Its tip: outward from the water, up and round.
      const v = (u - 0.6) / 0.4, a = v * 5.2, d = 0.95 * (1 - 0.62 * v);
      [c, y] = [-wide * 0.985 - 0.75 * Math.min(1, v * 3) - Math.sin(a) * d * 0.75, -0.15 + 1.05 * Math.min(1, v * 2) - Math.cos(a) * d * 0.9 + 0.12 * Math.sin(t * 3.1 + v * 3)];
    }
    const l = 0.5 * Math.sin(u * 3 + t * 0.9) * u;
    path[i * 3] = x + cx * c + ax * l;
    path[i * 3 + 1] = SEA_Y + y;
    path[i * 3 + 2] = z + cz * c + az * l;
  }
  // Its joints stand at even lengths along that way.
  let i = 0, gone = 0;
  const far = (k: number): number => Math.hypot(path[k * 3 + 3]! - path[k * 3]!, path[k * 3 + 4]! - path[k * 3 + 1]!, path[k * 3 + 5]! - path[k * 3 + 2]!);
  let one = far(0);
  for (let j = 0; j <= N; j++) {
    const at = (j / N) * LEN;
    while (i < PATH - 1 && gone + one < at) {
      gone += one;
      one = far(++i);
    }
    const k = Math.min(1, (at - gone) / (one || 1));
    for (let q = 0; q < 3; q++) out[j * 3 + q] = path[i * 3 + q]! + (path[i * 3 + 3 + q]! - path[i * 3 + q]!) * k;
  }
}
/** Seconds: the arms leave her sides, are under the water, and come up. */
const GO = { leave: 0.35, up: 0.55, tight: 0.95 } as const;

export class Arms {
  private of: Readonly<Seized> | null = null;
  /** How far the arms lie along her sides (0: gone under), and what is left of the last hold as they sink. */
  private home = 1;
  private sink = 0;
  private struck = 0;
  private up = false;
  private readonly chains: [Chain, Chain] = [chain(), chain()];
  private readonly pose = spine();
  private readonly skin = new Skin(P);

  draw(k: Kit, ship: number | null, on: number): void {
    const s = k.api.seized, h = ship === null ? null : hullBy(k, ship);
    if (s && s !== this.of && s.at !== this.of?.at) {
      this.of = s;
      this.sink = this.struck = 0;
      this.up = false;
      for (const c of this.chains) c.laid = false;
      if (h) {
        for (const q of [1, -1]) splashAt(k.fx, k.stage, h.m[12]! + h.m[0]! * q * h.rig.halfBeam, h.m[14]! + h.m[2]! * q * h.rig.halfBeam, 1.2);
        soundAt(k.stage, 'whale', { x: h.m[12]!, z: h.m[14]! }, { rate: 1.25, gain: 1.4 });
      }
    }
    const o = this.of;
    if (o && !s) this.sink += k.dt;
    if (o && this.sink > 1.2) this.of = null;
    const away = this.of !== null;
    this.home += ((away ? 0 : 1) - this.home) * (1 - Math.exp(-(away ? 9 : 3) * k.dt));
    if (h && on > 0.02 && this.home * on > 0.03) {
      // (Asleep along her sides they breathe a little.)
      const r = riderOf('krakens-arm', h.rig)!, w = 1 + 0.012 * Math.sin(k.t * 1.7);
      k.cast.put(r.key, r.mesh, mulInto(k.m, h.m, fly(0, -1.9 * (1 - this.home * on), 0, 0, 0, 0, w, k.m2)));
    }
    if (o && this.of) this.hold(k, o, h ? [h.m[12]!, h.m[14]!] : [o.x, o.z]);
  }

  private hold(k: Kit, o: Readonly<Seized>, her: readonly [number, number]): void {
    const t = k.api.now - o.at, let0 = clamp01(this.sink / 1.1), r = (o.heading * Math.PI) / 180, ax = -Math.sin(r), az = -Math.cos(r), cx = az, cz = -ax;
    if (t < GO.up + 0.15) {
      // The dark of them going under the water from her to it.
      const u = easeInOut(clamp01(t / GO.up));
      for (const q of [0, 0.14, 0.28]) { const v = Math.max(0, u - q); k.cast.put('drop', discMesh, place(her[0] + (o.x - her[0]) * v, SEA_Y + 0.045, her[1] + (o.z - her[1]) * v, 0, 1.3 - q * 2, 1, 1.3 - q * 2, k.m), 0.42); }
      return;
    }
    const v = t - GO.up, squeeze = o.squeezed ? Math.exp(-((k.api.now - o.at - SEIZE.first - (o.squeezed - 1) * SEIZE.every) * 5)) : 0, first = !this.up;
    if (first) {
      this.up = true;
      soundAt(k.stage, 'splash-big', o, { gain: 1.6, rate: 0.8 });
    }
    if (o.squeezed > this.struck) {
      this.struck = o.squeezed;
      hitAt(k.fx, k.stage, o.x + ax * (o.squeezed % 2 ? 0.7 : -0.7), SEA_Y + 0.9, o.z + az * (o.squeezed % 2 ? 0.7 : -0.7), { kill: o.sunk, ship: true });
      spray(k.fx, o.x, o.z, 8, 3.6, 2.2);
      soundAt(k.stage, 'creak', o, { rate: 0.6, gain: 1.8 });
      soundAt(k.stage, 'hit-wood', o, { rate: 0.75, gain: 1.4 });
    }
    for (const side of [0, 1] as const) {
      const s = side ? -1 : 1, off = s * (o.beam / 2 + 1.1), lead = s * o.long * 0.2, x = o.x + cx * off + ax * lead, z = o.z + cz * off + az * lead, c = this.chains[side];
      if (first) plunge(k.fx, k.stage, x, z, 1);
      // Straight up out of the sea first, then over and round it; let go, they slide down where they stand.
      const rise = clamp01(v / 0.4), tight = clamp01((v - 0.35) / (GO.tight - 0.35)), low = LEN * 0.98 * (1 - rise) + LEN * 1.05 * let0 * let0;
      if (tight <= 0 || let0 > 0.25) for (let i = 0; i <= N; i++) {
        const u = i / N, j = i * 3;
        this.pose[j] = x - cx * s * 0.9 * u * u + 0.12 * Math.sin(k.t * 5 + u * 6);
        this.pose[j + 1] = SEA_Y - 0.4 - low + LEN * 0.92 * u;
        this.pose[j + 2] = z - cz * s * 0.9 * u * u;
      }
      else clasp(this.pose, o.x + ax * lead, o.z + az * lead, cx * s, cz * s, ax, az, o.beam, squeeze, k.t + side * 2);
      if (!c.laid) settle(c, this.pose, LEN);
      else follow(c, this.pose, LEN, { root: 26, tip: 13, damp: 0.72 }, k.dt);
      if (tight >= 1 && let0 <= 0.25) pin(c, this.pose, 0.75);
      const q = this.skin;
      for (let i = 0; i <= P; i++) along(c.p, N, CUTS[i]! * N, q.q, i * 3);
      q.face(-cx * s, 0.0001, -cz * s);
      for (let i = 0; i < P; i++) {
        const rr = THICK * girth(CUTS[i]!), m = q.piece(i, rr);
        if (q.q[i * 3 + 1]! < SEA_Y - rr - 0.05 && q.q[i * 3 + 4]! < SEA_Y - rr - 0.05) continue;
        k.cast.put(`gift-arm${side}-${i}`, () => pieceMesh(side, i, WHOLE), m);
      }
    }
  }
}
