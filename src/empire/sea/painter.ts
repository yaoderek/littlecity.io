// The player's ships drawn on the water (design 8.3). Owner: Voyage.
//
// With a view's sea that draws vessels (view.sea with `drawsVessels`, src/render/sea) the vessels are
// handed to it and it draws them, with their wakes, wherever they are. Without it (the sea view not there yet, or a test page) they are
// drawn here, on the focus region's stage, with the town's own ships: a cog or a galleon as the harbour's
// ShipBody (sails set and trimmed to the wind), a skiff as a little cog. Either way the ship is
// never faded or shrunk: it is there while it exists.

import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly } from '@/life/motion/pose';
import { ShipBody, type ShipWind } from '@/life/ships/body';
import type { TownView } from '@/render/api';
import type { SeaView, Vessel } from '../api';
import type { SeaWind } from './sailing';

export interface Painter {
  draw(vessels: readonly Vessel[], wind: SeaWind, dt: number): void;
  /** The stage was made again (the focus moved): every drawing is made afresh. */
  reset(): void;
  dispose(): void;
}

interface Drawn {
  kind: Vessel['kind'];
  body: ShipBody | null;
  boat: InstanceHandle | null;
}

/** Drawn size of each ship against the town's own (a skiff is a small cog). */
const SCALE: Partial<Record<Vessel['kind'], number>> = { skiff: 0.58 };

/** The hull's yaw (radians, the ship parts' convention: bow along +z) for a heading (0 north). */
export const hullYaw = (heading: number): number => (heading * Math.PI) / 180 + Math.PI;

export function createPainter(view: TownView): Painter {
  // view.sea is the sea view's (src/render/sea): absent until that lands, and on any view without one.
  const sea = (view as TownView & { sea?: SeaView & { drawsVessels?: boolean } }).sea;
  if (sea?.drawsVessels) {
    return {
      draw: (vessels) => sea.setVessels(vessels),
      reset() {},
      dispose: () => sea.setVessels([]),
    };
  }
  const stage: LifeStage = view.stage;
  const drawn = new Map<number, Drawn>();
  const m = new Array<number>(16);
  const release = (d: Drawn): void => {
    try {
      d.body?.release();
      d.boat?.release();
    } catch {
      // A stage that has been made again has let them go already.
    }
  };
  return {
    draw(vessels, wind, dt) {
      const seen = new Set<number>();
      for (const v of vessels) {
        seen.add(v.id);
        let d = drawn.get(v.id);
        if (d && d.kind !== v.kind) {
          release(d);
          d = undefined;
        }
        if (!d) {
          const at = fly(v.x, SEA_Y, v.z, hullYaw(v.heading), 0, 0, 1, m);
          // A skiff is a little one-masted ship: the cog's lines at a little over half the size.
          d = { kind: v.kind, body: new ShipBody(stage, v.kind === 'galleon' ? 'galleon' : 'cog', 3, at, v.sail), boat: null };
          drawn.set(v.id, d);
        }
        const yaw = hullYaw(v.heading);
        // A little heel to the wind when she sails, and the swell.
        const scale = SCALE[v.kind] ?? 1;
        const hull = fly(v.x, SEA_Y, v.z, yaw, 0, v.speed > 0.2 ? 0.04 * v.sail : 0, scale, m);
        if (d.body) {
          const fx = Math.sin(yaw), fz = Math.cos(yaw);
          const sw: ShipWind = { along: wind.dirX * fx + wind.dirZ * fz, lee: wind.dirX * fz - wind.dirZ * fx, strength: wind.strength };
          d.body.setAll(v.sail);
          d.body.trim(dt, sw, 1.4);
          d.body.pose(hull, Math.atan2(wind.dirX, wind.dirZ), scale);
        } else d.boat!.setMatrix(hull);
      }
      for (const [id, d] of drawn) {
        if (seen.has(id)) continue;
        release(d);
        drawn.delete(id);
      }
    },
    reset() {
      for (const d of drawn.values()) release(d);
      drawn.clear();
    },
    dispose() {
      for (const d of drawn.values()) release(d);
      drawn.clear();
    },
  };
}
