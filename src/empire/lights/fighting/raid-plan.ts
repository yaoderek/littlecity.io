// The raid as a plan (Fighting 03a): every time in a raid decided before a single raider is drawn, so the
// screen only has to keep to it. Owner: Fighting. Pure: no clock, no chance but `rand(seed, …)`, no DOM.
//
// Life hands in the beach point, her buildings within RAID.reach columns of it and where her gold is kept;
// `planRaid` answers, for each longship and each raider, when the keel touches, which building he goes for,
// when he reaches it, when it catches, when he is back aboard, when she pushes off. Every time is in seconds
// after the bell (the warning, when a friendly town sent one, is at a negative time).
//
// `stop(plan, who, at, how)` is the only thing that changes a plan: a raider thrown in the sea or driven back,
// a longship sunk. It answers a new plan, worked out again from the same input and every stop so far, so a
// plan stopped at any step is always whole. `outcomeOf(plan)` is what `Empire.raidOver` takes at its end.

import { rand } from '@/core/rand';
import { DEFENCE, MEND, RAID } from './tuning';

/**
 * What kind of raid it is, as far as the plan needs to know (Fighting 07a): a raider's slot
 * (src/life/lights/fighting/raiders/<name>/) hands it in with the input. It names no kind; left out, the plan is
 * today's raid (RAID_SHAPE).
 */
export interface RaidShape {
  /** Raiders in a raid, at least and at most; ships at most. */
  raidersMin: number;
  raidersMax: number;
  shipsMax: number;
  /** Hits that sink one of their ships. */
  hull: number;
  /** What its parties go for: her buildings (one party of every raid after the first goes for the gold), or only the gold. */
  aims: 'buildings' | 'gold';
  /** Seconds a ship is ashore at most. */
  ashoreMost: number;
  /** The gold is carried home and is taken back from them if a man of the party is stopped on the way (met, or thrown in the sea). */
  takenBack: boolean;
}

/** Today's raid: the torchmen's shape (03a's numbers). */
export const RAID_SHAPE: RaidShape = Object.freeze({
  raidersMin: RAID.raidersMin,
  raidersMax: RAID.raidersMax,
  shipsMax: RAID.shipsMax,
  hull: DEFENCE.sinks,
  aims: 'buildings',
  ashoreMost: RAID.ashoreMost,
  takenBack: false,
});

/** The input's shape, read so that a missing or broken one is today's raid. */
export function shapeOf(input: Pick<RaidPlanInput, 'kind'> | null | undefined): RaidShape {
  const k = input?.kind;
  if (!k || typeof k !== 'object') return RAID_SHAPE;
  const pos = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.floor(v) : d);
  const raidersMin = pos(k.raidersMin, RAID_SHAPE.raidersMin);
  return {
    raidersMin,
    raidersMax: Math.max(raidersMin, pos(k.raidersMax, RAID_SHAPE.raidersMax)),
    shipsMax: pos(k.shipsMax, RAID_SHAPE.shipsMax),
    hull: pos(k.hull, RAID_SHAPE.hull),
    aims: k.aims === 'gold' ? 'gold' : 'buildings',
    ashoreMost: typeof k.ashoreMost === 'number' && Number.isFinite(k.ashoreMost) && k.ashoreMost > RAID.pushOff ? k.ashoreMost : RAID_SHAPE.ashoreMost,
    takenBack: k.takenBack === true,
  };
}

/** One of her buildings near the beach: its structure id, kind (the shore's name), where it stands, its squares. */
export interface RaidBuilding {
  id: string;
  kind: string;
  x: number;
  z: number;
  squares: number;
  /** Seconds the torch is at the eaves before it catches (left out: RAID.torch). A defence may make it longer. */
  torch?: number;
  /** A bucket chain it lies in (a defence's id): the first building of a chain to catch is put out before it is a ruin. */
  chain?: string;
}

export interface RaidPlanInput {
  seed: number;
  /** The rules' raid id (`Empire.raiding`). */
  id: number;
  /** The first raid: its three go for one building together, no gold. */
  first: boolean;
  raiders: number;
  ships: number;
  /** Where the longships beach (columns). */
  beach: { x: number; z: number };
  /** Her buildings near the beach (those farther than RAID.reach are left out). */
  buildings: readonly RaidBuilding[];
  /** Where her gold is kept, or null. */
  treasury: { x: number; z: number } | null;
  /** A friendly town warned: the warning line comes RAID.warnedLead − RAID.unwarnedLead before the bell. */
  warned?: boolean;
  /** What kind of raid (a raider's slot); left out, today's. */
  kind?: RaidShape;
  /** (Fighting 34) Her townsfolk drive the men who go for the gold back to their ship. */
  folk?: boolean;
  /** (Fighting 34) Seconds the Walls on their way to the gold hold them up. */
  walled?: number;
  /** The bell rings this many seconds sooner (a watch by the shore): the first keel touches RAID.unwarnedLead + this after it. */
  sooner?: number;
}

/** Who a stop is for: a raider (`plan.raiders[i].raider`) or a longship (`plan.ships[i].ship`). */
export type RaidWho = { raider: number } | { ship: number };
/** Thrown in the sea, driven back to his ship, a longship sunk. */
export type RaidStopHow = 'sea' | 'back' | 'sunk';
export interface RaidStop {
  who: RaidWho;
  /** Seconds after the bell. */
  at: number;
  how: RaidStopHow;
}

/** What a party (a pair; the first raid's three) goes for. */
export type RaidAim = { building: RaidBuilding; squares: number } | { gold: { x: number; z: number } } | null;

export interface PlannedParty {
  party: number;
  ship: number;
  /** Its raiders (`raider` numbers). */
  men: readonly number[];
  aim: RaidAim;
  /** When it reaches its building or the gold (null: it goes for nothing, or no man of it gets there). */
  reach: number | null;
  /** A torch at the eaves (RAID.torch before it catches), or null. */
  torch: number | null;
  /** When the building catches (null: it never does). */
  catches: number | null;
  /** When the gold is taken (null: it never is). */
  takes: number | null;
  /** When the gold was taken back from them on the way home, or went down with their ship (null: it was not). */
  returned?: number | null;
  /** When a bucket chain put its building out, after it caught and before it was a ruin (null: it was not). */
  out?: number | null;
}

/** How a raider's part ends: back aboard and away, thrown in the sea (or left in it: his ship sunk), sunk with his ship. */
export type RaiderFate = 'aboard' | 'sea' | 'sunk';

export interface PlannedRaider {
  raider: number;
  ship: number;
  party: number;
  /** When he steps ashore (null: he never does). */
  lands: number | null;
  /** When he reaches his building or the gold (null: never). */
  reach: number | null;
  /** When the building he went for catches by his torch (null: he fires nothing). */
  catches: number | null;
  /** When he turns for his ship (null: he never landed, or was stopped where he stood). */
  turns: number | null;
  /** When he is back aboard (null: he never is). */
  aboard: number | null;
  fate: RaiderFate;
  /** When his part is over: aboard, in the sea, or sunk. */
  done: number;
}

export interface PlannedShip {
  ship: number;
  /** When her keel touches the beach. */
  touches: number;
  /** When she pushes off (null: sunk). */
  pushesOff: number | null;
  /** When she went down (null: she did not). */
  sunk: number | null;
  /** When her part is over. */
  done: number;
}

export interface RaidPlan {
  readonly input: RaidPlanInput;
  readonly stops: readonly RaidStop[];
  /** The friendly town's warning (a line and nothing else), or null. */
  readonly warning: number | null;
  /** The bell: always 0. */
  readonly bell: 0;
  /** The first keel touches. */
  readonly lands: number;
  /** The horn: every raider ashore turns for his ship. */
  readonly horn: number;
  /** The raid is over: the last raider aboard, thrown in or sunk, the last longship away or sunk. */
  readonly end: number;
  /** Her building nearest the beach within RAID.shoreName columns (the bell's line names it), or null. */
  readonly shore: { id: string; kind: string } | null;
  readonly ships: readonly PlannedShip[];
  readonly parties: readonly PlannedParty[];
  readonly raiders: readonly PlannedRaider[];
  /** Hits that sink one of their ships (the shape's). */
  readonly hull: number;
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** Seconds a raider walks from the beach to `to`: RAID.walk columns a second over RAID.detour times the straight way. */
const walkTo = (beach: { x: number; z: number }, to: { x: number; z: number }): number => (dist(beach, to) * RAID.detour) / RAID.walk;
const clampInt = (v: unknown, lo: number, hi: number, d: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : d;
  return Math.max(lo, Math.min(hi, n));
};

/** The raid's longships and its parties: raiders shared out over the ships, in pairs (an odd one joins the last pair). */
function crews(raiders: number, ships: number): { ship: number; men: number[] }[] {
  const out: { ship: number; men: number[] }[] = [];
  let r = 0;
  for (let k = 0; k < ships; k++) {
    const aboard = Math.floor(raiders / ships) + (k < raiders % ships ? 1 : 0);
    const men = Array.from({ length: aboard }, () => r++);
    for (let i = 0; i < men.length; i += 2) {
      if (men.length - i === 3) {
        out.push({ ship: k, men: men.slice(i) });
        break;
      }
      out.push({ ship: k, men: men.slice(i, i + 2) });
    }
  }
  return out;
}

/** The plan, worked out from its input and every stop so far. */
function work(input: RaidPlanInput, stops: readonly RaidStop[]): RaidPlan {
  const first = input.first === true;
  const shape = shapeOf(input);
  const raiders = first ? clampInt(input.raiders, 1, RAID.firstRaiders, RAID.firstRaiders) : clampInt(input.raiders, 1, shape.raidersMax, shape.raidersMin);
  const shipsN = first ? 1 : clampInt(input.ships, 1, Math.min(shape.shipsMax, raiders), 1);
  const beach = { x: Number(input.beach?.x) || 0, z: Number(input.beach?.z) || 0 };
  const near = (input.buildings ?? [])
    .filter((b) => b && Number.isFinite(b.x) && Number.isFinite(b.z) && dist(beach, b) <= RAID.reach)
    .map((b) => ({ b, d: dist(beach, b) }))
    .sort((a, b) => a.d - b.d || (a.b.id < b.b.id ? -1 : a.b.id > b.b.id ? 1 : 0));
  const named = near.find((n) => n.d <= RAID.shoreName);
  const gold = input.treasury && Number.isFinite(input.treasury.x) && Number.isFinite(input.treasury.z) && dist(beach, input.treasury) <= RAID.reach ? input.treasury : null;

  const sooner = typeof input.sooner === 'number' && Number.isFinite(input.sooner) ? Math.max(0, Math.min(RAID.unwarnedLead, input.sooner)) : 0;
  const lands = RAID.unwarnedLead + sooner;
  const horn = lands + RAID.horn;
  const shipStops = new Map<number, number>();
  const manStops = new Map<number, { at: number; how: 'sea' | 'back' }>();
  for (const st of stops) {
    if ('ship' in st.who) {
      if (st.how === 'sunk' && !shipStops.has(st.who.ship)) shipStops.set(st.who.ship, st.at);
    } else if ((st.how === 'sea' || st.how === 'back') && !manStops.has(st.who.raider)) manStops.set(st.who.raider, { at: st.at, how: st.how });
  }

  // Who goes where: each party the nearest building not yet taken; the first raid's three one building; one
  // party of every raid after the first goes for the gold instead, if it lies within reach. A shape that aims
  // only at the gold sends every party for it (nothing, when it is out of reach).
  const groups = first ? [{ ship: 0, men: Array.from({ length: raiders }, (_, i) => i) }] : crews(raiders, shipsN);
  const goldParty = !first && gold && groups.length > 0 ? Math.floor(rand(input.seed, 'raid-gold', input.id) * groups.length) : -1;
  let next = 0;
  const aims: RaidAim[] = groups.map((_, p) => {
    if (shape.aims === 'gold') return gold ? { gold: { x: gold.x, z: gold.z } } : null;
    if (p === goldParty && gold) return { gold: { x: gold.x, z: gold.z } };
    const n = near[next++];
    if (!n) return null;
    const most = first ? RAID.firstBurnBlocks * MEND.squaresPerBlock : Infinity;
    return { building: n.b, squares: Math.max(1, Math.min(Math.floor(n.b.squares) || 1, most)) };
  });

  const ships: PlannedShip[] = [];
  const touch = (k: number) => lands + RAID.shipGap * k;
  const out: PlannedRaider[] = [];
  const parties: PlannedParty[] = [];
  groups.forEach((g, p) => {
    const t = touch(g.ship);
    const sunk = shipStops.get(g.ship);
    const aim = aims[p] ?? null;
    const to = aim ? ('gold' in aim ? aim.gold : aim.building) : null;
    const w = to ? walkTo(beach, to) : 0;
    const latestHome = t + shape.ashoreMost - RAID.pushOff;
    // His time: the deed done by the horn and with the walk home before his ship must push off.
    const goes = !!aim && 'gold' in aim;
    const held = goes && typeof input.walled === 'number' && Number.isFinite(input.walled) ? Math.max(0, input.walled) : 0;
    const reach = t + w + held;
    const torch = aim && !('gold' in aim) ? torchOf(aim.building) : RAID.torch;
    const deed = aim ? ('gold' in aim ? reach : reach + torch) : null;
    const can = !(goes && input.folk === true) && deed !== null && deed <= horn && deed + w <= latestHome;
    let didCatch: number | null = null;
    let didTake: number | null = null;
    let reachedBy: number | null = null;
    for (const m of g.men) {
      if (sunk !== undefined && sunk < t) {
        out.push({ raider: m, ship: g.ship, party: p, lands: null, reach: null, catches: null, turns: null, aboard: null, fate: 'sunk', done: sunk });
        continue;
      }
      const st = manStops.get(m);
      // No aim, or none he can keep: he turns where he must (the horn, or half his time ashore) and fires nothing.
      let turns = to === null ? t : can ? deed! : Math.min(horn, t + (latestHome - t) / 2, reach);
      let mine = can;
      let fate: RaiderFate = 'aboard';
      let done: number;
      let aboard: number | null;
      const out1 = (u: number) => Math.min(Math.max(0, u - t), w); // how far out he is at u (seconds of walk)
      if (st && st.at < turns) {
        // Stopped before his deed: it is not his.
        mine = false;
        if (st.how === 'sea') {
          out.push({ raider: m, ship: g.ship, party: p, lands: st.at >= t ? t : null, reach: null, catches: null, turns: null, aboard: null, fate: 'sea', done: Math.max(st.at, 0) });
          continue;
        }
        turns = Math.max(st.at, t);
        aboard = turns + out1(turns);
      } else aboard = turns + out1(turns);
      if (st && st.how === 'sea' && st.at >= turns && st.at < aboard) {
        // Thrown in on his way back: his deed stands, he is in the sea.
        fate = 'sea';
        aboard = null;
        done = st.at;
      } else done = aboard;
      if (aboard !== null && aboard > latestHome) {
        fate = 'sea';
        done = latestHome;
        aboard = null;
      }
      // His ship went down before he was back: he is left in the sea (aboard already: sunk with her).
      if (sunk !== undefined && fate === 'aboard' && aboard !== null) {
        if (aboard <= sunk) {
          fate = 'sunk';
          done = sunk;
        } else {
          fate = 'sea';
          done = aboard;
          aboard = null;
        }
      }
      const reachedAt = mine ? reach : null;
      if (mine && aim) {
        reachedBy = reach;
        if ('gold' in aim) didTake = reach;
        else didCatch = deed;
      }
      out.push({ raider: m, ship: g.ship, party: p, lands: to === null ? null : t, reach: reachedAt, catches: mine && aim && !('gold' in aim) ? deed : null, turns: to === null ? null : turns, aboard, fate, done });
    }
    parties.push({ party: p, ship: g.ship, men: g.men, aim, reach: reachedBy, torch: didCatch !== null ? didCatch - torch : null, catches: didCatch, takes: didTake, returned: null, out: null });
  });
  // The gold carried home is taken back from a party stopped on the way (a shape that says so), and from any when no man
  // of it gets away (Fighting 34: a longship sunk with it aboard has stolen nothing).
  for (const party of parties) {
    if (party.takes === null) continue;
    const mine = out.filter((r) => r.party === party.party);
    const late = !shape.takenBack ? [] : stops.filter((st) => 'raider' in st.who && party.men.includes(st.who.raider) && st.at + 1e-9 >= party.takes!).map((st) => st.at);
    if (late.length > 0) party.returned = Math.min(...late);
    else if (!mine.some((r) => r.fate === 'aboard')) party.returned = Math.max(...mine.map((r) => r.done));
  }
  // A bucket chain puts out the first of its buildings to catch.
  const chains = new Map<string, PlannedParty>();
  for (const party of parties) {
    const c = party.aim && !('gold' in party.aim) ? party.aim.building.chain : undefined;
    if (typeof c !== 'string' || party.catches === null) continue;
    const had = chains.get(c);
    if (!had || party.catches < had.catches!) chains.set(c, party);
  }
  for (const party of chains.values()) party.out = party.catches;

  for (let k = 0; k < shipsN; k++) {
    const t = touch(k);
    const sunk = shipStops.get(k);
    if (sunk !== undefined) {
      ships.push({ ship: k, touches: t, pushesOff: null, sunk, done: Math.max(sunk, 0) });
      continue;
    }
    const back = out.filter((r) => r.ship === k && r.aboard !== null).map((r) => r.aboard!);
    const off = Math.min(t + shape.ashoreMost, Math.max(t, ...back) + RAID.pushOff);
    ships.push({ ship: k, touches: t, pushesOff: off, sunk: null, done: off });
  }
  const end = Math.max(lands, ...ships.map((s) => s.done), ...out.map((r) => r.done));
  return {
    input,
    stops: [...stops],
    warning: input.warned ? -(RAID.warnedLead - RAID.unwarnedLead) : null,
    bell: 0,
    lands,
    horn,
    end,
    shore: named ? { id: named.b.id, kind: named.b.kind } : null,
    ships,
    parties,
    raiders: out,
    hull: shape.hull,
  };
}

/** Seconds a building's torch is at the eaves before it catches. */
function torchOf(b: RaidBuilding): number {
  return typeof b.torch === 'number' && Number.isFinite(b.torch) && b.torch > 0 ? b.torch : RAID.torch;
}

/** The plan worked out again from a changed input (a defence at the bell) with every stop so far. */
export function replan(plan: RaidPlan, input: RaidPlanInput): RaidPlan {
  return work(input, plan.stops);
}

/** The raid as a plan: every time in it, from the bell (0) to the end. */
export function planRaid(input: RaidPlanInput): RaidPlan {
  return work(input, []);
}

/**
 * A raider thrown in the sea or driven back, or a longship sunk, at `at` seconds after the bell: the new plan.
 * A raider stopped before his building catches does not fire it (a pair fires with one man left; with none it
 * does not); a longship sunk before she touches lands nobody. A second stop of the same one changes nothing.
 */
export function stop(plan: RaidPlan, who: RaidWho, at: number, how: RaidStopHow): RaidPlan {
  if (!Number.isFinite(at)) return plan;
  if ('ship' in who ? how !== 'sunk' || !plan.ships.some((s) => s.ship === who.ship) : how === 'sunk' || !plan.raiders.some((r) => r.raider === who.raider)) return plan;
  if (plan.stops.some((s) => ('ship' in s.who && 'ship' in who ? s.who.ship === who.ship : 'raider' in s.who && 'raider' in who && s.who.raider === who.raider))) return plan;
  return work(plan.input, [...plan.stops, { who, at, how }]);
}

/** What a raid came to, for `Empire.raidOver`: what was saved, then what was lost. */
export interface RaidOutcome {
  first: boolean;
  ships: number;
  /** Longships sunk. */
  sunk: number;
  /** Raiders thrown in the sea (or left in it). */
  inSea: number;
  /** Parties driven back to their ship (Fighting 04a: a troop or squad met them). Left out: none. */
  back?: number;
  /** Buildings that caught: their ids, kinds and the squares that burnt. */
  burnt: readonly { id: string; kind: string; squares: number }[];
  /** Buildings a party went for that never caught. */
  spared: readonly { id: string; kind: string }[];
  /** The gold was reached (the rules take the sum). */
  stolen: boolean;
}

export function outcomeOf(plan: RaidPlan): RaidOutcome {
  const burnt: { id: string; kind: string; squares: number }[] = [];
  const spared: { id: string; kind: string }[] = [];
  let stolen = false;
  for (const p of plan.parties) {
    if (!p.aim) continue;
    if ('gold' in p.aim) {
      if (p.takes !== null && (p.returned ?? null) === null) stolen = true;
    } else if (p.catches !== null && (p.out ?? null) === null) burnt.push({ id: p.aim.building.id, kind: p.aim.building.kind, squares: p.aim.squares });
    else spared.push({ id: p.aim.building.id, kind: p.aim.building.kind });
  }
  return {
    first: plan.input.first === true,
    ships: plan.ships.length,
    sunk: plan.ships.filter((s) => s.sunk !== null).length,
    inSea: plan.raiders.filter((r) => r.fate === 'sea').length,
    back: plan.parties.filter((p) => p.men.some((m) => drivenBack(plan, m))).length,
    burnt,
    spared,
    stolen,
  };
}

/** Raider `m` turned for his ship when a 'back' stop told him to (a stop that came after he had turned changed nothing). */
function drivenBack(plan: RaidPlan, m: number): boolean {
  const st = plan.stops.find((s) => s.how === 'back' && 'raider' in s.who && s.who.raider === m);
  const r = plan.raiders.find((x) => x.raider === m);
  return !!st && !!r && r.lands !== null && r.turns !== null && Math.abs(r.turns - Math.max(st.at, r.lands)) < 1e-9;
}

/** Is `r` a plan's outcome (else the old report, `{ repelled, burnt: number, stolen }`)? */
export function isOutcome(r: unknown): r is RaidOutcome {
  return typeof r === 'object' && r !== null && Array.isArray((r as { burnt?: unknown }).burnt);
}

/** One sentence of the end line: a key of src/life/lights/raid/raid.lines.ts and its details. */
export interface RaidSaid {
  key: 'raid.beatenOff' | 'raid.neverReached' | 'raid.lost' | 'raid.nothingLost' | 'raid.mendHow';
  vars: Record<string, string | number>;
}

/**
 * The end line, in this order: what was saved (beaten off: ships sunk, raiders in the sea, parties driven back, each only when not zero; they never reached
 * a building), then what was lost (buildings burnt, gold taken; or nothing). `firstBurn`: no raid burnt
 * anything before this one, so the line says how to Mend.
 */
export function endLine(o: RaidOutcome, gold: number, firstBurn: boolean): RaidSaid[] {
  const said: RaidSaid[] = [];
  const back = typeof o.back === 'number' && Number.isFinite(o.back) ? Math.max(0, Math.floor(o.back)) : 0;
  if (o.sunk > 0 || o.inSea > 0 || back > 0) said.push({ key: 'raid.beatenOff', vars: { sunk: o.sunk, sea: o.inSea, ...(back > 0 ? { back } : {}) } });
  const spared = o.spared[0];
  if (spared) said.push({ key: 'raid.neverReached', vars: { piece: spared.kind } });
  if (o.burnt.length > 0 || gold > 0) said.push({ key: 'raid.lost', vars: { burnt: o.burnt.length, gold } });
  else said.push({ key: 'raid.nothingLost', vars: {} });
  if (o.burnt.length > 0 && firstBurn) said.push({ key: 'raid.mendHow', vars: {} });
  return said;
}
