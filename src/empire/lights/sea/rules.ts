// Sea's rules: sailing, the finds at sea (wrecks, timber, bottles, dead beacons), ships and the shipyard,
// and the bridges over the water. Owner: Sea.
// installSea() puts the rules other areas call onto the context; seaApi() is Sea's part of the Empire.
// The voyage's rules (lit water, the lamp, the kit, foundering and the tow) are pure in ./water.ts; what is
// saved of them is Sea's part of the save (./state.ts); the voyage (src/empire/voyage/) sails by them.

import { ruinUninhabitable } from '@/world/damage';
import { GIFT_KINDS, giftOffered, isGift } from './gifts';
import { HOME } from '../home/realm';
import { type CellKey, key, keyX, keyY, keyZ } from '@/core/grid';
import type { Edit } from '@/core/world';
import type { Empire } from '../../lights-api';
import type { Ctx } from '../shared/context';
import type { LightsState } from '../shared/state';
import { powerOf } from '../lighthouses/powers';
import { TOP_TIER, WORKS_TIER } from './yard';
import { TOP_LEVEL } from './boatyard';
import { BOAT_KINDS, isBoat } from './boats';
import { shipBlocks, YARD_KINDS } from './tuning';
import { BOAT_REPAIR, BRIDGE, docksGold, FAR_SIGHT, LIT_WATER, SALVAGE, SHIP_WAR, SHIPS } from '../tuning';
import type { SeaLight } from './water';
import { boatSteps, homeBerth, type HomeBerth } from './steps';
import { levelsOf, shipKey, upgradePrice, upgradeWhy, UPGRADES } from './upgrades';

/** (Slice 04) The content bag that keeps what her Docks have been charged. */
const DOCK_BAG = 'dock-gold';

export function installSea(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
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
    // (Slice 04) And each Dock laid on the water's level its gold (sea/tuning.ts `docksGold`: her first two free).
    let docks = 0;
    for (const e of edits) if (e.type === 'placeBlock' && e.kind === 'dock' && keyY(e.cell) === 0) docks++;
    const had = docksHad();
    return bridgeGold(after) - bridgeGold(ctx.bridgeSquares) + docksGold(had + docks) - docksGold(had);
  }
  function dockBag(): { charged?: unknown; docks?: unknown } {
    return (s.content[DOCK_BAG] && typeof s.content[DOCK_BAG] === 'object' ? s.content[DOCK_BAG] : (s.content[DOCK_BAG] = {})) as { charged?: unknown; docks?: unknown };
  }
  /** (Slice 04d) Her Docks on the water when last looked (0 before any look). */
  function docksHad(): number {
    const n = (s.content[DOCK_BAG] as { docks?: unknown } | undefined)?.docks;
    return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0;
  }
  /** (Slice 04) Her Docks seen now: their gold is taken (or given back) as a bridge's is, kept in the content bag `dock-gold`. */
  function dockCharge(n: number): void {
    const bag = dockBag();
    bag.docks = n;
    const was = typeof bag.charged === 'number' && Number.isFinite(bag.charged) ? bag.charged : -1;
    const owed = docksGold(n);
    // (A save from before docks cost gold owes nothing for the ones it had.)
    if (was < 0) return void (bag.charged = owed);
    if (owed !== was) {
      s.gold = Math.max(0, s.gold - (owed - was));
      bag.charged = owed;
    }
  }
  /** Where a ship was built: a shipyard's cell, or a Boatyard's (Sea 43). */
  const yardAt = (k: string): CellKey | null => (ctx.yardList.find((y) => y.key === k) ?? ctx.boatyards.find((y) => y.key === k))?.at ?? null;
  function shipProgress(sh: LightsState['ships'][number]): number {
    if (sh.state !== 'building') return 1;
    return Math.max(0, Math.min(1, (s.now - sh.startedAt) / (ctx.realm.shipMinutes(sh.kind, yardAt(sh.yard)) * 60_000)));
  }
  /** (Fighting 30) The clock at the last look at the slips. */
  let slipsAt = s.now;
  /** (Fighting 30) Its yard lies broken: nothing is built there till it is mended. */
  const yardBroken = (key: string): boolean => {
    const y = ctx.yardList.find((q) => q.key === key);
    return !!y && y.slip === 0 && ruinUninhabitable(ctx.world?.blocks.get(y.at)?.ruin);
  };
  /** Ships on the slip build on clock time, also while away: launched when done. */
  function shipTick(): boolean {
    let changed = false;
    const gone = Math.max(0, s.now - slipsAt);
    slipsAt = s.now;
    for (const sh of s.ships) {
      if (sh.state === 'building' && yardBroken(sh.yard)) sh.startedAt = Math.min(s.now, sh.startedAt + gone);
      if (sh.state !== 'building' || shipProgress(sh) < 1) continue;
      sh.state = 'idle';
      s.launchedEver = true;
      emit('launched', { ship: sh.id, kind: sh.kind, yard: sh.yard, at: yardAt(sh.yard) ?? 0 });
      changed = true;
    }
    if (changed) ctx.checkChapter();
    return changed;
  }
  Object.assign(ctx, { afterFind, colOf, bridgeGold, bridgeExtra, dockCharge, shipProgress, shipTick });
}

export function seaApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  /** A quarter of her kind's price (the first boat's: 40 gold). */
  /**
   * (Sea 15) A pier of hers stands at home with water at its end for her to lie afloat (./steps.ts `homePier`).
   * Judged only when the rules know where the sea is (`setWater`); a rules-only Empire has nothing to judge: true.
   */
  const pierStands = (): boolean => !ctx.isWater || berthNow() !== null;
  /**
   * (Platform 33) Her home pier and where she lies at it, kept while what it is read from is the same (the look's
   * producers and towns, the water, the great works in it, the blocks): asked for several times a frame.
   */
  let berth: { found: unknown; towns: unknown; water: unknown; laid: number; blocks: unknown; is: HomeBerth | null } | null = null;
  const berthNow = (): HomeBerth | null => {
    if (!ctx.isWater) return null;
    const blocks = ctx.world?.blocks, laid = ctx.realm.laid;
    if (!berth || berth.found !== ctx.found || berth.towns !== ctx.producerTown || berth.water !== ctx.isWater || berth.laid !== laid || berth.blocks !== blocks)
      berth = { found: ctx.found, towns: ctx.producerTown, water: ctx.isWater, laid, blocks, is: homeBerth(ctx.found, ctx.producerTown, ctx.isWater, (c) => !!blocks?.has(c)) };
    return berth.is;
  };
  return {
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR, pier: pierStands() };
    },
    pierBerth() {
      const b = berthNow();
      return b ? { x: b.lie.x, z: b.lie.z, heading: b.heading } : null;
    },
    boatSteps() {
      return boatSteps({
        chapter: s.chapter,
        gold: s.gold,
        repaired: s.boatRepaired,
        pier: pierStands(),
        sailed: s.sea.sailed,
        mendGold: BOAT_REPAIR,
      });
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      // (Slice 04) Mended where she lies on the sand, no pier first (one price, one tap: pay, mended). Her pier is built after, and she comes round to it by herself.
      // (Slice 04b) Asked from chapter 2: her first mission, before the stall that earns it.
      if (s.boatRepaired || s.chapter < 2 || s.gold < BOAT_REPAIR) return false;
      s.gold -= BOAT_REPAIR;
      s.boatRepaired = true;
      ctx.afterFind();
      return true;
    },
    castOff(craft = 'first', going = false) {
      if (craft !== 'first') return null; // a shipyard's ship is launched with all three
      if (!s.boatRepaired) return 'unmended';
      // (Sea 15) Going: she casts off now, and her steps are done for good.
      if (going && !s.sea.sailed) {
        s.sea.sailed = true;
        emit('changed', null);
      }
      return null;
    },
    farSight() {
      return FAR_SIGHT * (powerOf(s, 'scout') ?? 1);
    },
    salvageWhy(id) {
      const f = ctx.findsById.get(id);
      if (!f || !(f.kind in SALVAGE)) return 'not-salvage';
      if (!s.seen.includes(id)) return 'unseen';
      if (s.salvaged.includes(id)) return 'done';
      return null;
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
    sunk() {
      return s.sea.sunk.map((h) => ({ ...h, hold: { ...h.hold }, ship: h.ship && { ...h.ship } }));
    },
    sink(c) {
      const id = s.sea.nextSunk++;
      const sh = c.ship === null ? null : s.ships.find((x) => x.id === c.ship) ?? null;
      if (sh) {
        // She goes down with her place in the fleet.
        s.ships = s.ships.filter((x) => x !== sh);
        if (s.flagship === sh.id) s.flagship = null;
      }
      s.sea.sunk.push({ id, kind: c.kind, ship: sh ? { id: sh.id, yard: sh.yard } : null, x: c.x, z: c.z, hold: {} });
      emit('changed', null);
      return id;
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
      // The lights say whether it may be lit now (held, or the Great one asleep). Lighting is free.
      if (!f || f.kind !== 'beacon' || !s.boatRepaired || !s.seen.includes(id) || ctx.relightBlock(id)) return null;
      return ctx.lightUp(id);
    },
    mend(id) {
      const f = ctx.findsById.get(id);
      if (!f || f.kind !== 'ruin' || s.mended.some((r) => r.id === id)) return false;
      if (ctx.lastMask && !ctx.lastMask.clear(f.x, f.z)) return false;
      s.mended.push({ id, x: f.x, z: f.z });
      emit('changed', null);
      return true;
    },
    setWater(fn, ground) {
      // (Home 18) A great work standing in the harbour is no water: nothing sails, moors or is laid through it.
      ctx.isWater = (x, z) => fn(x, z) && !ctx.realm.stands(x, z);
      ctx.ground = ground ?? null;
    },
    bridgePrice: (edits) => ctx.bridgeExtra(edits),
    dockPrice: () => {
      const n = (s.content[DOCK_BAG] as { docks?: unknown } | undefined)?.docks;
      const had = typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0;
      return docksGold(had + 1) - docksGold(had);
    },
    ships() {
      return s.ships.map((sh) => ({
        id: sh.id,
        kind: sh.kind,
        state: sh.state,
        progress: ctx.shipProgress(sh),
        route: sh.route,
        yard: sh.yard,
        guns: SHIP_WAR.guns[sh.kind],
        inFleet: !!sh.inFleet,
      }));
    },
    yards() {
      // (Sea 40) The ironclad is the Iron City's: offered once that is hers (and in a yard that has its iron works).
      const iron = ctx.lighthouseLit('wonder-iron-city'), blocks = ctx.blocksLeft();
      return ctx.yardList.map((y) => {
        const on = s.ships.find((sh) => sh.yard === y.key && sh.state === 'building');
        return {
          key: y.key,
          at: y.at,
          slip: y.slip,
          tier: y.slip,
          top: iron || y.slip > TOP_TIER ? WORKS_TIER : TOP_TIER,
          grow: y.grow ?? null,
          ...(y.pieces ? { pieces: y.pieces } : {}),
          building: on ? on.id : null,
          offers: [...YARD_KINDS, ...GIFT_KINDS].filter((kind) => !isGift(kind) || giftOffered(s.content, s.ships, kind)).filter((kind) => SHIPS[kind].slip <= TOP_TIER || iron || y.slip >= SHIPS[kind].slip).map((kind) => ({
            kind,
            price: ctx.realm.shipPrice(kind, y.at),
            ...(shipBlocks(kind) ? { blocks: shipBlocks(kind) } : {}),
            minutes: ctx.realm.shipMinutes(kind, y.at),
            can: !on && y.slip >= SHIPS[kind].slip && s.gold >= ctx.realm.shipPrice(kind, y.at) && (shipBlocks(kind) === 0 || blocks >= shipBlocks(kind)),
          })),
        };
      });
    },
    boatyards() {
      return ctx.boatyards.map((y) => {
        const on = s.ships.find((sh) => sh.yard === y.key && sh.state === 'building');
        return {
          key: y.key,
          at: y.at,
          house: y.house,
          rot: y.rot,
          slip: y.level,
          tier: y.level,
          top: TOP_LEVEL,
          more: y.more,
          onto: y.onto,
          pieces: y.pieces,
          building: on ? on.id : null,
          offers: BOAT_KINDS.map((kind) => ({
            kind,
            price: ctx.realm.shipPrice(kind, y.at),
            minutes: ctx.realm.shipMinutes(kind, y.at),
            can: !on && y.level >= SHIPS[kind].slip && s.gold >= ctx.realm.shipPrice(kind, y.at),
          })),
        };
      });
    },
    boatyardOffered: () => s.boatRepaired || ctx.boatyards.length > 0,
    buildShip(yard, kind) {
      // (Sea 43) The light boats are the Boatyard's and nobody else's; the ships, the shipyard's.
      const y = isBoat(kind) ? ctx.boatyards.map((b) => ({ key: b.key, at: b.at, slip: b.level })).find((x) => x.key === yard) : ctx.yardList.find((x) => x.key === yard);
      const spec = SHIPS[kind];
      if (isGift(kind) && !giftOffered(s.content, s.ships, kind)) return false; // (Fighting 31) one of each, once her wonder gave her
      if (!y || !spec || y.slip < spec.slip || s.gold < ctx.realm.shipPrice(kind, y.at) || (shipBlocks(kind) > 0 && ctx.blocksLeft() < shipBlocks(kind)) || s.ships.some((sh) => sh.yard === yard && sh.state === 'building')) return false;
      s.gold -= ctx.realm.shipPrice(kind, y.at);
      s.lost.blocks += shipBlocks(kind); // spent outside the world, as her upgrades' are
      s.ships.push({ id: s.nextShip++, kind, state: 'building', startedAt: s.now, yard, route: null });
      emit('changed', null);
      return true;
    },
    sendTrader(ship, town) {
      // (Home 18) A route from her landing, by the realm's rule (../home/realm.ts).
      return ctx.realm.send(ship, HOME, town);
    },
    upgrades(ship) {
      return levelsOf(s.sea.up, shipKey(ship));
    },
    upgrade(ship, what) {
      if (!UPGRADES.includes(what)) return 'top';
      const afloat = ship === 'first' ? s.boatRepaired : s.ships.some((x) => x.id === ship && x.state !== 'building');
      if (!afloat) return 'ship';
      const key = shipKey(ship);
      const l = levelsOf(s.sea.up, key);
      // (Sea 24) Levels 2 and 3 need a bigger yard: her best yard's tier.
      const why = upgradeWhy(l[what], s.gold, ctx.blocksLeft(), Math.max(0, ...ctx.yardList.map((y) => y.slip), ...ctx.boatyards.map((y) => y.level)));
      if (why) return why;
      const p = upgradePrice(l[what])!;
      s.gold -= p.gold;
      s.lost.blocks += p.blocks; // spent outside the world, as a mend paid in blocks
      s.sea.up[key] = { ...l, [what]: l[what] + 1 };
      emit('changed', null);
      return null;
    },
    recall(ship) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state !== 'route') return false;
      sh.state = 'idle';
      sh.route = null;
      ctx.realm.tick(); // (her escort is idle too)
      ctx.restaff();
      emit('changed', null);
      return true;
    },
  };
}
