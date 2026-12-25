// What an item does when she asks it to (Fighting 33): G at the helm, or its button beside her belt. One of these for each item that has
// one, in its wonder's folder, gathered in ./wonder-gifts.rules.ts. Items that work by themselves (the Heart, the Bell) have none. Owner: Fighting. Pure.
import type { SeenShip } from '@/empire/lights/fighting/foes';

export type Used = 'ok' | 'wait' | 'no';
export interface Power {
  /** How far it is ready again (0 to 1), and whether it is at work now. */
  now(her: SeenShip): { ready: number; on: boolean };
  /** Toward the point of the water she shows; null (a phone): it finds its own mark. `no`: nothing to use it on. */
  use(her: SeenShip, p: { x: number; z: number } | null): Used;
}
