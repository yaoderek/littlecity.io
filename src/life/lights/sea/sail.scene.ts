// `?empire=new&ready=sail` (Look 01): her sail filling. The fitted first boat at the helm in the open sea (the open-sea
// scene's place, its water lit wide), turned to run with the wind on her quarter and sailing (the scene holds W for
// her): within a few seconds the sail is let fall, swells and draws, its belly curving the seams and the red band, and
// breathes. Turn her into the wind (A or D) and it luffs: slack, its belly pumping and its foot kicking; bear away and
// it fills again. `?empire=new&ready=sail-luff` (./sail-luff.scene.ts) turns her up into the wind for you.

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { headingOf } from '@/empire/voyage/sailing';
import openSea from './open-sea.scene';

/** How far off dead downwind she is put to run (radians): the wind on her quarter. */
export const RUN = (35 * Math.PI) / 180;

type Handle = SceneHandle & {
  signals?: { wind(x: number, z: number): { dirX: number; dirZ: number } };
  sea: (SceneHandle['sea'] & { voyage?: { boat: { x: number; z: number; heading: number } } }) | null;
};

/** Takes her helm, turns her `off` radians from running dead before the wind, and holds W (as a player at her helm). */
export function sailOff(lc: SceneHandle, off: number): void {
  const h = lc as Handle;
  if (!h.sea?.takeHelm()) return;
  const b = h.sea.voyage?.boat;
  const w = b && h.signals?.wind(b.x, b.z);
  if (b && w && Math.hypot(w.dirX, w.dirZ) > 1e-3) {
    const c = Math.cos(off), s = Math.sin(off);
    b.heading = headingOf(w.dirX * c - w.dirZ * s, w.dirX * s + w.dirZ * c);
  }
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
}

/** The wind along her heading now: +1 from dead astern … −1 dead ahead (null: no boat, no wind). */
export function windAlong(lc: SceneHandle): number | null {
  const h = lc as Handle;
  const b = h.sea?.voyage?.boat;
  const w = b && h.signals?.wind(b.x, b.z);
  if (!b || !w) return null;
  const yaw = (b.heading * Math.PI) / 180 + Math.PI;
  return w.dirX * Math.sin(yaw) + w.dirZ * Math.cos(yaw);
}

export default defineScene({
  id: 'sail',
  name: 'Her sail fills',
  sees: 'At the helm in the open sea, the wind on her quarter, sailing: the sail is let fall and swells out, its seams and red band curving with its belly; turn her into the wind and it luffs and flaps.',
  from: 'voyage',
  make(kit) {
    const look = openSea.make(kit);
    // Her water lit wide, so she sails on a while before the dark.
    if (look && typeof look === 'object' && 'x' in look) kit.st.e.addSeaLight({ id: 'sail', x: Math.floor(look.x), z: Math.floor(look.z), reach: 40 });
    return look;
  },
  up: (lc) => sailOff(lc, RUN),
});
