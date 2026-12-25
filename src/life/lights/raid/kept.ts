// A raid kept to its plan (Fighting 03b; the plan is 03a's, src/empire/lights/fighting/raid-plan.ts). Owner: Fighting.
//
// The rules' raid is planned once, at its first longship: `planRaid` from her buildings near the beach the
// longship found, and every time in it is kept here, counted from the bell. Nothing here decides anything:
//
//   the bell       rung once, at the plan's 0 (a friendly town's warning comes before it, a line and nothing else)
//   the sails      each longship (src/life/raid/raid.ts with its `script`) comes in from the bell, in sight off
//                  the landing shore, at the pace that brings her keel to the sand at her `touches`
//   the raiders    hurried or slowed so each is at his building at his `reach`, his torch at the eaves till it
//                  `catches`, back aboard at his `aboard`; the horn when the last of them ashore turns (and never
//                  after the plan's horn); she pushes off at her `pushesOff`
//   a stop         a raider thrown or driven off, a longship sunk: `stop(plan, …)`, and the plan from then is kept
//   the fire       only the plan's building burns, FIRE_FOR seconds from its catching: then a blackened ruin
//                  (stage 2: uninhabitable, its shape kept) with its people sitting by a small fire beside it
//   the end        at the plan's end: `raidOver(id, outcomeOf(plan))`, and its end line
//
// What is said (the guide's paper note shows it: src/ui/lights/guide): the warning for SAY_FOR seconds, the
// shore's line from the bell till the first keel touches, the end line for SAY_FOR seconds. Nothing else.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { KINDS } from '@/core/kinds';
import { rand } from '@/core/rand';
import { outcomeOf, planRaid, stop, type RaidBuilding, type RaidPlan, type RaidSaid, type RaidStopHow } from '@/empire/lights/fighting/raid-plan';
import { RAID as PLAN } from '@/empire/lights/fighting/tuning';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { mischiefOf } from '@/life/mischief/director';
import type { Raid, RaidScript, ScriptMan } from '@/life/raid/raid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { ruinStage, ruinUninhabitable } from '@/world/damage';
import { fireMesh } from '@/parts/lights/fire';
import { firelightMesh, flameMesh } from '../../mischief/meshes';
import { place } from '../../motion/pose';
import { groundY } from '../paths';
import { Walker } from '../walker';
import { sayRaidEnd } from './ledger';
import lines from './raid.lines';

/** Seconds a building the plan fires burns before it is a ruin. */
export const FIRE_FOR = 20;
/** Seconds the warning and the end line are said. */
export const SAY_FOR = 8;
/** A burning square this far burnt is put out (it stays half-burnt: the ruin keeps its shape). */
const HOLD_BURNT = 0.7;
/** People by a ruin's fire. */
const BY_FIRE = 2;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

/** The times as they happened (seconds after the bell), for the pictures and the console. */
export interface KeptTimes {
  id: number;
  bell: number | null;
  keel: number | null;
  horn: number | null;
  pushedOff: number | null;
  endLine: number | null;
  /** The plan's own times. */
  plan: { lands: number; horn: number; end: number };
}

/** A raid being kept to its plan. */
export interface Kept {
  id: number;
  plan: RaidPlan;
  /** The stage's clock at the bell. */
  bellAt: number;
  rung: boolean;
  ships: (Raid | null)[];
  /** Plan raider numbers of each ship's band, in the band's order. */
  bands: number[][];
  /** Buildings set alight, by structure: when they caught (seconds after the bell). */
  lit: Map<StructureId, number>;
  /** Buildings made ruins. */
  ruined: Set<StructureId>;
  hornAt: number | null;
  over: boolean;
  times: KeptTimes;
}

/** What the guide's note says of a raid now (null: nothing). `pieceName` names a building's kind in her language. */
export interface RaidSaying {
  say(pieceName: (kind: string) => string): string;
}

interface Said {
  until: number | 'keel';
  kept: Kept | null;
  text: (pieceName: (kind: string) => string) => string;
}

/** A ruin's people by their small fire. */
interface Camp {
  sid: StructureId;
  x: number;
  y: number;
  z: number;
  hearth: InstanceHandle;
  flames: InstanceHandle[];
  glow: InstanceHandle;
  people: Walker[];
  t: number;
}

export interface KeptState {
  stage: LifeStage;
  clock: number;
  raids: Kept[];
  said: Said[];
  camps: Camp[];
  times: KeptTimes[];
  shape: ShapePlan | null;
}

const states = new WeakMap<LifeStage, KeptState>();

export function keptState(stage: LifeStage): KeptState {
  let s = states.get(stage);
  if (!s) states.set(stage, (s = { stage, clock: 0, raids: [], said: [], camps: [], times: [], shape: null }));
  return s;
}

/** What is said of a raid on this stage now, or null. */
export function raidSayingOf(stage: LifeStage): RaidSaying | null {
  const s = states.get(stage);
  if (!s) return null;
  // The newest that still stands: the end line over the shore's line over the warning.
  for (let i = s.said.length - 1; i >= 0; i--) {
    const x = s.said[i]!;
    if (standing(s, x)) return { say: x.text };
  }
  return null;
}

/**
 * (Fighting 26b) The raid on this stage now, from its bell until its end, the newest first: `at` where its raiders are
 * (its first longship afloat; ashore, their beach) and `off` the water off their beach (one place the whole raid: the
 * map's mark). Null: none.
 */
export function raidPlaceOf(stage: LifeStage): { at: { x: number; z: number }; off: { x: number; z: number } } | null {
  const s = states.get(stage);
  for (const k of [...(s?.raids ?? [])].reverse()) {
    if (k.over || !k.rung) continue;
    const beach = k.plan.input.beach;
    const turn = k.ships[0]?.site.voyage.turn;
    const lead = k.ships.find((r) => r?.ship && r.shipState !== 'sunk' && r.shipState !== 'gone')?.ship;
    return { at: lead ? { x: lead.x, z: lead.z } : beach, off: turn ? { x: Math.round(turn.x), z: Math.round(turn.z) } : beach };
  }
  return null;
}

function standing(s: KeptState, x: Said): boolean {
  if (x.until !== 'keel') return s.clock < x.until;
  const k = x.kept;
  if (!k || k.over) return false;
  return !k.ships.some((r) => r?.touchedAt != null) && s.clock - k.bellAt < k.plan.lands + 3;
}

/** The warning of a friendly town, said now for SAY_FOR seconds. */
export function sayWarning(s: KeptState, town: string): void {
  s.said.push({ until: s.clock + SAY_FOR, kept: null, text: () => lines.line('raid.warns', { town }) });
}

/** Her buildings near the beach, as the plan takes them (not ruins, not burning). */
export function buildingsNear(shape: ShapePlan, beach: { x: number; z: number }, ruined: ReadonlySet<StructureId>): RaidBuilding[] {
  const by = new Map<StructureId, { cols: Set<number>; x: number; z: number; n: number }>();
  const reach = PLAN.reach + 3;
  for (const [cell, sid] of shape.structureAt) {
    const x = keyX(cell) + 0.5, z = keyZ(cell) + 0.5;
    if (Math.abs(x - beach.x) > reach || Math.abs(z - beach.z) > reach) continue;
    let b = by.get(sid);
    if (!b) by.set(sid, (b = { cols: new Set(), x: 0, z: 0, n: 0 }));
    const col = keyX(cell) * 4096 + keyZ(cell);
    if (b.cols.has(col)) continue;
    b.cols.add(col);
    b.x += x;
    b.z += z;
    b.n++;
  }
  const out: RaidBuilding[] = [];
  for (const [sid, b] of by) {
    const kind = shape.structures.get(sid)?.kind;
    if (!kind || !KINDS[kind as keyof typeof KINDS]?.building || ruined.has(sid)) continue;
    out.push({ id: String(sid), kind, x: b.x / b.n, z: b.z / b.n, squares: b.n });
  }
  return out.sort((a, b) => Number(a.id) - Number(b.id));
}

/** Plans the raid at its first longship, and starts keeping it: the bell at `bellAt` on the stage's clock. */
export function keepRaid(
  s: KeptState,
  o: { id: number; seed: number; first: boolean; raiders: number; ships: number; beach: { x: number; z: number }; buildings: RaidBuilding[]; treasury: { x: number; z: number } | null; warned: boolean; kind?: RaidPlan['input']['kind']; folk?: boolean; walled?: number; bellAt: number },
): Kept {
  const plan = planRaid({ seed: o.seed, id: o.id, first: o.first, raiders: o.raiders, ships: o.ships, beach: o.beach, buildings: o.buildings, treasury: o.treasury, warned: o.warned, ...(o.kind ? { kind: o.kind } : {}), ...(o.folk ? { folk: true } : {}), ...(o.walled ? { walled: o.walled } : {}) });
  const bands = plan.ships.map((sh) => plan.raiders.filter((r) => r.ship === sh.ship).map((r) => r.raider));
  const k: Kept = {
    id: o.id,
    plan,
    bellAt: o.bellAt,
    rung: false,
    ships: plan.ships.map(() => null),
    bands,
    lit: new Map(),
    ruined: new Set(),
    hornAt: null,
    over: false,
    times: { id: o.id, bell: null, keel: null, horn: null, pushedOff: null, endLine: null, plan: { lands: plan.lands, horn: plan.horn, end: plan.end } },
  };
  s.raids.push(k);
  s.times.push(k.times);
  const shore = plan.shore;
  s.said.push({ until: 'keel', kept: k, text: (name) => (shore ? lines.line('raid.sails', { piece: name(shore.kind) }) : lines.line('raid.sailsEmpty')) });
  return k;
}

/** The plan's number of raider `i` of ship `ship`'s band. */
const planned = (k: Kept, ship: number, i: number): number | null => k.bands[ship]?.[i] ?? null;

/** The horn: when the last raider ashore turns (never after the plan's horn). */
function hornOf(k: Kept): number {
  let last = -Infinity;
  for (const r of k.plan.raiders) if (r.lands !== null && r.turns !== null && r.fate === 'aboard') last = Math.max(last, r.turns);
  return Number.isFinite(last) ? Math.min(k.plan.horn, last) : k.plan.horn;
}

/** The script ship `ship` of a kept raid plays to. */
export function scriptFor(s: KeptState, k: Kept, ship: number, tail: number): RaidScript {
  const now = (): number => s.clock - k.bellAt;
  return {
    now,
    tail,
    touches: () => k.plan.ships[ship]?.touches ?? k.plan.lands,
    pushesOff: () => {
      const sh = k.plan.ships[ship];
      return sh ? sh.pushesOff : null;
    },
    horn: () => hornOf(k),
    man(i): ScriptMan | null {
      const n = planned(k, ship, i);
      const r = n === null ? undefined : k.plan.raiders.find((x) => x.raider === n);
      if (!r) return null;
      const party = k.plan.parties.find((p) => p.party === r.party);
      const aim = party?.aim ?? null;
      const at: ScriptMan['aim'] = !aim ? null : 'gold' in aim ? { x: aim.gold.x, z: aim.gold.z } : { structure: Number(aim.building.id) as StructureId, cell: 0 as CellKey };
      return { aim: at, reach: r.reach, catches: r.catches, turns: r.turns, aboard: r.aboard };
    },
    lit(_i, structure) {
      lightUp(s, k, structure);
    },
  };
}

/** A raider of ship `ship` (band place `i`) is out of it: thrown in the sea, or driven back. */
export function stopRaider(s: KeptState, k: Kept, ship: number, i: number, how: Exclude<RaidStopHow, 'sunk'>): void {
  const n = planned(k, ship, i);
  if (n !== null) k.plan = stop(k.plan, { raider: n }, s.clock - k.bellAt, how);
}

/** Ship `ship` went down. */
export function stopShip(s: KeptState, k: Kept, ship: number): void {
  k.plan = stop(k.plan, { ship }, s.clock - k.bellAt, 'sunk');
}

/** The building catches: two of its squares under the eaves, those nearest the beach. */
function lightUp(s: KeptState, k: Kept, sid: StructureId): void {
  if (k.lit.has(sid)) return;
  const shape = s.shape;
  const eng = mischiefOf(s.stage).engine;
  if (!shape) return;
  const beach = k.plan.input.beach;
  const cells: { c: CellKey; d: number; y: number }[] = [];
  for (const [c, id] of shape.structureAt) if (id === sid) cells.push({ c, d: Math.hypot(keyX(c) + 0.5 - beach.x, keyZ(c) + 0.5 - beach.z), y: keyY(c) });
  if (cells.length === 0) return;
  const top = Math.max(...cells.map((x) => x.y));
  const eaves = cells.filter((x) => x.y >= top - 1).sort((a, b) => a.d - b.d);
  let n = 0;
  for (const x of eaves) {
    if (eng.ignite(x.c)) n++;
    if (n >= 2) break;
  }
  k.lit.set(sid, s.clock - k.bellAt);
}

/** Once a frame: the bell, the fire held to the plan's building, the ruins, the end. `report` hears the outcome once. */
export function keepFrame(s: KeptState, dt: number, shape: ShapePlan | null, bell: (k: Kept) => void, report: (k: Kept) => readonly RaidSaid[] | null): void {
  s.clock += dt;
  s.shape = shape;
  const eng = mischiefOf(s.stage).engine;
  for (const k of s.raids) {
    const now = s.clock - k.bellAt;
    if (!k.rung && now >= 0) {
      k.rung = true;
      k.times.bell = 0;
      bell(k);
    }
    if (k.over) continue;
    // The times, as they happened.
    for (const r of k.ships) {
      if (r?.touchedAt != null && (k.times.keel === null || r.touchedAt < k.times.keel)) k.times.keel = r.touchedAt;
      if (r?.pushedAt != null && (k.times.pushedOff === null || r.pushedAt > k.times.pushedOff)) k.times.pushedOff = r.pushedAt;
    }
    if (k.times.horn === null && now >= hornOf(k) && k.ships.some((r) => r?.beat === 'recall' || r?.beat === 'away')) k.times.horn = now;
    // A building the plan fires and no torch reached in time: it catches at its time all the same.
    for (const p of k.plan.parties) if (p.aim && 'building' in p.aim && p.catches !== null && now >= p.catches + 2) lightUp(s, k, Number(p.aim.building.id) as StructureId);
  }
  // Only the plan's buildings burn, each for FIRE_FOR seconds; then it is a ruin.
  const burning = new Map<StructureId, { since: number; k: Kept }>();
  for (const k of s.raids) for (const [sid, at] of k.lit) if (!k.ruined.has(sid)) burning.set(sid, { since: at, k });
  if (s.raids.some((k) => !k.over || k.lit.size > k.ruined.size)) {
    for (const f of eng.burning()) {
      const b = f.structure === undefined ? undefined : burning.get(f.structure);
      if (!b && s.raids.some((k) => !k.over)) eng.douse(f.cell, 1);
      else if (b && f.burnt >= HOLD_BURNT) eng.douse(f.cell, 1);
    }
  }
  for (const [sid, b] of burning) {
    if (s.clock - b.k.bellAt < b.since + FIRE_FOR || !shape) continue;
    b.k.ruined.add(sid);
    const cells: CellKey[] = [];
    for (const [c, id] of shape.structureAt) if (id === sid) cells.push(c);
    for (const c of cells) {
      eng.douse(c, 1);
      const r = shape.world.blocks.get(c)?.ruin;
      const st = ruinStage(r);
      if (st < 2) eng.applyDamage(c, 'fire', 2 - st);
    }
    makeCamp(s, shape, sid, b.k.plan.input.beach);
  }
  // The end, at the plan's.
  for (const k of s.raids) {
    if (k.over || s.clock - k.bellAt < k.plan.end) continue;
    k.over = true;
    const said = report(k);
    k.times.endLine = s.clock - k.bellAt;
    if (said && said.length > 0) s.said.push({ until: s.clock + SAY_FOR, kept: null, text: (name) => sayRaidEnd(said, name) });
  }
  s.said = s.said.filter((x) => standing(s, x));
  s.raids = s.raids.filter((k) => !k.over || k.lit.size > k.ruined.size);
  campsFrame(s, dt, shape);
}

/** The raid's outcome for the rules. */
export const outcomeFor = (k: Kept): ReturnType<typeof outcomeOf> => outcomeOf(k.plan);

/** Where a ruin's people sit: a clear square beside it, on the beach's side. */
function campSpot(shape: ShapePlan, sid: StructureId, beach: { x: number; z: number }): { x: number; z: number } | null {
  let mx = 0, mz = 0, n = 0;
  const cols = new Set<number>();
  for (const [c, id] of shape.structureAt) {
    if (id !== sid) continue;
    mx += keyX(c) + 0.5;
    mz += keyZ(c) + 0.5;
    n++;
    cols.add(keyX(c) * 4096 + keyZ(c));
  }
  if (n === 0) return null;
  mx /= n;
  mz /= n;
  const toward = Math.atan2(beach.x - mx, beach.z - mz);
  let best: { x: number; z: number; score: number } | null = null;
  for (let r = 1.5; r <= 4; r += 0.5) {
    for (let a = 0; a < 16; a++) {
      const ang = toward + ((a % 2 === 0 ? 1 : -1) * Math.ceil(a / 2) * Math.PI) / 8;
      const x = mx + Math.sin(ang) * r, z = mz + Math.cos(ang) * r;
      if (!clearAt(shape, x, z) || !clearAt(shape, x + 0.6, z) || !clearAt(shape, x - 0.6, z) || !clearAt(shape, x, z + 0.6) || !clearAt(shape, x, z - 0.6)) continue;
      const score = r + Math.abs(Math.ceil(a / 2)) * 0.3;
      if (!best || score < best.score) best = { x, z, score };
    }
    if (best) break;
  }
  return best;
}

/** Nothing built on this column, and it is land. */
function clearAt(shape: ShapePlan, x: number, z: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  for (let y = 0; y < 8; y++) if (shape.world.blocks.has(key(cx, y, cz)) && shape.structureAt.has(key(cx, y, cz))) return false;
  return groundY(shape, x, z) > 0.05;
}

function makeCamp(s: KeptState, shape: ShapePlan, sid: StructureId, beach: { x: number; z: number }): void {
  if (s.camps.some((c) => c.sid === sid)) return;
  const at = campSpot(shape, sid, beach);
  if (!at) return;
  const y = groundY(shape, at.x, at.z);
  const st = s.stage;
  const camp: Camp = {
    sid,
    x: at.x,
    y,
    z: at.z,
    hearth: st.spawnMesh(fireMesh(0), place(at.x, y, at.z, 0.3, 0.9, 0.9, 0.9, M)),
    flames: [0, 1, 2].map((i) => st.spawnMesh(flameMesh(i), HIDDEN)),
    glow: st.spawnMesh(firelightMesh(), HIDDEN),
    people: [],
    t: 0,
  };
  for (let i = 0; i < BY_FIRE; i++) {
    const w = new Walker(st, Math.floor(rand(sid, 'ruin-folk', i) * 1e6), i);
    w.still = 'sit';
    const a = (i === 0 ? -1 : 1) * 1.2 + rand(sid, 'ruin-seat', i) * 0.3;
    const px = at.x + Math.sin(a) * 0.75, pz = at.z + Math.cos(a) * 0.75;
    w.at({ x: px, y: groundY(shape, px, pz), z: pz }, Math.atan2(at.x - px, at.z - pz));
    camp.people.push(w);
  }
  s.camps.push(camp);
}

function dropCamp(c: Camp): void {
  c.hearth.release();
  for (const f of c.flames) f.release();
  c.glow.release();
  for (const w of c.people) w.release();
}

function campsFrame(s: KeptState, dt: number, shape: ShapePlan | null): void {
  if (s.camps.length === 0) return;
  s.camps = s.camps.filter((c) => {
    // Mended (or gone): they go home.
    let ruin = false;
    if (shape) for (const [cell, id] of shape.structureAt) if (id === c.sid && ruinUninhabitable(shape.world.blocks.get(cell)?.ruin)) ruin = true;
    if (!ruin) dropCamp(c);
    return ruin;
  });
  for (const c of s.camps) {
    c.t += dt;
    const draw = Math.floor(c.t * 6);
    c.flames.forEach((h, k) => {
      const tall = 0.32 * (0.85 + 0.3 * rand(draw, 'ruin-flame', k));
      h.setMatrix(place(c.x, c.y + 0.06, c.z, k * (Math.PI / 3) + draw * 0.4, 0.3, tall, 0.3, M));
    });
    c.glow.setMatrix(place(c.x, c.y, c.z, 0, 1.1, 0.9, 1.1, M));
    for (const w of c.people) w.update(dt);
  }
}

/** Everything drawn goes (the stage closing). */
export function dropKept(stage: LifeStage): void {
  const s = states.get(stage);
  if (!s) return;
  for (const c of s.camps) dropCamp(c);
  s.camps = [];
  states.delete(stage);
}
