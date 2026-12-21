// What the map scenes have found (World 16): her ways out sailed honestly on the light field (what she saw from her boat
// as she went, the field's own `look`, ../../../../empire/light.ts), never the rules' state written.
//
//   map-fresh        chapter 3: home and what is round it; nothing far found
//   map-found        and she has sailed to Haverstock (the first survivor town), on to the Red Sails' fort, and north
//                    until the World Tree stood before her (the rules' `found`: "Seeing a wonder reveals it on the map")
//   map-found-helm   the same, at her helm off Haverstock: the helm's small chart
//
// The scenes' helper, as src/life/lights/fighting/fleet/scenes.ts is: it reads the throwaway empire's Stage (a type).

// eslint-disable-next-line no-restricted-imports
import type { Stage } from '@/app/lights-ready';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns between her looks along a way; how far off a place she sailed round it; how near the wonder she came. */
export const FOUND_SCENE = { step: 4, round: 12, wonderOff: 36 } as const;

type St = Stage;

/** Her way from a to b, what she saw from her boat along it (the field's own look, the boat's sight). */
export function sailed(st: St, a: { x: number; z: number }, b: { x: number; z: number }): void {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / FOUND_SCENE.step));
  for (let i = 0; i <= n; i++) st.field.look(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.z + ((b.z - a.z) * i) / n));
}

/** Round a place, `r` columns off it: what she saw sailing about it. */
export function roundAbout(st: St, p: { x: number; z: number }, r: number = FOUND_SCENE.round): void {
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    st.field.look(Math.round(p.x + Math.cos(a) * r), Math.round(p.z + Math.sin(a) * r));
  }
}

/** What map-found has found: Haverstock, the Red Sails' fort and the World Tree; null when the world has none of them. */
export interface Found {
  town: { id: string; name: string; x: number; z: number; berth: { x: number; z: number } };
  fort: { x: number; z: number } | null;
  wonder: { id: string; x: number; z: number } | null;
}

/**
 * Sails her out from home to the first survivor town (Haverstock in the scenes' seed) and round it, on to the Red Sails'
 * fort and round it, then north from home until the nearest wonder stood before her: found by the rules, as a wonder
 * seen is. Nobody is met, nothing is fought.
 */
export function foundSoFar(st: St): Found | null {
  const home = { x: st.fire.x + 0.5, z: st.fire.z + 0.5 };
  const tw = st.g.plan.towns?.[0];
  if (!tw) return null;
  const town = { id: tw.id, name: tw.name, x: tw.x, z: tw.z, berth: tw.berth };
  sailed(st, home, tw.berth);
  roundAbout(st, tw);
  const n = st.g.plan.nations?.[0];
  const fort = n ? { x: n.x, z: n.z } : null;
  if (fort) {
    sailed(st, tw.berth, fort);
    roundAbout(st, fort);
  }
  const wonders = st.e.lighthouses().filter((l) => l.kind === 'wonder');
  const w = [...wonders].sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z))[0];
  let wonder: Found['wonder'] = null;
  if (w) {
    const d = Math.hypot(w.x - home.x, w.z - home.z);
    const off = { x: w.x + ((home.x - w.x) * FOUND_SCENE.wonderOff) / d, z: w.z + ((home.z - w.z) * FOUND_SCENE.wonderOff) / d };
    sailed(st, home, off);
    st.e.found(w.id);
    wonder = { id: w.id, x: w.x, z: w.z };
  }
  st.look();
  return { town, fort, wonder };
}

/** Her boat in open water as near `at` as her hull fits, her bow toward `toward`; null: none within 24 columns. */
export function boatAt(st: St, at: { x: number; z: number }, toward: { x: number; z: number }): { x: number; z: number; heading: number } | null {
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  for (let r = 0; r <= 24; r += 2)
    for (let k = 0; k < Math.max(1, r * 3); k++) {
      const a = (k / Math.max(1, r * 3)) * Math.PI * 2;
      const x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
      const heading = headingOf(toward.x - x, toward.z - z);
      if (hullFits(solid, x, z, heading)) return { x, z, heading };
    }
  return null;
}
