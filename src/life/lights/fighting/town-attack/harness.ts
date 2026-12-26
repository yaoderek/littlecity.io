// Her town by the sea for the attacks' tests and their table (not a test file): the rules' context with a town laid straight
// into it (what `see` would have found), sea to the west of it, stepped as the clock steps them. Owner: Fighting.

import { key, keyX, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { contentOf, defineRules, type ContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import type { ShipKind } from '@/empire/lights-api';
import fleet from '../fleet/fleet.rules';
import wreckage from '../wreckage/wreckage.rules';
import townAttack, { type TownAttack } from './town-attack.rules';
import { emptyWorld } from '@/world/world';

/** The shore: water west of this column. */
export const SHORE = 300;
const MID = 300;

export interface TownPlan {
  /** Buildings that earn, and what each earns; houses. */
  earners: { kind: string; rate: number }[];
  houses: number;
  cannons?: number;
  /** (Fighting 40) Any gun of hers, along the shore as the Cannons are (each its own kind). */
  guns?: readonly Block['kind'][];
  towers?: number;
  keep?: boolean;
  wall?: boolean;
  ships?: ShipKind[];
}

export interface TownRig {
  e: Empire;
  ctx: Ctx;
  api: TownAttack;
  /** Plays `s` seconds, or until `stop`. Returns the seconds played. */
  run(s: number, stop?: () => boolean, dt?: number): number;
}

export function townBySea(p: TownPlan, seed = 1, more: readonly ContentRules[] = [], content: Record<string, unknown> = {}): TownRig {
  let ctx: Ctx = null as never;
  const grab = defineRules({
    name: 'a-grab',
    read: () => ({}),
    install({ ctx: c }) {
      ctx = c;
      return {};
    },
  });
  const all = [grab, townAttack, fleet, wreckage, ...more];
  const base = createEmpire(seed, null, 0, all).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 5, gold: 1000, baseSeq: 1, boatRepaired: true, content }, 0, all);
  const blocks = new Map<CellKey, Block>();
  const put = (kind: Block['kind'], x: number, y: number, z: number): CellKey => {
    const c = key(x, y, z);
    blocks.set(c, { kind, color: 0, rot: 0, seq: 10 + blocks.size });
    return c;
  };
  const n = p.earners.length + p.houses, side = Math.ceil(Math.sqrt(n));
  const spot = (i: number): [number, number] => [SHORE + 3 + Math.floor(i / side) * 3, MID - Math.floor(side * 1.5) + (i % side) * 3];
  ctx.found = [];
  ctx.byKey = new Map();
  p.earners.forEach((b, i) => {
    const [x, z] = spot(i), at = put('house', x, 1, z), k = `${b.kind}@${at}`;
    ctx.found.push({ key: k, kind: b.kind, anchor: at, at, base: b.rate, age: i, cells: [at], structure: null } as never);
    ctx.byKey.set(k, { key: k, kind: b.kind, at, rate: b.rate, staffed: true } as never);
  });
  ctx.homeList = Array.from({ length: p.houses }, (_, i) => {
    const [x, z] = spot(p.earners.length + i);
    return { id: 1000 + i, door: put('house', x, 1, z), cap: 4 };
  });
  for (let i = 0; i < (p.cannons ?? 0); i++) put('cannon', SHORE + 1, 1, MID - 8 + Math.round((16 * (i + 0.5)) / p.cannons!));
  p.guns?.forEach((kind, i) => put(kind, SHORE + 1, 1, MID - 8 + Math.round((16 * (i + 0.5)) / p.guns!.length)));
  for (let i = 0; i < (p.towers ?? 0); i++) for (let y = 1; y <= 4; y++) put('tower', SHORE + 2, y, MID - 6 + i * 12);
  if (p.keep) for (let i = 0; i < 12; i++) put('marble', SHORE + 2 + (i % 2), 1 + Math.floor(i / 4), MID + 14 + (Math.floor(i / 2) % 2));
  if (p.wall) for (let z = MID - 9; z <= MID + 9; z++) put('wall', SHORE, 1, z);
  const world: World = { ...emptyWorld(seed), blocks };
  ctx.world = world;
  ctx.homeTownsAt = [{ id: 'landing', x: SHORE + 6, z: MID, flag: key(SHORE + 6, 0, MID) }];
  ctx.isWater = (x) => x < SHORE;
  ctx.owner = { clear: () => true, owns: () => true, mine: (c: readonly CellKey[]) => c.length > 0 && keyX(c[0]!) >= SHORE } as never;
  (p.ships ?? []).forEach((kind, i) => ctx.s.ships.push({ id: 50 + i, kind, state: 'idle', startedAt: 0, yard: key(SHORE, 0, MID), route: null } as never));
  contentOf(e, fleet)!.moor(SHORE - 2.5, MID);
  const api = contentOf(e, townAttack)!;
  return {
    e,
    ctx,
    api,
    run(s, stop, dt = 0.1) {
      let t = 0;
      for (; t < s && !stop?.(); t += dt) {
        ctx.s.played += dt;
        ctx.s.lastTouch = ctx.s.played;
        ctx.raidTick();
        ctx.contentTick(dt);
      }
      return t;
    },
  };
}

const E = (list: [string, number, number][]): { kind: string; rate: number }[] => list.flatMap(([kind, rate, n]) => Array.from({ length: n }, () => ({ kind, rate })));
/** Three towns as the game's own curves have them (src/empire/lights/home/middle.ts): 1.4, 5 and 11 gold a second. */
export const SIZES: Record<'small' | 'middle' | 'great', Pick<TownPlan, 'earners' | 'houses'>> = {
  small: { earners: E([['stall', 0.24, 3], ['orchard', 0.06, 2], ['shop', 0.38, 1], ['pier', 0.075, 1]]), houses: 5 },
  middle: { earners: E([['stall', 0.24, 5], ['shop', 0.38, 5], ['orchard', 0.06, 3], ['windmill', 0.11, 2], ['theatre', 0.4, 1], ['quay', 0.15, 2], ['port', 0.4, 1]]), houses: 12 },
  great: { earners: E([['stall', 0.24, 8], ['shop', 0.38, 9], ['inn', 0.5, 4], ['theatre', 0.4, 3], ['quay', 0.15, 3], ['port', 0.4, 3], ['watermill', 0.2, 3]]), houses: 24 },
};
export const GUARDS: Record<'none' | 'weak' | 'fair' | 'strong', Record<keyof typeof SIZES, Omit<TownPlan, 'earners' | 'houses'>>> = {
  none: { small: {}, middle: {}, great: {} },
  weak: { small: {}, middle: { cannons: 1 }, great: { cannons: 1, towers: 1 } },
  fair: { small: { cannons: 1 }, middle: { cannons: 2, towers: 1 }, great: { cannons: 4, towers: 2, wall: true } },
  strong: { small: { cannons: 2, towers: 1 }, middle: { cannons: 5, towers: 2, keep: true, wall: true }, great: { cannons: 8, towers: 2, keep: true, wall: true, ships: ['frigate', 'cog'] } },
};
