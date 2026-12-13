// Home 05's prepared scene: `?empire=new&ready=second-block`. The first afternoon at the landing: the first
// roof is up by the fire where the guide marked its square, five Blocks are left (six, less the roof's: the
// rules' own count, nothing written; Home 05c) and one is in the hand. The note says to try a Block beside the
// house, or on top, and both squares are marked; whichever is taken is the first Discovery
// (../first-shape/first-shape.rules.ts): a pencil line round it, its name on the ground, its Blocks.

import { columnIndex, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';
import { roofSpot } from '@/ui/lights/guide/spot';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** The first roof (kept for what reads its colour and phase; the scene finds its own place, roofAt). */
export const ROOF: Piece = { id: 'roof', kind: 'house', cols: [[68, 96]], floors: 1, color: 2, phase: 'first' };

/**
 * The first roof where the guide marks its square on this landing (src/ui/lights/guide/spot.ts, the same
 * search): two or three columns from the fire, level with it, away from the wreck. On any ground, a height
 * too (seed 23): the first roof is never a Discovery (../first-shape/first-shape.rules.ts). A world column.
 */
export function roofAt(st: Stage): [number, number] {
  const g = st.g.terrain;
  const level = (x: number, z: number): number => (x < 0 || z < 0 || x >= EMPIRE_SIZE || z >= EMPIRE_SIZE ? 0 : (g.height[columnIndex(x, z)] ?? 0));
  const taken = new Set<number>();
  for (const c of st.g.world.blocks.keys()) taken.add(columnIndex(keyX(c), keyZ(c)));
  const clear = (x: number, z: number): boolean => !taken.has(columnIndex(x, z));
  const grass = (x: number, z: number): boolean => clear(x, z) && g.material[columnIndex(x, z)] !== MAT.sand;
  const wreck = st.g.plan.landing.wreck ?? null;
  const at = roofSpot({ fire: st.fire, wreck, level, free: grass }) ?? roofSpot({ fire: st.fire, wreck, level, free: clear });
  return at ? [at.x, at.z] : [Math.floor(st.fire.x) + 2, Math.floor(st.fire.z) + 1];
}

/** A House Block set down as the hand sets it (a real edit: its Block is spent by the rules' own count). */
export function setHouse(st: Stage, id: string, x: number, z: number, floors = 1, color = 2): void {
  const y = st.b.onTerrain(x, z);
  for (let f = 0; f < floors; f++) st.b.block('house', x, y + f, z, { color });
  st.at.set(id, [[x, z]]);
}

/** Back to the landing as it was at the hand-over, then the one roof (the night scene's house and hours are not wanted). */
export function firstRoof(st: Stage, at: [number, number] = roofAt(st)): [number, number] {
  st.b.world = st.g.world;
  st.plans = null;
  st.play = 0;
  st.e = st.fresh(null);
  st.look();
  setHouse(st, 'roof', at[0], at[1]);
  st.look();
  st.tick(2);
  return at;
}

export default defineScene({
  id: 'second-block',
  name: 'The second Block',
  sees: 'Afternoon at the landing: one roof by the fire, a Block in hand, the squares beside it and on top of it marked. Set it down: a pencil line runs round the new house, its name is written beside it, its Blocks fly to the count.',
  from: 'night',
  make({ st }) {
    const [x, z] = firstRoof(st);
    return { x: (x + 0.5 + st.fire.x) / 2, z: (z + 0.5 + st.fire.z) / 2, zoom: 3.4 };
  },
  up() {
    // The Block in the hand, picked up as the player picks it up.
    setTimeout(() => {
      const house = document.querySelector<HTMLElement>('.lc-item[data-item="house"]');
      if (house && house.getAttribute('aria-pressed') !== 'true') house.click();
    }, 700);
  },
});
