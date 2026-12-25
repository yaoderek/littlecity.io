// A town's ships under her guns, as they are seen (Fighting 19), on ./town-ships.rules.ts. Each frame it tells the rules
// where the trader's cog is (as the towns' drawing has her: ../../towns/towns.system.ts `traderAt`), and says over her
// what a hit did: her town turned wary, or she sank and her trader will not call for a long while. Going down she
// settles and lists as any ship (the towns' drawing reads `townShipDown`, ./down.ts), and is gone until her town has
// built another. The hit itself is the one hit every ball makes (../blast/hit.ts).

import { SEA_Y } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sayKept } from '@/life/lights/sea/acts/gun.show';
import { traderAt } from '@/life/lights/towns/towns.system';
import { townsOf } from '@/life/lights/towns/show';
import { setTownShipDown, TRADER_SHIP } from './down';
import lines from './town-ships.lines';
import townShips, { type TownShip, type TownShipTold } from './town-ships.rules';

/** Seconds she takes to go under (as a ship of hers does: the duel's DUEL.down); a line's life; the least time between two hit lines. */
export const SHOWN = { down: 3, say: 4, apart: 3 } as const;

interface State {
  stage: LifeStage;
  back: (() => void)[];
  seen: WeakSet<TownShipTold>;
  told: TownShip[];
  one: TownShip;
  /** Seconds since a hit was last said. */
  since: number;
}

export default defineSystem<State>({
  id: 'lights.fighting.town-ships',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, back: [], seen: new WeakSet(), told: [], one: { id: TRADER_SHIP, town: '', x: 0, z: 0, heading: 0 }, since: Infinity }),
  update(st, dt) {
    st.since += dt;
    const empire = empireOf(st.stage);
    const r = empire ? contentOf(empire, townShips) : null;
    if (!r) return;
    // ── where the trader's cog is: told to the rules ──
    const at = traderAt(st.stage);
    const town = townsOf(st.stage)?.trader?.town ?? null;
    st.told.length = 0;
    if (at && town) {
      const o = st.one;
      o.town = town.id;
      o.x = at.x;
      o.z = at.z;
      o.heading = at.heading;
      st.told.push(o);
    }
    r.tell(st.told);
    // ── going down: her share of the way under, for the towns' drawing ──
    const sunk = r.sunkFor(TRADER_SHIP);
    setTownShipDown(st.stage, TRADER_SHIP, sunk === null ? null : sunk / SHOWN.down);
    // ── what a hit did, said over her ──
    for (const t of r.told) {
      if (st.seen.has(t)) continue;
      st.seen.add(t);
      const name = (townsOf(st.stage)?.towns ?? []).find((w) => w.id === t.town)?.name ?? '';
      if (t.what === 'hit' && !t.wary && st.since < SHOWN.apart) continue;
      // (Neighbours 10) Its town says that itself, in its own words (../../towns/mood).
      if (t.what === 'hit' && neighboursOf(empire as Empire).grudge(t.town)) continue;
      // (The hit that sank her says her sinking, not the hit.)
      if (t.what === 'hit' && r.told.some((x) => x.what === 'sunk' && x.id === t.id && x.at === t.at)) continue;
      const key = t.what === 'sunk' ? 'town-ships.sunk' : t.wary ? 'town-ships.wary' : 'town-ships.hit';
      st.since = 0;
      sayKept(st.back, st.stage, { ui: `town-ships-${t.what}`, text: lines.line(key, { town: name }), x: t.x, y: SEA_Y + 3.4, z: t.z, life: SHOWN.say + (t.what === 'sunk' ? 2 : 0) });
    }
  },
  dispose(st) {
    for (const b of st.back.splice(0)) b();
    setTownShipDown(st.stage, TRADER_SHIP, null);
  },
});
