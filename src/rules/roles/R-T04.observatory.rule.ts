// R-T04 · Observatory. A tower at least 4 tall standing on the highest
// terrain level of the island (a real hill: above the lowest land), with no
// water within 4 columns: a dome with an observing slit (J13). The telescope
// and the turning dome are L29's, on the cap's 'telescope' socket.

import { columnIndex, keyX, keyY, keyZ } from '@/core/grid';
import { defineRule } from '@/resolve/engine/api';
import { distToWater } from '@/resolve/facts/distance.fact';
import { OwnLand } from '@/resolve/own-land';
import { layered } from '@/world/over';

/** The highest ground and the lowest dry ground, kept with the heights (Platform 33: a million columns on the big chart, for every edit near a tall tower; while a world is being made its heights are written to, and nothing is kept). */
const ranges = new WeakMap<Uint8Array, readonly [highest: number, lowest: number]>();
function rangeOf(height: Uint8Array): readonly [highest: number, lowest: number] {
  let r = layered() ? ranges.get(height) : undefined;
  if (!r) {
    let highest = 0, lowest = Infinity;
    for (let i = 0; i < height.length; i++) {
      const h = height[i]!;
      if (h > highest) highest = h;
      if (h > 0 && h < lowest) lowest = h;
    }
    ranges.set(height, (r = [highest, lowest]));
  }
  return r;
}

export default defineRule({
  id: 'R-T04.observatory',
  part: 'roles',
  tier: 3,
  priority: 8960,
  about: 'Reads: towers of height 4+ with no role, terrain heights, distToWater. Emits: role observatory.',
  find({ plan, facts }) {
    // (Platform 14e) No tall tower, no need to read every column's height (a far district of the 1024 world).
    let towers = false;
    for (const s of plan.structures.values()) if (s.kind === 'tower' && s.cells.length >= 4) towers = true;
    if (!towers) return [];
    // (A district's own columns: the rest of its table is sea, which counts for nothing here.)
    const [highest, lowest] = rangeOf(plan.terrain instanceof OwnLand ? plan.terrain.heights : plan.terrain.height);
    if (highest <= lowest) return [];
    const water = distToWater(facts);
    const out = [];
    for (const s of plan.structures.values()) {
      if (s.kind !== 'tower' || s.cells.length < 4) continue;
      const x = keyX(s.cells[0]!), z = keyZ(s.cells[0]!);
      if (keyY(s.cells[0]!) !== highest || plan.terrain.height[columnIndex(x, z)] !== highest) continue;
      if (water.at(x, z) <= 4) continue;
      out.push({ anchor: s.cells[0]!, structure: s.id });
    }
    return out;
  },
  apply(c, out) {
    out.role(c.structure!, 'observatory');
  },
});
