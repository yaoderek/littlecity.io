// The empire's rules (design 7): createEmpire() returns the `Empire` of src/empire/lights-api.ts that the
// town, the interface and the shell use. Owner: Rules.
//
// Pure: it never reads the clock, the DOM or storage. Time comes in through tick(now, play), the town
// through see(); what it holds is plain data, given out by snapshot() and taken back by createEmpire().

import { key, keyX, keyZ, type CellKey, type EdgeKey } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Edit } from '@/core/world';
import { type Empire, type EmpireEvents, type Find, type NationId, type Power, type TownState, type Producer } from '../lights-api';
import { raidSize, stolenFrom } from './raids';
import { assaultSize, fortNow } from './war';
import type { Ctx } from './shared/context';
import { NATION_IDS, readState, type LightsState } from './shared/state';

export { newState, readState, type LightsState } from './shared/state';
export { coinOf } from './shared/ledger';
import { clockApi, installClock } from './shared/clock';
import { installLedger, ledgerApi } from './shared/ledger';
import { beaconLight, installLight, lightApi } from './shared/light';
import { installLook } from './shared/look';
import { installProgress, progressApi } from './shared/progress';
import { homeApi, installHome } from './home/rules';
export { happinessFactor } from './home/rules';
import { drawDeals, giftStanding, stanceOf } from './towns';
import { ASSAULT, BRIDGE, FORT_REBUILD, FORTS, JOIN, SHIP_WAR, SQUAD, SHIP_KINDS, SHIPS, MEND, POWER, RAID, STANDING, TRADE, BEACON, BOAT_REPAIR, SALVAGE, BLOCK_PRICE, GATHER_TIMEOUT, START_HAPPINESS, TOWN_DAY } from './tuning';










type Listener = (p: unknown) => void;

export function createEmpire(seed: number, saved: unknown | null, now: number): Empire {
  const s = readState(saved, seed, now);
  const listeners = new Map<keyof EmpireEvents, Set<Listener>>();
  const emit = <E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void => {
    const set = listeners.get(e);
    if (set) for (const fn of [...set]) fn(p);
  };

  // What the last see() found, and the rules every area installs (shared/context.ts).
  const ctx = {
    s,
    emit,
    world: null,
    spent: null,
    found: [],
    homes: 0,
    homesAll: 0,
    homeList: [],
    isWater: null,
    bridgeSquares: new Set<number>(),
    barracksList: [],
    owner: null,
    ownerWorld: null,
    ownerMask: null,
    ownerKey: '',
    yardList: [],
    homeTownsAt: [],
    houseTown: new Map<number, number>(),
    producerTown: new Map<string, number>(),
    countsIn: [],
    townHappy: [],
    townPeople: [],
    waiting: new Map<string, number>(),
    bigNow: [],
    bigOn: {},
    plazaSize: new Map<number, number>(),
    chapelAt: null,
    trees: [],
    walks: { nav: null, at: new Map(), door: new Map() },
    lastMask: null,
    findsById: new Map<string, Find>(),
    townList: [],
    pencilled: null,
    firstHome: null,
    flags: 0,
    natural: new Set<EdgeKey>(s.naturalEdges),
    list: [],
    byKey: new Map<string, Producer>(),
    allLinks: [],
    linksOf: null,
    links: [],
    rate: 0,
    happiness: START_HAPPINESS,
    wants: { food: null, green: null, fun: null, pride: null, safety: null },
    counts: { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 },
    lastPlay: null,
    lastNow: null,
    awaySeconds: saved && s.now < now ? (now - s.now) / 1000 : 0,
    halls: 0,
    warehouses: 0,
    seen: false,
  } as unknown as Ctx;
  installLedger(ctx);
  installProgress(ctx);
  installLight(ctx);
  installLook(ctx);
  installClock(ctx);
  installHome(ctx);


  // ── ripe bonuses ──







  function beaconPrice(): number {
    return Math.round(BEACON.price * BEACON.growth ** s.relit.length);
  }
  function afterFind(): void {
    ctx.checkChapter();
    emit('changed', null);
  }

  // ── Stage 3: towns, the trader, raids ──
  function townOf(id: string) {
    let t = s.towns[id];
    if (!t) s.towns[id] = t = { met: false, standing: STANDING.start, giftDay: 0, given: 0 };
    return t;
  }
  function addStanding(id: string, n: number): void {
    const t = townOf(id);
    const was = stanceOf(t.standing);
    t.standing = Math.max(0, Math.min(100, t.standing + n));
    if (stanceOf(t.standing) === 'friendly') t.friendlySince ??= s.played;
    if (stanceOf(t.standing) !== was) ctx.restaff();
  }
  /** Where trade lands on the player's shore: a pier's head, else the first producer's spot, else the first home's. */
  function landingAt(): CellKey | null {
    const pier = ctx.found.find((p) => p.kind === 'pier');
    return pier?.at ?? ctx.found[0]?.at ?? ctx.firstHome;
  }
  function traderTick(): boolean {
    const t = ctx.townList[0];
    if (!t || s.chapter < 4) return false;
    const tr = s.trader;
    if (tr.here) {
      if (s.played < tr.here.leavesAt) return false;
      const town = tr.here.town;
      tr.here = null;
      tr.fish = null;
      emit('traderLeft', { town });
      return true;
    }
    if (tr.nextAt === null) tr.nextAt = s.played + TRADE.firstCall;
    if (s.played < tr.nextAt) return false;
    // Her blocks are priced off the first block's price, not the player's climb: always the cheapest blocks.
    const deals = drawDeals(t.seed, tr.calls, t.wants, ctx.list, (n) => BLOCK_PRICE.first * n);
    tr.calls++;
    tr.here = { town: t.id, deals, leavesAt: s.played + TRADE.waits };
    tr.nextAt = s.played + TRADE.every;
    emit('trader', { town: t.id, deals });
    return true;
  }
  function dealDone(town: string, index: number): void {
    addStanding(town, STANDING.deal);
    const first = !s.traded;
    s.traded = true;
    if (first && s.raid.nextAt === null && s.raid.count === 0) s.raid.nextAt = s.played + RAID.afterFirstDeal;
    emit('traded', { town, index, standing: townOf(town).standing });
    ctx.checkChapter();
    emit('changed', null);
  }
  /** Where the raiders come from: beyond the edge of the player's light, on a bearing from the seed. */
  function raidFrom(id: number): { x: number; z: number } {
    const m = ctx.lastMask;
    if (!m) return { x: 0, z: 0 };
    let sx = 0, sz = 0, n = 0;
    for (let z = 0; z < m.size; z++) for (let x = 0; x < m.size; x++) if (m.clear(x, z)) {
          sx += x;
          sz += z;
          n++;
        }
    if (n === 0) return { x: 0, z: 0 };
    const cx = sx / n, cz = sz / n;
    const reach = Math.sqrt(n / Math.PI) + 25;
    const a = rand(s.seed, 'raid-from', id) * Math.PI * 2;
    const clamp = (v: number) => Math.max(0, Math.min(m.size - 1, Math.round(v)));
    return { x: clamp(cx + Math.cos(a) * reach), z: clamp(cz + Math.sin(a) * reach) };
  }
  function raidTick(): boolean {
    const r = s.raid;
    if (r.under) {
      // Never reported (the page closed mid-raid and Defence did not take it up): closed, nothing lost.
      if (s.played - r.under.startedAt >= RAID.staleAfter) closeRaid({ repelled: true, burnt: 0, stolen: false });
      return false;
    }
    if (r.nextAt === null || s.played < r.nextAt) return false;
    // Only while playing: an idle game is never attacked (design 11.2; Review Focus 1).
    if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) return false;
    const first = r.count === 0;
    const id = r.nextId++;
    const size = raidSize(ctx.awake(), first);
    const warned = ctx.townList.some((t) => stanceOf(townOf(t.id).standing) === 'friendly');
    r.under = { id, startedAt: s.played, first };
    r.count++;
    r.nextAt = null;
    if (!s.raided) {
      s.raided = true;
      ctx.restaff();
    }
    emit('raid', { id, ...size, from: raidFrom(id), warned, landsIn: warned ? RAID.warnedLead : RAID.unwarnedLead });
    return true;
  }
  function closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const r = s.raid;
    const under = r.under!;
    const stolen = rep.stolen ? stolenFrom(s.gold, under.first) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    const seenOff = burnt === 0;
    if (seenOff) r.answered = true;
    else r.owed = true;
    r.under = null;
    r.nextAt = s.played + RAID.every;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    ctx.checkChapter();
    emit('changed', null);
    return { stolen, burnt, seenOff };
  }
  function mendPrice(squares: number) {
    const blocks = Math.ceil(Math.max(0, squares) / MEND.squaresPerBlock);
    return { blocks, gold: Math.round(MEND.goldShare * ctx.blockPrice(blocks)) };
  }
  function powerPrice(p: Power): number {
    return Math.round(POWER[p] * POWER.growth ** (s.powersBought[p] ?? 0));
  }

  // ── Round A: hands that teach (filled in with item 9) ──

  // ── Big days (Round A, proposal 4), on the play clock: each town day is one loop of the sky ──

  // ── Stage 5a: bridges, an ally, squads, the fleet, the nations ──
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
  /** A town may be asked to join: standing 80, friendly (its route running) for ten minutes of play. */
  function canJoin(id: string): boolean {
    const t = townOf(id);
    return !t.joined && t.standing >= JOIN.standing && t.friendlySince !== undefined && s.played - t.friendlySince >= JOIN.routeFor;
  }
  function nation(id: NationId) {
    let n = s.nations[id];
    if (!n) s.nations[id] = n = { noticed: false, nextAt: null, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: false };
    return n;
  }
  function fortOf(id: NationId) {
    const n = nation(id);
    return fortNow(id, n.lost, n.weakUntil > s.played);
  }
  /** Squads trained on clock time; nations' assaults only while the game is played; their fleets rebuilt. */
  function warTick(): boolean {
    let changed = false;
    for (const q of s.squads)
      if (q.state === 'training' && s.now - q.startedAt >= SQUAD.minutes * 60_000) {
        q.state = 'ready';
        emit('trained', { squad: q.id, barracks: q.barracks });
        changed = true;
      }
    if (changed) ctx.checkChapter();
    for (const id of NATION_IDS) {
      const n = s.nations[id];
      if (!n || !n.noticed || n.beaten) continue;
      if (n.lost > 0 && s.played - n.rebuiltAt >= FORT_REBUILD) {
        n.lost--;
        n.rebuiltAt = s.played;
      }
      if (n.under) {
        if (s.played - n.under.startedAt >= ASSAULT.staleAfter) closeAssault(id, { repelled: true, burnt: 0, stolen: false });
        continue;
      }
      if (n.nextAt === null || s.played < n.nextAt) continue;
      // Only while playing: an idle game is never attacked (Review Focus 1).
      if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) continue;
      const cannons = ctx.world ? [...ctx.world.blocks.values()].filter((b) => b.kind === 'cannon' && !b.ruin && b.seq >= (s.baseSeq ?? 0)).length : 0;
      const home = s.squads.filter((q) => q.state === 'ready').length;
      const size = assaultSize(id, cannons, home);
      const aid = s.raid.nextId++;
      n.under = { id: aid, startedAt: s.played };
      n.count++;
      n.nextAt = null;
      if (!s.raided) {
        s.raided = true;
        ctx.restaff();
      }
      const fort = s.forts.find((f) => f.id === id);
      emit('assault', { id: aid, nation: id, ...size, from: fort ? { x: fort.x, z: fort.z } : raidFrom(aid), landsIn: ASSAULT.lead });
      changed = true;
    }
    return changed;
  }
  function closeAssault(id: NationId, rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const n = nation(id);
    const under = n.under!;
    const stolen = rep.stolen ? stolenFrom(s.gold, false) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    if (burnt > 0) s.raid.owed = true;
    n.under = null;
    n.nextAt = s.played + ASSAULT.every;
    // A beaten assault weakens their fort for thirty minutes.
    if (rep.repelled) n.weakUntil = s.played + ASSAULT.weakenFor;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    emit('changed', null);
    return { stolen, burnt, seenOff: burnt === 0 };
  }
  /** The expedition comes home: its squads land again as ready, its ships back to idle. */
  function endExpedition(): void {
    const ex = s.expedition;
    if (!ex) return;
    for (const q of s.squads) if (ex.squads.includes(q.id) && q.state !== 'training') q.state = q.ship !== null ? 'aboard' : 'ready';
    s.expedition = null;
  }
  /** Ships and the squads aboard them are lost; nothing else (never stuck: gold, blocks and the town stand). */
  function loseShips(ids: readonly number[]): void {
    const lost = new Set(ids);
    s.ships = s.ships.filter((sh) => !lost.has(sh.id));
    s.squads = s.squads.filter((q) => !(q.ship !== null && lost.has(q.ship)));
    if (s.flagship !== null && lost.has(s.flagship)) s.flagship = null;
    if (s.expedition) {
      s.expedition.ships = s.expedition.ships.filter((x) => !lost.has(x));
      s.expedition.squads = s.expedition.squads.filter((x) => s.squads.some((q) => q.id === x));
    }
    ctx.restaff();
  }

  // ── Stage 4: ships, sawpits and quarries ──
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




  Object.assign(ctx, { beaconPrice, afterFind, townOf, addStanding, landingAt, traderTick, dealDone, raidFrom, raidTick, closeRaid, mendPrice, powerPrice, colOf, bridgeGold, bridgeExtra, canJoin, nation, fortOf, warTick, closeAssault, endExpedition, loseShips, shipProgress, shipTick });

  const own: Partial<Empire> = {
    on(e, fn) {
      let set = listeners.get(e);
      if (!set) listeners.set(e, (set = new Set()));
      set.add(fn as Listener);
      return () => void set.delete(fn as Listener);
    },
    get boat() {
      return { repaired: s.boatRepaired, cost: BOAT_REPAIR };
    },
    get beaconPrice() {
      return beaconPrice();
    },
    finds() {
      return { seen: s.seen, salvaged: s.salvaged, relit: s.relit.map((r) => r.id), mended: s.mended.map((r) => r.id) };
    },
    repairBoat() {
      if (s.boatRepaired || s.chapter < 3 || ctx.blocksLeft() < BOAT_REPAIR) return false;
      s.boatRepaired = true;
      s.lost.blocks += BOAT_REPAIR; // spent outside the world
      afterFind();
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
      const price = beaconPrice();
      if (s.gold < price) return null;
      s.gold -= price;
      s.relit.push({ id, x: f.x, z: f.z });
      const light = beaconLight(id, f.x, f.z);
      emit('relit', { id, light });
      afterFind();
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
    // ── Round A (stubs: the rules behind them follow) ──
    // ── Stage 5a ──
    setWater(fn) {
      ctx.isWater = fn;
    },
    bridgePrice: (edits) => bridgeExtra(edits),
    askToJoin(id) {
      const t = ctx.townList.find((x) => x.id === id);
      if (!t || !canJoin(id)) return false;
      townOf(id).joined = true;
      emit('joined', { town: id });
      ctx.owner = null; // its buildings are the player's at the next look
      emit('changed', null);
      return true;
    },
    barracks() {
      return ctx.barracksList.map((b) => {
        const on = s.squads.find((q) => q.barracks === b.key && q.state === 'training');
        const t = ctx.homeTownsAt.findIndex((h) => h.id === b.town);
        return {
          key: b.key,
          at: b.at,
          town: b.town,
          price: SQUAD.price,
          people: SQUAD.people,
          training: on ? { squad: on.id, progress: Math.min(1, (s.now - on.startedAt) / (SQUAD.minutes * 60_000)) } : null,
          can: !on && s.gold >= SQUAD.price && (ctx.townPeople[Math.max(0, t)] ?? 0) >= SQUAD.people,
        };
      });
    },
    train(key_) {
      const b = ctx.barracksList.find((x) => x.key === key_);
      if (!b || s.squads.some((q) => q.barracks === key_ && q.state === 'training') || s.gold < SQUAD.price) return false;
      const t = Math.max(0, ctx.homeTownsAt.findIndex((h) => h.id === b.town));
      if ((ctx.townPeople[t] ?? 0) < SQUAD.people || s.people < SQUAD.people) return false;
      s.gold -= SQUAD.price;
      s.people -= SQUAD.people; // they leave their homes for the barracks: the homes take settlers again
      s.squads.push({ id: s.nextSquad++, barracks: key_, town: b.town, state: 'training', ship: null, startedAt: s.now });
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    squads() {
      return s.squads.map((q) => ({ id: q.id, barracks: q.barracks, town: q.town, state: q.state, ship: q.ship }));
    },
    fleet: () => s.ships.filter((sh) => sh.inFleet).map((sh) => sh.id),
    setFleet(ship, on) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building' || s.expedition) return false;
      if (on && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
        ctx.restaff();
      }
      sh.inFleet = on;
      emit('changed', null);
      return true;
    },
    get flagship() {
      return s.flagship;
    },
    setFlagship(ship) {
      if (s.expedition) return false;
      if (ship === null) s.flagship = null;
      else {
        const sh = s.ships.find((x) => x.id === ship);
        if (!sh || sh.state === 'building') return false;
        s.flagship = ship;
        sh.inFleet = true;
        if (sh.state === 'route') {
          sh.state = 'idle';
          sh.route = null;
          ctx.restaff();
        }
      }
      emit('changed', null);
      return true;
    },
    board(squad, ship) {
      const q = s.squads.find((x) => x.id === squad);
      if (!q || q.state === 'training' || q.state === 'ashore' || s.expedition) return false;
      if (ship === null) {
        q.ship = null;
        q.state = 'ready';
        return true;
      }
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building') return false;
      if (s.squads.filter((x) => x.ship === ship).length >= SHIP_WAR.carries[sh.kind]) return false;
      q.ship = ship;
      q.state = 'aboard';
      emit('changed', null);
      return true;
    },
    setNations(list) {
      s.forts = list.map((f) => ({ id: f.id, x: f.x, z: f.z }));
    },
    nations() {
      return NATION_IDS.filter((id) => s.nations[id] || s.forts.some((f) => f.id === id)).map((id) => {
        const n = nation(id);
        const f = fortOf(id);
        return { id, noticed: n.noticed, strength: n.beaten ? 0 : f.ships, garrison: n.beaten ? 0 : f.garrison, weakenedFor: Math.max(0, n.weakUntil - s.played), beaten: n.beaten };
      });
    },
    notice(id) {
      const n = nation(id);
      if (n.noticed || n.beaten) return false;
      n.noticed = true;
      n.nextAt = s.played + ASSAULT.first;
      emit('changed', null);
      return true;
    },
    get assaultDue() {
      let best: number | null = null;
      for (const id of NATION_IDS) {
        const n = s.nations[id];
        if (!n || !n.noticed || n.beaten || n.under || n.nextAt === null) continue;
        const d = Math.max(0, n.nextAt - s.played);
        if (best === null || d < best) best = d;
      }
      return best;
    },
    assaultOver(id, r) {
      for (const nid of NATION_IDS) if (s.nations[nid]?.under?.id === id) return closeAssault(nid, r);
      return null;
    },
    expedition() {
      const ex = s.expedition;
      return ex ? { nation: ex.nation, ships: [...ex.ships], squads: [...ex.squads], phase: ex.phase } : null;
    },
    sendFleet(id) {
      const n = nation(id);
      if (!n.noticed || n.beaten || s.expedition || s.flagship === null) return false;
      const ships = s.ships.filter((sh) => sh.inFleet && sh.state !== 'building').map((sh) => sh.id);
      if (!ships.includes(s.flagship)) ships.push(s.flagship);
      const flag = s.ships.find((sh) => sh.id === s.flagship);
      if (!flag || SHIP_WAR.guns[flag.kind] === 0) return false; // the flagship must be able to fight
      const squads = s.squads.filter((q) => q.ship !== null && ships.includes(q.ship) && q.state === 'aboard').map((q) => q.id);
      for (const sh of s.ships) if (ships.includes(sh.id) && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
      }
      s.expedition = { nation: id, ships, squads, phase: 'sailing' };
      ctx.restaff();
      emit('fleetSailed', { nation: id, ships, squads });
      emit('changed', null);
      return true;
    },
    battleBegun(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'sailing') return 0;
      ex.phase = 'battle';
      const ships = fortOf(id).ships;
      emit('battle', { nation: id, ships });
      return ships;
    },
    battleOver(id, r) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'battle') return false;
      const n = nation(id);
      n.lost = Math.min(FORTS[id].ships, n.lost + Math.max(0, r.theirsLost));
      n.rebuiltAt = s.played;
      loseShips(r.oursLost.filter((x) => ex.ships.includes(x)));
      if (!r.won || ex.squads.length === 0) endExpedition();
      else ex.phase = 'landing';
      emit('changed', null);
      return true;
    },
    landing(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'landing') return false;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = 'ashore';
      emit('landed', { nation: id, squads: ex.squads, garrison: fortOf(id).garrison });
      return true;
    },
    fortTaken(id) {
      const ex = s.expedition;
      const fort = s.forts.find((f) => f.id === id);
      if (!ex || ex.nation !== id || ex.phase !== 'landing' || !fort) return null;
      const n = nation(id);
      n.beaten = true;
      n.under = null;
      n.nextAt = null;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = q.ship !== null ? 'aboard' : 'ready';
      s.expedition = null;
      const light = ctx.fortLight(fort);
      emit('beaten', { nation: id, light });
      ctx.owner = null;
      ctx.checkChapter();
      emit('changed', null);
      return light;
    },
    fortLost(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id) return false;
      const ashore = s.squads.filter((q) => ex.squads.includes(q.id) && q.state === 'ashore').map((q) => q.id);
      s.squads = s.squads.filter((q) => !ashore.includes(q.id));
      emit('fortLost', { nation: id, squads: ashore });
      s.expedition = null;
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    // ── Stage 4 ──
    ships() {
      return s.ships.map((sh) => ({
        id: sh.id,
        kind: sh.kind,
        state: sh.state,
        progress: shipProgress(sh),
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
      if (!ctx.townList.some((t) => t.id === town) || stanceOf(townOf(town).standing) !== 'friendly') return false;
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
    // ── Stage 3 ──
    setTowns(list_) {
      ctx.townList = [...list_];
      for (const t of ctx.townList) townOf(t.id);
      ctx.restaff();
    },
    towns(): TownState[] {
      return ctx.townList.map((t, i) => {
        const st = townOf(t.id);
        const extra = { canJoin: canJoin(t.id), joined: !!st.joined };
        const tr = s.trader;
        const due = i === 0 && s.chapter >= 4 && !tr.here ? Math.max(0, (tr.nextAt ?? s.played + TRADE.firstCall) - s.played) : null;
        return { id: t.id, met: st.met, standing: st.standing, stance: stanceOf(st.standing), route: stanceOf(st.standing) === 'friendly', visitDue: due, ...extra };
      });
    },
    meet(id) {
      if (!ctx.townList.some((t) => t.id === id)) return false;
      const t = townOf(id);
      if (t.met) return false;
      t.met = true;
      emit('met', { town: id });
      addStanding(id, STANDING.met);
      emit('changed', null);
      return true;
    },
    traderHere() {
      const h = s.trader.here;
      return h ? { town: h.town, deals: h.deals, leaves: Math.max(0, h.leavesAt - s.played) } : null;
    },
    deal(town, index) {
      const h = s.trader.here;
      if (!h || h.town !== town) return { ok: false, why: 'gone' };
      const d = h.deals[index];
      if (!d) return { ok: false, why: 'nothing' };
      if (d.done || (s.trader.fish && s.trader.fish.index === index)) return { ok: false, why: 'done' };
      if (d.kind === 'sell-blocks') {
        if (s.gold < d.price) return { ok: false, why: 'gold' };
        s.gold -= d.price;
        d.done = true;
        ctx.addBlocks(d.blocks, null, 'bought');
        dealDone(town, index);
        return { ok: true, gathering: null, fish: false };
      }
      if (d.producer === null) {
        s.trader.fish = { town, index };
        emit('changed', null);
        return { ok: true, gathering: null, fish: true };
      }
      const p = ctx.byKey.get(d.producer);
      if (!p || !p.staffed) return { ok: false, why: 'nothing' };
      d.done = true;
      const shore = landingAt() ?? p.at;
      const stops: CellKey[] = [p.at, shore];
      const id = s.nextGathering++;
      s.carrying.push({ id, gold: d.gold, at: shore, last: stops.length - 1, due: s.played + GATHER_TIMEOUT, deal: { town, index } });
      emit('changed', null);
      return { ok: true, gathering: { id, key: p.key, kind: p.kind, gold: d.gold, stops }, fish: false };
    },
    gift(id, gold) {
      if (!ctx.townList.some((t) => t.id === id) || !(gold > 0)) return 0;
      const t = townOf(id);
      const day = Math.floor(s.played / TOWN_DAY);
      if (t.giftDay !== day) {
        t.giftDay = day;
        t.given = 0;
      }
      const n = giftStanding(Math.min(gold, s.gold), t.given);
      if (n <= 0) return 0;
      s.gold -= n * STANDING.giftGold;
      t.given += n;
      addStanding(id, n);
      emit('changed', null);
      return n;
    },
    get raidDue() {
      const r = s.raid;
      return r.under || r.nextAt === null ? null : Math.max(0, r.nextAt - s.played);
    },
    get raiding() {
      return s.raid.under?.id ?? null;
    },
    raidOver(id, rep) {
      if (!s.raid.under || s.raid.under.id !== id) return null;
      return closeRaid(rep);
    },
    mendPrice,
    payMend(squares, paidWith) {
      const pr = mendPrice(squares);
      if (paidWith === 'blocks') {
        if (ctx.blocksLeft() < pr.blocks) return false;
        s.lost.blocks += pr.blocks; // spent outside the world
      } else {
        if (s.gold < pr.gold) return false;
        s.gold -= pr.gold;
      }
      emit('changed', null);
      return true;
    },
    powers() {
      return (['lightning', 'bomb', 'big-one'] as const).map((power) => ({ power, price: powerPrice(power), held: s.powers[power] ?? 0 }));
    },
    buyPower(p) {
      const price = powerPrice(p);
      if (s.gold < price) return false;
      s.gold -= price;
      s.powers[p] = (s.powers[p] ?? 0) + 1;
      s.powersBought[p] = (s.powersBought[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
    usePower(p) {
      if ((s.powers[p] ?? 0) <= 0) return false;
      s.powers[p]! -= 1;
      emit('changed', null);
      return true;
    },
    setRaided() {
      if (s.raided) return;
      s.raided = true;
      ctx.restaff();
      emit('changed', null);
    },
    see: ctx.see,
    snapshot: () => structuredClone(s),
  };
  return assemble([ledgerApi(ctx), progressApi(ctx), lightApi(ctx), clockApi(ctx), homeApi(ctx), own]);
}

/** The empire: every area's part, getters kept as getters (never read while assembling). */
function assemble(parts: Partial<Empire>[]): Empire {
  const empire = {} as Empire;
  for (const part of parts) Object.defineProperties(empire, Object.getOwnPropertyDescriptors(part));
  return empire;
}
