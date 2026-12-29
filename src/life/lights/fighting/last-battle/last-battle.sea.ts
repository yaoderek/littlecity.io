// The last ring's own blocks and a fleet of hers off it (Fighting 52), on ../mate/goes-on.sea.ts. Tests only.
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { packRuin } from '@/world/damage';
import { wonderOf } from '@/world/big/wonders';
import { MID, ORIGIN, placeOf } from '../../wonders/great-lighthouse.plan';
import grey from '../foes/grey-navy/grey-navy.rules';
import warships from '../foes/squadrons/squadrons.rules';
import { goesOn, type GoesOnOptions } from '../mate/goes-on.sea';
import siege from '../siege/siege.rules';
import wonderGuns, { ARMOUR, type WonderGun } from '../wonder-guns/wonder-guns.rules';
import { leafOf, OUTER_GATES } from './gate';
import lastBattle, { type LastBag } from './last-battle.rules';

/** The ring's own blocks on the chart. */
function ring(): World {
  const blocks = new Map<CellKey, Block>();
  for (const [c, b] of wonderOf('great-lighthouse')!.blocks) if (b.kind === 'marble' || b.kind === 'cannon' || b.kind === 'house') blocks.set(key(ORIGIN.x + keyX(c as CellKey), keyY(c as CellKey), ORIGIN.z + keyZ(c as CellKey)), { ...b } as Block);
  return { blocks } as unknown as World;
}
export function lastSea(kinds: readonly CraftKind[], bag?: LastBag, at = placeOf({ bearing: 225, r: 136 }), up?: GoesOnOptions['up'], heading = headingOf(MID.x - at.x, MID.z - at.z)) {
  const leaves = new Map(OUTER_GATES.flatMap((g) => leafOf(g).columns.map((c) => [c.x + c.z * 4096, g.id] as const)));
  let down: ((id: string) => boolean) | null = null;
  const shut = (x: number, z: number): boolean => {
    const g = leaves.get(Math.floor(x) + Math.floor(z) * 4096);
    return g !== undefined && !(down ? down(g) : bag?.broken.includes(g));
  };
  const s = goesOn({ kinds, shut, ...(up ? { up } : {}), at: { ...at, heading }, slot: 'great-lighthouse', more: [siege, warships, grey, lastBattle], content: { 'grey-navy': { laid: true }, ...(bag ? { 'last-battle': bag } : {}) } });
  s.c.world = ring();
  s.e.setLighthouses([{ n: GREAT.n, id: GREAT.id, x: MID.x, z: MID.z - 30, landmass: -1, kind: 'great', off: { x: MID.x, z: MID.z - 34 } } as never]);
  const wg = contentOf(s.e, wonderGuns)!, b = contentOf(s.e, lastBattle)!, seen = new WeakSet<object>();
  down = (id) => b.broken(id);
  const gone = (guns: readonly WonderGun[]): void => {
    if (!guns.length) return;
    const blocks = new Map(s.c.world!.blocks);
    for (const g of guns) blocks.set(g.cell, { ...blocks.get(g.cell)!, ruin: packRuin({ stage: 3, cause: 'blast' }) });
    s.c.world = { ...s.c.world!, blocks };
  };
  /** What the page's blasts do to the guns struck down. */
  const falls = (): void => {
    for (const q of wg.blasts) {
      if (seen.has(q)) continue;
      seen.add(q);
      if (q.power === ARMOUR.last) gone(wg.standing().filter((g) => Math.hypot(g.x - q.x, g.z - q.z) < 0.5));
    }
  };
  return { ...s, b, wg, falls, gone };
}
