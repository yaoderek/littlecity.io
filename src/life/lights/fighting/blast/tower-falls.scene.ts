// `?empire=new&ready=tower-falls` (Look 06): towers to shoot down. Her first boat out on lit water off a shore, her
// long gun fitted and the helm taken; along the shore stand a tall square tower, a round one, a lighthouse, a short
// tower and a slim one, each in reach of the gun: one click each. Hit low, a tower leans to the shot and comes down
// whole; hit high, its top goes over the side. (Free's own tools on towers: the scenario `empire.tower-falls`.)

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun, { GUN } from '@/life/lights/sea/acts/gun.rules';
import { fitted } from '@/life/lights/sea/scenes';
import { tellSea } from '@/app/ready/harbour-town';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** The towers, in the order they are given places (the best places first), and how far apart they stand (columns). */
export const TOWERS = [
  { kind: 'tower', floors: 9, color: 1 },
  { kind: 'lighthouse', floors: 6, color: 2 },
  { kind: 'tower', floors: 5, color: 3 },
  { kind: 'tower', floors: 3, color: 0 },
  { kind: 'tower', floors: 7, color: 6 },
] as const;
const APART = 4;
const NEAR = 6;

interface Place {
  x: number;
  z: number;
}

/** Where she lies, and a place on the shore for each tower: level ground, open round it, in reach of her gun. */
function places(kit: SceneKit): { her: Place; at: Place[] } | null {
  const { st } = kit;
  const height = st.g.terrain.height;
  const h = (x: number, z: number): number => (x < 0 || z < 0 || x >= EMPIRE_SIZE || z >= EMPIRE_SIZE ? -1 : height[x + z * EMPIRE_SIZE]!);
  const built = (x: number, z: number): boolean => {
    for (let y = 0; y <= 8; y++) if (st.b.world.blocks.has(key(x, y, z)) || st.b.world.floors.has(key(x, y, z))) return true;
    return false;
  };
  const far = GUN.reach - 2;
  const pier = homePier(st, kit.seed);
  const round = (r: number, f: (dx: number, dz: number) => boolean): boolean => {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!f(dx, dz)) return false;
    return true;
  };
  const ground: Place[] = [], sea: Place[] = [];
  for (let z = Math.floor(pier.z) - 44; z <= pier.z + 44; z++) for (let x = Math.floor(pier.x) - 44; x <= pier.x + 44; x++) {
    if (!st.field.clear(x, z)) continue;
    const l = h(x, z);
    if (l === 0) {
      if ((x + z) % 2 === 0 && round(2, (i, k) => h(x + i, z + k) === 0 && !built(x + i, z + k))) sea.push({ x: x + 0.5, z: z + 0.5 });
    } else if (l > 0 && l <= 3 && round(1, (i, k) => h(x + i, z + k) === l && !built(x + i, z + k) && st.field.clear(x + i, z + k))) ground.push({ x, z });
  }
  let best: { her: Place; at: Place[]; score: number } | null = null;
  for (const her of sea) {
    const d = (p: Place): number => Math.hypot(p.x + 0.5 - her.x, p.z + 0.5 - her.z);
    const at: Place[] = [];
    let score = 0;
    for (const p of ground.filter((q) => d(q) >= NEAR && d(q) <= far).sort((a, b) => d(a) - d(b) || a.x - b.x || a.z - b.z)) {
      if (at.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < APART)) continue;
      // Nothing higher between: the ball comes in over the water.
      let open = true;
      for (let i = 1; i < 12 && open; i++) open = h(Math.floor(her.x + ((p.x + 0.5 - her.x) * i) / 12), Math.floor(her.z + ((p.z + 0.5 - her.z) * i) / 12)) <= h(p.x, p.z);
      if (!open) continue;
      at.push(p);
      score += 20 - d(p);
      if (at.length === TOWERS.length) break;
    }
    if (!best || at.length > best.at.length || (at.length === best.at.length && score > best.score)) best = { her, at, score };
  }
  return best && best.at.length > 0 ? best : null;
}

export default defineScene({
  id: 'tower-falls',
  name: 'Towers to shoot down',
  sees: 'At the helm of her first boat by a lit shore, towers standing along it in reach of her gun: tall and short, round and square, a lighthouse. A click on one fires. Hit low, it cracks, leans toward the shot and comes down whole, breaking into blocks of masonry where it lands; hit high, its top goes over the side.',
  from: 'voyage',
  make(kit) {
    const { st, state, seed, look } = kit;
    fitted(st);
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier });
    const p = places(kit);
    if (!p) return look;
    // The farthest back gets the tallest, so none hides another.
    const back = [...p.at].sort((a, b) => Math.hypot(b.x - p.her.x, b.z - p.her.z) - Math.hypot(a.x - p.her.x, a.z - p.her.z));
    const tall = TOWERS.slice(0, back.length).sort((a, b) => b.floors - a.floors);
    back.forEach((q, i) => st.b.stack(tall[i]!.kind, q.x, q.z, { floors: tall[i]!.floors, color: tall[i]!.color }));
    st.look();
    tellSea(st);
    const mid = { x: p.at.reduce((a, q) => a + q.x + 0.5, 0) / p.at.length, z: p.at.reduce((a, q) => a + q.z + 0.5, 0) / p.at.length };
    // Her bow on the middle of them.
    state.voyage = { x: p.her.x, z: p.her.z, heading: headingOf(mid.x - p.her.x, mid.z - p.her.z) };
    return { x: (p.her.x + mid.x) / 2, z: (p.her.z + mid.z) / 2, zoom: 1.9, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
