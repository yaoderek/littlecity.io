// The lights the ring of the ending wakes (Look 12): each town that knows her, her own, and the islands between, as a handful of warm windows seen from
// high up, where the towns themselves are only shapes. Each waits for the ring, flares as it passes, and goes out with the dawn.

import type { Empire } from '@/empire/lights-api';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { townsOf } from '@/life/lights/towns/show';
import { seaOf } from '@/life/lights/sea/show';
import { appView, facingCamera } from '@/life/lights/view';
import { lampGlowMesh } from '@/parts/lights/lighthouse';
import { hash } from '@/core/rand';
import { litBy } from '@/render/light-ring';

/** Lights an ordinary island, and how far apart. */
const ISLE = { windows: 2, wide: 5 } as const;
/** Windows a town, how far from its middle, their least size (columns, and as a share of how far off the eye is), and how strong. */
const TOWN = { windows: 6, wide: 8, size: 1.5, least: 0.008, strong: 0.8 } as const;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -9999, 0, 1];

export interface TownLights {
  /** `on`: how far it is dark enough for them, 0 to 1. */
  step(on: number): void;
  close(): void;
}

export function townLights(stage: LifeStage, empire: Empire, home: { x: number; z: number }): TownLights {
  const knows = new Set(empire.towns().filter((t) => t.met || t.joined).map((t) => t.id));
  const at = [...(townsOf(stage)?.towns ?? []).filter((t) => knows.has(t.id)), { id: 'home', x: home.x, z: home.z }].map((t) => ({ id: t.id, x: t.x, z: t.z, n: TOWN.windows as number, wide: TOWN.wide as number, k: 1 }));
  // (And the ordinary islands, a fire or two on each: somebody is awake there again.)
  for (const [i, q] of (seaOf(stage)?.isles?.list ?? []).entries()) at.push({ id: `isle-${i}`, x: q.x, z: q.z, n: ISLE.windows, wide: ISLE.wide, k: 0.75 });
  const all = at.flatMap((t) =>
    Array.from({ length: t.n }, (_, i) => {
      const r = (k: string): number => (hash(17, `${t.id}-${k}`, i) % 1000) / 1000, a = r('a') * Math.PI * 2, far = t.wide * Math.sqrt(r('r'));
      return { x: t.x + Math.cos(a) * far, z: t.z + Math.sin(a) * far, y: 5 + 3 * r('y'), k: t.k * (0.7 + 0.6 * r('k')), h: null as InstanceHandle | null };
    }),
  );
  return {
    step(on) {
      const eye = (appView()?.getEyeCamera?.() as { eye: readonly number[] } | null | undefined)?.eye;
      for (const w of all) {
        const far = eye ? Math.hypot(eye[0]! - w.x, eye[1]! - w.y, eye[2]! - w.z) : 0, lit = litBy(w.x, w.z) * on;
        // (Near, the windows themselves are the light.)
        const k = lit * Math.min(1, Math.max(0, (far - 40) / 60));
        if (k < 0.02) {
          w.h?.setMatrix(HIDDEN);
          continue;
        }
        w.h ??= stage.spawnMesh(lampGlowMesh(), HIDDEN);
        w.h.setMatrix(facingCamera(w.x, w.y, w.z, Math.max(TOWN.size, far * TOWN.least) * w.k * Math.min(1.7, k)));
        w.h.setParams(TOWN.strong * Math.min(1.1, k), 0, -2);
      }
    },
    close() {
      for (const w of all) w.h?.release();
    },
  };
}
