// The player's ships, in sums (design 8.2, 8.4). Owner: Voyage. Pure: no clock, no DOM; time is passed in.
//
//   - Three ships: skiff, cog, galleon, each with a speed, the waters it is fit for and how far it sees.
//   - The flagship rule: the first ship is the flagship; a bigger ship replaces it and the old one turns
//     trader; every other ship is a trader.
//   - Trading routes, chosen by the game: from the island whose yard built the ship to the richest other
//     quay it can reach in its waters (one of the player's, or a foreign port), and back. With no other
//     quay it stays moored.
//   - Voyages over clock time, time away included: sail out, five minutes loading, sail back, five
//     minutes loading. Each call at one of the player's quays pays `squares sailed ÷ 100 × cargo`, half as
//     much again between two different bounties, into that quay's harbour chest; a call at a foreign port
//     pays nothing there and the next call home pays double. A chest holds at most eight hours of its
//     routes' pay; a ship whose next call would find its chest full waits there until it is emptied.
//   - advanceShips(state, chart, now) moves every trader on: the ledger's tick calls it.
//   - Inking by sight: the regions within a ship's sight of where it is.
//
// Mutates only the EmpireState it is handed (the ledger's own), as the ledger's other sums do.

import { HOME, REGION, type Chart, type EmpireState, type PurseState, type RegionId, type SeaPos, type ShipKind, type ShipState, type Waters } from './api';
import { cornerOf, middleOf, neighbours, regionAt, ringOf } from './chart';
import { SHIPS, TRADE } from './tuning';

// ───────────────────────────────────────────────────────────── the ships ──

export interface ShipKindInfo {
  /** Squares a second at full sail before the wind (design 8.2). */
  speed: number;
  /** The outermost waters it is fit for. */
  waters: Waters;
  /** Regions round its own that it inks (design 8.1): skiff the ones touching, cog two away, galleon three. */
  sight: number;
  /** Cargo a call (design 8.4); a skiff carries none. */
  cargo: number;
  /** Bigger replaces smaller as flagship. */
  size: number;
}

/** Speeds and cargo are the ledger's tuning (src/empire/tuning.ts SHIPS); waters, sight and size are the voyage's. */
export const SHIP_KINDS: Readonly<Record<ShipKind, ShipKindInfo>> = {
  skiff: { speed: SHIPS.skiff.speed, waters: 'home', sight: 1, cargo: SHIPS.skiff.cargo, size: 1 },
  cog: { speed: SHIPS.cog.speed, waters: 'middle', sight: 2, cargo: SHIPS.cog.cargo, size: 2 },
  galleon: { speed: SHIPS.galleon.speed, waters: 'far', sight: 3, cargo: SHIPS.galleon.cargo, size: 3 },
};

/** Seconds a trader lies at each end of its route, loading. */
export const LOADING_S = TRADE.layMinutes * 60;
/** Hours of a chest's routes' pay it can hold. */
export const CHEST_HOURS = TRADE.chestHours;
/** A call between islands of different bounties pays this much more. */
export const BOUNTY_BONUS = TRADE.differentBounty;
/** What the game takes a foreign port's quays to be worth when choosing where a trader goes (coins an hour). */
export const FOREIGN_QUAY_WORTH = 120;

const RINGS: Record<Waters, number> = { home: 2, middle: 6, far: 12 };

/** Whether a ship of this kind is fit for the waters of a ring. */
export function fitFor(kind: ShipKind, ring: number): boolean {
  return ring <= RINGS[SHIP_KINDS[kind].waters];
}

/** Whether a ship is fit for the waters at a sea position. Off the sea: no. */
export function fitAt(kind: ShipKind, p: SeaPos): boolean {
  const r = regionAt(p);
  return r !== null && fitFor(kind, ringOf(r));
}

// ──────────────────────────────────────────────────────────── the flagship ──

export function flagshipOf(state: Pick<EmpireState, 'ships'>): ShipState | null {
  return state.ships.find((s) => s.role === 'flagship') ?? null;
}

/**
 * A new ship joins the empire (the skiff at its boathouse, a ship launched from a yard). The first is the
 * flagship; one bigger than the flagship replaces it, and the old flagship becomes a trader.
 */
export function addShip(state: Pick<EmpireState, 'ships'>, kind: ShipKind, from: RegionId, at: SeaPos, heading: number): ShipState {
  const id = state.ships.reduce((m, s) => Math.max(m, s.id), 0) + 1;
  const flag = flagshipOf(state);
  let role: ShipState['role'] = 'trader';
  if (!flag) role = 'flagship';
  else if (SHIP_KINDS[kind].size > SHIP_KINDS[flag.kind].size) {
    role = 'flagship';
    flag.role = 'trader';
    delete flag.route;
  }
  const ship: ShipState = { id, kind, role, from, at: { ...at }, heading };
  state.ships.push(ship);
  return ship;
}

/** The empire has a boathouse on home at Hamlet or above and no skiff yet: one is due (design 8.2). */
export function skiffDue(state: Pick<EmpireState, 'ships' | 'rank'>, boathouseOnHome: boolean): boolean {
  return boathouseOnHome && state.rank >= 1 && !state.ships.some((s) => s.kind === 'skiff');
}

// ─────────────────────────────────────────────────────────────── inking ──

/** The regions a ship of this kind sees from a sea position: its own and those within its sight. */
export function seenFrom(kind: ShipKind, p: SeaPos): RegionId[] {
  const r = regionAt(p);
  if (r === null) return [];
  return [r, ...neighbours(r, SHIP_KINDS[kind].sight)];
}

/** Inks what a ship sees from where it is. Returns the regions inked just now (nearest first). */
export function inkFrom(state: Pick<EmpireState, 'inked'>, kind: ShipKind, p: SeaPos): RegionId[] {
  const have = new Set(state.inked);
  const r = regionAt(p);
  const fresh = seenFrom(kind, p).filter((id) => !have.has(id));
  if (r !== null) fresh.sort((a, b) => chebyshev(a, r) - chebyshev(b, r) || a - b);
  for (const id of fresh) state.inked.push(id);
  return fresh;
}

/** A sound lighthouse in a region of the player's inks the regions within two of it (design 8.1). */
export function inkFromLighthouse(state: Pick<EmpireState, 'inked'>, region: RegionId): RegionId[] {
  const have = new Set(state.inked);
  const fresh = [region, ...neighbours(region, 2)].filter((id) => !have.has(id));
  for (const id of fresh) state.inked.push(id);
  return fresh;
}

function chebyshev(a: RegionId, b: RegionId): number {
  const S = 25;
  return Math.max(Math.abs((a % S) - (b % S)), Math.abs(Math.floor(a / S) - Math.floor(b / S)));
}

// ─────────────────────────────────────────────────────────────── routes ──

/** A region's quay, if it has one: the first quay purse's anchor (its key is `quay@<anchor>`). */
function quayOf(state: EmpireState, region: RegionId): string | null {
  const p = state.regions[region]?.purses.find((x) => x.key.startsWith('quay@') && !x.orphanAt);
  return p ? p.key.slice('quay@'.length) : null;
}

/** How much a region's quays are worth to a trader choosing where to go (coins an hour), 0 with none. */
function quayWorth(state: EmpireState, chart: Chart, region: RegionId): number {
  if (chart.regions[region]!.bounty === 'port') return FOREIGN_QUAY_WORTH;
  let worth = 0;
  for (const p of state.regions[region]?.purses ?? []) if (p.key.startsWith('quay@') && !p.orphanAt) worth += Math.max(p.rate, 1);
  return worth;
}

/** Squares between two regions' middles. */
export function routeSquares(a: RegionId, b: RegionId): number {
  const p = middleOf(a), q = middleOf(b);
  return Math.hypot(p.sx - q.sx, p.sz - q.sz);
}

/**
 * Where a trader goes: the richest other quay it can reach in its waters, a foreign port or one of the
 * player's, nearest first among equals; null (moored) when there is none, or its own island has no quay.
 */
export function chooseRoute(state: EmpireState, chart: Chart, ship: ShipState): RegionId | null {
  if (SHIP_KINDS[ship.kind].cargo === 0 || !quayOf(state, ship.from)) return null;
  let best: RegionId | null = null;
  let bestWorth = 0;
  const candidates = new Set<RegionId>(Object.keys(state.regions).map(Number));
  for (const r of chart.regions) if (r.bounty === 'port' && state.inked.includes(r.id)) candidates.add(r.id);
  for (const id of [...candidates].sort((a, b) => a - b)) {
    if (id === ship.from || !fitFor(ship.kind, chart.regions[id]!.ring)) continue;
    const worth = quayWorth(state, chart, id);
    if (worth <= 0) continue;
    if (worth > bestWorth || (worth === bestWorth && best !== null && routeSquares(ship.from, id) < routeSquares(ship.from, best))) {
      best = id;
      bestWorth = worth;
    }
  }
  return best;
}

/** What one call pays at one of the player's quays (before doubling). */
export function callPay(chart: Chart, kind: ShipKind, from: RegionId, to: RegionId): number {
  const base = (routeSquares(from, to) / TRADE.perSquares) * SHIP_KINDS[kind].cargo;
  const differ = chart.regions[from]!.bounty !== chart.regions[to]!.bounty;
  return base * (differ ? BOUNTY_BONUS : 1);
}

/** Seconds of one whole round trip: out, loading, back, loading. */
export function cycleSeconds(kind: ShipKind, from: RegionId, to: RegionId): number {
  return (2 * routeSquares(from, to)) / SHIP_KINDS[kind].speed + 2 * LOADING_S;
}

/** The round trip's marks as fractions of it: arrives out, leaves out, arrives home (then leaves home at 1). */
function marks(kind: ShipKind, from: RegionId, to: RegionId): [arriveOut: number, leaveOut: number, arriveHome: number] {
  const total = cycleSeconds(kind, from, to);
  const sail = routeSquares(from, to) / SHIP_KINDS[kind].speed / total;
  const load = LOADING_S / total;
  return [sail, sail + load, 2 * sail + load];
}

/**
 * A trader's way between two islands: from the corner of the channels of its own region nearest the other,
 * along the channels (open water by the chart's promise: no island, skerry, dock or reef is ever there), to
 * the corner of the other's region nearest it. It lies at those corners while it loads.
 */
export function traderWay(from: RegionId, to: RegionId): SeaPos[] {
  const corners = (id: RegionId): SeaPos[] => {
    const c = cornerOf(id);
    return [c, { sx: c.sx + REGION, sz: c.sz }, { sx: c.sx, sz: c.sz + REGION }, { sx: c.sx + REGION, sz: c.sz + REGION }];
  };
  const pick = (list: SeaPos[], toward: SeaPos): SeaPos => list.reduce((a, b) => (Math.hypot(b.sx - toward.sx, b.sz - toward.sz) < Math.hypot(a.sx - toward.sx, a.sz - toward.sz) ? b : a));
  const a = pick(corners(from), middleOf(to));
  const b = pick(corners(to), a);
  const way = [a];
  if (a.sx !== b.sx && a.sz !== b.sz) way.push({ sx: b.sx, sz: a.sz });
  if (a.sx !== b.sx || a.sz !== b.sz) way.push(b);
  return way;
}

/** The point and heading a fraction `f` (0 to 1) along a way. */
function along(way: SeaPos[], f: number): { at: SeaPos; heading: number } {
  const lens = [0];
  for (let i = 1; i < way.length; i++) lens.push(lens[i - 1]! + Math.hypot(way[i]!.sx - way[i - 1]!.sx, way[i]!.sz - way[i - 1]!.sz));
  const L = lens[lens.length - 1]!;
  const s = Math.max(0, Math.min(1, f)) * L;
  let i = 1;
  while (i < way.length - 1 && lens[i]! < s) i++;
  const p = way[Math.max(0, i - 1)]!, q = way[Math.min(way.length - 1, i)]!;
  const k = L > 0 && lens[i]! > lens[i - 1]! ? (s - lens[i - 1]!) / (lens[i]! - lens[i - 1]!) : 0;
  return { at: { sx: p.sx + (q.sx - p.sx) * k, sz: p.sz + (q.sz - p.sz) * k }, heading: q.sx === p.sx && q.sz === p.sz ? 0 : headingOf(q.sx - p.sx, q.sz - p.sz) };
}

/** Where a trader is now on its route (along the channels, traderWay), and its heading. */
export function traderAt(ship: ShipState): { at: SeaPos; heading: number; sailing: boolean } {
  const route = ship.route;
  if (!route) return { at: ship.at, heading: ship.heading, sailing: false };
  const [out, leave, home] = marks(ship.kind, ship.from, route.to);
  const way = traderWay(ship.from, route.to);
  const back = [...way].reverse();
  if (route.leg < out) return { ...along(way, route.leg / out), sailing: true };
  if (route.leg < leave) return { ...along(way, 1), sailing: false };
  if (route.leg < home) return { ...along(back, (route.leg - leave) / (home - leave)), sailing: true };
  return { ...along(back, 1), sailing: false };
}

/** A heading in CameraPose.yaw's convention (0 north, −z; 90 west, −x) for a direction on the sea. */
export function headingOf(dx: number, dz: number): number {
  const deg = (Math.atan2(-dx, -dz) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/** The direction (unit, sea axes) of a heading. */
export function directionOf(heading: number): [dx: number, dz: number] {
  const r = (heading * Math.PI) / 180;
  return [-Math.sin(r), -Math.cos(r)];
}

// ───────────────────────────────────────────────────────────── voyages ──

export interface ShipCall {
  ship: number;
  region: RegionId;
  /** Coins put in the chest (0 at a foreign port, or when the chest could take nothing). */
  coins: number;
  foreign: boolean;
}

/** The harbour chest of a region's quay: its purse, made when first needed. */
function chestOf(state: EmpireState, region: RegionId, now: number): PurseState | null {
  const anchor = quayOf(state, region);
  const entry = state.regions[region];
  if (anchor === null || !entry) return null;
  const key = `chest@${anchor}`;
  let p = entry.purses.find((x) => x.key === key);
  if (!p) {
    p = { key, amount: 0, t: now, rate: 0, cap: 0, since: state.play };
    entry.purses.push(p);
  }
  return p;
}

/** Coins an hour the player's routes bring to a region's chest: its cap is CHEST_HOURS of that. */
function chestHourly(state: EmpireState, chart: Chart, region: RegionId): number {
  let hourly = 0;
  for (const s of state.ships) {
    if (s.role !== 'trader' || !s.route) continue;
    const ends = [s.from, s.route.to].filter((r) => r === region && chart.regions[r]!.bounty !== 'port');
    if (!ends.length) continue;
    // A home call pays double when the far end is a foreign port.
    const double = chart.regions[s.route.to]!.bounty === 'port' ? TRADE.afterForeign : 1;
    hourly += (callPay(chart, s.kind, s.from, s.route.to) * double * 3600) / cycleSeconds(s.kind, s.from, s.route.to);
  }
  return hourly;
}

/**
 * Moves every trader on to clock time `now` (the ledger's tick; time away included). Traders with no
 * route are given one if there is one now. Pays each call into its quay's chest. A clock that went
 * backwards counts as no time. Returns the calls made, oldest first.
 */
export function advanceShips(state: EmpireState, chart: Chart, now: number): ShipCall[] {
  const calls: ShipCall[] = [];
  for (const ship of state.ships) {
    if (ship.role !== 'trader') continue;
    if (!ship.route) {
      const to = chooseRoute(state, chart, ship);
      if (to === null) continue;
      ship.route = { to, leg: 0, t: now };
    }
    voyage(state, chart, ship, now, calls);
    const p = traderAt(ship);
    ship.at = p.at;
    ship.heading = p.heading;
  }
  return calls;
}

function voyage(state: EmpireState, chart: Chart, ship: ShipState, now: number, calls: ShipCall[]): void {
  const route = ship.route!;
  let elapsed = Math.max(0, now - route.t) / 1000;
  route.t = Math.max(route.t, now);
  for (let guard = 0; guard < 10_000 && elapsed > 0; guard++) {
    const total = cycleSeconds(ship.kind, ship.from, route.to);
    const [out, , home] = marks(ship.kind, ship.from, route.to);
    // The next call: arriving out, or arriving home (out again on the next round once past home).
    const next = route.leg < out ? out : route.leg < home ? home : 1 + out;
    const need = (next - route.leg) * total;
    if (elapsed < need) {
      route.leg += elapsed / total;
      return;
    }
    const atHome = next === home;
    const region = atHome ? ship.from : route.to;
    const mark = next >= 1 ? next - 1 : next;
    let coins = 0;
    const foreign = chart.regions[region]!.bounty === 'port';
    if (foreign) route.owed = true;
    else {
      const chest = chestOf(state, region, now);
      if (chest) {
        chest.cap = CHEST_HOURS * chestHourly(state, chart, region);
        const room = chest.cap - chest.amount;
        if (room <= 1e-6) {
          // The chest is full: the ship lies off that quay until it is emptied; the time waited is not sailed.
          route.leg = Math.max(0, mark - 1e-9);
          return;
        }
        coins = Math.min(room, callPay(chart, ship.kind, ship.from, route.to) * (atHome && route.owed ? TRADE.afterForeign : 1));
        chest.amount += coins;
        chest.t = now;
      }
      if (atHome) route.owed = false;
    }
    route.leg = mark;
    elapsed -= need;
    calls.push({ ship: ship.id, region, coins, foreign });
    // Home again: the game may have found a richer quay meanwhile.
    if (atHome) {
      const better = chooseRoute(state, chart, ship);
      if (better !== null && better !== route.to) {
        route.to = better;
        route.leg = marks(ship.kind, ship.from, better)[2];
      }
    }
  }
}

/** The home region (re-exported for callers that only import ships). */
export { HOME };
