// The salvage barge's crane (Sea 43): the ships she has lost lie where they went down, and it lifts them. Pure. Owner: Sea.
//
//   lost     every ship of hers that sinks is written down: what she was, her place, her upgrades and what was fitted to her
//   raise    at a barge's helm within RAISE.reach of her, standing nearly still, F: the crane takes RAISE.takes seconds
//   price    half of what a yard of hers asks for such a ship now (`price`), paid once as the crane takes hold; a lift broken
//            off, the game closed in the middle of one too, gives it back
//   afloat   she is hers again beside the barge, with half her timbers whole
// What a barge sails through of wreckage is worth more to her too (`wreckage` in her def; ../../../fighting/wreckage).
//
// Its bag (`state.content.raise`): the ships lying below (`lost`), at most RAISE.most, the oldest given up first; what is paid
// for the lift under way (`paid`).
// Drawn by ./raise.show.ts; F is ../special.ts.

import { key } from '@/core/grid';
import { atHelmOf, goneOf } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { ShipKind } from '@/empire/lights-api';
import { SHIP_KINDS } from '@/empire/lights/sea/tuning';
import { levelsOf, type Levels } from '@/empire/lights/sea/upgrades';
import { raiseShare } from '@/empire/lights/sea/gear';
import { directionOf } from '@/empire/voyage/sailing';
import { hullLeft, hurtShip, duelTold } from '../../../fighting/duel/duel.rules';

export const RAISE = { reach: 5, still: 0.9, takes: 4, share: 0.5, most: 12, price: 0.5 } as const;

export interface LostShip {
  id: number;
  kind: ShipKind;
  x: number;
  z: number;
  heading: number;
  yard: string;
  levels: Levels | null;
  gear: string[];
}

export interface Raising {
  id: number;
  /** 0 to 1. */
  share: number;
}

export interface Raise {
  readonly lost: readonly LostShip[];
  readonly raising: Raising | null;
  /** She is at a barge's helm. */
  readonly has: boolean;
  may(id: number): 'ok' | 'far' | 'slower' | 'gold' | 'no';
  /** What it costs to raise her, gold (0: not one lying there). */
  price(id: number): number;
  begin(id: number): boolean;
  /** Raised of late: where and when (seconds of play). */
  readonly told: readonly { id: number; kind: ShipKind; x: number; z: number; at: number }[];
  /** (A prepared scene) A ship of hers lying below there. */
  lay(l: LostShip): void;
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function readLost(v: unknown): LostShip | null {
  const o = rec(v);
  if (!fin(o.id) || !fin(o.x) || !fin(o.z) || !(SHIP_KINDS as readonly unknown[]).includes(o.kind)) return null;
  return {
    id: o.id, kind: o.kind as ShipKind, x: o.x, z: o.z, heading: fin(o.heading) ? o.heading : 0, yard: typeof o.yard === 'string' ? o.yard : '',
    levels: o.levels ? levelsOf({ [String(o.id)]: o.levels } as never, String(o.id)) : null,
    gear: Array.isArray(o.gear) ? o.gear.filter((g): g is string => typeof g === 'string') : [],
  };
}

export default defineRules<{ lost: LostShip[]; paid?: number }, Raise>({
  name: 'raise',
  read(saved) {
    const { lost: list, paid } = rec(saved);
    return { ...(fin(paid) && paid > 0 ? { paid } : {}), lost: (Array.isArray(list) ? list : []).map(readLost).filter((l): l is LostShip => !!l).slice(-RAISE.most) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    /** Each ship of hers as last written: what goes down with her is gone from the save by the time it is told. */
    const known = new Map<number, Pick<LostShip, 'kind' | 'yard' | 'levels' | 'gear'>>();
    const done = new WeakSet<object>();
    let raising: Raising | null = null;
    let told: { id: number; kind: ShipKind; x: number; z: number; at: number }[] = [];
    let look = 0;
    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft?.kind === 'salvager' && !goneOf(ctx, h.craft) ? h : null;
    };
    let was: { x: number; z: number; t: number } | null = null, pace = 0;
    const remember = (): void => {
      const on = rec(rec(s.content.shop).on);
      for (const sh of s.ships) {
        const k = String(sh.id), up = s.sea?.up?.[k], gear = on[k];
        known.set(sh.id, { kind: sh.kind, yard: sh.yard, levels: up ? { ...levelsOf(s.sea.up, k) } : null, gear: Array.isArray(gear) ? [...(gear as string[])] : [] });
      }
    };
    /** The yard's own price (../../../../../empire/lights/home/realm.ts), at the yard that built her, else at one she has. */
    const price: Raise['price'] = (id) => {
      const l = bag.lost.find((x) => x.id === id), yard = ctx.yardList.find((y) => y.key === l?.yard) ?? ctx.yardList[0] ?? ctx.boatyards[0];
      return l ? Math.round(ctx.realm.shipPrice(l.kind, yard?.at ?? key(0, 0, 0)) * RAISE.price * raiseShare(s.content.shop)) || 0 : 0;
    };
    const may: Raise['may'] = (id) => {
      const h = her(), l = bag.lost.find((x) => x.id === id);
      if (!h || !l || raising) return 'no';
      if (Math.hypot(l.x - h.x, l.z - h.z) > RAISE.reach) return 'far';
      return s.gold < price(id) ? 'gold' : pace > RAISE.still ? 'slower' : 'ok';
    };
    const up = (l: LostShip, h: { x: number; z: number; heading: number }): void => {
      bag.lost = bag.lost.filter((x) => x !== l);
      if (s.ships.some((x) => x.id === l.id)) return;
      const key = String(l.id);
      s.ships.push({ id: l.id, kind: l.kind, state: 'idle', startedAt: 0, yard: l.yard, route: null });
      if (l.levels && s.sea?.up) s.sea.up[key] = { ...l.levels };
      const shop = s.content.shop as { on?: Record<string, string[]> } | undefined;
      if (shop && l.gear.length) (shop.on ??= {})[key] = [...l.gear];
      const craft = { kind: l.kind, ship: l.id };
      const left = hullLeft(ctx, craft);
      if (left && left.of > 1) hurtShip(ctx, craft, Math.max(1, Math.floor(left.of * RAISE.share)));
      const [fx, fz] = directionOf(h.heading);
      told.push({ id: l.id, kind: l.kind, x: h.x + fx * 5, z: h.z + fz * 5, at: s.played });
      ctx.restaff();
      ctx.emit('changed', null);
    };
    const api: Raise = {
      get lost() {
        return bag.lost;
      },
      get raising() {
        return raising;
      },
      get has() {
        return her() !== null;
      },
      may,
      price,
      begin(id) {
        if (may(id) !== 'ok') return false;
        const gold = price(id);
        s.gold -= gold;
        if (gold > 0) bag.paid = gold;
        ctx.emit('changed', null);
        raising = { id, share: 0 };
        return true;
      },
      get told() {
        return told;
      },
      lay: (l) => void (bag.lost = [...bag.lost.filter((x) => x.id !== l.id), l]),
    };
    return {
      tick(dt) {
        let changed = false;
        if ((look -= dt) <= 0) {
          look = 1;
          remember();
        }
        for (const t of duelTold(ctx)) {
          if ((t.what !== 'sunk' && t.what !== 'fleet-sunk') || !t.sunk || done.has(t)) continue;
          done.add(t);
          const id = Number(t.sunk.key.slice(t.sunk.key.lastIndexOf('-') + 1)), k = t.sunk.kind === 'first' ? undefined : known.get(id);
          // (A fire ship is spent; there is nothing left of her to lift.)
          if (!Number.isFinite(id) || !k || k.kind === 'fireship') continue;
          bag.lost = [...bag.lost.filter((x) => x.id !== id), { id, x: t.sunk.x, z: t.sunk.z, heading: t.sunk.heading, ...k }].slice(-RAISE.most);
          changed = true;
        }
        const h = her();
        if (h) {
          if (was && s.played > was.t) pace += (Math.hypot(h.x - was.x, h.z - was.z) / (s.played - was.t) - pace) * Math.min(1, dt * 6);
          was = { x: h.x, z: h.z, t: s.played };
        } else was = null;
        if (raising) {
          const l = bag.lost.find((x) => x.id === raising!.id);
          if (!h || !l || Math.hypot(l.x - h.x, l.z - h.z) > RAISE.reach * 1.6) raising = null;
          else if ((raising.share += dt / RAISE.takes) >= 1) {
            raising = null;
            delete bag.paid;
            up(l, h);
            changed = true;
          }
        }
        if (bag.paid && !raising) {
          s.gold += bag.paid;
          delete bag.paid;
          changed = true;
        }
        if (told.length && told[0]!.at < s.played - 10) told = told.filter((t) => t.at >= s.played - 10);
        return changed;
      },
      api,
    };
  },
});
