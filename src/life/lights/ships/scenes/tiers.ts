// (Sea 24) What the tiered shipyard's prepared scenes share (./yard-small.scene.ts, ./yard-grow.scene.ts,
// ./yard-grown.scene.ts, ./dock-needs-yard.scene.ts): a shipyard of `tier` built by real edits on the landing's
// shore nearest the fire, as a player builds it (src/empire/lights/sea/yard.ts `yardLayout`: the slip of four Docks,
// the small house behind it, the slip run out to six, the dock along the shore, the tall house), at a place where
// every tier fits; and the yard's card opened on it once the life has found it.

// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { columnIndex, key } from '@/core/grid';
import { mayBuild } from '@/empire/light';
import { PART_OF, partsOf, TOP_TIER, yardLayout } from '@/empire/lights/sea/yard';
import { setBuildGate } from '@/world/world';

const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** Where the yard was built: its slip's land end, the way out to sea, across, and the quay's side. */
export interface TierSite {
  x: number;
  z: number;
  dx: number;
  dz: number;
  ax: number;
  az: number;
  side: 1 | -1;
}

/** The middle of the slip as it will run (six long), where the camera looks. */
export function siteLook(s: TierSite, along = 2): { x: number; z: number } {
  return { x: s.x + 0.5 + s.ax * 0.5 + s.dx * along, z: s.z + 0.5 + s.az * 0.5 + s.dz * along };
}

/**
 * A shipyard of `tier` (1–5; Sea 40: 6, with its iron works, once the scene has made the Iron City hers) by real edits near the fire, at the nearest place every tier fits (open, lit water for
 * its docks and past the slip's end, level land for its houses, nothing beside the slip). Tried place by place
 * until the rules see a yard of that tier. Null: none fits.
 */
export function buildTier(st: Stage, tier: number, room = 5): TierSite | null {
  // (Slice 04f) `room`: the tiers the place must have room for (5: every tier). A scene of the first tiers asks less:
  // on seed 12 no place by the fire fits all five, and "Grow your shipyard" wants only the slip and its small house.
  const all = room >= 5;
  const size = st.g.plan.size;
  const H = (x: number, z: number): number => (x < 1 || z < 1 || x >= size - 1 || z >= size - 1 ? -1 : (st.g.terrain.height[columnIndex(x, z)] ?? -1));
  const taken = (x: number, z: number): boolean => {
    for (let y = 0; y <= 6; y++) if (st.b.world.blocks.has(key(x, y, z))) return true;
    return false;
  };
  const sites: (TierSite & { d: number; levels: Record<string, number> })[] = [];
  const f = st.fire;
  for (let z = f.z - 26; z <= f.z + 26; z++)
    for (let x = f.x - 26; x <= f.x + 26; x++) {
      if (H(x, z) !== 0) continue;
      for (const [dx, dz] of DIRS)
        for (const across of [1, -1] as const) {
          const ax = -dz * across, az = dx * across;
          const at = (i: number, k: number): [number, number] => [x + dx * i + ax * k, z + dz * i + az * k];
          if (H(...at(-1, 0)) <= 0 || H(...at(-1, 1)) <= 0) continue;
          for (const side of [1, -1] as const) {
            const l = yardLayout(x, z, dx, dz, ax, az, side);
            const water = (c: { x: number; z: number }): boolean => H(c.x, c.z) === 0 && !taken(c.x, c.z) && st.field.clear(c.x, c.z);
            if (![...l.slip, ...(all ? [...l.long, ...l.quay] : [])].every(water)) continue;
            const levels: Record<string, number> = {};
            let ok = true;
            for (const part of tier > TOP_TIER ? (['shed', 'loft', 'works'] as const) : all ? (['shed', 'loft'] as const) : (['shed'] as const)) {
              const lv = H(l[part][0]!.x, l[part][0]!.z);
              if (lv <= 0 || !l[part].every((c) => H(c.x, c.z) === lv && !taken(c.x, c.z) && st.field.clear(c.x, c.z))) ok = false;
              levels[part] = lv;
            }
            const far = side > 0 ? -1 : 2, near = side > 0 ? 2 : -1;
            for (let i = 0; i < (all ? 6 : 2) && ok; i++) {
              if (taken(...at(i, far)) || (i >= 2 && (H(...at(i, far)) !== 0 || H(...at(i, near)) !== 0 || taken(...at(i, near))))) ok = false;
            }
            // (Nothing beside the short slip either: a dock or a quay there would make it no slip.)
            if (!all) for (let i = 0; i < 2 && ok; i++) if (taken(...at(i, near))) ok = false;
            if (all) for (const k of side > 0 ? [4, 5] : [-3, -4]) if (ok && H(...at(-1, k)) <= 0) ok = false;
            let lit = 0;
            for (let i = all ? 6 : 2; ok && i < (all ? 10 : 6); i++) if (H(...at(i, 0)) === 0 && H(...at(i, 1)) === 0 && !taken(...at(i, 0)) && st.field.clear(...at(i, 0))) lit++;
            if (ok && lit >= 4) sites.push({ x, z, dx, dz, ax, az, side, levels, d: Math.hypot(x - f.x, z - f.z) });
          }
        }
    }
  sites.sort((a, b) => a.d - b.d);
  // The water and the ground as the shell tells the rules them (src/app/lights.ts: `setWater`).
  st.e.setWater((x, z) => H(x, z) === 0, (x, z) => Math.max(0, H(x, z)));
  setBuildGate((edit) => mayBuild(st.field, edit));
  try {
    for (const s of sites.slice(0, 16)) {
      const was = st.b.world;
      const l = yardLayout(s.x, s.z, s.dx, s.dz, s.ax, s.az, s.side);
      try {
        for (const part of partsOf(true).slice(0, tier)) {
          const { piece, storeys } = PART_OF[part];
          for (const c of l[part])
            for (let fl = 0; fl < storeys; fl++) st.b.block(piece, c.x, piece === 'dock' ? 0 : s.levels[part]! + fl, c.z, piece === 'house' ? { color: part === 'shed' ? 7 : 0 } : {});
        }
      } catch {
        st.b.world = was;
        continue;
      }
      st.look();
      if (st.e.yards().some((y) => y.slip === tier)) return { x: s.x, z: s.z, dx: s.dx, dz: s.dz, ax: s.ax, az: s.az, side: s.side };
      st.b.world = was;
      st.look();
    }
  } finally {
    setBuildGate(null);
  }
  return null;
}

/** Once the page is up: the yard's card opened on the first yard, as a click on it opens it (tried for four seconds). */
export function openYardCard(lc: unknown): void {
  const open = (left: number): void => {
    const h = (lc as unknown as { ships?: { ships: { director: { yards: { key: string }[] } }; card: { openYard(k: string): void } | null } | null }).ships;
    const key = h?.ships.director.yards[0]?.key;
    if (key && h?.card) h.card.openYard(key);
    else if (left > 0) setTimeout(() => open(left - 1), 200);
  };
  open(20);
}
