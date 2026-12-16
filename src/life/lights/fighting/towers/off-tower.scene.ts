// Where the towers' prepared scenes lay her (World 11): her galleon at the helm by day, two cogs astern, on open water
// OFF columns from a lookout tower on a peak, her bow toward it, with a clear way for her balls (the water runs
// toward it to within a few columns of its foot). Its water lit and the mist cleared round it (a sea light of the
// Sea rules' own), as a place's scene does (../../places/place.scene.ts `fleetAt`). It holds no scene of its own: it is named a scene for the shell's kit (a `*.scene.ts` is shell code).

import type { SceneKit } from '@/app/ready/scene';
import { solidOf } from '@/empire/voyage/voyage';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE, type WorldPlace } from '@/world/big/empire-world';
import { fleetAt } from '../../places/place.scene';

/** The tower both scenes show: the Needle's, a Red Sails tower high on the tallest stack, two guns. */
export const SCENE_TOWER = 'the-needle';
/** How far off it she lies: inside its sight, a little outside its guns' reach and her own. */
export const OFF = 24;
/** (World 10b) How far off it she lies in `tower-reach`: where its guns open on her. */
export const REACH_OFF = 18;

export const towerIn = (kit: SceneKit, id = SCENE_TOWER): WorldPlace | null => (kit.st.g.plan.places ?? []).find((p) => p.id === id) ?? null;

/** (Fighting 16) Where she lies off the tower (see the header), and its lighting: null, no tower or no water. */
export function spotOffTower(kit: SceneKit, id = SCENE_TOWER, off = OFF): { x: number; z: number; heading: number; tower: WorldPlace; lit: () => void } | null {
  const p = towerIn(kit, id);
  if (!p) return null;
  const H = kit.st.g.terrain.height;
  const { solid } = solidOf(EMPIRE_SIZE, H, []);
  const cx = p.x + 0.5, cz = p.z + 0.5;
  /** Columns of water on the way in, from her spot toward the tower. */
  const wet = (x: number, z: number): number => {
    const d = Math.hypot(cx - x, cz - z);
    let n = 0;
    for (let t = 0; t < d; t += 0.5) {
      const px = Math.floor(x + ((cx - x) * t) / d), pz = Math.floor(z + ((cz - z) * t) / d);
      if ((H[px + pz * EMPIRE_SIZE] ?? 0) > 0) break;
      n = t;
    }
    return n;
  };
  let best: { x: number; z: number; heading: number; wet: number } | null = null;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    for (const r of [off, off - 2, off + 2]) {
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const heading = headingOf(cx - x, cz - z);
      if (!hullFits(solid, x, z, heading)) continue;
      const w = wet(x, z) / r;
      if (!best || w > best.wet) best = { x, z, heading, wet: w };
      break;
    }
  }
  if (!best) return null;
  const lit = (): void => {
    kit.st.field.look(p.x, p.z, off + 30);
    kit.st.e.addSeaLight({ id: `place:${p.id}`, x: cx, z: cz, reach: off + 30 });
  };
  return { x: best.x, z: best.z, heading: best.heading, tower: p, lit };
}

/** Her fleet off the tower (see the header); `before` runs on the fresh game before she is laid. Null: no tower, no water. */
export function offTower(kit: SceneKit, id = SCENE_TOWER, before?: () => void, off = OFF): SceneKit['look'] | null {
  const at = spotOffTower(kit, id, off);
  if (!at) return null;
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
  return fleetAt(kit, at.x, at.z, at.heading, 'galleon', true, 2, () => {
    before?.();
    at.lit();
  });
}
