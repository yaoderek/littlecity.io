// The siege of the Iron City (World 13): what she must break, in order, and what she gets. Pure.
//
// The city (../../wonders/iron-city.ts) is held by three rings of guns of blocks (./iron-guns.ts, fought by the guns'
// own rules, ../wonder-guns) and by the Iron Fleet (../foes/iron-fleet). Everything she breaks stays broken: the world
// keeps its ruins, the guns' rules their strikes, the fleet its sunk ships; so she takes it over many sorties.
//
//   breach   the boom across the harbour mouth holds while a gun of the gate towers stands: her balls on it only ring
//            off it (`shieldWith`: no blast, a puff high over it). When the gate's last gun falls the boom goes
//            (`boom` is 'down': the drawing blows each of its timbers apart, ./iron-city.show.ts) and the gate's stores
//            float out (STORES).
//   fleet    the walls' squadron of the Iron Fleet: sink it (n of m). (Fighting 46) It comes out in pairs: one steams round
//            the walls, and the first gun of the city she brings down in a sortie (within CALL columns of its middle),
//            the city calls it to her; the second puts out when the first is beaten, or
//            SIEGE.steam seconds after the gate falls, if she is still there.
//   inner    the inner ring's eight guns, out of her reach from the sea outside the wall: from the lagoon, past the
//            boom. When they are silenced the city is conquered (../conquest: the inner ring is the wonder's own guns)
//            and its light, the Iron Light, is hers to light (the guns' rules' guard on `wonder-iron-city`).
//   light    E at its foot in the lagoon, for its gold as every wonder's light. Lit, the treasury floats out (TREASURY,
//            the biggest pickup in the world) and her ships take the city's iron plate: every ship of hers a level of
//            Hull and of Guns (to the top), once.
//
// Its Missions (the drawing's) lead her through the four, the first not done (the fleet's skipped once the inner ring
// is silenced). Nothing is shown before she has first sighted the city (`seen`, within SIGHT of its middle).
//
// Its bag (`state.content['iron-city']`): seen, the boom down, the stores and the treasury given, the plate taken. A
// broken bag reads as none of these.

import { PAY } from '@/empire/lights/sea/pay';
import { defineRules } from '@/empire/lights/shared/content';
import { shipsSeen, goneOf } from '@/empire/lights/fighting/foes';
import { craftUpKey, levelsOf, UPGRADE_TOP } from '@/empire/lights/sea/upgrades';
import { CELL_H } from '@/core/grid';
import { slotBox, slotOf } from '@/world/big/chart';
import { boomCells, GATE_X, MX, MZ } from '../../wonders/iron-city.plan';
import { ironFleetOf } from '../foes/iron-fleet/iron-fleet.rules';
import { gunsFound, gunsStanding, shieldWith } from '../wonder-guns/wonder-guns.rules';
import { siegeOf } from '../siege/siege.rules';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { IRON_IDS } from './iron-guns';

export const SIEGE = {
  /** Columns from the city's middle within which she has sighted it (its outer wall stands at 47; its guns see 28-32 past it). */
  sight: 96,
  /** Within this of its middle a sortie is hers: the first gun of the city she brings down calls its walls' squadron. */
  call: 84,
  /** (Fighting 46) Seconds after the gate falls that the second pair takes to raise steam and put out. */
  steam: 70,
  /** Her ball within this of a timber of the standing boom rings off it. */
  boom: 1.6,
  /** The gate's stores when the boom goes: pieces, each worth. */
  stores: PAY.wonders.ironStores,
  /** The treasury when the Iron Light is lit: pieces, each worth (the biggest pickup in the world). */
  treasury: PAY.wonders.ironTreasury,
  /** Levels of Hull and Guns the city's iron plate gives every ship of hers. */
  plate: 1,
} as const;

export type SiegeStep = 'breach' | 'fleet' | 'inner' | 'light' | 'done';

export interface SiegeBag {
  seen: boolean;
  boom: boolean;
  stores: boolean;
  treasury: boolean;
}

export interface SiegeTold {
  what: 'seen' | 'boom' | 'won' | 'called' | 'second';
  at: number;
  /** The plate: ships of hers it reached. */
  n?: number;
}

export interface Siege {
  /** The city's middle, its slot's corner (chart columns); null: no city on this chart. */
  readonly city: { x: number; z: number; x0: number; z0: number } | null;
  readonly seen: boolean;
  /** The boom across the mouth holds (a gate gun stands). */
  boomHolds(): boolean;
  /** The boom's timbers (chart columns). */
  boomAt(): readonly { x: number; z: number }[];
  /** The mouth's middle, outside the boom (chart columns). */
  mouth(): { x: number; z: number } | null;
  /** Where she is in the siege: the first step not done. */
  step(): SiegeStep;
  /** Each step's guns or ships: standing (afloat) and in all. */
  counts(): { gate: [number, number]; wall: [number, number]; inner: [number, number]; fleet: [number, number] };
  readonly told: readonly SiegeTold[];
}

const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

export default defineRules<SiegeBag, Siege>({
  name: 'iron-city',
  read(saved) {
    const o = rec(saved);
    return { seen: o.seen === true, boom: o.boom === true, stores: o.stores === true, treasury: o.treasury === true };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const slot = slotOf('iron-city');
    const box = slot ? slotBox(slot) : null;
    const city = slot && box ? { x: slot.x, z: slot.z, x0: box[0], z0: box[1] } : null;
    const boom = city ? boomCells().map((c) => ({ x: city.x0 + c.x + 0.5, z: city.z0 + c.z + 0.5 })) : [];
    const mouth = city ? { x: city.x0 + GATE_X[0] - 4, z: city.z0 + MZ } : null;
    let told: SiegeTold[] = [];
    /** She is near the city this sortie, and its guns standing when she came (0: the walls' squadron called): not saved. */
    let near = false, standing = 0, putOut = -Infinity, steam = Infinity;
    const tell = (what: SiegeTold['what'], n?: number): void => void told.push({ what, at: s.played, ...(n === undefined ? {} : { n }) });

    const holds = (): boolean => !bag.boom;
    const gateFallen = (): boolean => gunsFound(ctx, IRON_IDS.gate) > 0 && gunsStanding(ctx, IRON_IDS.gate) === 0;
    const innerSilenced = (): boolean => gunsFound(ctx, IRON_IDS.inner) > 0 && gunsStanding(ctx, IRON_IDS.inner) === 0;
    const lit = (): boolean => ctx.lighthouseLit('wonder-iron-city');
    const fleetLeft = (): [number, number] => {
      const c = ironFleetOf(ctx)?.count('walls');
      return c ? [c.afloat, c.of] : [0, 0];
    };

    // Her balls on the standing boom ring off it: a puff high over the timber, nothing broken.
    shieldWith(ctx, (x, z) => {
      if (!holds()) return null;
      for (const b of boom) if (Math.hypot(b.x - x, b.z - z) <= SIEGE.boom) return { x: b.x, y: CELL_H * 7, z: b.z, power: 0.05 };
      return null;
    });

    const float = (at: { x: number; z: number }, w: { pieces: number; gold: number; blocks: number }, spread: number): void => {
      for (let i = 0; i < w.pieces; i++) {
        const a = (i / w.pieces) * Math.PI * 2 + seed * 0.001;
        leaveWreck(ctx, at.x + Math.cos(a) * spread, at.z + Math.sin(a) * spread, { gold: w.gold, blocks: w.blocks });
      }
    };

    /** The city's iron plate: every ship of hers takes SIEGE.plate levels of Hull and Guns (to the top). */
    const plate = (): number => {
      const up = s.sea?.up;
      if (!up) return 0;
      let n = 0;
      for (const o of shipsSeen(ctx)) {
        if (goneOf(ctx, o.craft)) continue;
        const key = craftUpKey(o.craft);
        if (key === null) continue;
        const l = levelsOf(up, key);
        up[key] = { ...l, hull: Math.min(UPGRADE_TOP, l.hull + SIEGE.plate), guns: Math.min(UPGRADE_TOP, l.guns + SIEGE.plate) };
        n++;
      }
      return n;
    };

    const counts = (): ReturnType<Siege['counts']> => ({
      gate: [gunsStanding(ctx, IRON_IDS.gate), gunsFound(ctx, IRON_IDS.gate)],
      wall: [gunsStanding(ctx, IRON_IDS.wall), gunsFound(ctx, IRON_IDS.wall)],
      inner: [gunsStanding(ctx, IRON_IDS.inner), gunsFound(ctx, IRON_IDS.inner)],
      fleet: fleetLeft(),
    });

    const api: Siege = {
      city,
      get seen() {
        return bag.seen;
      },
      boomHolds: holds,
      boomAt: () => boom,
      mouth: () => mouth,
      step() {
        if (lit()) return 'done';
        if (innerSilenced()) return 'light';
        if (!bag.boom) return 'breach';
        const [afloat] = fleetLeft();
        return afloat > 0 ? 'fleet' : 'inner';
      },
      counts,
      get told() {
        return told;
      },
    };

    return {
      api,
      tick() {
        if (!city) return false;
        let changed = false;
        if (told.length && told[0]!.at < s.played - 10) told = told.filter((x) => x.at >= s.played - 10);
        const ships = shipsSeen(ctx);
        const d = Math.min(Infinity, ...ships.map((o) => Math.hypot(o.x - city.x, o.z - city.z)));
        if (!bag.seen && d <= SIEGE.sight) {
          bag.seen = true;
          tell('seen');
          changed = true;
        }
        // The first of its guns she brings down in a sortie, the city calls its walls' squadron to her.
        const up = gunsStanding(ctx, IRON_IDS.gate) + gunsStanding(ctx, IRON_IDS.wall) + gunsStanding(ctx, IRON_IDS.inner);
        if (d <= SIEGE.call) {
          if (!near) [near, standing] = [true, up];
          else if (up < standing && standing > 0) {
            standing = 0;
            const her = ships.find((o) => o.helm) ?? ships[0];
            if (her && ironFleetOf(ctx)?.call(her.x, her.z, 'walls')) tell('called');
          }
        } else if (d > SIEGE.call + 40) near = false;
        // (Fighting 46) Its next pair of ironclads puts out: said while she is there.
        const out = ironFleetOf(ctx)?.told.findLast((x) => x.what === 'puts-out');
        if (out && out.at > putOut) {
          putOut = out.at;
          if (near) tell('second');
        }
        // The gate's last gun down: the boom goes, the gate's stores float out.
        if (!bag.boom && gateFallen()) {
          bag.boom = true;
          tell('boom');
          steam = s.played + SIEGE.steam;
          if (!bag.stores && mouth) {
            bag.stores = true;
            float(mouth, SIEGE.stores, 2.2);
          }
          changed = true;
        }
        // (Fighting 46) The gate has fallen: the second pair raises steam and puts out, unless she is gone by then.
        if (s.played >= steam) {
          steam = Infinity;
          if (siegeOf(ctx)?.place === 'iron-city') ironFleetOf(ctx)?.letOut();
        }
        // The Iron Light lit: the treasury floats out round its foot, her ships take the city's plate.
        if (!bag.treasury && lit()) {
          bag.treasury = true;
          const foot = ctx.lighthouseList().find((l) => l.id === 'wonder-iron-city');
          float(foot ? { x: foot.x, z: foot.z } : { x: city.x0 + MX - 36, z: city.z0 + MZ }, SIEGE.treasury, 3);
          tell('won', plate());
          changed = true;
        }
        return changed;
      },
    };
  },
});
