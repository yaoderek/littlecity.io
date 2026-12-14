// `?empire=new&ready=take-on-berth`: take-on's load (Sea 16d), but the boat lies where a player leaves her, moored at
// her own berth alongside the pier (Sea 16g; seed 12: the pier stands up a creek, and E there once said 'cannot').
// The pier wears "Take on 10 apples"; E: she backs off, comes round where there is room, and lies alongside, the
// crates carried down into her.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { keyX, keyY, keyZ } from '@/core/grid';
import { wayAlongside, type Cell, type Pose } from '@/empire/voyage/alongside';
import { HULL } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { tellSea } from './scenes';
import takeOn from './take-on.scene';

/**
 * Where she lies alongside the pier nearest her (as E would lay her), worked out from the world's docks: the pier's
 * columns (the dock nearest her and every dock joined to it), and the place `wayAlongside` picks. None: no pier.
 */
export function pierLie(kit: SceneKit): { place: Pose; solid: ReturnType<typeof solidOf>['solid'] } | null {
  const { st, state } = kit;
  const her = state.voyage as Pose | undefined;
  if (!her) return null;
  const atSea: number[] = [];
  const docks = new Set<string>();
  for (const [c, k] of st.b.world.blocks) {
    if (keyY(c) !== 0) continue;
    atSea.push(keyX(c) + keyZ(c) * EMPIRE_SIZE);
    if (k.kind === 'dock') docks.add(`${keyX(c)},${keyZ(c)}`);
  }
  let start: Cell | null = null;
  for (const d of docks) {
    const [x, z] = d.split(',').map(Number) as [number, number];
    if (!start || Math.hypot(x + 0.5 - her.x, z + 0.5 - her.z) < Math.hypot(start.x + 0.5 - her.x, start.z + 0.5 - her.z)) start = { x, z };
  }
  if (!start) return null;
  const cells: Cell[] = [start];
  const seen = new Set([`${start.x},${start.z}`]);
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const k = `${c.x + dx},${c.z + dz}`;
      if (docks.has(k) && !seen.has(k)) {
        seen.add(k);
        cells.push({ x: c.x + dx, z: c.z + dz });
      }
    }
  }
  const { solid, mask } = solidOf(EMPIRE_SIZE, st.g.terrain.height, atSea);
  const lie = wayAlongside(cells, her, HULL, solid, mask, EMPIRE_SIZE);
  return lie ? { place: lie.place, solid } : null;
}

export default defineScene({
  id: 'take-on-berth',
  name: 'A load taken on, moored at the pier',
  sees: 'Chapter 4 at the helm, the boat moored at her own berth alongside Home\'s pier, the first survivor town asking for apples. Her pier wears "Take on 10 apples"; E: she comes alongside and the crates are carried into her.',
  from: 'trader',
  make(kit) {
    const look = takeOn.make(kit);
    // Moored at the berth the rules give her pier (the one `followPier` keeps her at), as the shell tells them the sea.
    tellSea(kit.st);
    const p = kit.st.e.pierBerth();
    if (!p) return look;
    kit.state.voyage = { x: p.x, z: p.z, heading: p.heading };
    return { x: p.x, z: p.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
