// What a beaten giant's item makes of the ship it is fitted to (Fighting 33): paint laid over her own drawing, and what grows on her.
// One file an item beside this one, gathered in ./index.ts; it is told only her rig, so it fits every kind of hers from the cog up.
// All of it is part of her own hull's and yards' meshes: a transformed ship costs no more draws than a plain one. Owner: Fighting.
//
// Frame: afloat, +Z the bow, +Y up, y = 0 the waterline. What moves (the bell, falling petals) is drawn apart, by
// src/life/lights/fighting/wonder-gifts. Never drawn in Free build.

import type { MeshBuilder } from '@/gen/mesh';
import type { Rgb } from '@/parts/ground/kit';
import type { Livery } from '../empire/livery';
import type { SailDef, ShipRig } from '../rig';

export interface ItemDrawing {
  /** Her paint: the item's over her side's own (her flags stay hers). */
  livery(hers: Livery): Livery;
  /** Every colour of her own drawing once painted (what her part paints by itself: funnels, tops, hatches), as the item leaves it; `glow`: a lamp or a pane. */
  tint(c: Rgb, glow: boolean): Rgb;
  /** What stands on her hull. */
  hull(b: MeshBuilder, rig: ShipRig): void;
  /** What hangs on a yard: in the sail's own frame (../sail.part.ts), a square sail's yard along X, a lateen's along Z. */
  yard?(b: MeshBuilder, sail: SailDef, along: 'x' | 'z', from: number, to: number): void;
  /** How the change goes over her as it is fitted: from her stem aft, or up out of the water. */
  sweep: 'aft' | 'up';
  /** Her lateen is gone (what the item sets amidships stands in its way). */
  noLateen?: boolean;
}
