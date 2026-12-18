// `?empire=new&ready=far-sail` (Sea 33, Derek 2026-12-18: "You should just be able to sail, honestly, infinitely"):
// the fitted first boat at the helm far out in the unexplored mist, FAR_SAIL.dark columns past lit water (before
// Sea 33 she foundered at 53), her bow straight on out, her explored lane behind her back to home. Hold W: she sails
// on, nothing slows, warns or turns her, and the mist clears either side of her track as she goes.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { clearAhead, directionOf, headingOf, hullFits } from '@/empire/voyage/sailing';
import { EDGE, solidOf, sightOf, sweep } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitted, homeBerth, type SeaSpot } from './scenes';

/** Columns past lit water she lies, open water ahead of her bow, and the chart's edge at least `room` ahead of her. */
export const FAR_SAIL = { dark: 75, ahead: 30, room: 120 } as const;

/**
 * Open water FAR_SAIL.dark columns past home's lit water (30 round her berth), her bow straight out from home, FAR_SAIL.ahead
 * of it clear and the chart's edge at least FAR_SAIL.room ahead: of the bearings round home, the one with most sea before
 * the edge. (Sea's `seaSpot` takes the most water ahead within 40, which may lie toward the chart's edge.)
 */
function farSpot(st: SceneKit['st'], seed: number): SeaSpot | null {
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const berth = homeBerth(st, seed);
  const r = 30 + FAR_SAIL.dark;
  let best: (SeaSpot & { room: number }) | null = null;
  for (let a = 0; a < 360; a += 3) {
    const t = (a * Math.PI) / 180;
    const x = Math.floor(berth.x + Math.cos(t) * r) + 0.5, z = Math.floor(berth.z + Math.sin(t) * r) + 0.5;
    if (x < EDGE + 10 || z < EDGE + 10 || x > EMPIRE_SIZE - EDGE - 10 || z > EMPIRE_SIZE - EDGE - 10) continue;
    const heading = headingOf(x - berth.x, z - berth.z);
    if (!hullFits(solid, x, z, heading) || clearAhead(solid, x, z, heading, 40) < FAR_SAIL.ahead) continue;
    const [fx, fz] = directionOf(heading);
    const toEdge = (v: number, f: number): number => (f > 1e-6 ? (EMPIRE_SIZE - EDGE - v) / f : f < -1e-6 ? (v - EDGE) / -f : Infinity);
    const room = Math.min(toEdge(x, fx), toEdge(z, fz));
    if (room >= FAR_SAIL.room && (!best || room > best.room)) best = { x, z, heading, dark: Math.hypot(x - berth.x, z - berth.z) - 30, room };
  }
  return best;
}

export default defineScene({
  id: 'far-sail',
  name: 'Sailing on into the mist',
  sees: 'At the helm far out in unexplored mist, 75 columns past lit water, her bow outward and her explored lane behind her. Hold W: she sails on; no note, no arrow, no heavy sea; the mist clears along her track.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    fitted(st);
    const at = farSpot(st, seed);
    if (!at) return look;
    // Her lane from her berth, as wide as she explores sailing it.
    const berth = homeBerth(st, seed);
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('first'));
    st.look();
    state.voyage = { x: at.x, z: at.z, heading: at.heading };
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
