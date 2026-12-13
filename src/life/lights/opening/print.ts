// A landing's fingerprint (Home 04): what must never move for a saved Empire. Pure.
import type { Terrain } from '@/core/world';

const fnv = (a: ArrayLike<number>): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i]!, 0x01000193) >>> 0;
  return h;
};

/** The land (every height and material), the fire, the cove, the wreck and what stands in the world, as one line. */
export function fingerprint(g: { terrain: Terrain; plan: { landing: { fire: { x: number; z: number }; cove: { x: number; z: number } } }; world: { blocks: ReadonlyMap<number, unknown> } }, wreck: { x: number; z: number; yaw: number }): string {
  const f = g.plan.landing.fire, c = g.plan.landing.cove;
  return [fnv(g.terrain.height), fnv(g.terrain.material), `${f.x},${f.z}`, `${c.x},${c.z}`, `${wreck.x.toFixed(3)},${wreck.z.toFixed(3)},${wreck.yaw.toFixed(4)}`, g.world.blocks.size, fnv([...g.world.blocks.keys()])].join(' ');
}
