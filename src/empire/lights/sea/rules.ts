// Sea's rules: sailing, the finds at sea (wrecks, timber, bottles, dead beacons), ships and the shipyard,
// and the bridges over the water. Owner: Sea.
// installSea() puts the rules other areas call onto the context; seaApi() is Sea's part of the Empire.
// The voyage's rules (lit water, the lamp, the kit, foundering and the tow) are pure in ./water.ts; what is
// saved of them is Sea's part of the save (./state.ts); the voyage (src/empire/voyage/) sails by them.

import { type CellKey, key, keyX, keyZ } from '@/core/grid';
import type { Edit } from '@/core/world';
import type { Empire } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { beaconLight } from '../shared/light';
import type { LightsState } from '../shared/state';
import { stanceOf } from '../neighbours/towns';
import { BEACON, BOAT_REPAIR, BRIDGE, FAR_SIGHT, KIT, LIT_WATER, RAISE, SALVAGE, SHIP_KINDS, SHIP_WAR, SHIPS } from '../tuning';
import type { SeaLight } from './water';
import { boatSteps, homeBerth, homePier } from './steps';

export function installSea(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  /** The next lighthouse's gold (Lighthouses' chain); the first beacon's with none known, 0 with all lit. */
  function beaconPrice(): number {
    const next = ctx.lighthouseNext();
    if (next) return ctx.lighthouseGold(next.id) ?? BEACON.price;
    return ctx.lighthouseList().length ? 0 : BEACON.price;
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
  /** A grapnel aboard: the first boat's, or any shipyard ship afloat (they are launched with all three). */
  const grapnel = (): boolean => s.sea.kit.grapnel || s.ships.some((sh) => sh.state !== 'building');
  /** A quarter of her kind's price (the first boat's: 40 gold). */
  const raisePrice = (kind: 'first' | keyof typeof SHIPS): number => Math.round((kind === 'first' ? RAISE.first : SHIPS[kind].price) * RAISE.share);
  /**
   * (Sea 15) A pier of hers stands at home with water at its end for her to lie afloat (./steps.ts `homePier`).
   * Judged only when the rules know where the sea is (`setWater`); a rules-only Empire has nothing to judge: true.
   */
  const pierStands = (): boolean => {
    if (!ctx.isWater) return true;
    const blocks = ctx.world?.blocks;
    return homePier(ctx.found, ctx.producerTown, ctx.isWater, (c) => !!blocks?.has(c)) !== null;
  };
  return {
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR, pier: pierStands() };
    },
    pierBerth() {
      if (!ctx.isWater) return null;
      const blocks = ctx.world?.blocks;
      const b = homeBerth(ctx.found, ctx.producerTown, ctx.isWater, (c) => !!blocks?.has(c));
      return b ? { x: b.lie.x, z: b.lie.z, heading: b.heading } : null;
    },
    boatSteps() {
      return boatSteps({
        chapter: s.chapter,
        gold: s.gold,
        repaired: s.boatRepaired,
        pier: s.boatRepaired || pierStands(),
        oil: s.sea.kit.oil,
        sailed: s.sea.sailed,
        mendGold: BOAT_REPAIR,
        oilGold: KIT.oil,
      });
    },
    get beaconPrice() {
      return ctx.beaconPrice();
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      if (s.boatRepaired || s.chapter < 3 || s.gold < BOAT_REPAIR || !pierStands()) return false;
      s.gold -= BOAT_REPAIR;
      s.boatRepaired = true;
      ctx.afterFind();
      return true;
    },
    get kit() {
      return { ...s.sea.kit };
    },
    fitOut(piece) {
      if (!s.boatRepaired || !(piece in KIT) || s.sea.kit[piece] || s.gold < KIT[piece]) return false;
      s.gold -= KIT[piece];
      s.sea.kit[piece] = true;
      emit('changed', null);
      return true;
    },
    castOff(craft = 'first', going = false) {
      if (craft !== 'first') return null; // a shipyard's ship is launched with all three
      if (!s.boatRepaired) return 'unmended';
      if (!s.sea.kit.oil) return 'no-oil';
      // (Sea 15) Going: she casts off now, and her steps are done for good.
      if (going && !s.sea.sailed) {
        s.sea.sailed = true;
        emit('changed', null);
      }
      return null;
    },
    farSight(craft = 'first') {
      return craft !== 'first' || s.sea.kit.glass ? FAR_SIGHT.glass : FAR_SIGHT.plain;
    },
    salvageWhy(id) {
      const f = ctx.findsById.get(id);
      if (!f || !(f.kind in SALVAGE)) return 'not-salvage';
      if (!s.seen.includes(id)) return 'unseen';
      if (s.salvaged.includes(id)) return 'done';
      return f.kind !== 'fragment' && !grapnel() ? 'no-grapnel' : null;
    },
    litWater() {
      const fire = ctx.fireLight();
      return [
        ...(fire ? [{ id: 'fire', x: fire.x, z: fire.z, reach: LIT_WATER }] : []),
        ...s.relit.map((r) => ({ id: `beacon:${r.id}`, x: r.x, z: r.z, reach: ctx.lighthouseReach(r.id)?.water ?? LIT_WATER })),
        ...s.forts.filter((f) => s.nations[f.id]?.beaten).map((f) => ({ id: `fort:${f.id}`, x: f.x, z: f.z, reach: LIT_WATER })),
        ...s.sea.seaLights.map((l) => ({ ...l })),
      ];
    },
    seaLights() {
      return s.sea.seaLights.map((l) => ({ ...l }));
    },
    addSeaLight(l: SeaLight) {
      s.sea.seaLights = s.sea.seaLights.filter((x) => x.id !== l.id);
      s.sea.seaLights.push({ id: l.id, x: l.x, z: l.z, reach: l.reach });
      emit('changed', null);
    },
    nextLighthouse() {
      const n = ctx.lighthouseNext();
      return n ? { id: n.id, x: n.x, z: n.z } : null;
    },
    sunk() {
      return s.sea.sunk.map((h) => ({ ...h, kit: { ...h.kit }, hold: { ...h.hold }, ship: h.ship && { ...h.ship } }));
    },
    sink(c) {
      const id = s.sea.nextSunk++;
      const sh = c.ship === null ? null : s.ships.find((x) => x.id === c.ship) ?? null;
      if (sh) {
        // She goes down with her place in the fleet; her squads take to the boats and come home.
        s.ships = s.ships.filter((x) => x !== sh);
        if (s.flagship === sh.id) s.flagship = null;
        for (const q of s.squads) if (q.ship === sh.id) Object.assign(q, { ship: null, state: 'ready' });
      }
      const kit = sh ? { oil: true, glass: true, grapnel: true } : { ...s.sea.kit };
      s.sea.sunk.push({ id, kind: c.kind, ship: sh ? { id: sh.id, yard: sh.yard } : null, x: c.x, z: c.z, kit, hold: {}, raised: false });
      emit('changed', null);
      return id;
    },
    raise(sunkId) {
      const h = s.sea.sunk.find((x) => x.id === sunkId);
      if (!h) return 'none';
      if (h.raised) return null;
      const price = raisePrice(h.kind);
      if (s.gold < price) return 'gold';
      s.gold -= price;
      h.raised = true;
      emit('changed', null);
      return null;
    },
    afloat(sunkId) {
      const h = s.sea.sunk.find((x) => x.id === sunkId);
      if (!h || !h.raised) return false;
      s.sea.sunk = s.sea.sunk.filter((x) => x !== h);
      if (h.ship && h.kind !== 'first') {
        s.ships.push({ id: h.ship.id, kind: h.kind, state: 'idle', startedAt: 0, yard: h.ship.yard, route: null });
        s.nextShip = Math.max(s.nextShip, h.ship.id + 1);
      }
      emit('changed', null);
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
      if (!pay || (f.kind !== 'fragment' && !grapnel())) return null;
      s.salvaged.push(id);
      const at = key(f.x, 0, f.z);
      if (pay.gold > 0) ctx.payGold(pay.gold, at, 'salvage');
      if (pay.blocks > 0) ctx.addBlocks(pay.blocks, at, 'salvage');
      emit('changed', null);
      return { blocks: pay.blocks, gold: pay.gold };
    },
    relight(id) {
      const f = ctx.findsById.get(id);
      // The chain says whether it may be relit now (asleep, a fort, guarded, carried things owed, gold); the gold
      // is taken last and whole, and the chain gives its gift once it is lit.
      if (!f || f.kind !== 'beacon' || !s.boatRepaired || !s.seen.includes(id) || s.relit.some((r) => r.id === id) || ctx.relightBlock(id)) return null;
      const price = ctx.lighthouseGold(id) ?? ctx.beaconPrice();
      if (s.gold < price) return null;
      s.gold -= price;
      s.relit.push({ id, x: f.x, z: f.z });
      const ground = ctx.lighthouseReach(id)?.light;
      const light = ground !== undefined ? { ...beaconLight(id, f.x, f.z), reach: ground } : beaconLight(id, f.x, f.z);
      emit('relit', { id, light });
      ctx.lighthouseRelit(id);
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
