// The Colossus, first met (Slice 06). Owner: Slice.
//
//   A stone king asleep on his feet, her ship small on the water under him, the evening coming down. Then his face: shut
//   lids, dust in the folds of them. They open. It takes him a while to find her; when he has, he lifts his head and only
//   looks. Last, from her deck: all of him against the evening, and his two eyes on her.

import { herPlace } from '../her';
import { place } from '@/life/motion/pose';
import { easeInOut } from '@/life/motion/ease';
import { rubbleMesh } from '../../fighting/wonder-fights/colossus/colossus.meshes';
import { atRest } from '../../fighting/wonder-fights/colossus/act';
import { stageColossus } from '../../fighting/wonder-fights/colossus/acting';
import { PLACE } from '../../fighting/wonder-fights/colossus/place';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { hash, share } from './stagecraft';
import { defineWonder } from './wonder';

/** His face about his middle as he sleeps: how high, how far before him (to the north). */
const FACE = { y: 41, out: 3.4 } as const;
/** His lids part; he has found her; his head comes up. */
const OPENS = 5.1, FINDS = 6.5, LIFTS = 6.2;

export default defineWonder({
  of: 'colossus',
  seconds: 12,
  named: 9.3,
  still: 7.9,
  shots(s) {
    // (Places about him: x east, z north, whichever way she came.)
    const by = (x: number, y: number, z: number) => {
      const p = s.own(PLACE.middle.x - s.x0 - 0.5 + x, 0, PLACE.middle.z - s.z0 - 0.5 - z);
      return [p[0], y, p[2]] as [number, number, number];
    };
    return [
      { till: 3.7, from: { eye: [5, 2.6, s.off + 7], at: [0, s.top * 0.46, 0], fov: 34 }, to: { eye: [4, 3, s.off + 2], at: [0, s.top * 0.48, 0], fov: 34 } },
      { till: 8.4, move: 'rest', from: { eye: by(-5.5, FACE.y - 5.5, 20), at: by(-0.6, FACE.y - 0.6, FACE.out), fov: 40 }, to: { eye: by(-3.6, FACE.y - 4.2, 14.5), at: by(-0.6, FACE.y + 0.4, FACE.out), fov: 38 } },
      { till: 12, move: 'rest', from: { eye: by(9, 2.2, 47), at: by(0, 25, 0), fov: 58 }, to: { eye: by(8, 2.6, 52), at: by(0, 25, 0), fov: 58 } },
    ];
  },
  plays(k, s) {
    const asleep = atRest(), fx = new Fx(k.stage), M = PLACE.middle, b = herPlace(k.stage, k.voyage);
    // The way to her from him, to his west, as far as a neck goes.
    const way = Math.max(-0.6, Math.min(0.6, Math.atan2(M.x - b.x, M.z - b.z)));
    let now = 0, dust = 0, woke = false, drew = false;
    stageColossus(k.stage, (p) => {
      const fist = p.fist;
      Object.assign(p, asleep, { fist });
      // One breath in his sleep; a deep one as he wakes.
      const breath = Math.sin(now * 1.3), wakes = easeInOut(share(now, LIFTS, LIFTS + 1.9)), deep = Math.sin(share(now, OPENS - 1, OPENS + 2.2) * Math.PI);
      p.pitch = asleep.pitch + 0.012 * breath - 0.07 * deep - 0.02 * wakes;
      p.py = 0.12 * breath + 0.3 * deep;
      // His lids: a crack, held, then slowly open; one slow blink as he makes her out.
      const crack = 0.16 * share(now, OPENS, OPENS + 0.35), full = 0.62 * easeInOut(share(now, OPENS + 0.8, OPENS + 1.9));
      const blink = Math.sin(share(now, 7.35, 7.75) * Math.PI);
      p.lids = (crack + full) * (1 - blink);
      p.nod = asleep.nod + (0.13 - asleep.nod) * wakes;
      p.turn = asleep.turn + (way * 0.85 - asleep.turn) * easeInOut(share(now, FINDS, FINDS + 1.6));
      p.tilt = asleep.tilt * (1 - wakes);
      // Not wrath: he has been alone a long time.
      p.wrath = -0.9 + 0.75 * wakes;
    });
    return {
      step(t, dt) {
        now = t;
        fx.step(dt);
        if (!drew && t > 4) {
          drew = true;
          soundAt(k.stage, 'thunder', { x: b.x, z: b.z }, { rate: 0.45, gain: 0.35 });
        }
        if (!woke && t >= OPENS) {
          woke = true;
          soundAt(k.stage, 'horn', { x: b.x, z: b.z }, { rate: 0.4, gain: 0.5, wait: 0.5 });
        }
        // Grit off his brows and lids as they move.
        dust -= dt;
        if (dt > 0 && dust <= 0 && t > OPENS - 0.3 && t < OPENS + 2.6) {
          dust = 0.07;
          const i = Math.floor(t * 40), x = M.x + (hash(i, 1) - 0.5) * 4.4, z = M.z - FACE.out - 0.6 - hash(i, 2) * 0.8, y = FACE.y + 1.2 - hash(i, 3) * 1.4, z0 = 0.05 + 0.09 * hash(i, 4);
          fx.play('grit', rubbleMesh, 1.5, (u, m) => place(x + 0.3 * u, y - 13 * u * u, z - 0.4 * u, i + u * 5, z0, z0, z0, m));
        }
      },
      evening: (t) => 0.5 * share(t, 0.2, 4.6),
      close() {
        stageColossus(k.stage, null);
        fx.release();
      },
    };
  },
});
