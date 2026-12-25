// What stands on a ship with an item and is too much its giant's own to be part of her hull's mesh (Fighting 33): laid on her each frame, one draw
// each. The show and the lineups ask here; what works by itself (the bell, the isle, the fist) has its own drawing.
import type { MeshData } from '@/gen/mesh';
import { fly } from '@/life/motion/pose';
import type { ShipRig } from '@/parts/actors/ships/rig';
import { figureheadMesh } from '../serpent/scale.mesh';
import { coilsMesh } from './kraken/arms.meshes';

export interface Rider {
  key: string;
  mesh: () => MeshData;
  /** Where it stands, in her frame. */
  at: number[];
}
const kept = new Map<string, Rider | null>();

export function riderOf(item: string, rig: ShipRig): Rider | null {
  const k = `${item}:${rig.kind}`;
  let r = kept.get(k);
  if (r === undefined) {
    const h = rig.hull, y = h.rail(1);
    r = item === 'krakens-arm' ? { key: `arm-coils-${rig.kind}`, mesh: () => coilsMesh(rig), at: fly(0, 0, 0, 0, 0, 0, 1, new Array<number>(16).fill(0)) }
      : item === 'serpents-crest' ? { key: 'crest-head', mesh: figureheadMesh, at: fly(0, y + 0.05, h.z(1, y) - 0.16, 0, 0, 0, Math.min(1.7, 0.75 + rig.halfBeam * 0.72), new Array<number>(16).fill(0)) }
      : null;
    kept.set(k, r);
  }
  return r;
}
