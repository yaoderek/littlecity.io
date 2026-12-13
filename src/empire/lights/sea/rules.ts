// Sea's rules: sailing, the finds at sea (wrecks, timber, bottles, dead beacons), ships and the shipyard,
// and the bridges over the water. Owner: Sea.
// installSea() puts the rules other areas call onto the context; seaApi() is Sea's part of the Empire.

import { type CellKey, key, keyX, keyZ } from '@/core/grid';
import type { Edit } from '@/core/world';
import type { Empire } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { beaconLight } from '../shared/light';
import type { LightsState } from '../shared/state';
import { stanceOf } from '../neighbours/towns';
import { BEACON, BOAT_REPAIR, BRIDGE, SALVAGE, SHIP_KINDS, SHIP_WAR, SHIPS } from '../tuning';

export function installSea(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function beaconPrice(): number {
    return Math.round(BEACON.price * BEACON.growth ** s.relit.length);
  }
  function afterFind(): void {
    ctx.checkChapter();
    emit('changed', null);
  }
  const colOf = (c: CellKey) => keyX(c) | (keyZ(c) << 10);
  /** The gold a set of bridge squares owes: each 4-connected span's squares past the free six. */
  function bridgeGold(sq: ReadonlySet<number>): number {
    const seen = new Set<number>();
    let gold = 0;
    for (const start of sq) {
      if (seen.has(start)) continue;
      let size = 0;
      const stack = [start];
      seen.add(start);
      while (stack.length) {
        const c = stack.pop()!;
        size++;
        for (const d of [1, -1, 1 << 10, -(1 << 10)]) {
          const n = c + d;
          if (sq.has(n) && !seen.has(n)) {
            seen.add(n);
            stack.push(n);
          }
        }
      }
      gold += Math.max(0, size - BRIDGE.free) * BRIDGE.gold;
    }
    return gold;
  }
  /** What the bridge squares of these edits would add to what is owed. */
  function bridgeExtra(edits: readonly Edit[]): number {
    if (!ctx.isWater) return 0;
    const after = new Set(ctx.bridgeSquares);
    for (const e of edits) {
      const c = e.type === 'placeFloor' && (e.floor === 'path' || e.floor === 'plaza') ? e.cell : e.type === 'placeBlock' && e.kind === 'arch' ? e.cell : null;
      if (c !== null && ctx.isWater(keyX(c), keyZ(c))) after.add(colOf(c));
    }
    return bridgeGold(after) - bridgeGold(ctx.bridgeSquares);
  }
  function shipProgress(sh: LightsState['ships'][number]): number {
    if (sh.state !== 'building') return 1;
    return Math.max(0, Math.min(1, (s.now - sh.startedAt) / (SHIPS[sh.kind].minutes * 60_000)));
  }
  /** Ships on the slip build on clock time, also while away: launched when done. */
  function shipTick(): boolean {
    let changed = false;
    for (const sh of s.ships) {
      if (sh.state !== 'building' || shipProgress(sh) < 1) continue;
      sh.state = 'idle';
      s.launchedEver = true;
      emit('launched', { ship: sh.id, kind: sh.kind, yard: sh.yard, at: ctx.yardList.find((y) => y.key === sh.yard)?.at ?? 0 });
      changed = true;
    }
    if (changed) ctx.checkChapter();
    return changed;
  }
  Object.assign(ctx, { beaconPrice, afterFind, colOf, bridgeGold, bridgeExtra, shipProgress, shipTick });
}

export function seaApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  return {
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR };
    },
    get beaconPrice() {
      return ctx.beaconPrice();
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      if (s.boatRepaired || s.chapter < 3 || ctx.blocksLeft() < BOAT_REPAIR) return false;
      s.boatRepaired = true;
      s.lost.blocks += BOAT_REPAIR; // spent outside the world
      ctx.afterFind();
      return true;
    },
    setFinds(list) {
      ctx.findsById.clear();
      for (const f of list) ctx.findsById.set(f.id, f);
    },
    found(id) {
      const f = ctx.findsById.get(id);
      if (!f || s.seen.includes(id)) return false;
      s.seen.push(id);
      emit('found', { id, kind: f.kind, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    salvage(id) {
      const f = ctx.findsById.get(id);
      if (!f || !s.seen.includes(id) || s.salvaged.includes(id)) return null;
      const pay = SALVAGE[f.kind as keyof typeof SALVAGE];
      if (!pay) return null;
      s.salvaged.push(id);
      const at = key(f.x, 0, f.z);
      if (pay.gold > 0) ctx.payGold(pay.gold, at, 'salvage');
      if (pay.blocks > 0) ctx.addBlocks(pay.blocks, at, 'salvage');
      emit('changed', null);
      return { blocks: pay.blocks, gold: pay.gold };
    },
    relight(id) {
      const f = ctx.findsById.get(id);
      if (!f || f.kind !== 'beacon' || !s.boatRepaired || !s.seen.includes(id) || s.relit.some((r) => r.id === id)) return null;
      const price = ctx.beaconPrice();
      if (s.gold < price) return null;
      s.gold -= price;
      s.relit.push({ id, x: f.x, z: f.z });
      const light = beaconLight(id, f.x, f.z);
      emit('relit', { id, light });
      ctx.afterFind();
      return light;
    },
    mend(id) {
      const f = ctx.findsById.get(id);
      if (!f || f.kind !== 'ruin' || s.mended.some((r) => r.id === id)) return false;
      if (ctx.lastMask && !ctx.lastMask.clear(f.x, f.z)) return false;
      s.mended.push({ id, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    setWater(fn) {
      ctx.isWater = fn;
    },
    bridgePrice: (edits) => ctx.bridgeExtra(edits),
    ships() {
      return s.ships.map((sh) => ({
        id: sh.id,
        kind: sh.kind,
        state: sh.state,
        progress: ctx.shipProgress(sh),
        route: sh.route,
        yard: sh.yard,
        guns: SHIP_WAR.guns[sh.kind],
        carries: SHIP_WAR.carries[sh.kind],
        aboard: s.squads.filter((q) => q.ship === sh.id).map((q) => q.id),
        inFleet: !!sh.inFleet,
      }));
    },
    yards() {
      return ctx.yardList.map((y) => {
        const on = s.ships.find((sh) => sh.yard === y.key && sh.state === 'building');
        return {
          key: y.key,
          at: y.at,
          slip: y.slip,
          building: on ? on.id : null,
          offers: SHIP_KINDS.map((kind) => ({ kind, price: SHIPS[kind].price, minutes: SHIPS[kind].minutes, can: !on && y.slip >= SHIPS[kind].slip && s.gold >= SHIPS[kind].price })),
        };
      });
    },
    buildShip(yard, kind) {
      const y = ctx.yardList.find((x) => x.key === yard);
      const spec = SHIPS[kind];
      if (!y || !spec || y.slip < spec.slip || s.gold < spec.price || s.ships.some((sh) => sh.yard === yard && sh.state === 'building')) return false;
      s.gold -= spec.price;
      s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt: s.now, yard, route: null });
      emit('changed', null);
      return true;
    },
    sendTrader(ship, town) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state !== 'idle' || !SHIPS[sh.kind].trades) return false;
      if (!ctx.townList.some((t) => t.id === town) || stanceOf(ctx.townOf(town).standing) !== 'friendly') return false;
      if (s.ships.some((x) => x.route === town && x.state === 'route')) return false; // one route per town
      sh.state = 'route';
      sh.route = town;
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    recall(ship) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state !== 'route') return false;
      sh.state = 'idle';
      sh.route = null;
      ctx.restaff();
      emit('changed', null);
      return true;
    },
  };
}
