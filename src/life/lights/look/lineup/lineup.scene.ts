// `?empire=new&ready=lineup` (Look 02): every ship of hers side by side on open water, sails set and drawing with the
// wind from astern: the Hope, the settlers' skiff, the skiff, the cog, the pathfinder, the frigate, the galleon, her ironclad.
// Shared by the lineup's other scenes (`layLineup`).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { AT } from '@/life/lights/sea/open-sea.scene';
import lineup, { type LineupGroup, type LineupMode } from './lineup.rules';

/** Half the line's length (columns) for each group, and the room either side of it. */
const HALF = { hers: 26, others: 29, all: 53, iron: 17, boats: 14, item: 18 } as const;
const FORE_AFT = 5;
/** (The helm's scene) open water this far either side of the line, for her boat to lie in. */
const HELM_ROOM = 14;

/**
 * Lays the line (`group`, its wind `mode`) on the nearest open water to the open-sea scene's place, the ships heading
 * east (+x) one astern of the other; returns its middle, or null if no water is wide enough.
 */
export function layLineup({ st }: SceneKit, group: LineupGroup, mode: LineupMode, room = FORE_AFT): { x: number; z: number } | null {
  const h = st.g.terrain.height;
  const water = (x: number, z: number): boolean => x >= 1 && z >= 1 && x < EMPIRE_SIZE - 1 && z < EMPIRE_SIZE - 1 && h[x + z * EMPIRE_SIZE] === 0;
  const half = group in HALF ? HALF[group as keyof typeof HALF] : HALF.item;
  const open = (cx: number, cz: number): boolean => {
    for (let z = cz - room; z <= cz + room; z++) for (let x = cx - half; x <= cx + half; x++) if (!water(x, z)) return false;
    return true;
  };
  for (let r = 0; r <= 80; r += 2) {
    for (let k = 0; k < Math.max(1, r * 2); k++) {
      const a = (k / Math.max(1, r * 2)) * Math.PI * 2;
      const cx = Math.round(AT.x + Math.cos(a) * r), cz = Math.round(AT.z + Math.sin(a) * r);
      if (!open(cx, cz)) continue;
      // Seen, and lit wide (a sea light of the Sea rules' own, as the open-sea scene's): nothing under the mist.
      for (let z = cz - room - 4; z <= cz + room + 4; z += 2) for (let x = cx - half - 4; x <= cx + half + 4; x += 2) st.field.look(x, z);
      st.e.addSeaLight({ id: 'lineup', x: cx, z: cz, reach: half + 16 });
      st.look();
      contentOf(st.e, lineup)?.lay(cx + 0.5, cz + 0.5, Math.PI / 2, group, mode);
      return { x: cx + 0.5, z: cz + 0.5 };
    }
  }
  return null;
}

export { HELM_ROOM };

export default defineScene({
  id: 'lineup',
  name: 'Every ship of hers side by side',
  sees: 'Her ships abreast on open water, sails full: the Hope, the settlers\' skiff, the skiff, the cog, the pathfinder, the frigate, the galleon and her ironclad, in her blue and cream.',
  from: 'voyage',
  make(kit) {
    const at = layLineup(kit, 'hers', 'full');
    return at ? { x: at.x, z: at.z, zoom: 2.2 } : kit.look;
  },
});
