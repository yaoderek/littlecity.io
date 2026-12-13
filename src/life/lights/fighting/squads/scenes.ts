// Where the squads' prepared scenes put things (./squads-fort.scene.ts, ./squads-bridge.scene.ts,
// ./squads-barracks.scene.ts). Shell code's helper, as the fleet's ../fleet/scenes.ts is: it reads the throwaway
// empire's Stage and writes the rules' own calls. WRITTEN where no call makes it yet: which squads there are, of
// which kind, and where.

// (A type only, gone when built: this is the scene files' helper, shell code as they are, kept beside them.)
// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import ground from './ground.rules';
import { SQUADS_BAG } from './squads';

export const SQUADS_SCENE = { gold: 5000, wall: 12 } as const;

/** One squad as a scene writes it: its kind and where it is (aboard a ship, ready at the barracks). */
export interface SceneSquad {
  kind: string;
  state: 'ready' | 'aboard';
  ship?: number;
}

/** The empire's squads made `list` (ids 1..n), their kinds written in the squads' bag; then `extra`. */
export function writeSquads(st: Stage, list: readonly SceneSquad[], extra?: (s: Record<string, unknown>) => void): void {
  const s = st.e.snapshot() as { squads: unknown[]; nextSquad: number; content: Record<string, unknown> } & Record<string, unknown>;
  const barracks = st.e.barracks()[0];
  s.squads = list.map((q, i) => ({ id: i + 1, barracks: barracks?.key ?? 'barracks', town: barracks?.town ?? 'landing', state: q.state, ship: q.ship ?? null, startedAt: 0 }));
  s.nextSquad = list.length + 1;
  const kinds: Record<string, string> = {};
  list.forEach((q, i) => q.kind !== 'spears' && (kinds[String(i + 1)] = q.kind));
  s.content = { ...s.content, [SQUADS_BAG]: { kinds, mend: {} } };
  extra?.(s);
  st.e = st.fresh(s);
  st.look();
}

/** Land at a column of the stage. */
export const landOf =
  (st: Stage) =>
  (x: number, z: number): boolean => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return cx >= 0 && cz >= 0 && cx < EMPIRE_SIZE && cz < EMPIRE_SIZE && st.g.terrain.height[cx + cz * EMPIRE_SIZE]! > 0;
  };

/** A heading from (x, z) with land every column from `from` to `to` out (the longest such; null: none). */
export function overLand(st: Stage, x: number, z: number, from: number, to: number): number | null {
  const land = landOf(st);
  for (let h = 0; h < 360; h += 5) {
    const [dx, dz] = directionOf(h);
    let ok = true;
    for (let k = from; k <= to && ok; k++) ok = land(x + dx * k, z + dz * k);
    if (ok) return h;
  }
  return null;
}

export const groundOf = (st: Stage) => contentOf(st.e, ground);
