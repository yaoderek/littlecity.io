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

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { PoseName } from '@/parts/people/pose';
import { restingMesh } from '@/parts/people/loads';
import { debrisMesh, dragMesh, smokePuffMesh, wreckMesh } from '@/parts/lights/landfall';
import { fireMesh, fireStage } from '@/parts/lights/fire';
import { layBeach as lay, PILE, type Beach } from './beach';
import type { DressingPlan, NavGraph, ShapePlan, StructureId } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { firelightMesh, flameMesh } from '../mischief/meshes';
import { fly, place } from '../motion/pose';
import { onTwos, Twos } from '../motion/twos';
import { easeOut } from '../motion/ease';
import { puffOpacity } from '../wind/smoke.behaviour';
import type { Load } from '../people/errand';
import { nodeCentre } from '../people/walk';
import { empireOf, landingOf, type Landing, type TownEmpire } from './empire';
import { groundY, isLand, Paths, type P2 } from './paths';
import { setRockFisher } from './shore/fisher';
import { fireTapped, flameStrength, setFirePoint, type FireEmpire } from './shore/fire';
import { addTapTargets, hitSphere, type TapTarget } from './taps';
import { appView, capFor, inJob, rough } from './view';
import { Walker, type Pt } from './walker';

export { PILE, type Beach } from './beach';

/** The beach's layout for a landing (pure; src/life/lights/beach.ts): the wreck on the sand, its things strewn to the fire. */
// From the terrain alone, so it lies in the same place every time the empire is opened, whatever has been
// built or felled since (and the shell frames the opening on the same place).
export function layBeach(shape: ShapePlan, landing: Landing, seed: number): Beach {
  return lay(shape.terrain, landing, seed);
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
  /** Lays the fire by day and lights it as night falls (art-1 fix 2: it is seen to be lit within nightfall). */
  keeper?: boolean;
  /** Put aside while the player fishes from his rock in his place (the eye stands where he stood). */
  aside?: boolean;
}

/** The fire's plume: puffs in the air at once, and the seconds each lives. */
const SMOKE_PUFFS = 4, SMOKE_LIFE = 4.2;

/** Seconds night takes to fall on the first house (the shell's sky glide, src/app/main.ts followSky). */
export const NIGHTFALL = 5;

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
  /** The wreck's odds and ends and the drag marks up the sand. */
  strewn: InstanceHandle[];
  hearth: InstanceHandle | null;
  /** The fire's size drawn (Round A, Build up the fire: 0 the wreck's hearth to 3 the beacon basket). */
  level: number;
  flames: InstanceHandle[];
  glow: InstanceHandle | null;
  /** The fire: 0 unlit, rising to 1 as it catches; lit once it has been. */
  lit: boolean;
  lighting: boolean;
  fire: number;
  /** A night has been spent at the fire; the settlers have gone home. */
  night: boolean;
  done: boolean;
  /** The fire's smoke: a plume of soft puffs, posed on twos. */
  puffs: { h: InstanceHandle; age: number; ox: number; oz: number; turn: number }[];
  twos: Twos;
  off: () => void;
  /** The chapter when the empire was first seen (a saved empire past chapter 1 has no settlers). */
  opened: number;
  /** The rocks the fisher fishes from, or null. */
  rock: { x: number; z: number; heading: number } | null;
  /** How strongly the flames burn as drawn (eased toward the fire's strength: a fed fire leaps up, never pops). */
  glowNow: number;
  untap: () => void;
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
  for (const d of st.beach.strewn) st.strewn.push(st.stage.spawnMesh(debrisMesh(d.kind), place(d.at.x, d.at.y, d.at.z, d.yaw, 1, 1, 1, M)));
  for (const d of st.beach.drag) {
    const len = Math.hypot(d.to.x - d.from.x, d.to.z - d.from.z);
    st.strewn.push(st.stage.spawnMesh(dragMesh(), place(d.from.x, Math.max(d.from.y, d.to.y) - 0.012, d.from.z, Math.atan2(d.to.x - d.from.x, d.to.z - d.from.z), 1, 1, len, M)));
  }
  st.level = fireLevel(e);
  st.hearth = st.stage.spawnMesh(fireMesh(st.level), place(st.beach.fire.x, st.beach.fire.y, st.beach.fire.z, 0.3, 1.4, 1.4, 1.4, M));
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
    // The last of them is at the fire's place laying sticks; the rest stand by the wreck.
    const keeper = i === n - 1;
    if (keeper) {
      const k = keeperSpot(st.beach);
      w.at({ ...k, y: groundY(shape, k.x, k.z) + 0.02 }, w.heading);
      w.face(st.beach.fire.x, st.beach.fire.z);
      w.still = 'tend';
    }
    st.settlers.push({ w, plan: [], going: false, wait: 0, home: false, carried: keeper, keeper });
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

/** Where the fire's keeper kneels to lay and light it: beside the stones, on the wreck's side. */
function keeperSpot(b: Beach): P2 {
  const dx = b.wreck.x - b.fire.x, dz = b.wreck.z - b.fire.z;
  const l = Math.hypot(dx, dz) || 1;
  return { x: b.fire.x + (dx / l) * 0.55, z: b.fire.z + (dz / l) * 0.55 };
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
  const night = nightNow(st);
  // The keeper: lays the fire by day; as night falls, lights it (a stick from the pile, a moment's work).
  if (s.keeper && !st.lit) {
    const k = keeperSpot(beach), f = beach.fire;
    if (night && !st.lighting) {
      st.lighting = true;
      s.plan.push({ go: k, face: f, pose: 'tend', load: 'plank', wait: 0.9 }, { load: null, act: () => (st.lit = true), wait: 0.5 });
    } else if (!night) s.plan.push({ go: k, face: f, pose: 'tend', wait: 3, idle: moment(st) });
    if (s.plan.length) return;
  }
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
  // Night falls: a settler goes to light the fire (the keeper, if there is one); everybody comes and sits round it.
  if (night && !st.lit && !st.lighting && !st.settlers.some((q) => q.keeper && !q.home)) {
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

/** The fisher is on his rock with his line out (his hand may show over him). */
function fishing(st: State, s: Settler): boolean {
  if (!s.fisher || !st.rock || !s.w.shown || s.w.still !== 'fish' || !s.w.arrived) return false;
  const at = fishSpot(st.rock);
  return Math.hypot(s.w.x - at.x, s.w.z - at.z) <= 0.3;
}

/** The fire's size as the rules have it (0 before Round A's rules). */
const fireLevel = (e: TownEmpire | null): number => Math.max(0, Math.min(3, Math.round((e as FireEmpire | null)?.fire?.level ?? 0)));

/** The fire built up (Round A): the next size stands in the hearth's place in a puff of ash, and the flames leap. */
function grow(st: State): void {
  const lv = fireLevel(st.empire);
  if (lv === st.level || !st.beach || !st.hearth) return;
  st.level = lv;
  const f = st.beach.fire;
  st.hearth.release();
  st.hearth = st.stage.spawnMesh(fireMesh(lv), place(f.x, f.y, f.z, 0.3, 1.4, 1.4, 1.4, M));
  fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.8, (t, m) => place(f.x, f.y + 0.1 + t * 0.3, f.z, 0, 0.5 + t * 0.9, 0.4 + t * 0.6, 0.5 + t * 0.9, m), { smooth: true });
  if (st.lit) st.fire = Math.max(st.fire, 1.25);
}

function drawFire(st: State, dt: number): void {
  const f = st.beach!.fire;
  const night = nightNow(st);
  const want = !st.lit ? 0 : night || st.signals.time.part === 'dawn' ? 1 : 0.35;
  // Catches over a few seconds, dies down slowly by day.
  st.fire += Math.sign(want - st.fire) * Math.min(Math.abs(want - st.fire), dt * (want > st.fire ? 0.45 : 0.12));
  // Through the first night it burns down and is fed (the rules' glow); the size built up sets where and how big.
  const level = st.empire ? flameStrength(st.empire as FireEmpire, st.fire) : st.fire;
  st.glowNow += (level - st.glowNow) * Math.min(1, dt * 1.5);
  const size = fireStage(st.level);
  const view = appView()?.getCamera?.();
  const yaw = view ? (view.yaw * Math.PI) / 180 : Math.PI / 4;
  // A new drawing of the flame six times a second (art-1 fix 16: twelve was restless).
  const drawing = Math.floor(onTwos(st.signals.time.seconds) * 6);
  const shown = st.glowNow > 0.02;
  const planes = rough() ? 1 : 2;
  while (st.flames.length < planes * 3) st.flames.push(st.stage.spawnMesh(flameMesh(st.flames.length % 3), HIDDEN));
  for (let p = 0; p < planes; p++) {
    for (let k = 0; k < 3; k++) {
      const h = st.flames[p * 3 + k]!;
      if (!shown || drawing % 3 !== k) {
        h.setMatrix(HIDDEN);
        continue;
      }
      const lv = st.glowNow;
      const tall = (0.25 + 0.7 * lv) * (0.9 + 0.2 * rand(drawing, 'flame', p)) * size.flame;
      h.setMatrix(place(f.x, f.y + size.flameY, f.z, yaw + p * (Math.PI / 2), 0.7 * (0.5 + 0.5 * lv) * size.flame, tall * 1.25, 0.7 * size.flame, M));
      h.setParams(1);
    }
  }
  if (!rough()) {
    if (!st.glow) st.glow = st.stage.spawnMesh(firelightMesh(), HIDDEN);
    // A soft warm wash (its strength is its opacity, as the burning buildings' firelight): steady, no flicker.
    const dark = 1 - st.signals.time.light;
    const lv = st.glowNow;
    const r = (1.4 + 0.4 * lv) * size.glow;
    st.glow.setMatrix(lv > 0.05 ? place(f.x, f.y - 0.1 + size.flameY * 0.6, f.z, 0, r, r * 0.8, r, M) : HIDDEN);
    st.glow.setParams((0.01 + 0.16 * dark * dark) * Math.min(1, lv));
    // Its smoke (art-1 fix 7): the chimneys' plume, a shade darker. Soft puffs of mist that leave the flame
    // one after another, rise nearly straight, lean a little with the wind, swell and thin away within two
    // columns. Posed on twos, as every puff is.
    const step = st.twos.tick(dt);
    if (st.puffs.length === 0) {
      for (let i = 0; i < SMOKE_PUFFS; i++) st.puffs.push({ h: st.stage.spawnMesh(smokePuffMesh(i), HIDDEN), age: i / SMOKE_PUFFS, ox: 0, oz: 0, turn: rand(st.seed, 'smoke', i) * 6.28 });
    }
    if (step === 0) return;
    const thick = st.lit ? (night ? 0.5 : 0.62) * Math.min(1, st.glowNow * 2) : 0;
    for (const p of st.puffs) {
      p.age += step / SMOKE_LIFE;
      if (p.age >= 1) {
        p.age %= 1;
        p.ox = p.oz = 0;
      }
      const a = p.age;
      if (thick <= 0.01) {
        p.h.setMatrix(HIDDEN);
        continue;
      }
      const wind = st.signals.wind(f.x + p.ox, f.z + p.oz);
      const carry = 0.22 * wind.strength * step * easeOut(Math.min(1, a * 2));
      p.ox += wind.dirX * carry;
      p.oz += wind.dirZ * carry;
      const sz = 0.2 * (1 + 2.2 * easeOut(a));
      place(f.x + p.ox, f.y + size.flameY + 0.7 + 1.5 * easeOut(a), f.z + p.oz, p.turn + a * 0.8, sz * 1.1, sz * 0.85, sz * 1.1, M);
      p.h.setMatrix(M);
      p.h.setParams(thick * puffOpacity(a), p.turn);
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
    // The player fishes from the rocks in the fisher's place: he is not drawn till the job is over.
    if (s.fisher && st.rock) {
      if (inJob() && !s.aside && fishing(st, s)) {
        s.aside = true;
        s.w.hide();
      } else if (s.aside && !inJob()) {
        s.aside = false;
        const at = fishSpot(st.rock);
        s.w.at({ ...at, y: groundY(st.shape, at.x, at.z) }, s.w.heading);
      }
      if (s.aside) {
        i++;
        continue;
      }
    }
    if (!s.home) {
      if (s.plan.length === 0) think(st, s, i);
      run(st, s, dt);
    }
    s.w.update(dt);
    i++;
  }
  if (!st.done && st.settlers.length > 0 && st.settlers.every((s) => s.home || s.fisher)) st.done = true;
  grow(st);
  drawFire(st, dt);
}

function clear(st: State): void {
  for (const s of st.settlers) s.w.release();
  st.settlers = [];
  for (const h of st.pile) h?.release();
  st.pile = [];
  for (const h of st.flames) h.release();
  st.flames = [];
  for (const p of st.puffs) p.h.release();
  st.puffs = [];
  st.glow?.release();
  st.glow = null;
  st.wreck?.release();
  st.wreck = null;
  for (const h of st.strewn) h.release();
  st.strewn = [];
  st.hearth?.release();
  st.hearth = null;
  st.beach = null;
  st.lit = st.lighting = st.night = st.done = false;
  st.fire = 0;
  st.glowNow = 0;
  st.level = 0;
}

/** What of the landing may be tapped: the fire (Round A). */
function tapTargets(st: State): TapTarget[] {
  if (!st.beach || !st.empire) return [];
  const f = st.beach.fire, size = fireStage(st.level);
  const c = { x: f.x, y: f.y + size.flameY * 0.6 + 0.2, z: f.z };
  const r = Math.max(0.6, size.flameY * 0.6 + 0.35);
  return [{ hit: (o, d) => hitSphere(o, d, c, r), act: () => void fireTapped(st.stage) }];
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
    const st: State = { stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, empire: null, shape: null, dressing: null, paths: new Paths(), beach: null, house: null, settlers: [], pile: [], want: 0, landed: [], wreck: null, strewn: [], hearth: null, flames: [], glow: null, lit: false, lighting: false, fire: 0, night: false, done: false, puffs: [], twos: new Twos(0.3), off: () => {}, opened: 0, rock: null, level: 0, glowNow: 0, untap: () => {} };
    st.off = ctx.signals.on('blockLanded', (c) => {
      st.landed.push(c);
      if (st.landed.length > 8) st.landed.shift();
    });
    // Round A: the fire is tapped (its price, a block to throw on) and the interface's pill hangs over its flames.
    st.untap = addTapTargets(ctx.stage, () => tapTargets(st));
    setFirePoint(ctx.stage, () => {
      if (!st.beach || !st.empire) return null;
      const f = st.beach.fire, size = fireStage(st.level);
      return { x: f.x, y: f.y + size.flameY + 0.55 * size.flame, z: f.z };
    });
    // Mend 2: the hands find the settler fishing from the rocks (he is not one of the crowd's people).
    setRockFisher(ctx.stage, () => {
      const s = st.settlers.find((q) => q.fisher && !q.aside);
      return s && fishing(st, s) ? { x: s.w.x, y: s.w.y, z: s.w.z, fishing: true } : null;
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
    setRockFisher(st.stage, null);
    setFirePoint(st.stage, null);
    st.untap();
    clear(st);
    states.delete(st.stage);
  },
});

