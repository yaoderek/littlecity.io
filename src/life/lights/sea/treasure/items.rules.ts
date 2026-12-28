// What the treasures do on a ship of hers (Sea 45). Owner: Sea. Pure. Whose each is and which ship it is on is the item slot's
// (src/empire/lights/sea/items, src/life/lights/fighting/wonder-gifts); here is only what is not a number read there:
//
//   colours    a town she comes within `near` of holds her a friend from then on (never one she has fired on and not made it up
//              with). (World 25) One town, then it rests `rests` seconds of play
//   parrot     a foe hit within its sight is robbed once: a share of what its wreck would pay, brought back by the parrot
//   ghost      no foe sees that ship from further than `close`, unless she fired in the last `loud` seconds
//   goldhead   wreckage within `calls` columns swims to her
//   fishbowl   a shot that falls in the water beside her is thrown back at who fired it, one every `back` seconds
//   kite       heldByKite: no storm, rough water or whirlpool takes hold of her (../hostile reads it)
// The golden cannon is in ../acts/gun.rules.ts (GOLDEN), the stripes' pace in the item, the fireflies' sight in ./treasure.show.ts.
// Its bag (`state.content['treasure-items']`): `flag`, the time of play till which the flag rests. The rest is the towns' own standing.

import { key } from '@/core/grid';
import { atHelmOf, craftKey, enemy, foeById, foesOf, goneOf, hideShips, shipsSeen, strikeFoe, type SeenShip } from '@/empire/lights/fighting/foes';
import { isSore, TOWN_GUNS } from '@/empire/lights/neighbours/memory';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { itemOf, type ItemId } from '@/empire/lights/sea/items';
import { TREASURE_ITEMS } from '@/empire/lights/sea/items/treasures';
import { PAY } from '@/empire/lights/sea/pay';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { duelFalls } from '../../fighting/duel/duel.rules';
import { worthOf, wrecksAfloat } from '../../fighting/wreckage/wreckage.rules';

export const DOES = {
  near: 34, rests: 20 * 60,
  /** Columns the parrot flies to rob one, its flight there and back in seconds. */
  sight: 48, flight: 3.2,
  close: 20, loud: 8,
  calls: 18, swims: 4.5,
  /** Columns from her at which a shot missed her narrowly; seconds between two thrown back, and one's flight. */
  beside: 7, back: 3, flies: 1.1,
  /** Seconds a thing done is kept for the drawing, past its end. */
  kept: 2,
} as const;

/** The parrot off to rob a foe, or a shot thrown back at one: from her, to it. */
export interface Flown {
  what: 'parrot' | 'shot';
  foe: string;
  x: number;
  z: number;
  toX: number;
  toZ: number;
  at: number;
  /** When it is there (a shot), or back again (the parrot). */
  ends: number;
  gold?: number;
  done?: boolean;
}

export interface TreasureItems {
  /** This craft of hers has it on. */
  wears(c: { kind: string; ship?: number | null }, item: ItemId): boolean;
  readonly flown: readonly Flown[];
  readonly now: number;
}

const rules = defineRules<{ flag: number }, TreasureItems>({
  name: 'treasure-items',
  read(saved) {
    const n = (saved as { flag?: unknown } | null)?.flag;
    return { flag: typeof n === 'number' && Number.isFinite(n) ? n : 0 };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let flown: Flown[] = [];
    const robbed = new Set<string>(), taken = new Map<string, number>();
    let lastFall = -Infinity, thrown = -Infinity, shots = -1, firedAt = -Infinity;
    /** The ghost ship's key while nothing sees her, or null. */
    let unseen: string | null = null;
    hideShips(ctx, 'ghost-sails', (k) => k === unseen);
    const someOn = (): boolean => {
      const on = (s.content['wonder-gifts'] as { on?: Record<string, number | null> } | undefined)?.on;
      if (on) for (const id in TREASURE_ITEMS) if (typeof on[id] === 'number') return true;
      return false;
    };

    return {
      api: {
        wears: (c, item) => itemOf(s.content, c) === item,
        get flown() {
          return flown;
        },
        get now() {
          return s.played;
        },
      },
      tick(dt) {
        const t = s.played;
        unseen = null;
        if (!someOn()) {
          if (flown.length) flown = [];
          return false;
        }
        const by: Partial<Record<ItemId, SeenShip>> = {};
        for (const o of shipsSeen(ctx, true)) {
          const id = itemOf(s.content, o.craft);
          if (id && !goneOf(ctx, o.craft)) by[id] = o;
        }
        let changed = false;

        const flag = by.colours;
        if (flag && t >= bag.flag)
          for (const town of ctx.townList) {
            const q = ctx.townOf(town.id);
            if (!q.met || q.joined || q.standing >= STANDING.friendly || Math.hypot(town.x - flag.x, town.z - flag.z) > DOES.near || isSore(ctx, town.id)) continue;
            ctx.addStanding(town.id, STANDING.friendly - q.standing);
            bag.flag = t + DOES.rests;
            changed = true;
            break;
          }

        const her = by.goldhead;
        if (her)
          for (const w of wrecksAfloat(ctx)) {
            const d = Math.hypot(her.x - w.x, her.z - w.z);
            if (d > DOES.calls || d < 0.5) continue;
            const k = Math.min(1, (DOES.swims * dt) / d), x = w.x + (her.x - w.x) * k, z = w.z + (her.z - w.z) * k;
            if (ctx.isWater?.(Math.floor(x), Math.floor(z)) ?? true) [w.x, w.z] = [x, z];
          }

        const bird = by.parrot, ghost = by.ghost, bowl = by.fishbowl;
        if (bird || ghost) {
          let close = false;
          for (const f of foesOf(ctx)) {
            if (!f.afloat || !enemy(f) || f.owner === TOWN_GUNS) continue;
            if (ghost && Math.hypot(f.x - ghost.x, f.z - ghost.z) <= DOES.close + f.r) close = true;
            if (!bird || f.passes) continue;
            const was = taken.get(f.id);
            taken.set(f.id, f.taken);
            if (was === undefined || f.taken <= was || robbed.has(f.id) || flown.some((q) => q.what === 'parrot') || Math.hypot(f.x - bird.x, f.z - bird.z) > DOES.sight) continue;
            robbed.add(f.id);
            flown.push({ what: 'parrot', foe: f.id, x: bird.x, z: bird.z, toX: f.x, toZ: f.z, at: t, ends: t + DOES.flight, gold: Math.max(10, Math.round((worthOf('foe', f.owner).gold * PAY.parrot) / 5) * 5) });
            changed = true;
          }
          const n = Number((s.content.gun as { shots?: unknown } | undefined)?.shots ?? 0);
          if (n !== shots) {
            if (shots >= 0 && ghost?.helm) firedAt = t;
            shots = n;
          }
          if (ghost && !close && t - firedAt > DOES.loud) unseen = craftKey(ghost.craft);
        }

        if (bowl)
          for (const f of duelFalls(ctx)) {
            if (f.at <= lastFall) continue;
            lastFall = f.at;
            const from = f.hit || t - thrown < DOES.back || Math.hypot(f.x - bowl.x, f.z - bowl.z) > DOES.beside ? null : foeById(ctx, f.foe);
            if (!from || !enemy(from)) continue;
            thrown = t;
            flown.push({ what: 'shot', foe: f.foe, x: f.x, z: f.z, toX: from.x, toZ: from.z, at: t, ends: t + DOES.flies });
            changed = true;
          }

        for (const q of flown) {
          if (q.done || t < q.ends) continue;
          q.done = true;
          changed = true;
          if (q.what === 'shot') strikeFoe(ctx, q.foe);
          else if (q.gold) {
            const h = bird ?? atHelmOf(ctx);
            ctx.payGold(q.gold, key(Math.max(0, Math.floor(h?.x ?? q.x)), 0, Math.max(0, Math.floor(h?.z ?? q.z))), 'salvage');
          }
        }
        if (flown.length && flown[0]!.ends < t - DOES.kept) flown = flown.filter((q) => q.ends >= t - DOES.kept);
        return changed;
      },
    };
  },
});
export default rules;

/** A star kite is up over this craft: nothing of a rough sea takes hold of her. */
export const heldByKite = (empire: object, c: { kind: string; ship?: number | null }): boolean => contentOf(empire, rules)?.wears(c, 'kite') ?? false;
