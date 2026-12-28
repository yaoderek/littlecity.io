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
//            the city calls it to her; the second puts out when the first is beaten, or, the
//            gate fallen, as soon as one of the first is.
//   inner    the inner ring's eight guns, out of her reach from the sea outside the wall: from the lagoon, past the
//            boom. When they are silenced the city is conquered (../conquest: the inner ring is the wonder's own guns)
//            and the Iron Light comes on by itself: nothing is left to do (Derek: winning lights it). Won before the
//            gate fell (a mortar over the wall), the boom goes with it, so the way in to the treasury is never shut.
//   take     the treasury floats out by the light's foot (TREASURY, the biggest pickup in the world) until she takes it,
//            and her ships take the city's iron plate: every ship of hers a level of Hull and of Guns (to the top), once.
//
// Its Missions (the drawing's) lead her through them, the first not done (what is left is skipped once the inner ring
// is silenced); what counts now is `targets`, for the marks over them. Nothing is shown before she has first sighted the city (`seen`, within SIGHT of its middle).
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
import { gunsFound, gunsStanding, shieldWith, standingGuns } from '../wonder-guns/wonder-guns.rules';
import { leaveWreck, wrecksAfloat } from '../wreckage/wreckage.rules';
import { IRON_IDS } from './iron-guns';

export const SIEGE = {
  /** Columns from the city's middle within which she has sighted it (its outer wall stands at 47; its guns see 28-32 past it). */
  sight: 96,
  /** Within this of its middle a sortie is hers: the first gun of the city she brings down calls its walls' squadron. */
  call: 84,
  /** Her ball within this of a timber of the standing boom rings off it. */
  boom: 1.6,
  /** The gate's stores when the boom goes: pieces, each worth. */
  stores: PAY.wonders.ironStores,
  /** The treasury when the Iron Light is lit: pieces, each worth (the biggest pickup in the world). */
  treasury: PAY.wonders.ironTreasury,
  /** Over an ironclad's top, for the mark over her (world units). */
  over: 3.2,
  /** Seconds from the inner ring's last gun down to the Iron Light coming on. */
  lights: 1.5,
  /** ... which waits till the city stands before her (`Siege.stands`), so many seconds at the longest. */
  waits: 20,
  /** The treasury floats within this of the light's foot (columns). */
  about: 16,
  /** Levels of Hull and Guns the city's iron plate gives every ship of hers. */
  plate: 1,
} as const;

export type SiegeStep = 'breach' | 'fleet' | 'inner' | 'take' | 'done';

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
  /** What she must bring down now, one by one (the shape of ../wonder-fights' `targets`; `y`: over its top, world units); none once it is won. */
  targets(): { id: string; x: number; y: number; z: number }[];
  /** Where the Iron Light's foot is, in the lagoon (chart columns). */
  foot(): { x: number; z: number } | null;
  /** The nearest of the treasury still afloat; null: none. */
  treasure(from?: { x: number; z: number }): { x: number; z: number } | null;
  /** Each step's guns or ships: standing (afloat) and in all. */
  counts(): { gate: [number, number]; wall: [number, number]; inner: [number, number]; fleet: [number, number] };
  readonly told: readonly SiegeTold[];
  /** (Fighting 47) Whether the city stands built before her: the page says (./iron-city.show.ts); with no page it does. */
  stands: () => boolean;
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
    let near = false, standing = 0, putOut = -Infinity;
    /** When the inner ring fell in her sight, its light still dark: not saved. */
    let fell = Infinity;
    /** ... and since when that was so, the city perhaps still being built on the page. */
    let since = Infinity;
    const tell = (what: SiegeTold['what'], n?: number): void => void told.push({ what, at: s.played, ...(n === undefined ? {} : { n }) });

    const holds = (): boolean => !bag.boom;
    const gateFallen = (): boolean => gunsFound(ctx, IRON_IDS.gate) > 0 && gunsStanding(ctx, IRON_IDS.gate) === 0;
    const innerSilenced = (): boolean => gunsFound(ctx, IRON_IDS.inner) > 0 && gunsStanding(ctx, IRON_IDS.inner) === 0;
    const lit = (): boolean => ctx.lighthouseLit('wonder-iron-city');
    const fleetLeft = (): [number, number] => {
      const c = ironFleetOf(ctx)?.count('walls');
      return c ? [c.afloat, c.of] : [0, 0];
    };

    const foot = (): { x: number; z: number } | null => {
      if (!city) return null;
      const l = ctx.lighthouseList().find((q) => q.id === 'wonder-iron-city');
      return l ? { x: l.x, z: l.z } : { x: city.x0 + MX - 36, z: city.z0 + MZ };
    };
    const treasure = (from?: { x: number; z: number }): { x: number; z: number } | null => {
      const f = foot();
      if (!f || !lit()) return null;
      const o = from ?? f;
      const left = wrecksAfloat(ctx).filter((w) => w.stays && w.from === 'foe' && Math.hypot(w.x - f.x, w.z - f.z) <= SIEGE.about);
      left.sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z));
      return left[0] ? { x: left[0].x, z: left[0].z } : null;
    };
    const step = (): SiegeStep => {
      if (lit() || innerSilenced()) return treasure() ? 'take' : 'done';
      if (!bag.boom) return 'breach';
      return fleetLeft()[0] > 0 ? 'fleet' : 'inner';
    };

    // Her balls on the standing boom ring off it: a puff high over the timber, nothing broken.
    shieldWith(ctx, (x, z) => {
      if (!holds()) return null;
      for (const b of boom) if (Math.hypot(b.x - x, b.z - z) <= SIEGE.boom) return { x: b.x, y: CELL_H * 7, z: b.z, power: 0.05 };
      return null;
    });

    const float = (at: { x: number; z: number }, w: { pieces: number; gold: number; blocks: number }, spread: number, stays = false): void => {
      for (let i = 0; i < w.pieces; i++) {
        const a = (i / w.pieces) * Math.PI * 2 + seed * 0.001;
        const left = leaveWreck(ctx, at.x + Math.cos(a) * spread, at.z + Math.sin(a) * spread, { gold: w.gold, blocks: w.blocks });
        if (left && stays) left.stays = true;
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
      step,
      targets() {
        const now = step();
        if (now === 'fleet') return (ironFleetOf(ctx)?.ships() ?? []).filter((sh) => sh.squadron === 'walls' && !sh.sunk).map((sh) => ({ id: sh.id, x: sh.x, y: SIEGE.over, z: sh.z }));
        const ring = now === 'breach' ? IRON_IDS.gate : now === 'inner' ? IRON_IDS.inner : null;
        return ring ? standingGuns(ctx).filter((g) => g.wonder === ring).map((g) => ({ id: g.id, x: g.x, y: g.muzzle + CELL_H, z: g.z })) : [];
      },
      foot,
      treasure,
      counts,
      get told() {
        return told;
      },
      stands: () => true,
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
        // Won: the Iron Light comes on by itself. (An old save won and left dark: as she next comes near.)
        // (Fighting 47) Never over a bare hill: a page opened beside it waits for its houses and towers.
        if (lit() || !innerSilenced() || d > SIEGE.sight) fell = since = Infinity;
        else if (since === Infinity) since = s.played;
        else if (fell === Infinity) {
          if (api.stands() || s.played - since >= SIEGE.waits) fell = s.played;
        } else if (s.played - fell >= SIEGE.lights) {
          ctx.lightUp('wonder-iron-city');
          changed = true;
        }
        // The gate's last gun down, or the city won over its wall: the boom goes, the gate's stores float out.
        if (!bag.boom && (gateFallen() || lit())) {
          bag.boom = true;
          tell('boom');
          if (!bag.stores && mouth) {
            bag.stores = true;
            float(mouth, SIEGE.stores, 2.2);
          }
          changed = true;
        }
        if (bag.boom) ironFleetOf(ctx)?.gateDown();
        // The Iron Light lit: the treasury floats out round its foot, her ships take the city's plate.
        if (!bag.treasury && lit()) {
          bag.treasury = true;
          float(foot()!, SIEGE.treasury, 3, true);
          tell('won', plate());
          changed = true;
        }
        return changed;
      },
    };
  },
});
