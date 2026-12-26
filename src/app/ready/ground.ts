// Open level ground for a prepared scene (Home 39). Owner: Home.
import type { Stage } from '@/app/lights-ready';
import { columnIndex, key } from '@/core/grid';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** The nearest `w` by `d` of clear, level, lit ground to the fire (within 40 columns): its corner and level; what grew there is taken off. */
export function openGround(st: Stage, w: number, d: number): { x: number; y: number; z: number } {
  const h = st.g.terrain.height, { x: fx, z: fz } = st.fire;
  const open = (x: number, z: number): boolean => {
    const y = h[columnIndex(x, z)]!;
    if (y <= 0) return false;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      if (h[columnIndex(x + i, z + j)] !== y || !st.field.clear(x + i, z + j)) return false;
      const c = key(x + i, y, z + j), b = st.b.world.blocks.get(c);
      if ((b && b.kind !== 'tree') || st.b.world.floors.has(c)) return false;
    }
    return true;
  };
  let at: { x: number; z: number } | null = null, best = Infinity;
  for (let z = Math.max(1, Math.floor(fz) - 40); z < Math.min(EMPIRE_SIZE - d - 1, fz + 40); z++) for (let x = Math.max(1, Math.floor(fx) - 40); x < Math.min(EMPIRE_SIZE - w - 1, fx + 40); x++) {
    const far = Math.hypot(x + w / 2 - fx, z + d / 2 - fz);
    if (far < best && open(x, z)) [at, best] = [{ x, z }, far];
  }
  if (!at) throw new Error(`no open ground of ${w} by ${d}`);
  const y = h[columnIndex(at.x, at.z)]!;
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (st.b.world.blocks.has(key(at.x + i, y, at.z + j))) st.b.edit({ type: 'eraseBlock', cell: key(at.x + i, y, at.z + j) });
  return { ...at, y };
}

/** A piece picked up on the build bar once the page is up, as the player picks it up. */
export function pickUp(item: string): void {
  const go = (): void => {
    const b = document.querySelector<HTMLElement>(`.lc-item[data-item="${item}"]`);
    if (document.querySelector('.lc-loading') || !b) return void setTimeout(go, 200);
    b.click();
  };
  setTimeout(go, 600);
}
