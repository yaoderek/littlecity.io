// Home 05's prepared scene: `?empire=new&ready=almanac`. The first afternoon, a little on: the Long house by
// the fire, a Tall house beside it and an orchard, three Discoveries found, and the almanac open beside
// the town (src/ui/lights/almanac.ts): to try next on the upper page, what is found on the lower.

import { columnIndex, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineScene } from '@/app/ready/scene';
import type { Stage } from '@/app/lights-ready';
import { orchardPlace } from './hands.scene';
import { firstRoof, roofAt, setHouse } from './second-block.scene';

/**
 * Where the afternoon's two houses go by the first roof (world columns): a second Block beside the roof (the
 * Long house), and two Blocks one on the other a little way off (the Tall house). Level grass, nothing on it,
 * clear of the fire; null where the landing has no such ground.
 */
export function afternoon(st: Stage, [x, z]: [number, number]): { long: [number, number] | null; tall: [number, number] | null } {
  const g = st.g.terrain;
  const h = (cx: number, cz: number): number => g.height[columnIndex(cx, cz)] ?? 0;
  const taken = new Set<number>();
  for (const c of st.b.world.blocks.keys()) taken.add(columnIndex(keyX(c), keyZ(c)));
  const fire = (cx: number, cz: number): number => Math.hypot(cx + 0.5 - st.fire.x, cz + 0.5 - st.fire.z);
  const ok = (cx: number, cz: number): boolean => h(cx, cz) === h(x, z) && !taken.has(columnIndex(cx, cz)) && g.material[columnIndex(cx, cz)] !== MAT.sand && fire(cx, cz) >= 2;
  // (Beside the roof, on the side away from the fire first.)
  const sides = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([dx, dz]) => [x + dx, z + dz] as [number, number]).filter(([cx, cz]) => ok(cx, cz));
  sides.sort((a, b) => fire(b[0], b[1]) - fire(a[0], a[1]));
  const long = sides[0] ?? null;
  let tall: [number, number] | null = null, best = Infinity;
  for (let dx = -4; dx <= 4; dx++)
    for (let dz = -4; dz <= 4; dz++) {
      const cx = x + dx, cz = z + dz;
      const gap = Math.min(Math.max(Math.abs(dx), Math.abs(dz)), long ? Math.max(Math.abs(cx - long[0]), Math.abs(cz - long[1])) : 9);
      if (gap < 2 || !ok(cx, cz) || fire(cx, cz) < 3) continue;
      // (Level all round it, so it does not hang over a bank.)
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => h(cx + ax!, cz + az!) !== h(x, z))) continue;
      const score = Math.hypot(dx, dz) + Math.abs(fire(cx, cz) - 4);
      if (score < best) {
        best = score;
        tall = [cx, cz];
      }
    }
  return { long, tall };
}

export default defineScene({
  id: 'almanac',
  name: 'The almanac',
  sees: 'Afternoon at the landing: a Long house, a Tall house and an orchard, and the almanac open beside the town: three to try next, each a little drawing of the building with its Blocks and what it pays; what is found on the lower page. Tap outside to close it; tap a drawing to pencil its plot.',
  from: 'night',
  make({ st }) {
    const [x, z] = firstRoof(st, roofAt(st));
    // (Set down one at a time, the rules looking after each as they do after each of the hand's Blocks.)
    const { long, tall } = afternoon(st, [x, z]);
    const step = (): void => {
      st.look();
      st.tick(1);
    };
    if (long) setHouse(st, 'long', long[0], long[1]);
    step();
    if (tall) {
      setHouse(st, 'tall', tall[0], tall[1], 1, 4);
      step();
      setHouse(st, 'tall', tall[0], tall[1], 1, 4);
      step();
    }
    st.build(orchardPlace(st));
    step();
    // (Nothing written: the count is the six she landed with, less the Blocks set down, plus what each Discovery paid.)
    st.tick(2);
    return { x: (x + 0.5 + st.fire.x) / 2, z: (z + 0.5 + st.fire.z) / 2, zoom: 3 };
  },
  up() {
    // Opened as the player opens it, once the button has come.
    setTimeout(() => document.querySelector<HTMLElement>('[data-ui="almanac-open"]')?.click(), 900);
  },
});
