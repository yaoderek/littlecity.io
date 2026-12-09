// The empire's bookkeeping (design section 6): createEmpire() returns the `Empire` that the living
// town, the interface and the session use (docs/empire/CONTRACTS.md 3.1). Owner: Ledger.
//
// Pure: it never reads the clock, the DOM or storage. Clock ms and play seconds come in through
// tick() and are remembered; the focus region's world and plans come in through see(). The state
// handed in is the empire's own from then on (snapshot() gives a copy to save).

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { KINDS } from '@/core/kinds';
import type { Edit } from '@/core/world';
import { contentsOf, type TownContents } from '@/guide/proof';
import type { DressingPlan } from '@/resolve/plan';
import { ruinStage } from '@/world/damage';
import {
  CHANNEL,
  HOME,
  REGION,
  type Chart,
  type ChartRegion,
  type Earner,
  type EarnerKind,
  type Empire,
  type EmpireEvents,
  type EmpireState,
  type FocusFacts,
  type JobId,
  type KeelState,
  type LumpReason,
  type OpenRequest,
  type PowerId,
  type PurseState,
  type RaidTerms,
  type Rank,
  type Refusal,
  type RegionId,
  type RegionState,
  type ShipState,
  type StockCount,
  type StockId,
} from './api';
import { appraise, type Appraisal, type Appraised } from './appraise';
import { census, stockOf, usedOf } from './census';
import { neighbours, regionNatural } from './chart';
import { saveWorld } from './codec';
import { advanceShips } from './ships';
import { bankPurse, newPurse, orphanPurse, purseAmount, purseHours, setPurseRate } from './purse';
import { landGift, landKnown, pieceKnown, rankNeeds, stockKnown, villageOf, type RankFacts, type RankNeed } from './rank';
import { firstRaidAt, hullAt, nextRaidAt, raidLimit, repelledPrize, sackFromPurse, sackFromTreasury } from './raids';
import { buildableEntries, entryCell, entryHeld, makeRequest, newlyHeld, requestDue, type DeckContext } from './requests';
import { addStock, copyState, newEmpireState, newRegionState, STOCKS } from './state';
import {
  CALENDAR_DAY,
  CALENDAR_YEAR,
  harvestSeason,
  COLLECT_REACH,
  FIRST_BUILT_PRIZE,
  FISHING,
  LESSONS,
  LIGHTNING,
  MARBLE_CLIFFS_PRICE,
  PEOPLE_PER_WORKER,
  POWER_COST,
  POWER_FROM,
  PRICE,
  RAID,
  RANKS,
  REQUESTS,
  SHIPS,
} from './tuning';

export { newEmpireState };

declare module './api' {
  interface EmpireEvents {
    /** The empire built an almanac building for the first time (design 6.3): the unlock moment plays there. Added by the Ledger. */
    built: { entry: string; at: CellKey | null };
  }
}

/** The Flag piece exists in the kind table (its owner adds it). Until it does, home counts as founded at the first look. */
const FLAG_KIND = 'flag' in KINDS;

function inChannel(cell: CellKey): boolean {
  const x = keyX(cell), z = keyZ(cell);
  return x < CHANNEL || z < CHANNEL || x >= REGION - CHANNEL || z >= REGION - CHANNEL;
}
function columnInChannel(col: number): boolean {
  const x = col % REGION, z = Math.floor(col / REGION);
  return x < CHANNEL || z < CHANNEL || x >= REGION - CHANNEL || z >= REGION - CHANNEL;
}
function cellDistance(a: CellKey, b: CellKey): number {
  return Math.max(Math.abs(keyX(a) - keyX(b)), Math.abs(keyZ(a) - keyZ(b)));
}
function anchorOfKey(key: string): CellKey {
  return Number(key.slice(key.indexOf('@') + 1));
}
function kindOfKey(key: string): string {
  return key.slice(0, key.indexOf('@'));
}

type Listener = (payload: unknown) => void;

export interface EmpireExtras {
  /** What the next rank needs, for "The town asks" (the first lines, design 6.4). Empty at Capital. */
  needs(): readonly RankNeed[];
  /** A job's frame says a job is under way (no raid starts). */
  jobOn(on: boolean): void;
  /** One square of a wheat field mown: pays `coins` unless the field has paid all its squares this year. Returns the coins paid. */
  mow(field: string, coins: number, at?: CellKey | null): number;
  /** A fish landed: recorded in the empire's fish book and paid (halved after ten in one day). Returns the coins paid. */
  landFish(kind: string, cm: number, worth: number, at?: CellKey | null): number;
  /** DEBUG ONLY (the session's `&raid=now`): a raid is due at once, without the wait after arriving on an island. */
  debugRaidNow(): void;
  /** What is left of every stock (the tray reads one at a time through gate.left). */
  leftAll(): Readonly<Record<StockId, number>>;
  /**
   * A bottle fished up (design 10): its message inks an island not yet on the chart, within four regions of
   * the focus, chosen by the seed and how much is inked. Returns the region, or null when none is left near.
   */
  bottleFound(): RegionId | null;
}

export function createEmpire(opts: { state: EmpireState; chart: Chart }): Empire & EmpireExtras {
  const s = opts.state;
  const chart = opts.chart;
  let now = s.updated;
  let play = s.play;
  let lastPlay = s.play;

  // ── the focus region ──
  let facts: FocusFacts | null = null;
  let lastDressing: DressingPlan | null = null;
  let contents: TownContents | null = null;
  let appraisal: Appraisal | null = null;
  let earnerList: Earner[] = [];
  let earnerByKey = new Map<string, Appraised>();
  let placed: StockCount = {};
  let natural: StockCount = {};
  let naturalFor: RegionId = -1;
  let people = 0;
  let arrived = play;
  let jobActive = false;
  /** Cached `left` for the whole empire; null when it must be worked out again. */
  let left: Record<StockId, number> | null = null;

  // ── a raid under way ──
  let raidOn = false;
  /**
   * Coins in sacks a raid left lying untapped go back to the treasury once the sacks are gone: the page was
   * closed (they are not saved), the player went to another island, or another raid began. (They were lost:
   * the next raid set them to nothing, and a reload left them held for ever.)
   */
  const returnHeld = (): void => {
    if (raidOn || !(s.raids.held > 0)) return;
    const c = Math.floor(s.raids.held);
    s.raids.held = 0;
    s.coins += c;
    coinsChanged(c, null, 'sack');
  };
  if (s.raids.held > 0) {
    s.coins += Math.floor(s.raids.held);
    s.raids.held = 0;
  }
  let raidLimitLeft = 0;
  let raidSighted = 0;
  /** A raid got away with coins and no keep stands: "A keep would guard your coins" (needs id 'keep-hint'). */
  let keepHint = false;
  let raidLost = 0;

  const listeners = new Map<string, Set<Listener>>();
  function emit<E extends keyof EmpireEvents>(event: E, payload: EmpireEvents[E]): void {
    const set = listeners.get(event);
    if (set) for (const fn of [...set]) fn(payload);
  }

  /** What the chart puts in each region, worked out once (making a region's start world is not cheap). */
  const naturals = new Map<RegionId, StockCount>();
  function naturalOf(id: RegionId): StockCount {
    const kept = s.regions[id]?.natural;
    if (kept) return kept;
    let n = naturals.get(id);
    if (!n) naturals.set(id, (n = regionNatural(chart, id)));
    return n;
  }
  function entry(id: RegionId): RegionState {
    return (s.regions[id] ??= newRegionState(id, naturalOf(id)));
  }
  function regionOf(id: RegionId): ChartRegion {
    return chart.regions[id]!;
  }
  function isSettled(id: RegionId): boolean {
    if (id === HOME) return s.founded !== undefined;
    return (s.regions[id]?.placed.flag ?? 0) > 0;
  }
  function settledCount(): number {
    let n = s.founded !== undefined ? 1 : 0;
    for (const r of Object.values(s.regions)) if (r.id !== HOME && (r.placed.flag ?? 0) > 0) n++;
    return n;
  }

  // ── stock ──
  function leftAll(): Record<StockId, number> {
    if (left) return left;
    const out = { ...s.owned };
    for (const reg of Object.values(s.regions)) {
      if (reg.id === s.at && facts) continue;
      for (const st of STOCKS) out[st] -= usedOf(reg.placed, reg.natural, st);
    }
    if (facts) for (const st of STOCKS) out[st] -= usedOf(placed, natural, st);
    return (left = out);
  }
  function stockChanged(): void {
    left = null;
    emit('stock', null);
  }
  function coinsChanged(delta: number, at: CellKey | null, why: EmpireEvents['coins']['why']): void {
    emit('coins', { delta, total: s.coins, at, why });
  }

  // ── the gate on edits (design 6.1, 9.3) ──
  function allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; refusal: Refusal } {
    if (!facts || edits.length === 0) return { ok: true, edits };
    const region = regionOf(s.at);
    if (region.bounty === 'port' || region.bounty === 'nest') return { ok: false, refusal: { why: 'foreign' } };
    const settled = isSettled(s.at);
    const world = facts.world;
    const lefts = leftAll();
    const extra: StockCount = {};
    const charged = new Set<string>();
    let flagsErased = 0;
    const out: Edit[] = [];
    let refusal: Refusal | null = null;
    const charge = (stock: StockId, key: string): Refusal | null => {
      if (charged.has(key)) return null;
      const k = (extra[stock] ?? 0) + 1;
      const usedNow = usedOf(placed, natural, stock);
      const usedThen = Math.max(0, (placed[stock] ?? 0) + k - (natural[stock] ?? 0));
      if (lefts[stock] - (usedThen - usedNow) < 0) return { why: 'stock', stock };
      extra[stock] = k;
      charged.add(key);
      return null;
    };
    for (const e of edits) {
      let r: Refusal | null = null;
      let edit: Edit = e;
      const placing = e.type === 'placeBlock' || e.type === 'placeFloor' || e.type === 'placeEdge';
      if (!settled) {
        const isFlag = e.type === 'placeBlock' && (e.kind as string) === 'flag';
        if (!isFlag) r = { why: 'unsettled' };
        else if (s.at !== HOME && !facts.flagshipHere) r = { why: 'no-ship' };
      }
      if (!r && placing) {
        const cell = e.type === 'placeEdge' ? e.edge >> 1 : e.cell;
        if (inChannel(cell)) r = { why: 'channel' };
      }
      if (!r) {
        switch (e.type) {
          case 'placeBlock': {
            const stock = stockOf(e.kind);
            if (!stock) break;
            if (!pieceKnown(s.rank, e.kind, stock)) r = { why: 'rank' };
            else if (!world.blocks.has(e.cell)) r = charge(stock, `b${e.cell}`);
            // A Flag flies the empire's colour (design 7), the colour of the first house.
            if (!r && (e.kind as string) === 'flag' && s.colour >= 0) edit = { ...e, color: s.colour };
            break;
          }
          case 'placeFloor': {
            const stock = stockOf(e.floor);
            if (!stock) break;
            if (!stockKnown(s.rank, stock)) r = { why: 'rank' };
            else if (world.floors.get(e.cell) !== e.floor) r = charge(stock, `f${e.cell}`);
            break;
          }
          case 'placeEdge': {
            const stock = stockOf(e.kind);
            if (!stock) break;
            if (!stockKnown(s.rank, stock)) r = { why: 'rank' };
            else if (world.edges.get(e.edge) !== e.kind) r = charge(stock, `e${e.edge}`);
            break;
          }
          case 'setKind': {
            const b = world.blocks.get(e.cell);
            const from = b ? stockOf(b.kind) : null;
            const to = stockOf(e.kind);
            if (!to) break;
            if (!pieceKnown(s.rank, e.kind, to)) r = { why: 'rank' };
            else if (from !== to) r = { why: 'stock', stock: to };
            break;
          }
          case 'eraseBlock': {
            const b = world.blocks.get(e.cell);
            if (!b) break;
            if (ruinStage(b.ruin) > 0) r = { why: 'keep' };
            else if ((b.kind as string) === 'flag' && settled) {
              flagsErased++;
              if ((placed.flag ?? 0) - flagsErased < 1) r = { why: 'keep' };
            }
            break;
          }
          case 'land': {
            if (!landKnown(s.rank)) {
              r = { why: 'rank' };
              break;
            }
            const up = e.up.filter((c) => !columnInChannel(c));
            const down = e.down.filter((c) => !columnInChannel(c));
            if (up.length === 0 && down.length === 0) r = { why: 'channel' };
            else if (up.length !== e.up.length || down.length !== e.down.length) edit = { type: 'land', up, down };
            break;
          }
          default:
            break;
        }
      }
      if (r) {
        refusal = r;
        break;
      }
      // A Flag flies the empire's colour (design 7): the colour of the first house block placed.
      if (edit.type === 'placeBlock' && (edit.kind as string) === 'flag' && s.colour >= 0) edit = { ...edit, color: s.colour };
      out.push(edit);
    }
    if (out.length === 0) return { ok: false, refusal: refusal ?? { why: 'stock', stock: 'blocks' } };
    return { ok: true, edits: out };
  }

  function bountyPriceFactor(stock: StockId): number {
    if (stock !== 'marble' && stock !== 'pillar') return 1;
    for (const r of Object.values(s.regions)) if (regionOf(r.id).bounty === 'marble' && isSettled(r.id)) return MARBLE_CLIFFS_PRICE;
    return 1;
  }
  function price(stock: StockId, n: number): number {
    return Math.ceil(PRICE[stock] * bountyPriceFactor(stock) * Math.max(0, n));
  }
  function buy(stock: StockId, n: number): boolean {
    if (n <= 0 || !stockKnown(s.rank, stock)) return false;
    const cost = price(stock, n);
    if (s.coins < cost) return false;
    s.coins -= cost;
    s.owned[stock] += n;
    if (stock === 'blocks') lessonProgress('bought', n);
    coinsChanged(-cost, null, 'bought');
    stockChanged();
    checkRequests();
    return true;
  }

  function power(id: PowerId): { known: boolean; cost: number; charges?: number } {
    const known = s.rank >= POWER_FROM[id];
    if (id === 'torch') return { known, cost: 0, charges: s.lightning.charges };
    if (id === 'mend' && regionOf(s.at).bounty === 'ruins') return { known, cost: 0 };
    return { known, cost: POWER_COST[id] };
  }
  function spend(id: PowerId, squares = 1): boolean {
    if (s.rank < POWER_FROM[id]) return false;
    if (id === 'torch') {
      if (s.lightning.charges <= 0) return false;
      s.lightning.charges--;
      if (s.lightning.nextAt === Infinity) s.lightning.nextAt = play + LIGHTNING.every;
    } else {
      // Mending on an island of old ruins is free (design 8.1).
      const mendFree = id === 'mend' && regionOf(s.at).bounty === 'ruins';
      const cost = id === 'mend' ? (mendFree ? 0 : POWER_COST.mend * Math.max(0, Math.ceil(squares))) : POWER_COST[id];
      if (s.coins < cost) return false;
      if (cost > 0) {
        s.coins -= cost;
        coinsChanged(-cost, null, 'power');
      }
    }
    emit('history', null);
    return true;
  }

  // ── purses ──
  function focusPurses(): PurseState[] {
    return s.regions[s.at]?.purses ?? [];
  }
  function findPurse(key: string): PurseState | undefined {
    return focusPurses().find((p) => p.key === key);
  }
  function purseAt(p: PurseState): CellKey {
    return p.orphanAt ?? earnerByKey.get(p.key)?.at ?? anchorOfKey(p.key);
  }
  function collect(keys: readonly string[]): number {
    let total = 0;
    let at: CellKey | null = null;
    const byKind = new Map<string, number>();
    const reg = s.regions[s.at];
    if (!reg) return 0;
    for (const key of keys) {
      const p = reg.purses.find((x) => x.key === key);
      if (!p) continue;
      const amount = purseAmount(p, now);
      const take = Math.floor(amount);
      if (take <= 0) continue;
      bankPurse(p, now);
      p.amount -= take;
      total += take;
      at ??= purseAt(p);
      byKind.set(kindOfKey(key), (byKind.get(kindOfKey(key)) ?? 0) + take);
    }
    reg.purses = reg.purses.filter((p) => !(p.orphanAt !== undefined && p.amount < 1));
    if (total <= 0) return 0;
    s.coins += total;
    coinsChanged(total, at, 'purse');
    for (const [kind, coins] of byKind) collected(kind as EarnerKind, coins);
    emit('earners', null);
    checkRequests();
    return total;
  }
  /** Every purse within COLLECT_REACH of a purse (the tap's burst): for the town's tap. */
  function near(key: string): string[] {
    const p = findPurse(key);
    if (!p) return [];
    const at = purseAt(p);
    return focusPurses()
      .filter((q) => cellDistance(purseAt(q), at) <= COLLECT_REACH && purseAmount(q, now) >= 1)
      .map((q) => q.key);
  }

  function pay(coins: number, why: LumpReason, at: CellKey | null = null): void {
    const c = Math.round(coins);
    if (c <= 0) return;
    s.coins += c;
    coinsChanged(c, at, why);
  }

  // ── requests ──
  function lessonProgress(what: 'bought' | 'fish', n: number): void {
    const l = (s.lessons ??= { bought: 0, fish: 0, docks: 0 });
    l[what] += n;
  }
  function dockCount(): number {
    let docks = 0;
    if (facts) for (const k of facts.shape.kinds.values()) if (k === 'dock') docks++;
    return docks;
  }
  /** A stall by a path: a path or square in its cell or beside it. */
  function stallByPath(): boolean {
    if (!facts || !appraisal) return false;
    for (const e of appraisal.earners) {
      if (e.kind !== 'stall') continue;
      for (const c of e.cells) {
        for (const n of [c, c - 1, c + 1, c - 64, c + 64]) {
          const f = facts.world.floors.get(n);
          if (f === 'path' || f === 'plaza') return true;
        }
      }
    }
    return false;
  }
  function collected(kind: EarnerKind, coins: number): void {
    for (const r of s.requests.open) {
      if (r.done || r.region !== s.at) continue;
      if (r.want.type === 'collect' && r.want.from === kind) r.want.done = Math.min(r.want.coins, r.want.done + coins);
      if (r.want.type === 'lesson' && r.want.id === 'purse' && kind === 'stall') markDone(r);
    }
  }
  function markDone(r: OpenRequest): void {
    if (r.done) return;
    r.done = true;
    emit('requests', null);
  }
  function lessonDone(id: string): boolean {
    switch (id) {
      case 'homes': {
        if (!facts) return false;
        let houses = 0;
        for (const st of facts.shape.structures.values()) if (st.kind === 'house' && st.cells.length > 0) houses++;
        return houses >= LESSONS.homes.houses;
      }
      case 'stall':
        return stallByPath();
      case 'purse':
        return false; // done by collect()
      case 'buy':
        return (s.lessons?.bought ?? 0) >= LESSONS.buy.blocks;
      case 'pier':
        return dockCount() >= (s.lessons?.docks ?? 0) + LESSONS.pier.docks && (s.lessons?.fish ?? 0) >= LESSONS.pier.fish;
    }
    return false;
  }
  function checkRequests(): void {
    let changed = false;
    for (const r of s.requests.open) {
      if (r.done || r.region !== s.at) continue;
      const w = r.want;
      let done = false;
      if (w.type === 'lesson') done = lessonDone(w.id);
      else if (w.type === 'collect') done = w.done >= w.coins;
      else if (w.type === 'job') done = w.done >= w.count;
      else if (w.type === 'build') done = entryHeld(w.entry, contents);
      if (done) {
        r.done = true;
        changed = true;
      }
    }
    if (changed) emit('requests', null);
  }
  function deckContext(): DeckContext {
    const kinds = new Set<EarnerKind>();
    const rates: Partial<Record<EarnerKind, number>> = {};
    for (const e of earnerList) {
      if (e.rate <= 0 || !e.staffed || e.damaged) continue;
      kinds.add(e.kind);
      rates[e.kind] = (rates[e.kind] ?? 0) + e.rate;
    }
    const jobs: JobId[] = [];
    if (kinds.has('pier')) jobs.push('fishing');
    if (kinds.has('wheat-field') && harvestSeason(s.calendar)) jobs.push('harvest');
    const open = s.requests.open.filter((r) => r.region === s.at && !r.done).map((r) => r.want);
    return { rank: s.rank, region: s.at, buildable: buildable(), jobs, earners: [...kinds], rates, open };
  }
  function buildable(): string[] {
    return buildableEntries(s.rank, contents);
  }
  /** No request can open on the focus region until a request is seen paid or the focus moves (keeps tick() cheap). */
  let requestsFull = false;
  function openRequests(): void {
    if (!facts || !isSettled(s.at)) return;
    while (requestDue(s, s.at, play)) {
      const r = makeRequest(s.seed, s.requests.made, deckContext());
      if (!r) break;
      if (r.want.type === 'lesson') {
        // A lesson counts what happens from its opening on.
        const l = (s.lessons ??= { bought: 0, fish: 0, docks: 0 });
        if (r.want.id === 'buy') l.bought = 0;
        if (r.want.id === 'pier') {
          l.fish = 0;
          l.docks = dockCount();
        }
      }
      s.requests.made++;
      s.requests.open.push(r);
      emit('requests', null);
    }
    requestsFull = s.requests.open.filter((r) => r.region === s.at).length >= REQUESTS.open;
    checkRequests();
  }

  // ── seeing the focus region ──
  function see(f: FocusFacts): void {
    if (f.region !== s.at) focus(f.region);
    const settledBefore = isSettled(s.at);
    const worldChanged = !facts || facts.world !== f.world;
    facts = f;
    if (naturalFor !== s.at) {
      natural = naturalOf(s.at);
      naturalFor = s.at;
    }
    if (f.dressing) lastDressing = f.dressing;
    if (worldChanged) {
      placed = census(f.world);
      left = null;
    }
    // Founding: the settlers' Flag is up on home.
    if (s.founded === undefined && s.at === HOME && (!FLAG_KIND || (placed.flag ?? 0) > 0)) {
      s.founded = play;
      s.giftDue = 0;
      entry(HOME);
      emit('rank', 0);
    }
    if (s.colour < 0) s.colour = firstHouseColour();
    const settled = isSettled(s.at);
    if (settled || usedAny()) entry(s.at);
    contents = contentsOf(f.shape, f.dressing ?? lastDressing);
    appraisal = appraise(f.shape, f.dressing ?? lastDressing, regionOf(s.at).bounty);
    people = appraisal.people;
    syncPurses(settled);
    const reg = s.regions[s.at];
    if (reg) {
      reg.placed = { ...placed };
      reg.people = people;
      // What Capital's village test reads of this island (design 6.4), kept for when it is not the focus.
      reg.village = { chapel: contents.roles.has('chapel'), shop: contents.roles.has('shop'), wheat: contents.roles.has('wheat-field') };
    }
    almanac();
    openRequests();
    checkRank();
    stockChanged();
    emit('earners', null);
    // What is done is done (design 6.6, 7): the Flag that founded this settlement cannot be undone. Undo
    // took it down and left home founded with its Flag back in stock, a Flag for nothing.
    if (!settledBefore && isSettled(s.at)) emit('history', null);
  }
  function usedAny(): boolean {
    for (const st of STOCKS) if ((placed[st] ?? 0) !== (natural[st] ?? 0)) return true;
    return false;
  }
  function firstHouseColour(): number {
    if (!facts) return -1;
    let best = Infinity, colour = -1;
    let flagSeq = 0;
    for (const b of facts.world.blocks.values()) if ((b.kind as string) === 'flag' && (flagSeq === 0 || b.seq < flagSeq)) flagSeq = b.seq;
    if (FLAG_KIND && flagSeq === 0) return -1;
    for (const [cell, b] of facts.world.blocks) {
      if (b.seq <= flagSeq || b.seq >= best) continue;
      if (facts.shape.kinds.get(cell) !== 'house') continue;
      best = b.seq;
      colour = b.color;
    }
    return colour;
  }

  function syncPurses(settled: boolean): void {
    const a = appraisal!;
    const reg = s.regions[s.at];
    earnerByKey = new Map();
    if (!reg) {
      earnerList = a.earners.map((e) => ({ key: e.key, kind: e.kind, anchor: e.anchor, at: e.at, rate: e.rate, staffed: false, damaged: e.damaged }));
      for (const e of a.earners) earnerByKey.set(e.key, e);
      return;
    }
    const hours = purseHours(a.warehouses);
    const old = new Map(reg.purses.map((p) => [p.key, p]));
    const kept: PurseState[] = [];
    const used = new Set<string>();
    // Each earner's purse: its own, or the one of an old earner of its kind whose anchor it covers.
    for (const e of a.earners) {
      let p = old.get(e.key);
      if (!p || used.has(p.key)) {
        p = undefined;
        for (const q of reg.purses) {
          if (used.has(q.key) || q.key === e.key || q.orphanAt !== undefined || kindOfKey(q.key) !== e.kind) continue;
          if (a.earners.some((x) => x.key === q.key)) continue;
          if (e.cells.includes(anchorOfKey(q.key))) {
            p = q;
            break;
          }
        }
        if (p) p.key = e.key;
      }
      if (!p) p = newPurse(e.key, e.rate, 0, hours, now, play);
      used.add(p.key);
      delete p.orphanAt;
      kept.push(p);
      earnerByKey.set(e.key, e);
    }
    // Staffing: one worker per three people, oldest first (by `since`, then key). Shipyards need none.
    const workers = Math.floor(people / PEOPLE_PER_WORKER);
    const order = kept.filter((p) => earnerByKey.get(p.key)!.kind !== 'shipyard').sort((x, y) => x.since - y.since || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0));
    const staffed = new Set(order.slice(0, workers).map((p) => p.key));
    for (const p of kept) {
      const e = earnerByKey.get(p.key)!;
      const working = settled && !e.damaged && (staffed.has(p.key) || e.kind === 'shipyard');
      setPurseRate(p, working ? e.rate : 0, e.rate * hours, now);
    }
    earnerList = a.earners.map((e) => ({ key: e.key, kind: e.kind, anchor: e.anchor, at: e.at, rate: e.rate, staffed: staffed.has(e.key) || e.kind === 'shipyard', damaged: e.damaged }));
    // Purses whose earner is gone lie where it stood until collected; empty ones go. Chests are the ships'.
    for (const p of reg.purses) {
      if (used.has(p.key)) continue;
      if (kindOfKey(p.key) === 'chest') {
        kept.push(p);
        continue;
      }
      if (purseAmount(p, now) < 1) continue;
      if (p.orphanAt === undefined) orphanPurse(p, earnerAtBefore.get(p.key) ?? anchorOfKey(p.key), now);
      kept.push(p);
    }
    reg.purses = kept;
    earnerAtBefore = new Map(a.earners.map((e) => [e.key, e.at]));
  }
  let earnerAtBefore = new Map<string, CellKey>();

  // ── almanac firsts (design 6.3) ──
  /** Entries the focus region held when it was first seen in this session: what it came with is not built. */
  let heldAtArrival: Set<string> | null = null;
  function almanac(): void {
    if (!contents || !facts || !isSettled(s.at)) return;
    const built = new Set(s.built);
    const fresh = newlyHeld(contents, built);
    if (!heldAtArrival) {
      heldAtArrival = new Set(fresh.map((e) => e.id));
      if (s.at === HOME && s.founded === play) heldAtArrival.clear();
      return;
    }
    for (const e of fresh) {
      if (heldAtArrival.has(e.id)) continue;
      s.built.push(e.id);
      const at = entryCell(e, facts.shape);
      emit('built', { entry: e.id, at });
      pay(FIRST_BUILT_PRIZE, 'first-built', at);
    }
  }

  // ── ranks ──
  function rankFacts(): RankFacts {
    const homeHere = s.at === HOME;
    const staffedKinds = new Set<EarnerKind>();
    const kinds = new Set<EarnerKind>();
    if (homeHere) {
      for (const e of earnerList) {
        kinds.add(e.kind);
        if (e.staffed && !e.damaged) staffedKinds.add(e.kind);
      }
    } else {
      for (const p of s.regions[HOME]?.purses ?? []) {
        const k = kindOfKey(p.key) as EarnerKind;
        if (p.orphanAt !== undefined) continue;
        kinds.add(k);
        if (p.rate > 0) staffedKinds.add(k);
      }
    }
    let peopleAll = 0;
    for (const r of Object.values(s.regions)) peopleAll += r.id === s.at ? people : r.people;
    let port = false;
    for (const r of Object.values(s.regions)) if (r.purses.some((p) => p.key.startsWith('port@') && p.orphanAt === undefined)) port = true;
    return {
      people: homeHere ? people : (s.regions[HOME]?.people ?? 0),
      peopleAll,
      staffed: staffedKinds,
      earners: kinds,
      roles: homeHere && contents ? contents.roles : (homeRoles ?? new Set()),
      props: homeHere && contents ? contents.props : null,
      settled: settledCount(),
      launchedShip: s.ships.some((sh) => sh.kind !== 'skiff'),
      port,
      villages: Object.values(s.regions).filter((r) => r.id !== HOME && isSettled(r.id) && villageOf(r.id === s.at ? people : r.people, r.village)).length,
      galleon: s.ships.some((sh) => sh.kind === 'galleon'),
    };
  }
  /**
   * A rank's needs, the yes-or-no ones latched: once the home island has met one (a chapel, a shop) it stays met,
   * though the building later becomes something else (a shop grown into a town hall). Counts stay live.
   */
  function latchedNeeds(rank: Rank): RankNeed[] {
    const met = (s.met ??= []);
    return rankNeeds(rank, rankFacts()).map((n) => {
      if (n.want !== 1 || n.id.startsWith('people')) return n;
      const k = `${rank}:${n.id}`;
      if (n.have >= n.want) {
        if (!met.includes(k)) met.push(k);
        return n;
      }
      return met.includes(k) ? { ...n, have: n.want } : n;
    });
  }
  let homeRoles: ReadonlySet<string> | null = null;
  function checkRank(): void {
    if (s.at === HOME && contents) homeRoles = contents.roles;
    if (s.founded === undefined || s.giftDue !== null || s.rank >= 5) return;
    const r = (s.rank + 1) as Rank;
    if (!latchedNeeds(r).every((n) => n.have >= n.want)) return;
    s.rank = r;
    s.giftDue = r;
    if (r >= RAID.fromRank && s.raids.nextAt === Infinity) s.raids.nextAt = firstRaidAt(play);
    emit('rank', r);
  }
  function giftLanded(rank: Rank): void {
    if (s.giftDue !== rank) return;
    landGift(s, rank);
    s.giftDue = null;
    stockChanged();
    checkRank();
  }
  // A gift lands crate by crate (design 6.4: the player builds while the rest come
  // ashore). One crate's stock joins `owned` now and is recorded in `giftOpened`; landGift gives only the rest.
  function giftCrate(rank: Rank, stock: StockId): void {
    if (s.giftDue !== rank) return;
    const opened = (s.giftOpened ??= []);
    const n = RANKS[rank]?.gift[stock] ?? 0;
    if (n <= 0 || opened.includes(stock)) return;
    opened.push(stock);
    s.owned[stock] += n;
    stockChanged();
  }

  // ── raids ──
  const raid = {
    due(): boolean {
      return !raidOn && !jobActive && s.rank >= RAID.fromRank && isSettled(s.at) && play >= s.raids.nextAt && play - arrived >= RAID.afterArrival;
    },
    begun(): RaidTerms {
      returnHeld();
      raidOn = true;
      raidLost = 0;
      raidLimitLeft = raidLimit(s.coins, !!appraisal?.keep);
      raidSighted = s.coins;
      s.raids.held = 0;
      emit('history', null);
      return { hull: hullAt(s.rank), warning: appraisal?.lighthouse ? RAID.warningLighthouse : RAID.warning, limit: raidLimitLeft };
    },
    take(purse: string | null): number {
      if (!raidOn) return 0;
      let coins: number;
      if (purse !== null) {
        const p = findPurse(purse);
        if (!p) return 0;
        coins = sackFromPurse(purseAmount(p, now));
        if (coins <= 0) return 0;
        bankPurse(p, now);
        p.amount -= coins;
        emit('earners', null);
      } else {
        coins = sackFromTreasury(raidSighted, s.coins, raidLimitLeft);
        if (coins <= 0) return 0;
        raidLimitLeft -= coins;
        s.coins -= coins;
        coinsChanged(-coins, null, 'raid');
      }
      s.raids.held += coins;
      return coins;
    },
    recovered(coins: number, at: CellKey | null): void {
      const c = Math.max(0, Math.min(Math.floor(coins), s.raids.held));
      if (c <= 0) return;
      s.raids.held -= c;
      s.coins += c;
      coinsChanged(c, at, 'sack');
    },
    lost(coins: number): void {
      const c = Math.max(0, Math.min(Math.floor(coins), s.raids.held));
      s.raids.held -= c;
      raidLost += c;
    },
    ended(how: 'repelled' | 'looted' | 'sunk' | 'cut'): void {
      if (!raidOn) return;
      raidOn = false;
      if (s.raids.held > 0) {
        // Sacks neither lost nor tapped: a cut raid gives them back; otherwise they lie where they fell and the town's taps return them.
        if (how === 'cut') {
          const c = s.raids.held;
          s.raids.held = 0;
          s.coins += c;
          coinsChanged(c, null, 'sack');
        }
      }
      // Coins got away and nothing guards the treasury: the town asks for a keep (until one stands).
      if (raidLost > 0 && !appraisal?.keep) keepHint = true;
      let paid = 0;
      if (how !== 'cut' && raidLost === 0) {
        const known = STOCKS.filter((st) => stockKnown(s.rank, st) && st !== 'flag' && st !== 'cannon');
        const prize = repelledPrize(s.seed, s.raids.count, s.rank, known);
        pay(prize.coins, 'prize', null);
        paid = prize.coins;
        if (prize.stock) {
          s.owned[prize.stock] += 1;
          stockChanged();
        }
      }
      s.raids.count++;
      s.raids.nextAt = nextRaidAt(s.seed, s.raids.count, play);
      emit('raid', { how, lost: raidLost, prize: paid });
    },
    get on(): boolean {
      return raidOn;
    },
  };

  // ── keels and ships (design 8.2) ──
  function keelOf(yard: string): KeelState | undefined {
    return s.keels.find((k) => k.yard === yard && k.region === s.at);
  }
  function keel(yard: string): { kind: 'cog' | 'galleon'; progress: number } | null {
    const k = keelOf(yard);
    if (!k) return null;
    return { kind: k.kind, progress: Math.min(1, Math.max(0, (now - k.laid) / SHIPS[k.kind].buildMs)) };
  }
  function layKeel(yard: string, kind: 'cog' | 'galleon'): boolean {
    const e = earnerByKey.get(yard);
    if (!e || e.kind !== 'shipyard' || keelOf(yard)) return false;
    if ((e.slip ?? 0) < SHIPS[kind].slip) return false;
    const cost = SHIPS[kind].keel;
    if (s.coins < cost) return false;
    s.coins -= cost;
    coinsChanged(-cost, e.at, 'bought');
    const k: KeelState = { yard, region: s.at, kind, laid: now };
    s.keels.push(k);
    emit('keel', k);
    return true;
  }
  function launched(yard: string, at: { sx: number; sz: number }, heading: number): ShipState {
    const k = keelOf(yard);
    const kind = k?.kind ?? 'cog';
    if (k) s.keels = s.keels.filter((x) => x !== k);
    const id = s.ships.reduce((m, sh) => Math.max(m, sh.id), 0) + 1;
    const flagship = s.ships.find((sh) => sh.role === 'flagship');
    const bigger = !flagship || SHIPS[kind].speed > SHIPS[flagship.kind].speed;
    if (flagship && bigger) flagship.role = 'trader';
    const ship: ShipState = { id, kind, role: bigger ? 'flagship' : 'trader', from: s.at, at: { ...at }, heading };
    s.ships.push(ship);
    if (k) emit('keel', k);
    checkRank();
    return ship;
  }
  const keelsDone = new Set<KeelState>();

  // ── time ──
  function tick(clock: number, playNow: number): void {
    now = clock;
    if (playNow > play) {
      const d = playNow - lastPlay;
      if (d > 0 && d < 60) s.calendar += d;
      play = playNow;
    }
    lastPlay = playNow;
    s.play = play;
    const l = s.lightning;
    while (l.charges < LIGHTNING.charges && play >= l.nextAt) {
      l.charges++;
      l.nextAt = l.charges >= LIGHTNING.charges ? Infinity : l.nextAt + LIGHTNING.every;
    }
    if (facts && !requestsFull && play >= s.requests.nextAt) openRequests();
    for (let i = 0; i < s.keels.length; i++) {
      const k = s.keels[i]!;
      if (!keelsDone.has(k) && now - k.laid >= SHIPS[k.kind].buildMs) {
        keelsDone.add(k);
        emit('keel', k);
      }
    }
    // Trading ships (design 8.4; src/empire/ships.ts, Voyage): they sail on and pay into the harbour chests,
    // 'chest@<quay anchor>' purses, which syncPurses() keeps as they are and collect() empties like any purse.
    if (s.ships.length) advanceShips(s, chart, now);
  }

  function requestSeen(n: number): void {
    const i = s.requests.open.findIndex((r) => r.n === n && r.done);
    if (i < 0) return;
    const r = s.requests.open[i]!;
    s.requests.open.splice(i, 1);
    if (r.reward.coins) pay(r.reward.coins, 'request', null);
    if (r.reward.stock) {
      addStock(s.owned, r.reward.stock);
      stockChanged();
    }
    // The first five follow one another at once; after them a new request comes two minutes on.
    s.requests.nextAt = r.n < 5 ? play : play + REQUESTS.replaceAfter;
    emit('requests', null);
    openRequests();
  }
  function jobDone(job: JobId, count: number): void {
    if (job === 'fishing') lessonProgress('fish', count);
    for (const r of s.requests.open) {
      if (r.done || r.region !== s.at) continue;
      if (r.want.type === 'job' && r.want.job === job) r.want.done = Math.min(r.want.count, r.want.done + count);
    }
    checkRequests();
  }

  function mow(field: string, coins: number, at: CellKey | null = null): number {
    const reg = entry(s.at);
    const year = Math.floor(s.calendar / CALENDAR_YEAR);
    const squares = earnerByKey.get(field)?.cells.length ?? 0;
    const rec = reg.harvested[field];
    const paid = rec && rec.year === year ? rec.squares : 0;
    if (paid >= squares) return 0;
    reg.harvested[field] = { year, squares: paid + 1 };
    pay(coins, 'harvest', at);
    jobDone('harvest', 1);
    return Math.round(coins);
  }
  let fishDay = -1;
  let fishToday = 0;
  function landFish(kind: string, cm: number, worth: number, at: CellKey | null = null): number {
    const day = Math.floor(s.calendar / CALENDAR_DAY);
    if (day !== fishDay) {
      fishDay = day;
      fishToday = 0;
    }
    fishToday++;
    const rec = (s.fish[kind] ??= { n: 0, best: 0 });
    rec.n++;
    rec.best = Math.max(rec.best, cm);
    const coins = Math.round(fishToday > FISHING.perDay ? worth * FISHING.thinned : worth);
    pay(coins, 'fish', at);
    jobDone('fishing', 1);
    return coins;
  }

  // ── the focus moving, banking, saving ──
  let bankedWorld: unknown = null;
  function bank(): void {
    const reg = s.regions[s.at];
    if (!reg) return;
    for (const p of reg.purses) bankPurse(p, now);
    if (facts) {
      reg.placed = { ...placed };
      reg.people = people;
      // Kept as plain data only when it changed since the last bank (a region of 2 000 blocks takes a while).
      if (facts.world !== bankedWorld || !reg.world) {
        reg.world = saveWorld(facts.world);
        bankedWorld = facts.world;
      }
    }
  }
  function focus(to: RegionId): void {
    if (to === s.at && facts) return;
    bank();
    if (to !== s.at) returnHeld();
    s.at = to;
    facts = null;
    lastDressing = null;
    contents = null;
    appraisal = null;
    earnerList = [];
    earnerByKey = new Map();
    earnerAtBefore = new Map();
    placed = s.regions[to]?.placed ?? {};
    naturalFor = -1;
    people = s.regions[to]?.people ?? 0;
    arrived = play;
    left = null;
    requestsFull = false;
    heldAtArrival = null;
    emit('focus', to);
  }
  function snapshot(): EmpireState {
    bank();
    s.updated = now;
    return copyState(s);
  }

  const gate = { allows, left: (st: StockId) => Math.max(0, leftAll()[st]), known: (st: StockId) => stockKnown(s.rank, st), price, buy, power, spend };

  const empire: Empire & EmpireExtras & { near(key: string): string[] } = {
    get state() {
      return s;
    },
    chart,
    gate,
    get region() {
      return regionOf(s.at);
    },
    get settled() {
      return isSettled(s.at);
    },
    get now() {
      return now;
    },
    get play() {
      return play;
    },
    get people() {
      return people;
    },
    on(event, fn) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(fn as Listener);
      return () => void set!.delete(fn as Listener);
    },
    earners: () => earnerList,
    purse: (key) => {
      const p = findPurse(key);
      return p ? purseAmount(p, now) : 0;
    },
    purses: () => {
      const out: { key: string; at: CellKey; amount: number; full: boolean }[] = [];
      for (const p of focusPurses()) {
        const amount = purseAmount(p, now);
        if (amount <= 0) continue;
        out.push({ key: p.key, at: purseAt(p), amount, full: p.cap > 0 && amount >= p.cap });
      }
      return out;
    },
    collect,
    pay,
    sale: (key) => emit('sale', key),
    requests: () => s.requests.open.filter((r) => r.region === s.at),
    jobDone,
    requestSeen,
    giftLanded,
    giftCrate,
    raid,
    keel,
    layKeel,
    launched,
    // Only a raid holds the player on the island (design 6.6); the helm is a job, and leaving is what it is for.
    mayLeave: () => !raidOn,
    tick,
    see,
    bank,
    focus,
    snapshot,
    needs: () => {
      if (keepHint && appraisal?.keep) keepHint = false;
      const hint: RankNeed[] = keepHint ? [{ id: 'keep-hint', have: 0, want: 1 }] : [];
      return s.rank >= 5 ? hint : [...latchedNeeds((s.rank + 1) as Rank), ...hint];
    },
    jobOn: (on) => void (jobActive = on),
    debugRaidNow: () => {
      s.raids.nextAt = play;
      arrived = -Infinity;
    },
    mow,
    landFish,
    leftAll: () => leftAll(),
    near,
    bottleFound: () => {
      const inked = new Set(s.inked);
      const near = neighbours(s.at, 4).filter((n) => !inked.has(n) && chart.regions[n]!.bounty !== 'skerry');
      if (!near.length) return null;
      const to = near[Math.floor(rand(s.seed, 'bottle', s.inked.length) * near.length)]!;
      s.inked.push(to);
      return to;
    },
  };
  return empire;
}
