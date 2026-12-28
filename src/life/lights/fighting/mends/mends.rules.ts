// Every ship of hers mends by herself (Sea 48; Derek, 2026-12-25: "mooring a ship like heals it back to full health and also
// like ships should heal over time like as you sail otherwise like your ship is just low HP forever"). Pure. Owner: Sea.
//
//   in a harbour   moored, or lying still by a pier of hers or of a town that is no enemy: whole in MENDS.port seconds
//   at sea         sailing or lying anywhere else: whole in MENDS.sea seconds; the explorer (`mends`) that many times as fast
//   a fight        neither goes on till MENDS.quiet seconds after the last hit on her, or the last gun laid on her
//   her pumps      a hit every GEAR_FX.pumps seconds besides, in a fight too
//   World Tree     its light's (`mend`) a hit every so many seconds besides, out of a fight
//
// The hits are the duel's (`hullLeft`, `mendShip`), whole ones; what is mended of the next is here (`part`), for her bar.
// Not saved but whether it was told once: a ship that was hurt opens hurt, and mends.

import type { FoeCraft } from '@/empire/lights/fighting/foes';
import { isHostile } from '@/empire/lights/neighbours/memory';
import { boatOf } from '@/empire/lights/sea/boats';
import { powerOf } from '@/empire/lights/lighthouses/powers';
import { mendShare, pumpsEvery } from '@/empire/lights/sea/gear';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { aimedAt, hullLeft, mendShip } from '../duel/duel.rules';
import { fleetOf, type FleetShipView } from '../fleet/fleet.rules';
import { heldOf } from '../kraken/held';

export const MENDS = {
  /** Seconds from nearly sunk to whole, in a harbour and at sea; seconds after a hit before either begins. */
  port: 10,
  sea: 120,
  quiet: 10,
  /** Lying still: columns a second at the most; and how near a pier is its harbour (columns). */
  still: 0.25,
  harbour: 16,
} as const;

export type How = 'port' | 'sea';
export interface Mends {
  /** How a ship of hers mends now (null: not hurt, or not yet). */
  how(ship: 'first' | number): How | null;
  /** The share of her next hit that is mended (0 to 1). */
  part(ship: 'first' | number): number;
  /** Ships mending now. */
  readonly now: readonly { ship: 'first' | number; key: string; how: How }[];
  /** The first time a ship of hers mends, said once. */
  readonly said: boolean;
  say(): void;
}

interface Mending {
  hits: number;
  quiet: number;
  part: number;
  how: How | null;
  x: number;
  z: number;
}

/** In a harbour of hers or a friend's: moored, or at anchor (still) by its pier. */
function inHarbour(ctx: Ctx, v: FleetShipView, still: boolean): boolean {
  if (v.lies === 'home' || v.lies === 'moored') return true;
  if (!still) return false;
  if (fleetOf(ctx)?.docked(v.ship)) return true;
  return ctx.townList.some((t) => {
    const b = (t as { berth?: { x: number; z: number } }).berth;
    return !!b && Math.hypot(b.x - v.x, b.z - v.z) <= MENDS.harbour && !isHostile(ctx, t.id);
  });
}

export default defineRules<{ said: boolean }, Mends>({
  name: 'mends',
  read: (saved) => ({ said: (saved as { said?: unknown } | null | undefined)?.said === true }),
  install({ ctx, bag }) {
    const s = ctx.s;
    const all = new Map<'first' | number, Mending>();
    let now: { ship: 'first' | number; key: string; how: How }[] = [];
    /** A town opened with a hurt ship: her last hit was long ago. */
    let opened = true;
    return {
      tick(dt) {
        const hits = (s.content.duel as { hits?: Record<string, number> } | undefined)?.hits;
        if (!hits || !Object.keys(hits).length) {
          all.clear();
          if (now.length) now = [];
          opened = false;
          return false;
        }
        const list: typeof now = [];
        let changed = false;
        const ships: (FleetShipView | { ship: number; key: string; kind: string })[] = [...(fleetOf(ctx)?.ships() ?? [])];
        for (const o of s.ships) if (o.state === 'route') ships.push({ ship: o.id, key: `${o.kind}-${o.id}`, kind: o.kind });
        for (const v of ships) {
          const n = hits[v.key] ?? 0;
          if (n <= 0) {
            all.delete(v.ship);
            continue;
          }
          const craft: FoeCraft = { kind: v.kind, ship: v.ship === 'first' ? null : v.ship };
          const at = 'x' in v ? v : null, was = all.get(v.ship);
          const m: Mending = was ?? { hits: n, quiet: opened ? MENDS.quiet : 0, part: 0, how: null, x: at?.x ?? 0, z: at?.z ?? 0 };
          if (!was) all.set(v.ship, m);
          const still = !at || Math.hypot(at.x - m.x, at.z - m.z) <= MENDS.still * dt;
          if (at) [m.x, m.z] = [at.x, at.z];
          if (n > m.hits || aimedAt(ctx, v.key) || heldOf(ctx, v.key)) m.quiet = 0;
          else m.quiet += dt;
          m.hits = n;
          const of = hullLeft(ctx, craft)?.of ?? n;
          m.how = m.quiet < MENDS.quiet ? null : at && inHarbour(ctx, at, still) ? 'port' : 'sea';
          let rate = m.how === 'port' ? of / MENDS.port : m.how === 'sea' ? (of / MENDS.sea) * (boatOf(v.kind)?.mends ?? 1) * mendShare(s.content.shop) : 0;
          const pumps = pumpsEvery(s.content.shop, v.ship === 'first' ? 'first' : String(v.ship)), tree = m.how ? powerOf(s, 'mend') : null;
          if (pumps) rate += 1 / pumps;
          if (tree) rate += 1 / tree;
          if (m.how) list.push({ ship: v.ship, key: v.key, how: m.how });
          m.part += rate * dt;
          while (m.part >= 1 && m.hits > 0) {
            m.part -= 1;
            m.hits--;
            if (!mendShip(ctx, craft, 1)) break;
            changed = true;
          }
        }
        now = list;
        opened = false;
        return changed;
      },
      api: {
        how: (ship) => all.get(ship)?.how ?? null,
        part: (ship) => Math.min(1, all.get(ship)?.part ?? 0),
        get now() {
          return now;
        },
        get said() {
          return bag.said;
        },
        say() {
          bag.said = true;
        },
      },
    };
  },
});
