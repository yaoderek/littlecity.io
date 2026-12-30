// The walled city's own blocks and a fleet of hers off it (Fighting 52, 55), on ../mate/goes-on.sea.ts. Tests only.
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { packRuin } from '@/world/damage';
import { wonderOf } from '@/world/big/wonders';
import { MID, ORIGIN } from '../../wonders/great-lighthouse.plan';
import grey from '../foes/grey-navy/grey-navy.rules';
import warships from '../foes/squadrons/squadrons.rules';
import { goesOn } from '../mate/goes-on.sea';
import wonderGuns from '../wonder-guns/wonder-guns.rules';
import siege from '../siege/siege.rules';
import { buildingAt, levelsOf, onChart, stands } from './city';
import lastBattle, { type LastBag } from './last-battle.rules';

/** The city's own blocks on the chart. */
function city(): World {
  const blocks = new Map<CellKey, Block>();
  for (const [c, b] of wonderOf('great-lighthouse')!.blocks) blocks.set(key(ORIGIN.x + keyX(c), keyY(c), ORIGIN.z + keyZ(c)), { ...b });
  return { blocks } as unknown as World;
}
/** `at`: the city's own columns, and the place there she looks at. */
export function lastSea(kinds: readonly CraftKind[], at: readonly [number, number], to: readonly [number, number], bag?: LastBag) {
  const p = onChart({ x: at[0], z: at[1] }), q = onChart({ x: to[0], z: to[1] });
  const s = goesOn({ kinds, up: { hull: 3, guns: 3, sails: 3 }, at: { ...p, heading: headingOf(q.x - p.x, q.z - p.z) }, slot: 'great-lighthouse', more: [siege, warships, grey, lastBattle], content: { 'grey-navy': { laid: true }, ...(bag ? { 'last-battle': bag } : {}) } });
  s.c.world = city();
  s.e.setLighthouses([{ n: GREAT.n, id: GREAT.id, x: MID.x, z: MID.z - 30, landmass: -1, kind: 'great', off: { x: MID.x, z: MID.z - 34 } } as never]);
  const ruin = (cells: Iterable<CellKey>): void => {
    const w = s.c.world!, blocks = new Map(w.blocks);
    for (const c of cells) if (stands(w, c)) blocks.set(c, { ...blocks.get(c)!, ruin: packRuin({ stage: 3, cause: 'blast' }) });
    s.c.world = { ...w, blocks };
  };
  return {
    ...s, wg: contentOf(s.e, wonderGuns)!, b: contentOf(s.e, lastBattle)!, war: contentOf(s.e, warships)!, ruin,
    /** A hole through whatever stands there, `wide` columns about. */
    hole(x: number, z: number, wide = 6): void {
      const m = onChart({ x, z }), cells: CellKey[] = [];
      for (let j = -wide; j <= wide; j++) for (let i = -wide; i <= wide; i++) if (Math.hypot(i, j) <= wide) for (let y = 0; y < 20; y++) cells.push(key(Math.floor(m.x) + i, y, Math.floor(m.z) + j));
      ruin(cells);
    },
    raze: (id: string): void => ruin(levelsOf(buildingAt(id)!).flat()),
    put(x: number, z: number): void {
      Object.assign(s.boat, onChart({ x, z }), { speed: 0 });
    },
    saved: (): LastBag => lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as unknown as { content: Record<string, unknown> }).content['last-battle']))),
  };
}
