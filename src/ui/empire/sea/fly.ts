// Fly mode over Empire's sea (design 8.5): what the sea gives src/ui/fly.ts. Owner: Voyage.
//
//   the box      the known sea (every inked region; in a raid only the island being raided, which the
//                player may not leave) with a soft wall of mist round it the eye slows into
//   in the way   every island the eye is over, at its own offset in render space, the focus or not
//                (src/fly/across.ts)
//   the focus    follows the flying eye across the channels; while fly mode is on nobody else moves it
//                (the eye of its dolly zoom stands far back, over some other region)
//   landing      the builder's view comes down over the island under the eye, or over the nearest of
//                the player's islands when the eye is over open sea or mist
//
// Nothing here exists until the sea is open (the Flag planted): before that fly mode is Free build's.

import { SEA_Y } from '@/core/grid';
import { CHANNEL, HOME, REGION, type RegionId, type SeaPos } from '@/empire/api';
import { cornerOf, regionAt } from '@/empire/chart';
import type { SessionDriver } from '@/empire/session';
import { groundSolid, outside, solidAcross, type PlacedSolid } from '@/fly/across';
import { FLIGHT } from '@/fly/flight';
import { createSolidMap, type SolidMap } from '@/fly/solid';
import type { CameraPose, TownView } from '@/render/api';
import { flatStart } from '@/render/sea/plan';
import type { ShapePlan } from '@/resolve/plan';
import { t } from '@/i18n';
import type { FlySea } from '../../fly';

/** How high over the sea the eye may go (world units): the tallest towers are some 30 up. */
const CEILING = 48;

interface Held {
  map: SolidMap;
  /** What it was made from: remade when either changes. */
  a: unknown;
  b: unknown;
  ox: number;
  oz: number;
  /** The solid() call it was last checked in. */
  checked: number;
}

/** The regions the eye may fly over: the known sea, or in a raid the island being raided alone. */
export function flyableRegions(state: { at: RegionId; inked: readonly RegionId[] }, mayLeave: boolean): RegionId[] {
  return mayLeave ? [...new Set([...state.inked, state.at])] : [state.at];
}

/** The player's islands: home once founded, and every region with a Flag on it (as the ledger counts them). */
export function playersIslands(state: { founded?: unknown; regions: Readonly<Record<number, { id: RegionId; placed: { flag?: number } } | undefined>> }): RegionId[] {
  const out: RegionId[] = state.founded !== undefined ? [HOME] : [];
  for (const r of Object.values(state.regions)) if (r && r.id !== HOME && (r.placed.flag ?? 0) > 0) out.push(r.id);
  return out;
}

/**
 * The column of land in a region nearest a sea position (sea columns, its height in levels), or null if
 * the region has no land above the sea.
 */
export function nearestLand(height: ArrayLike<number>, corner: SeaPos, p: SeaPos): { sx: number; sz: number; h: number } | null {
  let best: { sx: number; sz: number; h: number } | null = null;
  let bestD = Infinity;
  for (let z = 0; z < REGION; z++)
    for (let x = 0; x < REGION; x++) {
      const h = height[x + z * REGION] ?? 0;
      if (h <= 0) continue;
      const sx = corner.sx + x + 0.5, sz = corner.sz + z + 0.5;
      const d = (sx - p.sx) ** 2 + (sz - p.sz) ** 2;
      if (d < bestD) {
        bestD = d;
        best = { sx, sz, h };
      }
    }
  return best;
}

export function createFlySea(session: SessionDriver, view: TownView, shape: () => ShapePlan): FlySea {
  const held = new Map<RegionId, Held>();
  let stamp = 0;
  const state = () => session.empire.state;

  /** The known squares in render space (corners), worked out again when the focus, the inked or a raid changes. */
  let squaresFor = '';
  let squares: [number, number][] = [];
  const known = (): [number, number][] => {
    const s = state();
    const may = session.empire.mayLeave();
    const k = `${s.at}|${s.inked.length}|${may}`;
    if (k !== squaresFor) {
      squaresFor = k;
      squares = flyableRegions(s, may).map((id) => session.toRender(cornerOf(id)));
    }
    return squares;
  };

  const placed = (id: RegionId): PlacedSolid => {
    let h = held.get(id);
    if (h && h.checked === stamp) return h;
    let a: unknown, b: unknown, make: () => SolidMap;
    if (id === state().at) {
      // The focus: the game's newest shape, and its dressing only once it is this shape's.
      const sh = shape();
      const plans = session.region(id).plans;
      const dressing = plans && plans.shape === sh ? plans.dressing : null;
      a = sh;
      b = dressing;
      make = () => createSolidMap(sh, dressing);
    } else {
      const r = session.region(id);
      if (r.plans) {
        const p = r.plans;
        a = p.shape;
        b = p.dressing;
        make = () => createSolidMap(p.shape, p.dressing);
      } else {
        a = r.terrain;
        b = r.world;
        make = () => groundSolid(r.terrain, r.world);
      }
    }
    const [ox, oz] = session.toRender(cornerOf(id));
    if (!h || h.a !== a || h.b !== b) {
      h = { map: make(), a, b, ox, oz, checked: stamp };
      held.set(id, h);
    }
    h.ox = ox;
    h.oz = oz;
    h.checked = stamp;
    return h;
  };
  const at = (x: number, z: number): PlacedSolid | null => {
    const id = regionAt(session.toSea(x, z));
    return id === null ? null : placed(id);
  };

  return {
    open: () => session.debug.seaOpen,
    corner() {
      const c = cornerOf(state().at);
      return [c.sx, c.sz];
    },
    box() {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of known()) {
        x0 = Math.min(x0, x);
        z0 = Math.min(z0, z);
        x1 = Math.max(x1, x + REGION);
        z1 = Math.max(z1, z + REGION);
      }
      // The mist is the soft wall (mist below); the box only stands a little beyond it.
      const m = FLIGHT.mist + 2;
      return { lo: [x0 - m, SEA_Y + FLIGHT.radius, z0 - m], hi: [x1 + m, CEILING, z1 + m] };
    },
    mist: (x, z) => outside(known(), REGION, x, z),
    solid() {
      stamp++;
      // Regions far behind are let go.
      if (held.size > 12) for (const [id, h] of held) if (stamp - h.checked > 600) held.delete(id);
      return solidAcross(at, SEA_Y);
    },
    follow(eye) {
      const p = session.toSea(eye[0], eye[2]);
      const id = regionAt(p);
      const s = state();
      // Only into the known sea: an eye beyond it (the dolly zoom may set it down past the mist) comes back in first.
      if (id === null || id === s.at || !session.empire.mayLeave() || !flyableRegions(s, true).includes(id)) return;
      const c = cornerOf(id);
      const lx = p.sx - c.sx, lz = p.sz - c.sz;
      // Past the channel's far side, so it cannot flutter.
      if (lx >= CHANNEL && lz >= CHANNEL && lx <= REGION - CHANNEL && lz <= REGION - CHANNEL) session.focus(id, 'fly');
    },
    phase(p) {
      session.holdFocus(p === 'off' ? null : 'fly');
    },
    takeOff(cam: CameraPose): CameraPose {
      const c = view.canvas;
      const aspect = c.clientWidth / Math.max(1, c.clientHeight);
      // Drawn back over the flat map, the flight begins (and the way out ends) where the 3D view begins.
      const least = flatStart(aspect) * 1.02;
      return cam.zoom < least ? { ...cam, zoom: least } : cam;
    },
    note: () => (session.empire.mayLeave() ? null : t('Raiders! You stay over this island until the raid is over')),
    landed() {
      // Landed over another region (and perhaps drawn back too far for the focus to follow the camera by itself):
      // the tray, the coins and everything else are that island's at once.
      const c = view.getCamera();
      const id = regionAt(session.toSea(c.target[0], c.target[2]));
      if (id !== null && id !== state().at && session.empire.mayLeave()) session.focus(id, 'fly');
    },
    landing(eye) {
      const s = state();
      const p = session.toSea(eye[0], eye[2]);
      const may = session.empire.mayLeave();
      const flyable = new Set(flyableRegions(s, may));
      const landOf = (id: RegionId): { sx: number; sz: number; h: number } | null => nearestLand(session.region(id).terrain.height, cornerOf(id), p);
      const here = regionAt(p);
      let best = here !== null && flyable.has(here) ? landOf(here) : null;
      if (!best) {
        // Over open sea or mist: the nearest of the player's islands.
        const yours = may ? playersIslands(s) : [s.at];
        if (!yours.length) yours.push(s.at);
        const mid = (id: RegionId): number => {
          const c = cornerOf(id);
          return Math.hypot(c.sx + REGION / 2 - p.sx, c.sz + REGION / 2 - p.sz);
        };
        let bestD = Infinity;
        for (const id of yours.sort((a, b) => mid(a) - mid(b)).slice(0, 4)) {
          const l = landOf(id);
          const d = l ? Math.hypot(l.sx - p.sx, l.sz - p.sz) : Infinity;
          if (d < bestD) {
            bestD = d;
            best = l;
          }
        }
      }
      if (!best) {
        const c = cornerOf(s.at);
        best = { sx: c.sx + REGION / 2, sz: c.sz + REGION / 2, h: 1 };
      }
      const [x, z] = session.toRender({ sx: best.sx, sz: best.sz });
      // (The builder's target stands a level up, as the Land button's does.)
      return [x, 1, z];
    },
  };
}
