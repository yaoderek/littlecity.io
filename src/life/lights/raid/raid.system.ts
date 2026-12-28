// Raiders out of the mist (design 11.1, 11.3; docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
// The rules decide when raiders come and how many (`raid { id, ships, raiders, from, warned, landsIn }`,
// as the sails leave the mist); this plays it with the base game's raid (src/life/raid): one longship to
// each of `ships`, the band shared out among them, each coming in from the mist at `from` (./voyage.ts)
// and lying on the horizon for what is left of the warning, so the bow touches the sand about `landsIn`
// seconds on. A friendly town's warning rings the bell at once. They land for the treasury (the biggest
// earner, else the flag), torches out; the town's people, its cannons and the fire brigade answer as the
// base game's do. Each longship carries the raid's gold (src/life/raid/gold.ts): its hull takes HULL hits
// (a ball or a bolt one, a bomb two), and a ship that gets away with sacks aboard has stolen.
//
// A raider thrown by the Hand, blown off his feet or struck by lightning is out of the raid: once up again
// he runs for the sea and swims off.
//
// When every ship's raid is over (sunk, driven off, away, or cut short) the rules are told once:
// `raidOver(id, { repelled, burnt, stolen })` (./ledger.ts). Nothing is kept: a page closed mid-raid leaves
// the rules to close it themselves (with nothing lost), and nothing plays twice.

import { keyX, keyY, keyZ, withScanBox, type CellKey } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import type { EmpireEvents, RaidSaid } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { throwerOf } from '@/life/mischief/thrown.system';
import type { Person } from '@/life/people/crowd';
import { RaidGold, type RaidEmpire } from '@/life/raid/gold';
import type { Raid } from '@/life/raid/raid';
import { raidsOf, type Summon } from '@/life/raid/raids';
import { raidField, townHeart } from '@/life/raid/site';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinUninhabitable } from '@/world/damage';
import { defenceOf, type DefenceEmpire } from './empire';
import { RaidLedger, reportOf, type Outcome, type RaidReport } from './ledger';
export type { RaidReport } from './ledger';
import { mooredColumns, wrecksBy } from './moored';
import { clearOfWrecks } from './voyage';
import { contentOf } from '@/empire/lights/shared/content';
import births from '../births/births.rules';
import { empireOf } from '../empire';
import { clearLandOf } from '../shore/clear';
import { atHelm } from '../at-helm/at-helm';
import { hushPassing } from '../tag/passing';
import { appView } from '../view';
import { raiderOf } from '../fighting/raiders';
import { RAID as PLAN } from '@/empire/lights/fighting/tuning';
import { buildingsNear, dropKept, keepFrame, keepRaid, keptState, outcomeFor, raidPlaceOf, sayWarning, scriptFor, stopRaider, stopShip, type Kept, type KeptState, type KeptTimes } from './kept';
import { goldBy, handOver, runawayOf, sacks, tellLanding, townAttackOf, type Runaway } from './robbed';
import { cellsOfKind } from '@/world/standing';
import { damagedCells } from '@/resolve/ruins';

export type RaidEvent = EmpireEvents['raid'];

/** Hits a raid's longship takes before it goes down: scorched, burning, sunk. */
export const HULL = 3;
/** A raider swimming off is out of sight this far out (cells). */
const SWIM_OUT = 14;
/** How far apart the longships of one raid come out of the mist (cells). */
const FLEET_GAP = 5;
/** Seconds a raid waits for the town to be ready (its plans and walking graph) before it is called off with nothing lost. */
const WAIT_MOST = 20;
/** Coins in a looter's sack (only drawn: the rules take the gold). */
const SACK = 10;
/**
 * A raid is planned in a box this many columns either side of the treasury (the scan box, as a district
 * is resolved): the ships' ways are sought over its water, not the whole wide map (a frame's work, not half
 * a second's).
 */
const PLAN_REACH = 44;
/** Stage 3 join: a landing counts as the player's shore within this many columns of the player's own clear land. */
const OWN_SHORE = 3;
/** (03b) A kept raid's way in: its last this many cells, in sight off the landing shore from the bell. */
const WAY_SEEN = 34;
/** (03b) The view is on the home town while its middle is within this many columns of her own land. */
const HOME_NEAR = 14;

/** (Fighting 26b) How much of her way in is seen when she lands in `landsIn` seconds: all of it from the bell, less when a scene brings her sooner. */
export const seenWay = (landsIn: number): number => WAY_SEEN * Math.min(1, landsIn / PLAN.unwarnedLead);

/** A landing on her own shore: within OWN_SHORE columns of land `clear` says is hers. */
export function ownShore(clear: (x: number, z: number) => boolean): (x: number, z: number) => boolean {
  return (x, z) => {
    for (let dz = -OWN_SHORE; dz <= OWN_SHORE; dz++) for (let dx = -OWN_SHORE; dx <= OWN_SHORE; dx++) if (clear(Math.floor(x) + dx, Math.floor(z) + dz)) return true;
    return false;
  };
}

/** Runs `fn` with the box a raid on a town about `c` is planned in as the scan box. */
export function inPlanBox<T>(c: { x: number; z: number }, fn: () => T): T {
  return withScanBox(Math.floor(c.x) - PLAN_REACH, Math.floor(c.z) - PLAN_REACH, Math.floor(c.x) + PLAN_REACH, Math.floor(c.z) + PLAN_REACH, fn);
}

/** What the defence of a stage holds, for the shell's dev handle and the tests. */
export interface LightsRaids {
  /** Plays a raid as the rules' event would (a dev handle; an id the rules do not know is never reported to them). */
  play(e: RaidEvent): void;
  /**
   * Nations (Stage 5a, marked): a nation's assault, sailed by the Nations owner from their harbour to `e.from` (inside
   * the plan box round the town), played from there as a raid (up to five ships). Its end goes to `hooks.over`
   * (the shell's `assaultOver`), never to `raidOver`; `hooks.made` hears each ship as it comes under way here (the
   * Nations owner's own longship at `e.from` is let go then); nothing made at all: `over` at once, nothing lost.
   */
  assault(e: RaidEvent, hooks: AssaultHooks): void;
  /** The rules raids under way here. */
  readonly under: number[];
  /** What was reported, newest last (for tests and the console). */
  readonly reports: { id: number; report: RaidReport }[];
  /** (03b) Each kept raid's times as they happened: bell, keel, horn, pushed off, end line (seconds after the bell). */
  readonly times: readonly KeptTimes[];
}

interface State {
  stage: LifeStage;
  empire: DefenceEmpire | null;
  off: () => void;
  ledger: RaidLedger;
  /** Raids heard and not yet all sent (a ship a frame; or the town not ready yet). */
  waiting: Fleet[];
  /** The base raids that are ours, by rules raid id. */
  ours: WeakMap<Raid, number>;
  /** Buildings already ruined when each raid began (not counted as its burning). */
  before: Map<number, Set<StructureId>>;
  /** Raids played from the dev handle (never reported to the rules). */
  dev: Set<number>;
  /** Nations (Stage 5a): assaults under way here, by their id here (the rules' assault id, negated). */
  assaults: Map<number, AssaultHooks>;
  /** People of a band who are (or were just) off their feet. */
  knocked: WeakSet<Person>;
  reports: { id: number; report: RaidReport }[];
  /** (03b) The raids kept to their plans; their ends are the plan's, never the ledger's. */
  kept: KeptState;
  planned: Set<number>;
  /** (03b) The view is away from the home town (the raids held). */
  away: boolean;
  lookIn: number;
  /** (Fighting 34) The longship off with her gold, till the rules sail it. */
  runaway: Runaway | null;
}

/** Nations (Stage 5a): what the Nations owner hears of an assault played here. */
export interface AssaultHooks {
  made?(k: number): void;
  over(r: RaidReport): void;
}

const handles = new WeakMap<LifeStage, LightsRaids>();
/** The defence's raids on this stage (once its system runs with an empire), or null. */
export function lightsRaidsOf(stage: LifeStage): LightsRaids | null {
  return handles.get(stage) ?? null;
}

/** The buildings (not trees) that are ruins now, or burning. */
function ruinedNow(stage: LifeStage, shape: ShapePlan): Set<StructureId> {
  const out = new Set<StructureId>();
  const building = (sid: StructureId | undefined): sid is StructureId => {
    const kind = sid === undefined ? undefined : shape.structures.get(sid)?.kind;
    return kind !== undefined && Boolean(KINDS[kind as keyof typeof KINDS]?.building);
  };
  for (const cell of damagedCells(shape.world)) {
    if (!ruinUninhabitable(shape.world.blocks.get(cell)!.ruin)) continue;
    const sid = shape.structureAt.get(cell);
    if (building(sid)) out.add(sid);
  }
  for (const f of mischiefOf(stage).engine.burning()) if (building(f.structure)) out.add(f.structure);
  return out;
}

/** Where the treasury is: the biggest earner's door, else the flag, else null (the raid's own choice: the town hall, the biggest house). */
export function treasuryOf(e: Pick<DefenceEmpire, 'producers'>, shape: ShapePlan): CellKey | null {
  let best: { at: CellKey; rate: number } | null = null;
  for (const p of e.producers()) if (p.kind !== 'route' && (!best || p.rate > best.rate)) best = { at: p.at, rate: p.rate };
  if (best) return best.at;
  return cellsOfKind(shape.world, 'flag').find((c) => !shape.world.blocks.get(c)!.ruin) ?? null;
}

/** The band of ship `k` of `ships` when `raiders` come in all (the first ships take one more each when it does not divide). */
export function bandOf(raiders: number, ships: number, k: number): number {
  const n = Math.max(1, Math.floor(raiders));
  const s = Math.max(1, Math.floor(ships));
  return Math.max(1, Math.floor(n / s) + (k < n % s ? 1 : 0));
}

/** Where ship `k` comes out of the mist: beside the first, across the way in. */
export function fleetFrom(from: { x: number; z: number }, toward: { x: number; z: number }, k: number): { x: number; z: number } {
  if (k === 0) return from;
  const dx = toward.x - from.x, dz = toward.z - from.z;
  const l = Math.hypot(dx, dz) || 1;
  const side = (k % 2 === 1 ? 1 : -1) * FLEET_GAP * Math.ceil(k / 2);
  return { x: from.x - (dz / l) * side, z: from.z + (dx / l) * side };
}

/** The raid is over (its last ship in): the rules are told, once. No ship ever came: nothing lost. */
function report(st: State, id: number, outcomes: readonly Outcome[]): void {
  if (st.planned.has(id)) return;
  const shape = raidsOf(st.stage).shape;
  const before = st.before.get(id) ?? new Set();
  st.before.delete(id);
  let burnt = 0;
  if (shape && outcomes.length > 0) for (const sid of ruinedNow(st.stage, shape)) if (!before.has(sid)) burnt++;
  const r = reportOf(outcomes, burnt);
  st.reports.push({ id, report: r });
  if (st.dev.delete(id)) return;
  // (Nations, Stage 5a: an assault's end is the nation's, `assaultOver`, through its hooks.)
  const a = st.assaults.get(id);
  if (a) {
    st.assaults.delete(id);
    a.over(r);
    return;
  }
  st.empire?.raidOver(id, r);
}

/** One of a raid's ships is over. */
function shipOver(st: State, id: number, how: Outcome): void {
  const outcomes = st.ledger.end(id, how);
  if (outcomes) report(st, id, outcomes);
}

/** A raid of the rules being put under way, a ship a frame (planning a ship's way is a frame's work). */
interface Fleet {
  e: RaidEvent;
  dev: boolean;
  /** Seconds waited for the town to be ready. */
  waited: number;
  ships: number;
  /** The next ship to send. */
  k: number;
  made: Raid[];
  treasury: CellKey | null;
  centre: { x: number; z: number };
  /** (Fighting 26b) The columns under the ships lying by the town as it began (./moored.ts). */
  lying: readonly number[];
  /** (03b) The stage's clock when the rules sent it; its plan, once made at the first longship (null: played as before). */
  at: number;
  kept: Kept | null;
  /** (03b) Kept to a plan: a rules raid, or the dev handle's (never a nation's assault). */
  keep: boolean;
}

/**
 * Sends the fleet's next ship. True when the fleet is all sent (or can never be: called off); false while
 * it is still being sent, or waits for the town (its plans and walking graph) to be ready.
 */
function sendNext(st: State, f: Fleet): boolean {
  const raids = raidsOf(st.stage);
  const shape = raids.shape;
  if (!shape || !raids.dressing || !raids.start || !st.empire) return false;
  const e = f.e;
  if (f.k === 0) {
    // The first ship: the treasury chosen, the ruins standing counted (not this raid's), the ledger opened.
    if (!st.ledger.begin(e.id, f.ships)) return true;
    if (f.dev) st.dev.add(e.id);
    f.treasury = treasuryOf(st.empire, shape);
    const at = f.treasury === null ? null : { x: keyX(f.treasury) + 0.5, z: keyZ(f.treasury) + 0.5 };
    f.centre = at ?? townHeart(shape) ?? e.from;
    st.before.set(e.id, ruinedNow(st.stage, shape));
    f.lying = mooredColumns(st.stage);
  }
  const k = f.k++;
  const treasury = f.treasury;
  const at = treasury === null ? null : { x: keyX(treasury) + 0.5, z: keyZ(treasury) + 0.5 };
  const from = fleetFrom(e.from, at ?? f.centre, k);
  let hold = 0;
  let tail = 0;
  const made: Raid[] = [];
  // (Fighting 48: their sails come up out of her sight.)
  const now = empireOf(st.stage), eyes = now ? contentOf(now, births) : null;
  // (Stage 3 join: they land only on the player's own shore, within a few columns of land the player's light
  // clears; never a survivor town's, which once drew them when the player's town had no beach to walk up from.)
  const own = clearLandOf(st.stage);
  const landOk = own ? ownShore(own) : undefined;
  const ask = (near: { x: number; z: number } | null): Summon => ({
    at: near,
    kind: 'landing',
    reachable: true,
    ...(landOk ? { landOk } : {}),
    band: bandOf(e.raiders, f.ships, k),
    keepOff: f.lying,
    route: (site, extra) => {
      // (Fighting 26b: her way in keeps clear of what the site was planned clear of: the ships lying there, the longships before her.)
      const way = clearOfWrecks(site, (more) => raidField(shape, [...extra, ...more]), wrecksBy(st.stage, shape, f.centre.x, f.centre.z), from, e.landsIn, f.keep ? seenWay(e.landsIn) : undefined, eyes ? (x, z) => eyes.inSight(x, z) : undefined);
      hold = way.hold;
      tail = way.tail;
      return way.site;
    },
    made: (raid) => {
      raid.holdFor = hold;
      raid.swimOut = SWIM_OUT;
      const gold: RaidEmpire = {
        purses: () => (treasury === null ? [] : [{ key: 'treasury', at: treasury, amount: 100 }]),
        raid: {
          take: () => SACK,
          lost: () => {},
          ended: (how) => {
            // (03b) A longship of a kept raid sunk: the plan is told; the raid's end is the plan's.
            if (how === 'sunk' && f.kept) stopShip(st.kept, f.kept, k);
            shipOver(st, e.id, how);
          },
        },
      };
      raid.gold = new RaidGold(gold, { hull: HULL, warning: e.landsIn, limit: 0 }, st.stage, raid);
      st.ours.set(raid, e.id);
      if (f.keep) keepTo(st, f, raid, k, tail);
      made.push(raid);
    },
  });
  // Planned in a box round the town; near the treasury, else wherever a longship can land at all.
  const c = f.centre;
  inPlanBox(c, () => {
    if (raids.summon(ask(at)) !== null && at !== null) raids.summon(ask(null));
  });
  const ship = made[0];
  if (ship) {
    f.made.push(ship);
    st.assaults.get(e.id)?.made?.(k);
    // A friendly town sent word: the bell, as the first sail leaves the mist. (03b: a kept raid's bell is its plan's.)
    if (f.made.length === 1 && e.warned && !f.kept) {
      const l = ship.site.landings[0]!;
      raids.emit({ type: 'bell', x: l.x, z: l.z });
    }
  } else {
    // No beach this longship could reach: it turned back in the mist.
    const outcomes = st.ledger.less(e.id);
    if (outcomes) report(st, e.id, outcomes);
  }
  return f.k >= f.ships;
}

/**
 * (03b) The first longship plans the raid (`planRaid`, from her buildings near the beach it found); every
 * longship then plays the plan's times (src/life/raid/raid.ts `useScript`).
 */
function keepTo(st: State, f: Fleet, raid: Raid, k: number, tail: number): void {
  const raids = raidsOf(st.stage);
  const shape = raids.shape;
  if (!f.kept && k === 0 && shape && st.empire) {
    const landing = raid.site.landings[0], l = raid.site.beached ?? landing;
    if (!l) return;
    const beach = { x: l.x, z: l.z };
    const kind = raiderOf(st.empire, f.e.id)?.shape;
    // (Fighting 34) They rob what earns most within their reach; her Walls hold them up, her people may drive them off.
    const near = buildingsNear(shape, beach, ruinedNow(st.stage, shape));
    const gold = f.e.first ? null : goldBy(st.stage, st.empire, landing ? { ...beach, y: keyY(landing.cell) } : beach, near);
    const met = gold ? townAttackOf(st.empire)?.hinder(f.e.id, beach, gold) : null;
    f.kept = keepRaid(st.kept, {
      id: f.e.id,
      seed: (raid.seed ^ (f.e.id * 7919)) >>> 0,
      first: f.e.first === true,
      raiders: f.e.raiders,
      ships: f.ships,
      beach,
      buildings: near,
      treasury: gold,
      ...(met ?? {}),
      warned: f.e.warned,
      ...(kind ? { kind } : {}),
      // (Fighting 26b: under the bell's lead, as a scene asks, the bell was that long ago.)
      bellAt: f.at + f.e.landsIn - PLAN.unwarnedLead,
    });
    st.planned.add(f.e.id);
  }
  const kept = f.kept;
  if (!kept || k >= kept.ships.length) return;
  raid.holdFor = 0;
  raid.useScript(scriptFor(st.kept, kept, k, tail), kept.bands[k]!.length);
  kept.ships[k] = raid;
}

/** (03b) The kept raid ship `raid` belongs to, and which of its ships she is. */
function keptOf(st: State, raid: Raid): { kept: Kept; ship: number } | null {
  for (const f of st.kept.raids) {
    const ship = f.ships.indexOf(raid);
    if (ship >= 0) return { kept: f, ship };
  }
  return null;
}

/** (03b) The bell: once, at the plan's 0, by the first longship's beach. */
function ringBell(st: State, k: Kept): void {
  const b = k.plan.input.beach;
  raidsOf(st.stage).emit({ type: 'bell', x: b.x, z: b.z });
}

/** (03b) The plan's end: the rules are told its outcome once; their end line is said. */
function keptOver(st: State, k: Kept): readonly RaidSaid[] | null {
  const o = outcomeFor(k);
  const r: RaidReport = { repelled: o.burnt.length === 0 && !o.stolen, burnt: o.burnt.length, stolen: o.stolen };
  st.reports.push({ id: k.id, report: r });
  if (st.dev.delete(k.id)) return null;
  const loss = st.empire?.raidOver(k.id, o) ?? null;
  // (Fighting 34) Her gold runs for the sea now, and the line at the top has the sum: not said twice.
  const chase = townAttackOf(st.empire)?.now?.loot;
  if (!chase) return loss?.said ?? null;
  st.runaway = runawayOf(k);
  return loss?.said?.flatMap((x) => (x.key !== 'raid.lost' ? [x] : x.vars.burnt ? [{ ...x, vars: { ...x.vars, gold: 0 } }] : [])) ?? null;
}

/** The rules' hold on raids (a test's fake empire may have none). */
const holding = (e: DefenceEmpire): ((why: string, on: boolean) => void) | null => {
  const h = (e as { holdRaids?: (why: string, on: boolean) => void }).holdRaids;
  return typeof h === 'function' ? h.bind(e) : null;
};

/** (03b) Nothing runs unseen: while the view is on another island or at sea, no raid sets out. */
function watchAway(st: State, dt: number): void {
  st.lookIn -= dt;
  if (st.lookIn > 0 || !st.empire) return;
  st.lookIn = 0.5;
  const v = appView();
  const own = clearLandOf(st.stage);
  let away = false;
  const ray = v?.screenToRay && v.canvas ? v.screenToRay(v.canvas.clientWidth / 2, v.canvas.clientHeight / 2) : null;
  if (ray && own && ray.dir[1]! < -0.05) {
    const t = (1 - ray.origin[1]!) / ray.dir[1]!;
    const x = ray.origin[0]! + ray.dir[0]! * t, z = ray.origin[2]! + ray.dir[2]! * t;
    away = true;
    for (let dz = -HOME_NEAR; dz <= HOME_NEAR && away; dz += 2) for (let dx = -HOME_NEAR; dx <= HOME_NEAR; dx += 2) if (own(Math.floor(x) + dx, Math.floor(z) + dz)) {
      away = false;
      break;
    }
  }
  if (away !== st.away) {
    st.away = away;
    holding(st.empire)?.('away', away);
  }
}

/** A raider thrown, blown off his feet or struck is out of the raid: up again, he runs for the sea. */
function knockedOut(st: State): void {
  const raids = raidsOf(st.stage);
  const thrower = throwerOf(st.stage);
  const board = raids.board;
  if (!thrower || !board) return;
  for (const raid of raids.list) {
    if (!st.ours.has(raid) || raid.ended) continue;
    for (const r of raid.raiders) {
      const p = r.person;
      if (!p) continue;
      if (thrower.thrown.has(p)) {
        st.knocked.add(p);
        continue;
      }
      if (!st.knocked.has(p) || r.where !== 'ashore' || r.routed) continue;
      st.knocked.delete(p);
      const kk = keptOf(st, raid);
      if (kk) stopRaider(st.kept, kk.kept, kk.ship, r.i, 'sea');
      r.routed = true;
      r.cry = 0;
      if (board.plans.has(p)) board.drop(p);
      board.crowd.rethink(p);
    }
  }
}

const fleet = (st: State, e: RaidEvent, dev: boolean, most = 3, keep = true): Fleet => ({ e, dev, waited: 0, ships: Math.max(1, Math.min(most, Math.floor(e.ships))), k: 0, made: [], treasury: null, centre: e.from, lying: [], at: st.kept.clock, kept: null, keep });

/** (03b) A rules raid heard: a friendly town's warning is said at once. */
function heard(st: State, ev: RaidEvent, dev: boolean): void {
  if (ev.warned && ev.warnedBy) sayWarning(st.kept, ev.warnedBy);
  st.waiting.push(fleet(st, ev, dev));
}

function attach(st: State, e: DefenceEmpire | null): void {
  if (e === st.empire) return;
  st.off();
  st.off = () => {};
  st.empire = e;
  if (!e) {
    handles.delete(st.stage);
    return;
  }
  st.off = e.on('raid', (ev) => heard(st, ev, false));
  handles.set(st.stage, {
    play: (ev) => heard(st, ev, true),
    // (Nations, Stage 5a: an assault's id is kept apart from the raids' by its sign.)
    assault: (ev, hooks) => {
      const id = -Math.abs(ev.id);
      st.assaults.set(id, hooks);
      st.waiting.push(fleet(st, { ...ev, id }, false, 5, false));
    },
    get under() {
      return st.ledger.under;
    },
    get reports() {
      return st.reports;
    },
    get times() {
      return st.kept.times;
    },
  });
}

export default defineSystem<State>({
  id: 'lights.raid',
  // After the raid (26) and its guns (27): its ships have moved this frame.
  order: 28,
  create(ctx) {
    // (Fighting 26b) While a raid is on, in the town's view, only the raid speaks: no whale is told of over it.
    hushPassing(ctx.stage, () => !atHelm() && raidPlaceOf(ctx.stage) !== null);
    return { stage: ctx.stage, empire: null, off: () => {}, ledger: new RaidLedger(), waiting: [], ours: new WeakMap(), before: new Map(), dev: new Set(), assaults: new Map(), knocked: new WeakSet(), reports: [], kept: keptState(ctx.stage), planned: new Set(), away: false, lookIn: 0, runaway: null };
  },
  update(st, dt, _signals, ctx) {
    attach(st, defenceOf(ctx.stage));
    if (!st.empire) return;
    keepFrame(st.kept, dt, raidsOf(st.stage).shape, (k) => ringBell(st, k), (k) => keptOver(st, k));
    watchAway(st, dt);
    // One ship a frame, the oldest raid first.
    const f = st.waiting[0];
    if (f) {
      f.waited += dt;
      if (sendNext(st, f)) st.waiting.shift();
      else if (f.k === 0 && f.waited >= WAIT_MOST) {
        // Never got under way (the town was never ready): called off, nothing lost.
        st.waiting.shift();
        if (st.ledger.begin(f.e.id, 0)) {
          if (f.dev) st.dev.add(f.e.id);
          report(st, f.e.id, []);
        }
      }
    }
    knockedOut(st);
    const api = townAttackOf(st.empire);
    for (const k of st.kept.raids) if (!k.over) sacks(k, st.kept.clock - k.bellAt);
    tellLanding(st.stage, api, (raid) => st.ours.has(raid) && raid !== st.runaway?.raid, HULL);
    if (st.runaway && handOver(st.stage, api, st.runaway, dt, HULL)) st.runaway = null;
  },
  dispose(st) {
    st.off();
    if (st.away && st.empire) holding(st.empire)?.('away', false);
    dropKept(st.stage);
    hushPassing(st.stage, null);
    handles.delete(st.stage);
  },
});
