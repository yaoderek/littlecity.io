// Lightning, the bomb and the Big One on ships (Fighting 37). Pure. Derek, 2026-12-24: "on the first raid, have a tutorial
// that introduces the player to tools. The one-use lightning, bomb and nuke, and you can use them to stop a raider's ship
// as well." The powers themselves (held, bought, spent) are ../powers; here is what they do to a hull, and her first three.
//
//   lightning   about a third of an ordinary ship, set burning, its mast gone
//   the bomb    sinks a small ship, cripples a big one: every one within its blast
//   the Big One every ship in the bay
//   a boss      barely scratched by the first two, a quarter by the last (as by the missile, ../../sea/missile)
//
// More come from gold (the tool itself, on the bar), a raid beaten (one lightning; a siege, a bomb) and treasure dug up
// (a bomb). Its bag (`state.content['raid-tools']`): her first three were given, the lesson was given, and the row in the
// Missions after it was tapped or done with.

import { blowFoe, foesOf, slowFoe, strikeFoe, type Foe } from '@/empire/lights/fighting/foes';
import { SHIP_WAR } from '@/empire/lights/fighting/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { isGun } from '@/core/guns';
import { hersIn } from '@/empire/lights/shared/own';
import { directionOf } from '@/empire/voyage/sailing';
import { isBoss } from '../../sea/missile/missile.rules';
import { givePowerOf, heldOf } from '../powers/powers';
import { ATTACK_PREFIX, LANDS } from '../town-attack/town-attack.rules';

export type ToolPower = 'lightning' | 'bomb' | 'big-one';
export const TOOL_POWERS: readonly ToolPower[] = ['lightning', 'bomb', 'big-one'];

export const TOOLS = {
  /** Columns from a hull at which each still tells. */
  reach: { lightning: 1.3, bomb: 3, 'big-one': 26 },
  /** Lightning: this share of a hull, `most` hits at the most; seconds it is seen burning, and sails half as fast. */
  bolt: { share: 1 / 3, most: 4, burns: 14, slow: 0.5, slowFor: 20 },
  /** The bomb: a hull of `small` hits or fewer is sunk; of a bigger one this share, `most` at the most. */
  bomb: { small: 8, share: 0.6, most: 14 },
  /** A boss: hits by lightning and the bomb, and the Big One's share. */
  boss: { lightning: 1, bomb: 2, share: 0.25 },
} as const;

/** The hits a power does to a foe of `hits`, `taken` of them already. */
export function toolHits(power: ToolPower, f: { hits: number; taken: number; boss: boolean }): number {
  const left = Math.max(0, f.hits - f.taken);
  // (A boss is never beaten by one.)
  if (f.boss) return Math.max(0, Math.min(left - 1, power === 'big-one' ? Math.ceil(f.hits * TOOLS.boss.share) : TOOLS.boss[power]));
  if (power === 'big-one') return left;
  if (power === 'lightning') return Math.min(left, TOOLS.bolt.most, Math.max(1, Math.round(f.hits * TOOLS.bolt.share)));
  return f.hits <= TOOLS.bomb.small ? left : Math.min(left, TOOLS.bomb.most, Math.ceil(f.hits * TOOLS.bomb.share));
}

/** Columns from a point to a foe's hull. */
export function offHull(f: Pick<Foe, 'x' | 'z' | 'heading' | 'long' | 'beam' | 'r'>, x: number, z: number): number {
  const dx = x - f.x, dz = z - f.z;
  if (f.long === undefined || f.heading === null) return Math.max(0, Math.hypot(dx, dz) - f.r);
  const [ux, uz] = directionOf(f.heading), half = f.long / 2;
  const k = Math.max(-half, Math.min(half, dx * ux + dz * uz));
  return Math.max(0, Math.hypot(dx - ux * k, dz - uz * k) - (f.beam ?? f.r) / 2);
}

/** The raid's own drawing of a landing longship counts these itself as they fall (src/life/raid/raid.ts). */
const COUNTED: Record<ToolPower, number> = { lightning: 1, bomb: 2, 'big-one': Infinity };

export interface ToolsBag {
  given: boolean;
  taught: boolean;
  guard: 'no' | 'wanted' | 'done';
}
export interface Struck {
  id: string;
  x: number;
  z: number;
  sunk: boolean;
}
export interface RaidTools {
  /** One of each is hers, once in a game. True: just now. */
  gift(): boolean;
  readonly given: boolean;
  /** The lesson was given: never again. */
  readonly taught: boolean;
  teach(): void;
  /** After her first raid with them: "Guard your harbour" waits in the Missions, till it is done with. */
  readonly guard: ToolsBag['guard'];
  setGuard(to: ToolsBag['guard']): void;
  /** A Cannon of hers stands, or an armed ship lies in her harbour. */
  guarded(): boolean;
  held(p: ToolPower): number;
  /** The ships of a raid on her town now. */
  raiders(): readonly Foe[];
  /** A power comes down at (x, z): what it struck. `on`: the ship it was sent at; `within`: the blast has gone this far; `done`: struck by it already. */
  harm(p: ToolPower, x: number, z: number, o?: { on?: string | null; within?: number; done?: Set<string> }): Struck[];
}

export default defineRules<ToolsBag, RaidTools>({
  name: 'raid-tools',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<ToolsBag>;
    return { given: o.given === true, taught: o.taught === true, guard: o.guard === 'wanted' || o.guard === 'done' ? o.guard : 'no' };
  },
  install({ ctx, bag }) {
    let looked: { world: typeof ctx.world; is: boolean } | null = null;
    const change = (): void => ctx.emit('changed', null);
    return {
      api: {
        gift() {
          if (bag.given) return false;
          bag.given = true;
          for (const p of TOOL_POWERS) givePowerOf(ctx, p);
          return true;
        },
        get given() {
          return bag.given;
        },
        get taught() {
          return bag.taught;
        },
        teach() {
          if (bag.taught) return;
          bag.taught = true;
          change();
        },
        get guard() {
          return bag.guard;
        },
        setGuard(to) {
          if (bag.guard === to) return;
          bag.guard = to;
          change();
        },
        guarded() {
          if (ctx.s.ships.some((s) => s.state === 'idle' && SHIP_WAR.guns[s.kind] > 0)) return true;
          const world = ctx.world;
          if (!world) return false;
          if (looked?.world !== world) looked = { world, is: hersIn(world, ctx.s).some((c) => isGun(world.blocks.get(c)?.kind) && !world.blocks.get(c)?.ruin) };
          return looked.is;
        },
        held: (p) => heldOf(ctx, p),
        raiders: () => foesOf(ctx).filter((f) => f.afloat && f.id.startsWith(ATTACK_PREFIX)),
        harm(p, x, z, o = {}) {
          const reach = o.within ?? TOOLS.reach[p];
          let hit = foesOf(ctx).filter((f) => f.afloat && !f.town && f.taken < f.hits && !o.done?.has(f.id) && (f.id === o.on || offHull(f, x, z) <= reach));
          // (Lightning strikes one: the ship it was sent at, else the nearest.)
          if (p === 'lightning') hit = hit.sort((a, b) => Number(b.id === o.on) - Number(a.id === o.on) || offHull(a, x, z) - offHull(b, x, z)).slice(0, 1);
          return hit.map((f) => {
            const at = { id: f.id, x: f.x, z: f.z }, n = toolHits(p, { hits: f.hits, taken: f.taken, boss: isBoss(f) }), sunk = f.taken + n >= f.hits;
            o.done?.add(f.id);
            const mine = f.id.startsWith(LANDS) ? n - COUNTED[p] : n;
            // (The Angler is many foes to one blast: it has it whole, once.)
            if (f.owner === 'angler') blowFoe(ctx, f.id, mine);
            else for (let i = 0; i < mine; i++) if (!strikeFoe(ctx, f.id)) break;
            if (p === 'lightning' && !sunk) {
              slowFoe(ctx, f.id, TOOLS.bolt.slow, ctx.s.played + TOOLS.bolt.slowFor);
            }
            return { ...at, sunk };
          });
        },
      },
    };
  },
});
