// A landing and her gold (Fighting 34), between the raid as life plays it (./raid.system.ts) and the rules of the chase
// (../fighting/town-attack). Owner: Fighting.
//
//   the guns     each longship of a landing afloat is told to the rules every frame: her towers, castles and moored ships fire
//                on it (her Cannons are the raid's own battery), and a hit there is a hit on its hull here
//   the sacks    the men who took the gold carry it down to their ship
//   the runaway  the ship that has it, once it is off the beach, is the rules' to sail: the raid's own drawing of it ends in
//                the frame theirs begins, where it lies
import { key, keyX, keyZ } from '@/core/grid';
import { hyp } from '@/core/hyp';
import { RAID as PLAN } from '@/empire/lights/fighting/tuning';
import type { RaidBuilding } from '@/empire/lights/fighting/raid-plan';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { headingOf } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import type { Raid } from '@/life/raid/raid';
import { raidsOf } from '@/life/raid/raids';
import rules, { type LandingHull, type TownAttack } from '../fighting/town-attack/town-attack.rules';
import type { DefenceEmpire } from './empire';
import type { Kept } from './kept';

export const townAttackOf = (e: DefenceEmpire | null): TownAttack | null => (e ? contentOf(e as unknown as Empire, rules) : null);

/** What the landing's men go for: what earns most within their reach of the beach, else the nearest building; a spot they can walk to by it. */
export function goldBy(stage: LifeStage, e: Pick<DefenceEmpire, 'producers'>, beach: { x: number; y?: number; z: number }, buildings: readonly RaidBuilding[]): { x: number; z: number } | null {
  const reach = PLAN.reach - 1.5;
  let at: { x: number; z: number } | null = null, best = 0;
  for (const p of e.producers()) {
    const x = keyX(p.at) + 0.5, z = keyZ(p.at) + 0.5;
    if (p.kind !== 'route' && p.rate > best && hyp(x - beach.x, z - beach.z) <= reach) [at, best] = [{ x, z }, p.rate];
  }
  if (!at) {
    const near = [...buildings].sort((a, b) => hyp(a.x - beach.x, a.z - beach.z) - hyp(b.x - beach.x, b.z - beach.z))[0];
    if (!near || hyp(near.x - beach.x, near.z - beach.z) > reach) return null;
    at = { x: near.x, z: near.z };
  }
  // (The plan walks them to a cell of the walking graph: the nearest by the door.)
  const board = raidsOf(stage).board, l = board?.nav;
  if (!l || beach.y === undefined) return at;
  let spot = at, d = Infinity;
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const x = Math.floor(at.x) + dx, z = Math.floor(at.z) + dz;
    if (hyp(dx, dz) < d && l.nodeAt.has(key(x, beach.y, z))) [spot, d] = [{ x: x + 0.5, z: z + 0.5 }, hyp(dx, dz)];
  }
  return spot;
}

const NONE: LandingHull[] = [];
const deaf = (): void => {};
const hullId = (raid: Raid): string => String(raid.n);

/** Every frame: the landing's longships afloat, told to the rules. */
export function tellLanding(stage: LifeStage, api: TownAttack | null, ours: (raid: Raid) => boolean, most: number): void {
  if (!api) return;
  let out = NONE;
  const list = raidsOf(stage).list;
  for (const raid of list) {
    const v = raid.ship;
    if (!v || raid.ended || !ours(raid) || v.hurt >= 3 || v.edgeCut || raid.shipState === 'gone' || raid.shipState === 'sunk') continue;
    if (out === NONE) out = [];
    out.push({ id: hullId(raid), x: v.x, z: v.z, heading: headingOf(Math.sin(v.yaw), Math.cos(v.yaw)), hits: most, taken: Math.min(most - 1, raid.gold?.hits ?? 0) });
  }
  if (out === NONE) return api.landing(NONE, deaf);
  api.landing(out, (id) => {
    const raid = raidsOf(stage).list.find((r) => id.endsWith(`-${hullId(r)}`));
    if (raid?.ship) raid.hitVessel(raid.ship);
  });
}

/** The party of a kept raid that has the gold now (null: none has). */
function party(k: Kept): Kept['plan']['parties'][number] | null {
  return k.plan.parties.find((p) => p.takes !== null && (p.returned ?? null) === null) ?? null;
}

/** The men who took it, on their way down: a sack on each back. */
export function sacks(k: Kept, now: number): void {
  const p = party(k);
  if (!p || now < p.takes! + 1) return;
  const raid = k.ships[p.ship], band = k.bands[p.ship];
  if (!raid || !band) return;
  for (const r of raid.raiders) {
    if (r.where === 'ashore' && r.person && !r.routed && p.men.includes(band[r.i]!) && r.person.goal?.errand?.tag !== 'raid:gold') r.person.load = 'gold';
  }
}

/** The longship that has her gold, till the rules sail it. */
export interface Runaway {
  raid: Raid;
  t: number;
  x: number;
  z: number;
}
export function runawayOf(k: Kept): Runaway | null {
  const p = party(k), raid = p ? k.ships[p.ship] : null;
  return raid ? { raid, t: 0, x: raid.lead.x, z: raid.lead.z } : null;
}
/** Every frame till it is handed over. True: done with. */
export function handOver(stage: LifeStage, api: TownAttack | null, r: Runaway, dt: number, hull: number): boolean {
  const l = api?.now?.loot;
  if (!api || !l || l.ship || l.end) return true;
  r.t += dt;
  const { raid } = r, v = raid.ship;
  if (!v || raid.shipState === 'sunk' || v.hurt >= 3) {
    api.sunkAshore();
    return true;
  }
  const away = raid.ended || raid.shipState === 'leave' || raid.shipState === 'gone';
  if (!raid.ended && !v.edgeCut) [r.x, r.z] = [v.x, v.z];
  if (!away && r.t < 25) return false;
  api.putOff({ x: r.x, z: r.z, heading: headingOf(Math.sin(v.yaw), Math.cos(v.yaw)), taken: Math.round(((raid.gold?.hits ?? 0) / hull) * l.hits), look: v.look });
  if (!raid.ended) raid.end(raidsOf(stage).board);
  return true;
}
