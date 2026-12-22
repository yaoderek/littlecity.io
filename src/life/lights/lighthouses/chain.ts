// The lights as they are named (Lighthouses): a light's name by its number or its id (./chain.lines.ts), and what holds
// one that is not won yet. Read by the helm, the Missions, the find's card and the map. Pure but for `t()`.

import type { Empire } from '@/empire/lights-api';
import { slotBox, slotOf } from '@/world/big/chart';
import cathedralLines from '../fighting/wonder-fights/cathedral/cathedral.lines';
import colossusLines from '../fighting/wonder-fights/colossus/colossus.lines';
import islesLines from '../fighting/wonder-fights/floating-isles/floating-isles.lines';
import lines from './chain.lines';
import towerLines from './fallen-tower/fallen-tower.lines';
import rockLines from './wreckers-rock/wreckers-rock.lines';

/** The Great one's number and id (src/empire/lights/lighthouses/tuning.ts GREAT; the world's GREAT_N, GREAT_ID). */
export const GREAT = { n: 11, id: 'great' } as const;

/** How far outside the Great Lighthouse's slot its foot may lie: the find stands in open water off the island's shore (src/world/big/lighthouses.ts OPEN_SEA), which can be past the slot's edge. */
const GREAT_FOOT_OFF = 8;

/** (World 04, 05) Whether the Great one at (x, z) stands at the Great Lighthouse's foot (in or just off its slot): the wonder is its tower then, and no tower is drawn for it (./towers.show.ts). */
export function greatOnWonder(x: number, z: number): boolean {
  const slot = slotOf('great-lighthouse');
  if (!slot) return false;
  const [x0, z0, x1, z1] = slotBox(slot);
  return x >= x0 - GREAT_FOOT_OFF && x < x1 + GREAT_FOOT_OFF && z >= z0 - GREAT_FOOT_OFF && z < z1 + GREAT_FOOT_OFF;
}

type NameKey = Parameters<typeof lines.line>[0];

/** (Slice 01c) The wonders' lights' last number (12 to 21, the chart's order: src/world/big/lighthouses.ts WONDER_N; World 13: 21 the Iron City). */
export const LAST_WONDER_N = 21;

/** The name of light number `n` (1 to 10, 11 the Great one, 12 to 21 the wonders), or '' for any other number. */
export function nameOf(n: number): string {
  return Number.isInteger(n) && n >= 1 && n <= LAST_WONDER_N ? lines.line(`chain.name-${n}` as NameKey) : '';
}

/** The name of the lighthouse of this id, or null if it is none of the lights (an old world's beacon keeps "A dead beacon"). */
export function lighthouseName(empire: Pick<Empire, 'lighthouses'> | null | undefined, id: string): string | null {
  let n: number | undefined;
  try {
    n = empire?.lighthouses?.().find((l) => l.id === id)?.n;
  } catch {
    n = undefined;
  }
  return n === undefined ? null : nameOf(n) || null;
}

/** What holds a light that is not won yet, in a few plain words, or null (nothing: it may be lit). */
export function heldWords(empire: Pick<Empire, 'lighthouses' | 'relightBlock' | 'lightsLit'>, id: string): string | null {
  const block = empire.relightBlock(id);
  if (block === null) return null;
  if (block === 'asleep') return lines.line('chain.asleep', { need: empire.lightsLit().need });
  const n = empire.lighthouses().find((l) => l.id === id)?.n;
  return n === 3 ? towerLines.line('fallen-tower.held') : n === 4 ? rockLines.line('wreckers-rock.guarded') : n === 14 ? cathedralLines.line('cathedral.held') : n === 19 ? colossusLines.line('colossus.held') : n === 20 ? islesLines.line('isles.held') : n !== undefined && n > GREAT.n ? lines.line('chain.guns') : null;
}
