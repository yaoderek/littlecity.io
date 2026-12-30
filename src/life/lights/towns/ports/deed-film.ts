// A port's deed as a film (World 26): what the six share. Each port's own file says its shots, told on its recipe's own map
// (columns, heights in world units), and what happens in it. Owner: World.

import { contentOf } from '@/empire/lights/shared/content';
import { calm } from '@/life/lights/films/calm';
import { defineFilm, type Film, type FilmKit, type Playing } from '@/life/lights/films/film';
import type { Look, V3 } from '@/life/lights/films/shots';
import { partPhases } from '@/life/signals';
import { PORTS } from '@/world/big/ports';
import { ringOf, townsAtSea } from '../hail';
import lines from './deeds.lines';
import deeds from './deeds.rules';

/** Columns off, she has changed her mind. */
const GONE = 24;

export interface PortFilm {
  id: string;
  seconds: number;
  named: number;
  still: number;
  /** An eye: where it stands and what it looks at, both [x, height over the sea, z] on the port's own map; its lens. */
  shots: readonly { till: number; from: PortLook; to: PortLook; move?: 'rest'; into?: number }[];
  /** What happens in it. (x0, z0): where the port's own map begins in the world. */
  plays(k: FilmKit, x0: number, z0: number): Omit<Playing, 'leave'>;
}
export type PortLook = readonly [eye: V3, at: V3, fov: number];

export function defineDeed(f: PortFilm): Film {
  const def = PORTS.find((p) => p.id === f.id)!;
  // (Told from the map's first corner, looking north: a point's `ahead` is north of it.)
  const own = ([eye, at, fov]: PortLook): Look => ({ eye: [eye[0], eye[1], -eye[2]], at: [at[0], at[1], -at[2]], fov });
  const shots = f.shots.map((s) => ({ ...s, from: own(s.from), to: own(s.to) }));
  return defineFilm({
    id: f.id,
    name: () => lines.line(`deeds.${f.id}-film` as Parameters<typeof lines.line>[0]),
    seconds: f.seconds,
    named: f.named,
    still: f.still,
    sided: false,
    owed: true,
    due(k) {
      const d = contentOf(k.empire, deeds);
      if (d?.asked !== f.id) return null;
      const town = townsAtSea()?.towns.find((q) => q.id === f.id), b = k.voyage.boat;
      if (!k.voyage.helm || !town?.deed || [town.deed, ringOf(town)].every((t) => Math.hypot(b.x - t.x, b.z - t.z) > GONE)) return d.drop(), null;
      return calm(k) ? { x: def.x, z: def.z, heading: 0 } : null;
    },
    shots: () => shots,
    open(k, _at, again) {
      const d = again ? null : contentOf(k.empire, deeds), b = k.voyage.boat;
      d?.shown(f.id);
      const plays = f.plays(k, def.x, def.z), over = (): void => d?.over(f.id, b.x, b.z);
      return {
        ...plays,
        leave: over,
        // (Broken off, it is paid all the same.)
        close() {
          over();
          plays.close();
        },
      };
    },
  });
}

/** The hour at `t`: from the hour it is to the blue end of dusk, over [a, b] seconds. In the night it stays as it is. */
export function dusks(a: number, b: number): (t: number, from: number) => number {
  return (t, from) => {
    const p = partPhases(), to = p.night.start + 0.06 * (p.night.end - p.night.start);
    if (from >= to && from < p.night.end) return from;
    const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return from + (to - from) * u * u * (3 - 2 * u);
  };
}
