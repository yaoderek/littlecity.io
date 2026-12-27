// Her town's guns grow (Fighting 40). Pure. Derek, 2026-12-25: "have cannons be upgradable so ... when you hover over a cannon
// or click on a cannon you can upgrade it as well".
//
// What a step up costs, and paying it. The gun itself is a block of the next kind (src/core/guns.ts): the save, a move and a
// taking up keep it by themselves. So here one of the old kind she owns becomes one of the new: taken up, the very gun she
// paid for comes back to the bar, and nothing she paid is lost. The block is changed by whoever asked (src/ui/lights/works/
// gun-offer.ts), in every town an undo can go back to as well.
//
// Prices (docs/studio/economy/README.md): the Long gun soon after the first Cannon, the Great gun and the Great mortar with a
// galleon's gold. The Mortar is on the bar from the second raid on, or once a frigate is hers (src/empire/lights/fighting/mortar-due.ts).
//
// And "Guard your harbour", the mission after her first raid: a Cannon by the shore, its first step up, the raid it meets, a
// Mortar. What is pointed at and said is src/ui/lights/harbour-mission.ts; the step is kept here, in the save.

import type { CellKey } from '@/core/grid';
import { isGrownGun, isGun, isMortar, NEXT_GUN, type GunPiece } from '@/core/guns';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { mortarDue } from '@/empire/lights/fighting/mortar-due';
import { hersIn } from '@/empire/lights/shared/own';
import { clearDayIn } from '@/empire/lights/sky';
import { skyOver } from '@/empire/lights/fighting/sky-over';
import { GUNS } from '../town-attack/town-attack.rules';

/** Gold for a step up, by what it becomes. */
export const UPGRADE = { longgun: 200, greatgun: 2500, greatmortar: 4000 } as const satisfies Partial<Record<GunPiece, number>>;

/** What pointing at one of her guns offers. */
export interface GunOffer {
  cell: CellKey;
  kind: GunPiece;
  /** The next step and its price; null: it is as big as it gets. */
  to: keyof typeof UPGRADE | null;
  price: number;
  /** She has the gold. */
  can: boolean;
}
export interface TownGuns {
  /** A gun of hers, whole, stands here. */
  at(cell: CellKey): GunOffer | null;
  /** Pays for its next step: one of the old kind she owns is now one of the new. False: nothing here, or short of gold. */
  pay(cell: CellKey): GunPiece | null;
  /** "Guard your harbour": the one thing asked now; null: nothing is (it waits for a raid, or for the Mortar to be offered). */
  readonly asks: 'place' | 'upgrade' | 'mortar' | null;
  readonly step: HarbourStep;
  /** (Home 41) Her first raid's sails were seen, or it is over and its tools were shown: the mission begins. */
  begin(): void;
  /** What stands is looked at, and the step it makes done is done. True: she has just made her first grown gun, and `lone` a small raid is due for it. */
  look(): { lone: boolean } | null;
  /** A gun of her town has sunk a ship. True: her first since it grew ("Your Cannon got one!"). */
  gotOne(): boolean;
  guns(): readonly { cell: CellKey; kind: GunPiece }[];
}

/** Columns a gun reaches. */
export const reachOf = (kind: GunPiece): { far: number } => ({ far: GUNS[kind].reach });

/** The harbour's mission: `no` (her first raid is not over), then one thing at a time. */
export type HarbourStep = 'no' | 'place' | 'upgrade' | 'meet' | 'mortar' | 'done';
const STEPS: readonly HarbourStep[] = ['no', 'place', 'upgrade', 'meet', 'mortar', 'done'];
/** Seconds from her first grown gun to the raid it meets, at the least; it comes with the day still young. */
const MEET_IN = 60;
/** The most of the day gone as it comes. */
const MEET_DAY = 0.75;
/** Raids up to which that one is a light brig alone: a town that has seen more is met by whatever comes. */
const MEET_LONE = 5;

export default defineRules<{ step: HarbourStep; since?: number }, TownGuns>({
  name: 'town-guns',
  // (`since`: the raids there had been as her gun grew.)
  read(saved) {
    const was = saved as { step?: unknown; since?: unknown } | null | undefined;
    return { step: STEPS.find((x) => x === was?.step) ?? 'no', ...(typeof was?.since === 'number' && Number.isFinite(was.since) ? { since: was.since } : {}) };
  },
  install({ ctx, bag }) {
    const to = (step: HarbourStep): void => {
      if (bag.step === step) return;
      bag.step = step;
      ctx.emit('changed', null);
    };
    let looked: { world: Ctx['world']; guns: { cell: CellKey; kind: GunPiece }[] } | null = null;
    /** Her guns that stand whole, looked for again when the town changes. */
    const guns = (): { cell: CellKey; kind: GunPiece }[] => {
      const world = ctx.world;
      if (!world) return [];
      if (looked?.world !== world)
        looked = {
          world,
          guns: hersIn(world, ctx.s).flatMap((cell) => {
            const b = world.blocks.get(cell);
            return b && isGun(b.kind) && !b.ruin ? [{ cell, kind: b.kind }] : [];
          }),
        };
      return looked.guns;
    };
    const at = (cell: CellKey): GunOffer | null => {
      const b = ctx.world?.blocks.get(cell);
      if (!b || !isGun(b.kind) || b.ruin || !hers(ctx, cell)) return null;
      const to = (NEXT_GUN[b.kind] ?? null) as GunOffer['to'], price = to ? UPGRADE[to] : 0;
      return { cell, kind: b.kind, to, price, can: to !== null && ctx.s.gold >= price };
    };
    return {
      api: {
        at,
        guns,
        get step() {
          return bag.step;
        },
        get asks() {
          const s = bag.step;
          if (ctx.s.raid.under || s === 'no' || s === 'meet' || s === 'done') return null;
          // (Home 41) Before her first raid only the Cannon is asked: the rest comes after it, as ever.
          if (s === 'upgrade' && ctx.s.raid.count === 0) return null;
          return s === 'mortar' && !mortarDue(ctx.s) ? null : s;
        },
        begin() {
          if (bag.step === 'no') to('place');
        },
        look() {
          const have = guns(), grown = have.some((g) => isGrownGun(g.kind)), s = bag.step;
          if (s === 'place' && have.length > 0) to('upgrade');
          else if (s === 'upgrade' && have.length === 0) to('place');
          // (That raid is over, and it was not her gun that ended it: nothing more waits for it.)
          else if (s === 'meet' && !ctx.s.raid.under && ctx.s.raid.count > (bag.since ?? 0)) to('mortar');
          else if (s === 'mortar' && have.some((g) => isMortar(g.kind))) to('done');
          else if (s === 'upgrade' && grown && ctx.s.raid.count > 0) {
            bag.since = ctx.s.raid.count;
            to('meet');
            const r = ctx.s.raid, lone = r.count <= MEET_LONE;
            // (Seen coming: by day, soon, with the light to last it out.)
            if (lone && r.nextAt !== null) r.nextAt = Math.min(r.nextAt, ctx.s.played + clearDayIn(skyOver(ctx), MEET_IN, MEET_DAY));
            return { lone };
          }
          return null;
        },
        gotOne() {
          if (bag.step !== 'meet') return false;
          to('mortar');
          return true;
        },
        pay(cell) {
          const o = at(cell);
          if (!o?.to || !o.can) return null;
          const s = ctx.s;
          s.gold -= o.price;
          s.owned[o.kind] = (s.owned[o.kind] ?? 0) - 1;
          s.owned[o.to] = (s.owned[o.to] ?? 0) + 1;
          ctx.emit('changed', null);
          return o.to;
        },
      },
    };
  },
});
const hers = (ctx: Ctx, cell: CellKey): boolean => ctx.owner?.mine([cell]) ?? false;
