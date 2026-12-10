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

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import type { EmpireEvents } from '@/empire/lights-api';
import { defineSystem, type LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import { throwerOf } from '@/life/mischief/thrown.system';
import type { Person } from '@/life/people/crowd';
import { RaidGold, type RaidEmpire } from '@/life/raid/gold';
import type { Raid } from '@/life/raid/raid';
import { raidsOf, type Summon } from '@/life/raid/raids';
import { raidField } from '@/life/raid/site';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinUninhabitable } from '@/world/damage';
import { defenceOf, type DefenceEmpire } from './empire';
import { RaidLedger, reportOf, type Outcome, type RaidReport } from './ledger';
import { outOfTheMist } from './voyage';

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

/** What the defence of a stage holds, for the shell's dev handle and the tests. */
export interface LightsRaids {
  /** Plays a raid as the rules' event would (a dev handle; an id the rules do not know is never reported to them). */
  play(e: RaidEvent): void;
  /** The rules raids under way here. */
  readonly under: number[];
  /** What was reported, newest last (for tests and the console). */
  readonly reports: { id: number; report: RaidReport }[];
}

interface State {
  stage: LifeStage;
  empire: DefenceEmpire | null;
  off: () => void;
  ledger: RaidLedger;
  /** Raids heard and not yet under way (the town not ready), with seconds waited. */
  waiting: { e: RaidEvent; waited: number; dev: boolean }[];
  /** The base raids that are ours, by rules raid id. */
  ours: WeakMap<Raid, number>;
  /** Buildings already ruined when each raid began (not counted as its burning). */
  before: Map<number, Set<StructureId>>;
  /** Raids played from the dev handle (never reported to the rules). */
  dev: Set<number>;
  /** People of a band who are (or were just) off their feet. */
  knocked: WeakSet<Person>;
  reports: { id: number; report: RaidReport }[];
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
  for (const [cell, b] of shape.world.blocks) {
    if (!ruinUninhabitable(b.ruin)) continue;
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
  for (const [cell, b] of shape.world.blocks) if (b.kind === 'flag' && !b.ruin) return cell;
  return null;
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

/** Tells the rules (once) when the last of a raid's ships is in. */
function shipOver(st: State, id: number, how: Outcome): void {
  const outcomes = st.ledger.end(id, how);
  if (!outcomes) return;
  const shape = raidsOf(st.stage).shape;
  const before = st.before.get(id) ?? new Set();
  st.before.delete(id);
  let burnt = 0;
  if (shape) for (const sid of ruinedNow(st.stage, shape)) if (!before.has(sid)) burnt++;
  const report = reportOf(outcomes, burnt);
  st.reports.push({ id, report });
  if (st.dev.delete(id)) return;
  st.empire?.raidOver(id, report);
}

/** Puts a raid under way: true when it is (or cannot ever be and was called off); false: not yet (the town is not ready). */
function play(st: State, e: RaidEvent, dev: boolean): boolean {
  const raids = raidsOf(st.stage);
  const shape = raids.shape;
  if (!shape || !raids.dressing || !raids.start || !st.empire) return false;
  const treasury = treasuryOf(st.empire, shape);
  const at = treasury === null ? null : { x: keyX(treasury) + 0.5, z: keyZ(treasury) + 0.5 };
  const field = raidField(shape);
  const before = ruinedNow(st.stage, shape);
  const empire = st.empire;
  const made: Raid[] = [];
  const ships = Math.max(1, Math.min(3, Math.floor(e.ships)));
  for (let k = 0; k < ships; k++) {
    let hold = 0;
    const from = fleetFrom(e.from, at ?? e.from, k);
    const ask = (near: { x: number; z: number } | null): Summon => ({
      at: near,
      kind: 'landing',
      band: bandOf(e.raiders, ships, k),
      route: (site) => {
        const way = outOfTheMist(site, field, from, e.landsIn);
        hold = way.hold;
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
            ended: (how) => shipOver(st, e.id, how),
          },
        };
        raid.gold = new RaidGold(gold, { hull: HULL, warning: e.landsIn, limit: 0 }, st.stage, raid);
        st.ours.set(raid, e.id);
        made.push(raid);
      },
    });
    // Near the treasury; else wherever a longship can land at all.
    if (raids.summon(ask(at)) !== null && at !== null) raids.summon(ask(null));
  }
  if (dev) st.dev.add(e.id);
  st.ledger.begin(e.id, made.length);
  if (made.length === 0) {
    // No beach a longship can reach: they turn back in the mist, and nothing is lost.
    const report = reportOf([], 0);
    st.reports.push({ id: e.id, report });
    if (!st.dev.delete(e.id)) empire.raidOver(e.id, report);
    return true;
  }
  st.before.set(e.id, before);
  // A friendly town sent word: the bell, as the sails leave the mist.
  if (e.warned) {
    const l = made[0]!.site.landings[0]!;
    raids.emit({ type: 'bell', x: l.x, z: l.z });
  }
  return true;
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
      r.routed = true;
      r.cry = 0;
      if (board.plans.has(p)) board.drop(p);
      board.crowd.rethink(p);
    }
  }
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
  st.off = e.on('raid', (ev) => st.waiting.push({ e: ev, waited: 0, dev: false }));
  handles.set(st.stage, {
    play: (ev) => st.waiting.push({ e: ev, waited: 0, dev: true }),
    get under() {
      return st.ledger.under;
    },
    get reports() {
      return st.reports;
    },
  });
}

export default defineSystem<State>({
  id: 'lights.raid',
  // After the raid (26) and its guns (27): its ships have moved this frame.
  order: 28,
  create(ctx) {
    return { stage: ctx.stage, empire: null, off: () => {}, ledger: new RaidLedger(), waiting: [], ours: new WeakMap(), before: new Map(), dev: new Set(), knocked: new WeakSet(), reports: [] };
  },
  update(st, dt, _signals, ctx) {
    attach(st, defenceOf(ctx.stage));
    if (!st.empire) return;
    for (let i = 0; i < st.waiting.length; i++) {
      const w = st.waiting[i]!;
      w.waited += dt;
      if (!play(st, w.e, w.dev) && w.waited < WAIT_MOST) continue;
      st.waiting.splice(i--, 1);
      // Never got under way (the town was never ready): called off, nothing lost.
      if (!st.ledger.over(w.e.id) && !st.ledger.under.includes(w.e.id)) {
        st.ledger.begin(w.e.id, 0);
        const report = reportOf([], 0);
        st.reports.push({ id: w.e.id, report });
        if (!w.dev) st.empire.raidOver(w.e.id, report);
      }
    }
    knockedOut(st);
  },
  dispose(st) {
    st.off();
    handles.delete(st.stage);
  },
});
