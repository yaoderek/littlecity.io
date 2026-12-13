// The chain's prepared scene: `?empire=new&ready=chain` (Lighthouses, order 04). Numbers 1, 2 and 3 lit by being
// WRITTEN into the save it starts from (`lieOff`, ./firstlight/firstlight.scene.ts: never paid for, so the scene
// holds whatever the prices become), 1,500 gold, and the fitted first boat at the helm 24 columns off number 4
// (where its far shape stands whole above the mist), her bow to it. Opening, the answering light is played for
// the picture (Sea's own rehearsal, and the far beam's beside it): the beam on number 4, the thinner one on the
// far lighthouse.
//
// `chainAt` is this scene's and its two sisters' one helper (./chain-off.scene.ts beside number 4's steps,
// ./chain-great.scene.ts within far sight of the Great one).

import { defineScene, type SceneHandle, type SceneKit } from '@/app/ready/scene';
import { clearAhead, headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { rehearseFar } from './far.show';
import { lieOff } from './firstlight/firstlight.scene';

/** What the chain's scenes are given to begin with: three lit, the fourth next, this much gold. */
export const CHAIN_SCENE = { lit: [1, 2, 3], n: 4, gold: 1500, off: 24 } as const;
/** Where she lies from number 4 in the chain's own scene (a bearing, radians: west by south), so the far lighthouse stands a hand's breadth to the left of it and not at the picture's edge. */
const FROM = (160 * Math.PI) / 180;

/**
 * The chain's save (three lit, lying off number 4), then, with `to`, the boat moved to open water `off` columns
 * from that point (a little nearer or farther if need be), her bow to it and water ahead of her: from the bearing
 * `from` (the west, unless told) if the sea is open there, else from the nearest bearing round from it.
 */
export function chainAt(kit: SceneKit, to: { x: number; z: number } | null = null, off: number = CHAIN_SCENE.off, from: number = Math.PI): SceneKit['look'] {
  const look = lieOff(kit, { n: CHAIN_SCENE.n, gold: CHAIN_SCENE.gold, lit: CHAIN_SCENE.lit });
  if (!to) return look;
  const { st, state } = kit;
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const cx = to.x + 0.5, cz = to.z + 0.5;
  for (const r of [off, off + 2, off - 2, off + 4, off + 8, off + 12])
    for (let k = 0; k < 72; k++) {
      // From that bearing first, then a step at a time to either side of it.
      const a = from + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 36);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (x < 4 || z < 4 || x > EMPIRE_SIZE - 4 || z > EMPIRE_SIZE - 4) continue;
      const heading = headingOf(cx - x, cz - z);
      if (!hullFits(solid, x, z, heading) || clearAhead(solid, x, z, heading, 40) < Math.min(14, r - 8)) continue;
      // What she saw on her way out (her own look, as she sails).
      const fx = st.fire.x + 0.5, fz = st.fire.z + 0.5;
      const steps = Math.ceil(Math.hypot(x - fx, z - fz) / 4);
      for (let i = 0; i <= steps; i++) st.field.look(Math.round(fx + ((x - fx) * i) / steps), Math.round(fz + ((z - fz) * i) / steps));
      st.look();
      state.voyage = { x, z, heading };
      return { x, z, zoom: 2.6, on: 'boat' };
    }
  return look;
}

/** The helm taken, and the answering light played for the picture (Sea's rehearsal and the far beam's). */
export function helmAndBeams(lc: SceneHandle): void {
  lc.sea?.takeHelm();
  (lc.sea as { rehearse?(): void } | null)?.rehearse?.();
  rehearseFar();
}

export default defineScene({
  id: 'chain',
  name: 'The chain: two to choose between',
  sees: "At the helm, numbers 1 to 3 lit, 1,500 gold: Wreckers' Rock (number 4) dead ahead above the mist under the beam, and a thinner, paler beam on the far lighthouse. The map shows both ringed with their gold.",
  from: 'voyage',
  make: (kit) => chainAt(kit, kit.st.e.lighthouses().find((l) => l.n === CHAIN_SCENE.n) ?? null, CHAIN_SCENE.off, FROM),
  up: helmAndBeams,
});
