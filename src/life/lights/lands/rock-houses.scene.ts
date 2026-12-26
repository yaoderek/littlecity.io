// Houses built into the rock (World 17b, 19): `?empire=new&ready=rock-houses`. The camera over the sea face of the Hanging
// Crags, where a Lighthouse (the land is hers by its light), a dozen houses and a tower stand on the steep rock and a notch
// is dug into it, by real edits: each stands on a ledge of the square rock (src/gen/terrain/crag.ts).

import { defineScene } from '@/app/ready/scene';
import { columnIndex } from '@/core/grid';
import { steepRock } from '@/terrain/steep';
import { helmIn } from './highlands.scene';

/** The middle of the houses, and how many. */
const AT = { x: 706, z: 84 }, HOUSES = 13;

export default defineScene({
  id: 'rock-houses',
  name: 'Houses built into the rock',
  sees: 'The steep face of the Hanging Crags from the builder’s view: a Lighthouse, a tower and a dozen houses on the ledges of square-cut rock, and a notch dug into the slope.',
  from: 'voyage',
  make(kit) {
    helmIn(kit, 'rock-houses', 690, 112, 700, 60);
    kit.st.grant({ blocks: 40 });
    const { st } = kit, t = st.g.terrain;
    const h = (x: number, z: number): number => t.height[columnIndex(x, z)]!;
    const spots: [number, number][] = [];
    for (let r = 0; r < 26 && spots.length <= HOUSES; r++) {
      for (let q = 0; q < 24 && spots.length <= HOUSES; q++) {
        const x = Math.round(AT.x + Math.cos(q * 0.62 + r) * r), z = Math.round(AT.z + Math.sin(q * 0.62 + r) * r);
        if (!steepRock(t, x, z) || h(x, z) < 3 || h(x, z) > 14 || spots.some(([a, b]) => Math.hypot(a - x, b - z) < 3)) continue;
        spots.push([x, z]);
      }
    }
    spots.forEach(([x, z], n) => (n === 0 ? st.b.stack('lighthouse', x, z, { floors: 4 }) : n === 1 ? st.b.tower(x, z) : st.b.house(x, z, { floors: 1 + (n % 2) })));
    // The notch: six columns of the slope, two levels down.
    const dig: number[] = [];
    for (let r = 4; r < 26 && dig.length === 0; r++) for (let q = 0; q < 24 && dig.length === 0; q++) {
      const x = Math.round(AT.x + Math.cos(q * 0.4) * r), z = Math.round(AT.z + Math.sin(q * 0.4) * r);
      const cols = [0, 1, 2].flatMap((i) => [[x + i, z], [x + i, z + 1]] as [number, number][]);
      if (cols.every(([a, b]) => steepRock(t, a, b) && h(a, b) >= 4 && h(a, b) <= 10 && !spots.some(([c, d]) => Math.hypot(a - c, b - d) < 2))) dig.push(...cols.map(([a, b]) => columnIndex(a, b)));
    }
    for (let n = 0; n < 2 && dig.length; n++) st.b.edit({ type: 'land', up: [], down: dig });
    st.look();
    return { x: AT.x + 0.5, z: AT.z + 0.5, zoom: 1.1 };
  },
});
