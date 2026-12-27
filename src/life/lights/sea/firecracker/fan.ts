// Which tube of the Firecracker's fan is next, and where its mouth is as she is drawn (Fighting 44). Owner: Fighting.
import type { LifeStage } from '@/life/api';

/** The rank tube `i` of `n` is loaded in: from the middle out, so what is left always stands together. Tubes ranked under what is left are loaded. */
export function rankOf(i: number, n: number): number {
  const off = i - (n - 1) / 2;
  return off < 0 ? -2 * off - 1 : 2 * off;
}
/** The tube of that rank. */
export const tubeOf = (rank: number, n: number): number => {
  for (let i = 0; i < n; i++) if (rankOf(i, n) === rank) return i;
  return 0;
};

type Mouth = (ship: number, tube: number) => { x: number; y: number; z: number } | null;
const mouths = new WeakMap<LifeStage, Mouth>();
/** Told by her drawing (./firecracker.show.ts): where a tube's mouth is now. */
export const tellMouths = (stage: LifeStage, m: Mouth | null): void => void (m ? mouths.set(stage, m) : mouths.delete(stage));
export const mouthOf = (stage: LifeStage, ship: number, tube: number): { x: number; y: number; z: number } | null => mouths.get(stage)?.(ship, tube) ?? null;
