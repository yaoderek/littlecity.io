// Landfall (design 4, chapter 1), as it is seen. Owner: Town.
//
//   the wreck    the boat that came through lies aground on the landing's shore beside the cove, listing,
//                its mast snapped; on the sand beside it the timbers and crates it carried (the 8
//                blocks: as many as the player still has of them, up to 8); a handful of settlers stand
//                by it looking about
//   a block      each block the player spends is carried from the pile: a settler picks up a timber or
//                a crate and walks it to where the block landed (nothing leaves the pile any other way)
//   the house    when the first house stands, each settler takes a bundle off the wreck and carries it
//                to the house, goes in with it and comes out without it
//   the fire     at the fire's column a ring of stones; as night falls a settler goes and lights it
//                (flames grow from the logs), and the settlers come and sit and stand round it all
//                night; by day it burns low, with a thread of smoke
//   morning      after the night at the fire, the settlers go in at the house's door: from then on the
//                town's own residents live there (the crowd's)
//
// A saved empire opened in chapter 2 or later has the wreck and the fire only (no pile, no settlers).
// Caps: settlers 5 (3 at the rough levels); at the rough levels no firelight and no smoke.

import { CELL_H, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { PoseName } from '@/parts/people/pose';
import { restingMesh } from '@/parts/people/loads';
import { hearthMesh, wreckMesh } from '@/parts/lights/landfall';
import type { DressingPlan, NavGraph, ShapePlan, StructureId } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { firelightMesh, flameMesh } from '../mischief/meshes';
import { fly, place } from '../motion/pose';
import { onTwos } from '../motion/twos';
import type { Load } from '../people/errand';
import { nodeCentre } from '../people/walk';
import { empireOf, landingOf, type Landing, type TownEmpire } from './empire';
import { groundY, isLand, Paths, type P2 } from './paths';
import { appView, capFor, rough } from './view';
import { Walker, type Pt } from './walker';

/** The things on the beach: timbers and crates, the wreck's 8 blocks. */
export const PILE = 8;
const PILE_LOADS: readonly Load[] = ['plank', 'crate', 'plank', 'plank', 'crate', 'plank', 'crate', 'plank'];

/** Where everything of the landing lies: worked out once from the shape and the landing. */
export interface Beach {
  fire: Pt;
  /** The wreck's middle (its waterline), its heading (bow up the beach), how it lists. */
  wreck: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number };
  /** Where a settler stands to take something off the wreck. */
  side: Pt;
  pile: { at: Pt; yaw: number; load: Load }[];
  /** Where the settlers stand about by the wreck. */
  stand: Pt[];
}

/** The beach's layout for a landing (pure): the wreck where the cove meets the land, bow toward the fire. */
export function layBeach(shape: ShapePlan, landing: Landing, seed: number): Beach {
  const fx = landing.fire.x + 0.5, fz = landing.fire.z + 0.5;
  let cx = landing.cove.x + 0.5, cz = landing.cove.z + 0.5;
  let dx = fx - cx, dz = fz - cz;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;
  // From the cove toward the fire until the land begins: the shore.
  let s = 0;
  while (s < len && !isLand(shape, cx + dx * s, cz + dz * s)) s += 0.25;
  cx += dx * s;
  cz += dz * s;
  const yaw = Math.atan2(dx, dz);
  // Across the beach (to the right of the bow).
  const rx = dz, rz = -dx;
  const at = (along: number, across: number): Pt => {
    const x = cx + dx * along + rx * across, z = cz + dz * along + rz * across;
    return { x, y: groundY(shape, x, z) + 0.02, z };
  };
  const wreck = { x: cx + dx * 0.25, y: SEA_Y + 0.16, z: cz + dz * 0.25, yaw, pitch: 0.05, roll: 0.22 };
  // The pile: on the same ground as the shore, beside the wreck, nearest first, never two in one place.
  const shoreY = groundY(shape, cx + dx * 0.3, cz + dz * 0.3);
  const spots: { p: Pt; d: number }[] = [];
  for (let along = -0.4; along <= 2.6; along += 0.38) {
    for (const side of [1, -1]) {
      for (let across = 1.1; across <= 2.6; across += 0.42) {
        const p = at(along, side * across);
        if (Math.abs(groundY(shape, p.x, p.z) - shoreY) > 0.01 || !isLand(shape, p.x, p.z)) continue;
        spots.push({ p, d: Math.hypot(along - 0.6, across - 1.2) + (side < 0 ? 0.3 : 0) + rand(seed, 'spot', along, across) * 0.2 });
      }
    }
  }
  spots.sort((a, b) => a.d - b.d);
  const pile: Beach['pile'] = [];
  for (let i = 0; i < PILE; i++) {
    const p = spots[i]?.p ?? at(1.0 + (i % 4) * 0.42, 1.15 + Math.floor(i / 4) * 0.5);
    pile.push({ at: p, yaw: yaw + (rand(seed, 'pile-yaw', i) - 0.5) * 0.9, load: PILE_LOADS[i]! });
  }
  const stand: Pt[] = [];
  for (let i = 0; i < 5; i++) stand.push(at(1.5 + (i % 2) * 0.5, -1.2 + i * 0.55));
  return { fire: { x: fx, y: groundY(shape, fx, fz), z: fz }, wreck, side: at(0.9, -0.9), pile, stand };
}

/** A landing worked out from the town when the shell has not given one: a fire amid the land nearest the woods, the cove its nearest water. */
function guessLanding(shape: ShapePlan): Landing | null {
  let x = 0, z = 0, n = 0;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'tree') continue;
    x += keyX(s.cells[0]!) + 0.5;
    z += keyZ(s.cells[0]!) + 0.5;
    n++;
  }
  if (!n) return null;
  x /= n;
  z /= n;
  for (let r = 1; r < 40; r++) {
    for (let a = 0; a < 16; a++) {
      const wx = x + Math.cos((a / 16) * Math.PI * 2) * r, wz = z + Math.sin((a / 16) * Math.PI * 2) * r;
      if (!isLand(shape, wx, wz)) {
        const k = Math.max(2, r - 4) / r;
        return { fire: { x: Math.floor(x + (wx - x) * (1 - k)), z: Math.floor(z + (wz - z) * (1 - k)) }, cove: { x: Math.floor(wx), z: Math.floor(wz) } };
      }
    }
  }
  return null;
}

/** One step of a settler's little plan. */
interface Step {
  go?: P2;
  face?: P2;
  pose?: PoseName;
  wait?: number;
  load?: Load | null;
  hide?: boolean;
  show?: Pt;
  act?: () => void;
  /** Standing about: given up at once when something changes (see `moment`). */
  idle?: string;
}

interface Settler {
  w: Walker;
  plan: Step[];
  /** Started walking to the current step's place. */
  going: boolean;
  wait: number;
  /** Gone in at the house for good. */
  home: boolean;
  /** Took a bundle to the house. */
  carried: boolean;
  /** Stays out to fish from the rocks by day (the jobs' hand sits over them). */
  fisher?: boolean;
}

interface State {
  stage: LifeStage;
  signals: Signals;
  seed: number;
  empire: TownEmpire | null;
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  paths: Paths;
  beach: Beach | null;
  /** The first house near the fire (worked out when the town changes). */
  house: ReturnType<typeof firstHouse>;
  settlers: Settler[];
  /** Items still lying on the beach (indices into beach.pile), and the handles drawing them. */
  pile: (InstanceHandle | null)[];
  /** How many of the pile are still owed to blocks the player has (only falls). */
  want: number;
  /** Cells where blocks landed lately: where timbers are carried to. */
  landed: CellKey[];
  wreck: InstanceHandle | null;
  hearth: InstanceHandle | null;
  flames: InstanceHandle[];
  glow: InstanceHandle | null;
  /** The fire: 0 unlit, rising to 1 as it catches; lit once it has been. */
  lit: boolean;
  lighting: boolean;
  fire: number;
  /** A night has been spent at the fire; the settlers have gone home. */
  night: boolean;
  done: boolean;
  smoke: number;
  off: () => void;
  /** The chapter when the empire was first seen (a saved empire past chapter 1 has no settlers). */
  opened: number;
  /** The rocks the fisher fishes from, or null. */
  rock: { x: number; z: number; heading: number } | null;
}

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

/** The first house near the fire, its door's outside and the threshold, or null. */
export function firstHouse(shape: ShapePlan, nav: NavGraph | null, fire: P2): { id: StructureId; outside: Pt; door: Pt } | null {
  if (!nav) return null;
  let best: { id: StructureId; outside: Pt; door: Pt } | null = null, bd = 30;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house') continue;
    for (const di of nav.doorsOf.get(s.id) ?? []) {
      const door = nav.doors[di]!;
      if (door.node < 0 || door.hatch) continue;
      const o = nodeCentre(nav, door.node);
      const d = Math.hypot(o.x - fire.x, o.z - fire.z);
      if (d >= bd) continue;
      bd = d;
      const c = door.cell;
      const y = keyY(nav.nodes[door.node]!.cell) * CELL_H + 0.02;
      // The threshold: halfway from the step outside to the door cell's middle.
      best = { id: s.id, outside: { x: o.x, y, z: o.z }, door: { x: (o.x + keyX(c) + 0.5) / 2, y: keyY(c) * CELL_H + 0.02, z: (o.z + keyZ(c) + 0.5) / 2 } };
    }
  }
  return best;
}

function setUp(st: State, e: TownEmpire): void {
  const shape = st.shape!;
  const landing = landingOf(st.stage) ?? guessLanding(shape);
  if (!landing) return;
  st.beach = layBeach(shape, landing, st.seed);
  st.house = firstHouse(shape, st.dressing?.nav ?? null, st.beach.fire);
  st.opened = e.chapter;
  st.rock = landing.rock ?? null;
  st.wreck = st.stage.spawnMesh(wreckMesh(), HIDDEN);
  const w = st.beach.wreck;
  st.wreck.setMatrix(fly(w.x, w.y, w.z, w.yaw, w.pitch, w.roll, 1, M));
  st.hearth = st.stage.spawnMesh(hearthMesh(), place(st.beach.fire.x, st.beach.fire.y, st.beach.fire.z, 0.3, 1.4, 1.4, 1.4, M));
  // Past chapter 1 the landing is long settled: the fire is lit and nobody stands on the beach.
  if (e.chapter >= 2) {
    st.lit = true;
    st.fire = 1;
    st.night = true;
    st.done = true;
    st.want = 0;
    // One settler still fishes from the rocks by day.
    if (st.rock) {
      const w = new Walker(st.stage, st.seed, 0, false);
      const at = fishSpot(st.rock);
      w.at({ ...at, y: groundY(shape, at.x, at.z) }, w.heading);
      st.settlers.push({ w, plan: [], going: false, wait: 0, home: false, carried: true, fisher: true });
    }
    return;
  }
  st.want = Math.min(PILE, Math.max(0, Math.floor(e.blocks)));
  st.pile = st.beach.pile.map((p, i) => (i < st.want ? st.stage.spawnMesh(restingMesh(p.load), place(p.at.x, p.at.y, p.at.z, p.yaw, 1, 1, 1, M)) : null));
  const n = Math.min(capFor(5, 4, 3), Math.max(3, Math.round(e.people || 4)));
  for (let i = 0; i < n; i++) {
    const w = new Walker(st.stage, st.seed, i, i === n - 1 && n >= 4);
    const p = st.beach.stand[i % st.beach.stand.length]!;
    w.at(p, w.heading);
    w.face(st.beach.wreck.x, st.beach.wreck.z);
    w.still = i % 3 === 1 ? 'look' : i % 3 === 2 ? 'chat' : 'stand';
    st.settlers.push({ w, plan: [], going: false, wait: 0, home: false, carried: false });
  }
}

// (Night, not dusk: a new empire opens at dusk and holds it until the first house stands; the fire is lit
// as the night falls after it, Empire.night passing.)
const isNight = (s: Signals): boolean => s.time.part === 'night';
/** Night at the landing: the sky says so, or chapter 1's first night (Empire.night) is passing. */
const nightNow = (st: State): boolean => isNight(st.signals) || (!!st.empire && st.empire.chapter === 1 && st.empire.night > 0 && st.empire.night < 1);

/** Runs a settler's plan one frame. */
function run(st: State, s: Settler, dt: number): void {
  const step = s.plan[0];
  if (!step) return;
  if (step.go && !s.going) {
    s.going = true;
    s.w.walk(st.paths.way({ x: s.w.x, z: s.w.z }, step.go));
  }
  if (step.go && !s.w.arrived) return;
  if (s.wait === 0) {
    if (step.show) s.w.at(step.show, s.w.heading);
    if (step.face) s.w.face(step.face.x, step.face.z);
    if (step.pose) s.w.still = step.pose;
    if (step.load !== undefined) s.w.load = step.load;
    if (step.hide) s.w.hide();
    step.act?.();
    s.wait = Math.max(1e-4, step.wait ?? 0);
  }
  s.wait -= dt;
  if (s.wait > 0) return;
  s.wait = 0;
  s.going = false;
  s.plan.shift();
}

/** The ring round the fire where settler i sits or stands. */
function fireSpot(st: State, i: number, n: number): { at: P2; pose: PoseName } {
  const f = st.beach!.fire;
  const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.4;
  const r = i % 2 === 0 ? 0.85 : 1.0;
  return { at: { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r }, pose: i % 2 === 0 ? 'sit' : i % 3 === 1 ? 'chat' : 'stand' };
}

/** Where the fisher stands on the rocks: the column's middle (the jobs' fishing starts from the same place). */
function fishSpot(r: { x: number; z: number }): P2 {
  return { x: r.x + 0.5, z: r.z + 0.5 };
}

/** What the settlers are standing about for: a house up or not, night or day, a block owed or not. */
function moment(st: State): string {
  return `${st.house?.id ?? ''}|${nightNow(st)}|${st.pile.filter((h) => h).length > st.want}|${st.night}`;
}

/** What a settler with nothing to do does now. */
function think(st: State, s: Settler, i: number): void {
  const beach = st.beach!;
  const n = st.settlers.length;
  const house = st.house;
  // A block was spent: a timber or crate carried from the pile to where it went.
  const owed = st.pile.filter((h) => h).length - st.want - st.settlers.filter((q) => q.plan.some((p) => p.act && (p as { pick?: boolean }).pick)).length;
  if (owed > 0) {
    const k = st.pile.map((h, j) => (h ? j : -1)).filter((j) => j >= 0).pop()!;
    const item = beach.pile[k]!;
    const to = st.landed.length ? st.landed[st.landed.length - 1]! : null;
    const dest = to !== null ? { x: keyX(to) + 0.5, z: keyZ(to) + 0.5 } : house ? house.outside : beach.fire;
    const pick: Step & { pick?: boolean } = { go: item.at, face: item.at, pose: 'tend', wait: 0.5, pick: true, act: () => {
      st.pile[k]?.release();
      st.pile[k] = null;
      s.w.load = item.load;
    } };
    s.plan.push(pick, { go: dest, pose: 'tend', face: dest, wait: 0.7 }, { load: null, act: () => fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.4, (t, m) => place(s.w.x, s.w.y + 0.05, s.w.z, 0, 0.2 + t * 0.3, 0.2 + t * 0.3, 0.2 + t * 0.3, m)) });
    return;
  }
  // The first house: a bundle off the wreck to it, in with it, out without it.
  if (house && !s.carried) {
    s.carried = true;
    s.plan.push(
      { go: beach.side, face: beach.wreck, pose: 'tend', wait: 0.6 + i * 0.3, load: 'sack' },
      { go: house.outside },
      { go: house.door, hide: true, wait: 1.4 },
      { show: house.door, load: null, wait: 0.1 },
      { go: { x: house.outside.x + (i - n / 2) * 0.4, z: house.outside.z + 0.6 }, pose: 'chat', face: house.door, wait: 1 },
    );
    return;
  }
  const night = nightNow(st);
  // Night falls: a settler goes to light the fire; everybody comes and sits round it.
  if (night && !st.lit && !st.lighting) {
    st.lighting = true;
    const f = beach.fire;
    s.plan.push({ go: { x: f.x + 0.6, z: f.z + 0.2 }, face: f, pose: 'tend', wait: 1.6, load: 'plank' }, { load: null, act: () => (st.lit = true), wait: 0.6 });
    return;
  }
  if (night) {
    const spot = fireSpot(st, i, n);
    if (Math.hypot(s.w.x - spot.at.x, s.w.z - spot.at.z) > 0.15 || s.w.still !== spot.pose) s.plan.push({ go: spot.at, face: beach.fire, pose: spot.pose, wait: 2 });
    else s.plan.push({ wait: 1, idle: moment(st) });
    if (st.lit) st.night = true;
    return;
  }
  // By day once a roof is up, the first settler fishes from the rocks (chapter 2's "fish from the rocks").
  if ((s.fisher || (i === 0 && st.night && house)) && st.rock) {
    s.fisher = true;
    const r = st.rock;
    const at = fishSpot(r);
    const out = { x: at.x + Math.sin(r.heading) * 3, z: at.z + Math.cos(r.heading) * 3 };
    if (Math.hypot(s.w.x - at.x, s.w.z - at.z) > 0.3 || s.w.still !== 'fish') s.plan.push({ go: at, face: out, pose: 'fish', wait: 4, idle: moment(st) });
    else s.plan.push({ wait: 6, idle: moment(st) });
    return;
  }
  // Morning after the night at the fire, with a roof up: in they go.
  if (st.night && house) {
    s.plan.push({ go: house.outside, wait: 0.2 + i * 0.6 }, { go: house.door, hide: true, act: () => (s.home = true) });
    return;
  }
  // By day: stand about by the wreck (or by the house once it is up), now and then turning to talk.
  const p = house ? { x: house.outside.x + Math.cos(i * 1.7) * 1.2, z: house.outside.z + Math.sin(i * 1.7) * 1.2 } : beach.stand[i % beach.stand.length]!;
  if (Math.hypot(s.w.x - p.x, s.w.z - p.z) > 0.3) s.plan.push({ go: p, face: house ? house.outside : beach.wreck, pose: i % 3 === 1 ? 'look' : 'chat', wait: 3, idle: moment(st) });
  else s.plan.push({ pose: rand(st.seed, 'idle', i, Math.floor(st.signals.time.seconds / 5)) < 0.5 ? 'chat' : 'stand', wait: 5, idle: moment(st) });
}

function drawFire(st: State, dt: number): void {
  const f = st.beach!.fire;
  const night = nightNow(st);
  const want = !st.lit ? 0 : night || st.signals.time.part === 'dawn' ? 1 : 0.35;
  // Catches over a few seconds, dies down slowly by day.
  st.fire += Math.sign(want - st.fire) * Math.min(Math.abs(want - st.fire), dt * (want > st.fire ? 0.45 : 0.12));
  const level = st.fire;
  const view = appView()?.getCamera?.();
  const yaw = view ? (view.yaw * Math.PI) / 180 : Math.PI / 4;
  const drawing = Math.floor(onTwos(st.signals.time.seconds) * 12);
  const shown = level > 0.02;
  const planes = rough() ? 1 : 2;
  while (st.flames.length < planes * 3) st.flames.push(st.stage.spawnMesh(flameMesh(st.flames.length % 3), HIDDEN));
  for (let p = 0; p < planes; p++) {
    for (let k = 0; k < 3; k++) {
      const h = st.flames[p * 3 + k]!;
      if (!shown || drawing % 3 !== k) {
        h.setMatrix(HIDDEN);
        continue;
      }
      const tall = (0.25 + 0.7 * level) * (0.9 + 0.2 * rand(drawing, 'flame', p));
      h.setMatrix(place(f.x, f.y + 0.06, f.z, yaw + p * (Math.PI / 2), 0.7 * (0.5 + 0.5 * level), tall * 1.25, 0.7, M));
      h.setParams(1);
    }
  }
  if (!rough()) {
    if (!st.glow) st.glow = st.stage.spawnMesh(firelightMesh(), HIDDEN);
    // A soft warm wash (its strength is its opacity, as the burning buildings' firelight): steady, no flicker.
    const dark = 1 - st.signals.time.light;
    const r = 1.4 + 0.4 * level;
    st.glow.setMatrix(level > 0.05 ? place(f.x, f.y - 0.1, f.z, 0, r, r * 0.8, r, M) : HIDDEN);
    st.glow.setParams((0.01 + 0.16 * dark * dark) * level);
    // A thread of smoke: a puff every second or so, rising and drifting with the wind.
    st.smoke -= dt;
    if (st.lit && st.smoke <= 0) {
      st.smoke = night ? 1.6 : 0.9;
      const wind = st.signals.wind(f.x, f.z);
      fxOf(st.stage).play({ actor: 'puff', variant: 'smoke' }, 3.2, (t, m) => {
        const k = 0.18 + t * 0.5;
        place(f.x + wind.dirX * t * 1.2, f.y + 0.5 + t * 2.2, f.z + wind.dirZ * t * 1.2, t, k, k, k, m);
      });
    }
  }
}

function step(st: State, dt: number): void {
  const e = st.empire!;
  if (!st.beach) return;
  // The pile answers to the blocks the player still has (it only falls: blocks won elsewhere fly to the tray).
  st.want = Math.min(st.want, Math.max(0, Math.floor(e.blocks)));
  let i = 0;
  const now = moment(st);
  for (const s of st.settlers) {
    // Standing about while something has changed: off at once (on the spot; a walk already begun ends where it is).
    const first = s.plan[0];
    if (first?.idle !== undefined && first.idle !== now) {
      s.plan = [];
      s.wait = 0;
      s.going = false;
      s.w.walk([]);
    }
    if (!s.home) {
      if (s.plan.length === 0) think(st, s, i);
      run(st, s, dt);
    }
    s.w.update(dt);
    i++;
  }
  if (!st.done && st.settlers.length > 0 && st.settlers.every((s) => s.home || s.fisher)) st.done = true;
  drawFire(st, dt);
}

function clear(st: State): void {
  for (const s of st.settlers) s.w.release();
  st.settlers = [];
  for (const h of st.pile) h?.release();
  st.pile = [];
  for (const h of st.flames) h.release();
  st.flames = [];
  st.glow?.release();
  st.glow = null;
  st.wreck?.release();
  st.wreck = null;
  st.hearth?.release();
  st.hearth = null;
  st.beach = null;
  st.lit = st.lighting = st.night = st.done = false;
  st.fire = 0;
}

const states = new WeakMap<LifeStage, State>();

/** The landing as the town draws it (tests, the pictures). */
export function landfallOn(stage: LifeStage): { beach: Beach | null; pile: number; settlers: { x: number; z: number; shown: boolean; load: Load | null; home: boolean; pose: PoseName }[]; lit: boolean; fire: number; night: boolean; done: boolean } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    beach: st.beach,
    pile: st.pile.filter((h) => h).length,
    settlers: st.settlers.map((s) => ({ x: s.w.x, z: s.w.z, shown: s.w.shown, load: s.w.load, home: s.home, pose: s.w.still })),
    lit: st.lit,
    fire: st.fire,
    night: st.night,
    done: st.done,
  };
}

export default defineSystem<State>({
  id: 'lights.landfall',
  order: 38,
  create(ctx) {
    const st: State = { stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, empire: null, shape: null, dressing: null, paths: new Paths(), beach: null, house: null, settlers: [], pile: [], want: 0, landed: [], wreck: null, hearth: null, flames: [], glow: null, lit: false, lighting: false, fire: 0, night: false, done: false, smoke: 0, off: () => {}, opened: 0, rock: null };
    st.off = ctx.signals.on('blockLanded', (c) => {
      st.landed.push(c);
      if (st.landed.length > 8) st.landed.shift();
    });
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
    if (next.dressing) st.dressing = next.dressing;
    st.paths.sync(next.shape, next.dressing);
    st.house = st.beach ? firstHouse(next.shape, st.dressing?.nav ?? null, st.beach.fire) : null;
  },
  update(st, dt, _signals, ctx) {
    const empire = empireOf(ctx.stage);
    if (empire !== st.empire) {
      clear(st);
      st.empire = empire;
    }
    if (!empire || !st.shape) return;
    if (!st.beach) setUp(st, empire);
    step(st, dt);
  },
  dispose(st) {
    st.off();
    clear(st);
    states.delete(st.stage);
  },
});

