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
import type { Empire, Lend } from '@/empire/lights-api';
import { rand } from '@/core/rand';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals, type SignalsDriver } from '@/life/api';
import { partPhases } from '@/life/signals';
import type { PoseName } from '@/parts/people/pose';
import { restingMesh } from '@/parts/people/loads';
import { debrisMesh, dragMesh, smokePuffMesh, wreckMesh } from '@/parts/lights/landfall';
import { fireMesh, fireStage } from '@/parts/lights/fire';
import { layBeach as lay, type Beach } from './beach';
import { holdLit, setOccupied } from '../dusk/occupancy';
import type { DressingPlan, NavGraph, ShapePlan, StructureId } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { firelightMesh, flameMesh } from '../mischief/meshes';
import { firePoolOn, flameTallOn } from './shore/firepool.system';
import { fly, place } from '../motion/pose';
import { onTwos, Twos } from '../motion/twos';
import { easeOut } from '../motion/ease';
import { puffOpacity } from '../wind/smoke.behaviour';
import type { Load } from '../people/errand';
import { nodeCentre } from '../people/walk';
import { empireOf, landingOf, type Landing, type TownEmpire } from './empire';
import { groundY, isLand, Paths, type P2 } from './paths';
import { fireTapped, firstNight, flameStrength, setFirePoint, type FireEmpire } from './shore/fire';
import { setSparsSource, bearingOf, FAR_LIGHT, FAR_PAST, farBeaconOf, farLightAt, farLightStrength, mistPoint, sparSpots, tidePoint } from './shore/night';
import { catMesh, chestMesh, farLightMesh, sparMesh } from '@/parts/lights/shore';
import { glintMesh } from '@/parts/lights/art';
import { coinFrom, coinTaken, riseTo, TOKEN } from './gold.system';
import { addTapTargets, hitSphere, type TapTarget, type V3 } from './taps';
import { hitBox } from './shore/ground';
import { appView, capFor, facingCamera, rough } from './view';
import { PACE, Walker, type Pt } from './walker';
import { seaOf } from './sea/show';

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
  /** Carrying a spar to the fire, or fetching what it brought (Round A: Keep the fire in). */
  busy?: boolean;
  /** Came out of a door for a spar the rules lent (Home 02b): goes in there again after. */
  lent?: P2;
}

/** A spar of the wreck's on the sand (Round A: Keep the fire in). */
interface Spar {
  /** The rules' hand for it (`spar:<i>`: lend, lent), or null by the old rules (feedSpar). */
  key: string | null;
  at: Pt;
  yaw: number;
  look: number;
  h: InstanceHandle | null;
  /** A settler has been sent for it (or has thrown it on). */
  taken: boolean;
}

/** What the spars read of the rules (Home 02): where they lie, and lending a hand for one. */
type SparEmpire = FireEmpire & Partial<Pick<Empire, 'sparsAt' | 'lend' | 'lent' | 'unlend'>>;

/** What each spar thrown on brings, in the rules' order (src/empire/lights/home/rules.ts SPAR_GRANTS). */
const SPAR_GRANTS = ['barrel', 'survivor', 'chest', 'far-light', 'cat'] as const;
type SparGrant = (typeof SPAR_GRANTS)[number];
/** A spar is to be burning this soon after its tap (the order): the carrier's pace is set so. */
const SPAR_SECONDS = 11;

/** Something a spar brought to the edge of the light, washing in on the tide line. */
interface Washed {
  kind: 'barrel' | 'chest';
  h: InstanceHandle;
  glint?: InstanceHandle;
  from: P2;
  at: Pt;
  t: number;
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
  /** (Sea 16) Where the wreck was last drawn (x, z, yaw, y): it follows the sea's word of where it lies. */
  wreckAt: [number, number, number, number];
  /** The wreck's odds and ends and the drag marks up the sand. */
  strewn: InstanceHandle[];
  /** (Home 05e.) The opening's storm: she has not struck, so nothing of hers lies on the sand (the pile and the spars hidden). */
  bare?: boolean;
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
  /** Round A, the first night: the spars on the sand, what washed in, what was set down by the fire, the far light, the cat. */
  spars: Spar[];
  sparsLaid: boolean;
  /** Spars the rules counted when they were laid (what each brings is by how many are thrown on). */
  sparTotal: number;
  washed: Washed[];
  kept: InstanceHandle[];
  far: { x: number; y: number; z: number; t: number; h: InstanceHandle | null } | null;
  cat: { line: Pt[]; s: number; h: InstanceHandle; sitting: boolean; face: number } | null;
  /** The empire's events the landing listens to (fireHeld). */
  offEmpire: () => void;
  /** (Home 10) Barrels the rules paid for in gold whose coin has not risen yet. */
  barrelGold: number;
  /** (Home 04.) A landing shaped since Home 04: two people, six crates on the tide line, the fire lit at dawn. */
  dawn: boolean;
  /** (Home 04.) The opening is playing and nobody is ashore yet: nobody is drawn, the fire is not lit. */
  held: boolean;
  /** (Home 08e.) Where the landing's two sit together by the fire on the first night, worked out once for the beach. */
  pair: { beach: Beach; seats: FireSeat[] } | null;
}

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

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
  layOutSpars(st);
  // (Home 04.) A landing shaped since Home 04: two people came ashore, and the fire was lit at dawn (the
  // opening shows it catch: ./opening/film.ts, through `landfallFilm`); before a roof is up it is burning.
  st.dawn = !!landing.wreck;
  if (st.dawn && !st.held) {
    st.lit = true;
    st.fire = st.glowNow = 0.7;
  }
  st.want = Math.min(st.beach.pile.length, Math.max(0, Math.floor(e.blocks)));
  st.pile = st.beach.pile.map((p, i) => (i < st.want ? st.stage.spawnMesh(restingMesh(p.load), place(p.at.x, p.at.y, p.at.z, p.yaw, 1, 1, 1, M)) : null));
  const n = st.dawn ? 2 : Math.min(capFor(5, 4, 3), Math.max(3, Math.round(e.people || 4)));
  for (let i = 0; i < n; i++) {
    const w = new Walker(st.stage, st.seed, i, i === n - 1 && n >= 4);
    const p = st.dawn ? { ...dawnSpot(st.beach, false), y: 0 } : st.beach.stand[i % st.beach.stand.length]!;
    w.at(st.dawn ? { ...p, y: groundY(shape, p.x, p.z) + 0.02 } : p, w.heading);
    if (st.dawn) w.face(st.beach.fire.x, st.beach.fire.z);
    else w.face(st.beach.wreck.x, st.beach.wreck.z);
    w.still = st.dawn ? 'look' : i % 3 === 1 ? 'look' : i % 3 === 2 ? 'chat' : 'stand';
    // The last of them is at the fire's place laying sticks; the rest stand by the wreck.
    const keeper = i === n - 1;
    if (keeper) {
      const k = keeperSpot(st.beach);
      w.at({ ...k, y: groundY(shape, k.x, k.z) + 0.02 }, w.heading);
      w.face(st.beach.fire.x, st.beach.fire.z);
      w.still = 'tend';
    }
    st.settlers.push({ w, plan: [], going: false, wait: 0, home: false, carried: keeper && !st.dawn, keeper });
    if (st.held) w.hide();
  }
}

// The sky runs by itself (Derek 2026-12-09): the survivors light the fire as dusk deepens, house or no house,
// and sit round it through the real night.
const isNight = (s: Signals): boolean => {
  if (s.time.part === 'night') return true;
  if (s.time.part !== 'dusk') return false;
  const p = partPhases().dusk;
  return (s.time.phase - p.start) / (p.end - p.start) > DUSK_LIGHTING;
};
/** How far through dusk the fire is lit (its warm light strongest a little after). */
export const DUSK_LIGHTING = 0.5;
/** Night at the landing: the sky says so, or chapter 1's first night (Empire.night) is passing. */
const nightNow = (st: State): boolean => isNight(st.signals) || (!!st.empire && st.empire.chapter === 1 && st.empire.night > 0 && st.empire.night < 1);
/** (Home 08e.) The landing's two (a landing shaped since Home 04) go to the fire from the dusk's start, not halfway through it. */
const atFireNow = (st: State): boolean => nightNow(st) || (st.dawn && st.signals.time.part === 'dusk');

/** A seat by the fire: where she sits, facing the flames, and the log under her (lying across her, `place` yaw). */
export interface FireSeat {
  x: number;
  z: number;
  log: { x: number; z: number; yaw: number };
}
/** (Home 08e.) The pair's seats: this far from the fire's middle, half this angle apart (radians) round it. */
export const PAIR = { r: 0.85, log: 0.1, half: 0.38 } as const;
/**
 * (Home 08e.) The first night's two sit side by side by the fire, each on a log. The default view looks from
 * +x +z (yaw 45°), so they sit a little behind the fire and to its side, both faces seen and the flames not
 * in front of them; where that is not level land, round the fire to the first place that is. Worked out once
 * for the beach (from the terrain only), so the logs never move.
 */
function pairSeats(st: State): FireSeat[] {
  const beach = st.beach, shape = st.shape;
  if (!beach || !shape) return [];
  if (st.pair?.beach === beach) return st.pair.seats;
  const f = beach.fire;
  const level = groundY(shape, f.x, f.z);
  const flat = (x: number, z: number): boolean => isLand(shape, x, z) && Math.abs(groundY(shape, x, z) - level) < 0.01;
  const seatAt = (a: number): FireSeat => {
    const r = PAIR.r + PAIR.log;
    return { x: f.x + Math.cos(a) * PAIR.r, z: f.z + Math.sin(a) * PAIR.r, log: { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r, yaw: Math.atan2(Math.cos(a), Math.sin(a)) } };
  };
  // (fireSpot's angles: x = cos a, z = sin a. The camera's side is a = π/4.)
  const cam = Math.PI / 4;
  let seats: FireSeat[] = [seatAt(cam + 0.4 * Math.PI - PAIR.half), seatAt(cam + 0.4 * Math.PI + PAIR.half)];
  for (const k of [0.7, -0.7, 0.55, -0.55, 0.85, -0.85, 0.4, -0.4, 1, 0.25, -0.25, 0]) {
    const c = cam + k * Math.PI;
    const two = [seatAt(c - PAIR.half), seatAt(c + PAIR.half)];
    // The seat and both ends of its log on the fire's own level of land.
    if (two.every((s) => flat(s.x, s.z) && [-0.28, 0.28].every((d) => flat(s.log.x + Math.cos(s.log.yaw) * d, s.log.z - Math.sin(s.log.yaw) * d)))) {
      seats = two;
      break;
    }
  }
  st.pair = { beach, seats };
  return seats;
}
/** (Home 08e.) One of the landing's two (not one who came later or out of a door): she sits with the other on the first night. */
const ofThePair = (st: State, s: Settler, i: number): boolean => st.dawn && i < 2 && !s.lent;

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

/** (Home 04.) Until the first roof the two keep by the fire they lit: one kneeling at it, one across it warming her hands. */
function dawnSpot(b: Beach, keeper: boolean): P2 {
  const dx = b.wreck.x - b.fire.x, dz = b.wreck.z - b.fire.z;
  const l = Math.hypot(dx, dz) || 1;
  // (A little further out than the keeper of old: the flames must not hide her.)
  if (keeper) return { x: b.fire.x + (dx / l) * 0.85, z: b.fire.z + (dz / l) * 0.85 };
  return { x: b.fire.x - (dz / l) * 0.85 - (dx / l) * 0.2, z: b.fire.z + (dx / l) * 0.85 - (dz / l) * 0.2 };
}

/** What the settlers are standing about for: a house up or not, night or day, a block owed or not. */
function moment(st: State): string {
  return `${st.house?.id ?? ''}|${atFireNow(st)}|${st.pile.filter((h) => h).length > st.want}|${st.night}`;
}

/** What a settler with nothing to do does now. */
function think(st: State, s: Settler, i: number): void {
  const beach = st.beach!;
  const n = st.settlers.length;
  const house = st.house;
  // A block was spent: a timber or crate carried from the pile to where it went.
  const night = nightNow(st);
  // (Home 08e.) A first roof that went up after dark, or a town opened in its first evening with the roof
  // already up: the two stay by the fire (no taking things in at the door tonight).
  if (st.dawn && house && atFireNow(st)) s.carried = true;
  // The keeper: lays the fire by day; as night falls, lights it (a stick from the pile, a moment's work).
  if (s.keeper && !st.lit && !st.dawn) {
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
    // (Home 04.) The first roof: the crate is carried to its door and in, and its window lights.
    if (st.dawn && house && !s.carried) {
      s.carried = true;
      const into: Step & { pick?: boolean } = { go: item.at, face: item.at, pose: 'tend', wait: 0.5, pick: true, act: () => {
        st.pile[k]?.release();
        st.pile[k] = null;
        s.w.load = item.load;
      } };
      s.plan.push(into, { go: house.outside }, { go: house.door, hide: true, load: null, act: () => holdLit(st.stage, house.id, st.signals.time.seconds + FIRST_LIT), wait: 2.6 }, { show: house.door, wait: 0.1 }, { go: { x: house.outside.x + (i - n / 2) * 0.4, z: house.outside.z + 0.6 }, pose: 'chat', face: house.door, wait: 1 });
      return;
    }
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
  if (house && !s.carried && st.dawn) {
    // (Home 04.) The other of the two goes in beside the one with the crate (or with it, where no crate is left).
    s.carried = true;
    s.plan.push({ go: house.outside, wait: 0.3 }, { go: house.door, hide: true, act: () => holdLit(st.stage, house.id, st.signals.time.seconds + FIRST_LIT), wait: 2.2 }, { show: house.door, wait: 0.1 }, { go: { x: house.outside.x + (i - n / 2) * 0.4, z: house.outside.z + 0.6 }, pose: 'chat', face: house.door, wait: 1 });
    return;
  }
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
  if (night || atFireNow(st)) {
    // (Home 08e.) The landing's two sit side by side on their logs from dusk to dawn; anyone else stands round.
    const pair = ofThePair(st, s, i) ? pairSeats(st)[i] : undefined;
    const spot = pair ? { at: { x: pair.x, z: pair.z }, pose: 'sit' as PoseName } : fireSpot(st, i, n);
    // Out at the fire: their roof's windows are dark until they go in (window-light.behaviour.ts).
    if (pair && house) setOccupied(st.stage, house.id, false);
    // The far light answering out in the mist: everybody at the fire turns to look at it.
    if (st.far && farLightStrength(st.far.t) > 0 && Math.hypot(s.w.x - spot.at.x, s.w.z - spot.at.z) <= 0.3) {
      s.plan.push({ face: st.far, pose: 'look', wait: Math.max(0.3, FAR_LIGHT - st.far.t) });
      return;
    }
    if (Math.hypot(s.w.x - spot.at.x, s.w.z - spot.at.z) > 0.15 || s.w.still !== spot.pose) s.plan.push({ go: spot.at, face: beach.fire, pose: spot.pose, wait: 2 });
    else s.plan.push({ wait: 1, idle: moment(st) });
    if (st.lit && night) st.night = true;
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
    s.plan.push({ go: house.outside, wait: 0.2 + i * 0.6 }, { go: house.door, hide: true, act: () => {
      s.home = true;
      setOccupied(st.stage, house.id, true);
    } });
    return;
  }
  // By day: stand about by the wreck (or by the house once it is up), now and then turning to talk.
  const byFire = st.dawn && !house;
  const p = house ? { x: house.outside.x + Math.cos(i * 1.7) * 1.2, z: house.outside.z + Math.sin(i * 1.7) * 1.2 } : byFire ? dawnSpot(beach, !!s.keeper) : beach.stand[i % beach.stand.length]!;
  if (Math.hypot(s.w.x - p.x, s.w.z - p.z) > 0.3) s.plan.push({ go: p, face: house ? house.outside : byFire ? beach.fire : beach.wreck, pose: byFire ? (s.keeper ? 'tend' : 'look') : i % 3 === 1 ? 'look' : 'chat', wait: 3, idle: moment(st) });
  else if (byFire) s.plan.push({ face: beach.fire, pose: s.keeper ? 'tend' : 'look', wait: 5, idle: moment(st) });
  else s.plan.push({ pose: rand(st.seed, 'idle', i, Math.floor(st.signals.time.seconds / 5)) < 0.5 ? 'chat' : 'stand', wait: 5, idle: moment(st) });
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
      // (Home 05b: taller by each spar burnt through the first night, and a little broader.)
      const spar = flameTallOn(st.stage), broad = 1 + (spar - 1) * 0.3;
      const tall = (0.25 + 0.7 * lv) * (0.9 + 0.2 * rand(drawing, 'flame', p)) * size.flame * spar;
      h.setMatrix(place(f.x, f.y + size.flameY, f.z, yaw + p * (Math.PI / 2), 0.7 * (0.5 + 0.5 * lv) * size.flame * broad, tall * 1.25, 0.7 * size.flame * broad, M));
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
    // (Home 05b: by night the fire is a light in the picture itself, and this wash, which stood in for one and
    // would lie on its ground as a dull round patch, gives way to it.)
    st.glow.setParams((0.01 + 0.16 * dark * dark) * Math.min(1, lv) * (1 - Math.min(1, firePoolOn(st.stage)?.strength ?? 0)));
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
    if (!s.home && !st.held) {
      if (s.plan.length === 0) think(st, s, i);
      run(st, s, dt);
    }
    s.w.update(dt);
    i++;
  }
  if (!st.done && st.settlers.length > 0 && st.settlers.every((s) => s.home || s.fisher)) st.done = true;
  grow(st);
  drawFire(st, dt);
  drawNight(st, dt);
}

/** (Home 14) The two are up the sand from the hull's side to the fire in about this long (seconds), whatever the strand's length. */
const ASHORE_SECONDS = 3.6;
/** (Home 04.) Seconds the first roof's window is lit after its people go in, whatever the hour. */
const FIRST_LIT = 40;

/**
 * (Home 04.) What the opening (./opening/film.ts) asks of the landing: `hold` before anybody is ashore
 * (nobody drawn, the fire unlit), `ashore` as the two come up from the water's edge with a crate and one
 * kneels to light the fire, `done` at the hand-over (everybody in place, the fire burning: the same
 * whether the film ran or was skipped), `sky` the dawn's progress (0 its first dark, which is the night's
 * own picture and Home 04b's storm, to 1 full day; never the night's part, which would begin the rules' first night), `wreck` the wreck and its things strewn up the sand
 * drawn or not (Home 04b: she has not struck yet, and the boat on the water is the film's).
 */
export interface LandfallFilm {
  readonly beach: Beach | null;
  hold(): void;
  ashore(): void;
  done(): void;
  sky(dawn: number): void;
  /**
   * (Home 14) `things`: her crates, timbers and odds and ends on the sand, shown apart from the wreck itself (the wave
   * throws them up the strand before the hull she was lies still); a function says it for each by where it lies
   * (they come into sight one after another as the white water passes over them, not all at a blink).
   */
  wreck(shown: boolean, things?: boolean | ((x: number, z: number) => boolean)): void;
  /** (Home 14) Where each of the two stands as `ashore` begins: on the sand at the hull's landward side (the two who sat in her step out to there). */
  comes(): Pt[];
}

export function landfallFilm(stage: LifeStage): LandfallFilm | null {
  const st = states.get(stage);
  if (!st) return null;
  const two = (): Settler[] => st.settlers.filter((s) => !s.home);
  /** Where each of the two stands as they come ashore: at the hull's landward side, the second a step up the sand toward his place. */
  const comes = (): Pt[] => {
    const b = st.beach;
    if (!b || !st.shape) return [];
    return two().map((s, i) => {
      const to = dawnSpot(b, !!s.keeper);
      const l = Math.hypot(to.x - b.side.x, to.z - b.side.z) || 1, k = Math.min(l, 0.45 * i) / l;
      const x = b.side.x + (to.x - b.side.x) * k, z = b.side.z + (to.z - b.side.z) * k;
      return { x, y: groundY(st.shape!, x, z) + 0.02, z };
    });
  };
  const rest = (s: Settler): void => {
    s.plan = [];
    s.wait = 0;
    s.going = false;
    s.w.walk([]);
    s.w.load = null;
  };
  return {
    get beach() {
      return st.beach;
    },
    hold() {
      st.held = true;
      st.lit = st.lighting = false;
      st.fire = st.glowNow = 0;
      for (const p of st.puffs) p.h.setMatrix(HIDDEN);
      for (const s of two()) {
        rest(s);
        s.w.hide();
      }
    },
    ashore() {
      const b = st.beach;
      if (!b || !st.shape || !st.held) return;
      st.held = false;
      const from = comes();
      two().forEach((s, i) => {
        rest(s);
        // Up the sand from the hull's side, the one with a crate in her arms: hurrying (the storm is on them still),
        // so the fire is reached and catching as the film ends, however far up the strand it lies.
        const to = dawnSpot(b, !!s.keeper), at = from[i]!;
        s.w.at(at, Math.atan2(to.x - at.x, to.z - at.z));
        s.w.pace = Math.max(PACE, Math.min(PACE * 2.4, Math.hypot(to.x - at.x, to.z - at.z) / ASHORE_SECONDS));
        const walks = (): void => void (s.w.pace = PACE);
        if (s.keeper) s.plan.push({ go: to, face: b.fire, pose: 'tend', wait: 0.5, act: walks }, { act: () => (st.lit = true), wait: 1 });
        else s.plan.push({ load: 'crate', wait: 0.05 }, { go: to, face: b.fire, pose: 'tend', wait: 0.5, act: walks }, { load: null, pose: 'look', face: b.fire, wait: 1 });
      });
    },
    done() {
      const b = st.beach;
      st.held = false;
      if (!b || !st.shape || !st.dawn || st.house) return;
      st.lit = true;
      st.fire = Math.max(st.fire, 0.7);
      two().forEach((s) => {
        // Already where the film left them: left be. (Slice 04b) Still walking up the sand (a hurried film, or the
        // last stretch of their way at twelve seconds): they finish their walk, never put there at a jump.
        const p = dawnSpot(b, !!s.keeper);
        if (s.w.shown && Math.hypot(s.w.x - p.x, s.w.z - p.z) < 0.4) return;
        if (s.w.shown && (s.plan.length > 0 || s.going)) return;
        rest(s);
        s.w.at({ x: p.x, y: groundY(st.shape!, p.x, p.z) + 0.02, z: p.z }, s.w.heading);
        s.w.face(b.fire.x, b.fire.z);
        s.w.still = s.keeper ? 'tend' : 'look';
      });
    },
    sky(dawn) {
      // Never the night's own part: the rules' first night begins the moment the sky is told "night" (src/app/main.ts
      // follows the phase), and the storm is not that night. The dawn's first instant is the night's picture
      // (grade, cloud and stars: src/render/grade.ts `dawnStops`), so the storm's dark is dawn held at its start.
      const p = partPhases().dawn;
      (st.signals as Partial<SignalsDriver>).setPhase?.(p.start + (p.end - p.start) * Math.min(0.999, Math.max(0.001, dawn)));
    },
    wreck(shown, things = shown) {
      if (st.empire && (st.empire as { boat?: { repaired: boolean } }).boat?.repaired) return;
      st.wreck?.setVisible(shown);
      const b = st.beach;
      const seen = (p: P2 | null | undefined): boolean => (typeof things === 'function' ? !!p && things(p.x, p.z) : things);
      // (Her odds and ends, then the marks they were dragged up the sand by: as the landing laid them, sync above.)
      st.strewn.forEach((h, i) => h.setVisible(seen(b && (i < b.strewn.length ? b.strewn[i]!.at : b.drag[i - b.strewn.length]?.from))));
      // (Home 05e.) Her crates and timbers too: they came ashore with her, so they are not on the sand in the flashes.
      st.bare = things === false;
      st.pile.forEach((h, i) => h?.setVisible(seen(b?.pile[i]?.at)));
      for (const sp of st.spars) sp.h?.setVisible(seen(sp.at));
    },
    comes,
  };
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
  for (const sp of st.spars) sp.h?.release();
  st.spars = [];
  st.sparsLaid = false;
  st.sparTotal = 0;
  for (const w of st.washed) {
    w.h.release();
    w.glint?.release();
  }
  st.washed = [];
  for (const h of st.kept) h.release();
  st.kept = [];
  st.far?.h?.release();
  st.far = null;
  st.cat?.h.release();
  st.cat = null;
}

/** The nearer of two hits along a ray, or null. */
const nearer = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));

/**
 * Where a ray (o, unit d) meets the fire of size `level` at `f` (the middle of its square), or null: a generous
 * sphere round its flames, and (Home 06b5) its whole square as a low slab (stones high: a taller box hid the
 * squares behind the fire from a tap, and the first House could not be laid there), so a tap on its
 * stones' corner or on the sand round them builds it up, as the guide's arrow over it asks.
 */
export function fireHit(f: { x: number; y: number; z: number }, level: number): (o: V3, d: V3) => number | null {
  const size = fireStage(level);
  const c = { x: f.x, y: f.y + size.flameY * 0.6 + 0.2, z: f.z };
  const r = Math.max(0.6, size.flameY * 0.6 + 0.35);
  const fx = Math.floor(f.x), fz = Math.floor(f.z);
  const lo = { x: fx, y: f.y - 0.05, z: fz }, hi = { x: fx + 1, y: f.y + 0.3, z: fz + 1 };
  return (o, d) => nearer(hitSphere(o, d, c, r), hitBox(o, d, lo, hi));
}

/** What of the landing may be tapped: the fire (Round A). */
function tapTargets(st: State): TapTarget[] {
  if (!st.beach || !st.empire) return [];
  const out: TapTarget[] = [{ hit: fireHit(st.beach.fire, st.level), act: () => void fireTapped(st.stage) }];
  // Through the first night, the spars on the sand: a settler carries the one tapped to the fire.
  if (firstNight(st.empire)) st.spars.forEach((sp, i) => {
    if (sp.taken || !sp.h) return;
    out.push({ hit: (o, d) => hitSphere(o, d, { x: sp.at.x, y: sp.at.y + 0.08, z: sp.at.z }, 0.5), act: () => void tapSpar(st, i) });
  });
  return out;
}

// ── Round A: Keep the fire in (the first night) ─────────────────────────

/**
 * The wreck's spars on the sand for the first night's fire, as many as the rules count (once, in chapter 1):
 * where the rules lay them (`sparsAt`, within a short walk of the fire), else round the wreck.
 */
function layOutSpars(st: State): void {
  const e = st.empire as SparEmpire | null, shape = st.shape;
  if (st.sparsLaid || !e || !shape || !st.beach || e.chapter > 1) return;
  const left = Math.max(0, Math.floor(e.spars ?? 0));
  if (left === 0) return;
  if (e.sparsAt) {
    const at = e.sparsAt();
    // (Laid once the rules know the walks: until then they have nowhere to lay them.)
    if (at.length === 0) return;
    st.sparsLaid = true;
    st.sparTotal = left;
    at.forEach((sp, i) => {
      const x = keyX(sp.at) + 0.5, z = keyZ(sp.at) + 0.5;
      const yaw = ((((sp.at ^ st.seed) * 2654435761) >>> 0) / 2 ** 32) * Math.PI * 2;
      const p = { x, y: groundY(shape, x, z), z };
      st.spars.push({ key: sp.key, at: p, yaw, look: i, h: st.stage.spawnMesh(sparMesh(i), place(p.x, p.y, p.z, yaw, 1, 1, 1, M)), taken: false });
    });
    return;
  }
  st.sparsLaid = true;
  st.sparTotal = left;
  const spots = sparSpots(st.beach.wreck, st.beach.fire, (x, z) => isLand(shape, x, z));
  spots.slice(0, left).forEach((p, i) => {
    const at = { x: p.x, y: groundY(shape, p.x, p.z), z: p.z };
    st.spars.push({ key: null, at, yaw: p.yaw, look: i, h: st.stage.spawnMesh(sparMesh(i), place(at.x, at.y, at.z, p.yaw, 1, 1, 1, M)), taken: false });
  });
}

/** Where a settler stands to throw something on the fire: beside it, on his own side. */
function throwSpot(st: State, s: Settler): P2 {
  const f = st.beach!.fire;
  const dx = s.w.x - f.x, dz = s.w.z - f.z;
  const l = Math.hypot(dx, dz) || 1;
  const k = 0.55 + st.level * 0.1;
  return { x: f.x + (dx / l) * k, z: f.z + (dz / l) * k };
}

/**
 * A spar tapped: the rules lend a hand for it (`lend`), and a settler fetches it and throws it on the fire:
 * one of the landing's settlers free, else somebody from the door the rules sent from. Several may be out
 * at once, each with a spar. True if somebody went.
 */
function tapSpar(st: State, i: number): boolean {
  const sp = st.spars[i];
  const e = st.empire as SparEmpire | null;
  if (!sp || sp.taken || !sp.h || !st.beach || !e || !firstNight(e)) return false;
  let lend: Lend | null = null;
  if (sp.key && e.lend) {
    lend = e.lend(sp.key);
    if (!lend) return false;
  }
  let who: Settler | null = null, bd = Infinity;
  for (const s of st.settlers) {
    if (!s.w.shown || s.home || s.busy) continue;
    const d = Math.hypot(s.w.x - sp.at.x, s.w.z - sp.at.z);
    if (d < bd) {
      bd = d;
      who = s;
    }
  }
  if (!who && lend) {
    // Nobody at the fire free: the one the rules sent comes out of their door, and goes in again after.
    const from = { x: keyX(lend.from) + 0.5, z: keyZ(lend.from) + 0.5 };
    const w = new Walker(st.stage, st.seed, 60 + st.settlers.length);
    w.at({ ...from, y: groundY(st.shape, from.x, from.z) }, bearingOf(from, sp.at));
    who = { w, plan: [], going: false, wait: 0, home: false, carried: true, lent: from };
    st.settlers.push(who);
  }
  if (!who) {
    if (lend && sp.key) e.unlend?.(sp.key);
    return false;
  }
  const s = who;
  sp.taken = true;
  s.busy = true;
  s.wait = 0;
  s.going = false;
  s.w.walk([]);
  const f = st.beach.fire;
  // He hurries: the fire is burning down (fast enough that the spar is burning within SPAR_SECONDS).
  const there = Math.hypot(sp.at.x - s.w.x, sp.at.z - s.w.z) + Math.hypot(f.x - sp.at.x, f.z - sp.at.z);
  s.w.pace = Math.max(PACE * 1.5, Math.min(PACE * 3.5, (there * 1.35) / (SPAR_SECONDS - 1.5)));
  s.plan = [
    { go: sp.at, face: sp.at, pose: 'tend', wait: 0.45, act: () => {
      sp.h?.release();
      sp.h = null;
      s.w.load = 'plank';
    } },
    { go: throwSpot(st, s), face: f, pose: 'tend', wait: 0.4, act: () => throwOn(st, s, sp.key) },
  ];
  return true;
}

/** One who came out of a door for a spar goes in there again (the rest stay by the fire). */
function goBackIn(st: State, s: Settler): void {
  if (s.lent) s.plan.push({ go: s.lent, hide: true, act: () => (s.home = true) });
}

/** The spar goes on the fire: it leaps up, and the next of the five things comes to the edge of the light. */
function throwOn(st: State, s: Settler, key: string | null): void {
  s.w.load = null;
  s.w.pace = PACE;
  const f = st.beach!.fire;
  fxOf(st.stage).play({ actor: 'puff', variant: 'dust' }, 0.6, (t, m) => place(f.x, f.y + 0.3 + t * 0.6, f.z, 0, 0.25 + t * 0.5, 0.25 + t * 0.5, 0.25 + t * 0.5, m), { smooth: true });
  st.fire = Math.max(st.fire, 1.2);
  const e = st.empire as SparEmpire | null;
  let grant: SparGrant | null;
  if (key && e?.lent) {
    // What this one brings: the next of the five (the rules count the spars thrown on in order).
    const next = SPAR_GRANTS[Math.max(0, Math.min(SPAR_GRANTS.length - 1, st.sparTotal - Math.floor(e.spars ?? 0)))]!;
    grant = e.lent(key) ? next : null;
  } else grant = e?.feedSpar?.() ?? null;
  if (grant === 'barrel' || grant === 'chest') wash(st, s, grant);
  else {
    s.busy = false;
    goBackIn(st, s);
    if (grant === 'survivor') survivor(st);
    else if (grant === 'far-light') farLight(st);
    else if (grant === 'cat') shipsCat(st);
  }
}

/** The light's reach at the landing (the rules' fire). */
const reachOf = (st: State): number => (st.empire as FireEmpire | null)?.fire?.reach ?? 10;
const landOf = (st: State) => (x: number, z: number): boolean => !!st.shape && isLand(st.shape, x, z);

/**
 * (Home 10) What the barrel held rises from it as it is opened: the one coin of a paying click when the rules
 * paid gold for its spar (`earned`, why 'spar'), a Block's card when they paid a Block (before the town knows
 * gold). It was three coins either way: gold on the first night, before there is any, and a fourth from the
 * first house.
 */
function barrelPay(st: State, x: number, y: number, z: number): void {
  if (st.barrelGold > 0) {
    st.barrelGold--;
    coinFrom(st.stage, x, y, z);
  } else riseTo(st.stage, x, y, z, 1, { card: 'blocks' });
}

/** A barrel or a sea chest washes in on the tide line at the edge of the light; the settler fetches it up to the fire. */
function wash(st: State, s: Settler, kind: 'barrel' | 'chest'): void {
  const beach = st.beach!, f = beach.fire;
  const out = bearingOf(f, landingOf(st.stage)?.cove ?? beach.wreck);
  const tide = tidePoint(f, reachOf(st), out + (kind === 'barrel' ? 0.7 : -0.7), landOf(st));
  if (!tide) {
    // No shore in the light: what it brought rises at the fire.
    s.busy = false;
    goBackIn(st, s);
    if (kind === 'barrel') barrelPay(st, f.x, f.y + 0.5, f.z);
    else riseTo(st.stage, f.x, f.y + 0.5, f.z, 2, { card: 'blocks' });
    return;
  }
  const at = { ...tide.at, y: groundY(st.shape, tide.at.x, tide.at.z) };
  const h = st.stage.spawnMesh(kind === 'barrel' ? debrisMesh('barrel') : chestMesh(), HIDDEN);
  const w: Washed = { kind, h, from: tide.sea, at, t: 0 };
  st.washed.push(w);
  // Beside it on the fire's side, to pick it up.
  const dx = f.x - at.x, dz = f.z - at.z, l = Math.hypot(dx, dz) || 1;
  const by = { x: at.x + (dx / l) * 0.4, z: at.z + (dz / l) * 0.4 };
  const down = { x: f.x + (-dz / l) * 1.1 + (dx / l) * -0.2, z: f.z + (dx / l) * 1.1 + (dz / l) * -0.2 };
  s.plan.push(
    { wait: 1.2 },
    { go: by, face: at, pose: 'tend', wait: 0.8, act: () => {
      if (w.kind === 'barrel') barrelPay(st, at.x, at.y + 0.35, at.z);
      else riseTo(st.stage, at.x, at.y + 0.35, at.z, 2, { card: 'blocks' });
      w.h.release();
      w.glint?.release();
      st.washed = st.washed.filter((q) => q !== w);
      s.w.load = w.kind === 'barrel' ? 'barrel' : 'crate';
    } },
    { go: down, face: f, pose: 'tend', wait: 0.5, act: () => {
      s.w.load = null;
      const gy = groundY(st.shape, down.x, down.z);
      st.kept.push(st.stage.spawnMesh(w.kind === 'barrel' ? restingMesh('barrel') : chestMesh(), place(down.x, gy, down.z, Math.atan2(dx, dz), 1, 1, 1, M)));
      s.busy = false;
      goBackIn(st, s);
    } },
  );
}

/** A fourth survivor walks in out of the mist to the fire, and is one of them from now on. */
function survivor(st: State): void {
  const beach = st.beach!, f = beach.fire;
  const inland = bearingOf(landingOf(st.stage)?.cove ?? beach.wreck, f);
  const from = mistPoint(f, reachOf(st), inland, landOf(st));
  if (!from) return;
  const w = new Walker(st.stage, st.seed, 40 + st.settlers.length);
  w.at({ ...from, y: groundY(st.shape, from.x, from.z) }, bearingOf(from, f));
  w.pace = 0.7;
  st.settlers.push({ w, plan: [], going: false, wait: 0, home: false, carried: true });
}

/** A far light answers out in the mist, toward the dead beacon, for five seconds, and goes out. */
function farLight(st: State): void {
  const beach = st.beach!, f = beach.fire;
  const beacon = farBeaconOf(st.stage) ?? landingOf(st.stage)?.cove ?? beach.wreck;
  // Out in the mist toward the beacon, as far as the view still shows it (it is no use answering off the picture).
  const view = appView();
  const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
  let p = farLightAt(f, beacon, reachOf(st));
  const y = f.y + 1.8;
  for (let past = FAR_PAST; past >= -2; past -= 1) {
    p = farLightAt(f, beacon, reachOf(st) + past - FAR_PAST);
    const at = view?.worldToScreen?.([p.x, y, p.z]);
    if (!at || !w || (at[0] > 60 && at[0] < w - 60 && at[1] > 90 && at[1] < h - 140)) break;
  }
  st.far?.h?.release();
  st.far = { x: p.x, y, z: p.z, t: 0, h: null };
  for (const s of st.settlers) if (!s.busy && !s.home) {
    // Off whatever they were standing about for: they turn to it (think's night branch).
    if (s.plan[0]?.idle !== undefined || s.plan.length === 0) {
      s.plan = [];
      s.wait = 0;
    }
  }
}

/** The ship's cat walks in along the shore out of the dark and sits by the fire. */
function shipsCat(st: State): void {
  const beach = st.beach!, f = beach.fire;
  const along = bearingOf(f, beach.wreck) + 1.0;
  const from = mistPoint(f, reachOf(st) - 1.5, along, landOf(st)) ?? { x: beach.side.x, z: beach.side.z };
  const dx = beach.wreck.x - f.x, dz = beach.wreck.z - f.z, l = Math.hypot(dx, dz) || 1;
  const sit = { x: f.x + (dx / l) * 0.75 + (-dz / l) * 0.35, z: f.z + (dz / l) * 0.75 + (dx / l) * 0.35 };
  const line = st.paths.way(from, sit);
  const start = { x: from.x, y: groundY(st.shape, from.x, from.z), z: from.z };
  st.cat = { line: [start, ...line], s: 0, h: st.stage.spawnMesh(catMesh(true), HIDDEN), sitting: false, face: bearingOf(sit, f) };
}

/** The night's things, once a frame: spars the rules no longer count put away, things washing in, the far light, the cat. */
function drawNight(st: State, dt: number): void {
  const e = st.empire as FireEmpire | null;
  // (Laid as soon as the rules count them: a rules version that gives them at nightfall still has them drawn.)
  if (!st.sparsLaid) {
    layOutSpars(st);
    if (st.bare) for (const sp of st.spars) sp.h?.setVisible(false);
  }
  // As many spars on the sand as the rules count (a spar thrown on some other way is gone from the sand);
  // by the rules' places, the ones they no longer lay.
  const se = e as SparEmpire | null;
  if (se?.sparsAt && st.spars.some((sp) => sp.key && sp.h && !sp.taken)) {
    const lying = new Set(se.sparsAt().map((q) => q.key));
    for (const sp of st.spars) {
      if (!sp.key || !sp.h || sp.taken || lying.has(sp.key)) continue;
      sp.h.release();
      sp.h = null;
      sp.taken = true;
    }
  }
  const count = Math.max(0, Math.floor(e?.spars ?? 0));
  let lying = st.spars.filter((sp) => sp.h && !sp.taken).length;
  for (let i = st.spars.length - 1; i >= 0 && lying > count; i--) {
    const sp = st.spars[i]!;
    if (!sp.h || sp.taken) continue;
    sp.h.release();
    sp.h = null;
    sp.taken = true;
    lying--;
  }
  const t = st.signals.time.seconds;
  for (const w of st.washed) {
    w.t += dt;
    // In on the swell over three seconds, rocking, then still on the sand.
    const u = Math.min(1, w.t / 3);
    const k = easeOut(u);
    const x = w.from.x + (w.at.x - w.from.x) * k, z = w.from.z + (w.at.z - w.from.z) * k;
    const afloat = 1 - u;
    const y = w.at.y * u + (SEA_Y + Math.sin(onTwos(t) * 2.2) * 0.02) * afloat;
    w.h.setMatrix(place(x, Math.max(y, SEA_Y - 0.05), z, bearingOf(w.from, w.at) + Math.sin(onTwos(t) * 1.4) * 0.12 * afloat, 1, 1, 1, M));
    // A steady glint over it, self-lit: something has come in out of the dark (it is found at night).
    w.glint ??= st.stage.spawnMesh(glintMesh(), HIDDEN);
    w.glint.setMatrix(facingCamera(x, Math.max(y, SEA_Y) + 0.42, z, 1.6 * Math.min(1, w.t / 1.5), M2));
    w.glint.setParams(1, 0, 0, TOKEN);
  }
  if (st.far) {
    st.far.t += dt;
    const k = farLightStrength(st.far.t);
    if (st.far.t >= FAR_LIGHT) {
      st.far.h?.release();
      st.far = null;
    } else {
      if (!st.far.h) st.far.h = st.stage.spawnMesh(farLightMesh(), HIDDEN);
      // Self-lit and over the mist (as a coin flying to the count is): seen out in the dark.
      st.far.h.setMatrix(facingCamera(st.far.x, st.far.y, st.far.z, 1.7 * (0.35 + 0.65 * k), M));
      st.far.h.setParams(k, 0, 0, TOKEN);
    }
  }
  const c = st.cat;
  if (c && !c.sitting) {
    c.s += dt * 0.55;
    let left = c.s, i = 1, at = c.line[0]!, heading = c.face;
    for (; i < c.line.length; i++) {
      const a = c.line[i - 1]!, b = c.line[i]!;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (left <= len) {
        const u = len > 0 ? left / len : 1;
        at = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u };
        heading = Math.atan2(b.x - a.x, b.z - a.z);
        break;
      }
      left -= len;
    }
    if (i >= c.line.length) {
      at = c.line[c.line.length - 1]!;
      c.sitting = true;
      c.h.release();
      c.h = st.stage.spawnMesh(catMesh(false), HIDDEN);
      c.h.setMatrix(place(at.x, at.y, at.z, c.face, 1, 1, 1, M));
    } else {
      // A little lift with each step, on twos (no slide, no float).
      const step = Math.abs(Math.sin(onTwos(t) * 9)) * 0.01;
      c.h.setMatrix(place(at.x, at.y + step, at.z, heading, 1, 1, 1, M));
    }
  }
}

const states = new WeakMap<LifeStage, State>();

/** The landing as the town draws it (tests, the pictures). */
/** (Home 08e.) Where the landing's two sit on the first night (their logs: the fire circle draws them), or none. */
export function firstNightSeats(stage: LifeStage): readonly FireSeat[] {
  const st = states.get(stage);
  return st?.dawn ? pairSeats(st) : [];
}

export function landfallOn(stage: LifeStage): {
  beach: Beach | null;
  pile: number;
  settlers: { x: number; z: number; shown: boolean; load: Load | null; home: boolean; pose: PoseName; busy: boolean }[];
  lit: boolean;
  fire: number;
  night: boolean;
  done: boolean;
  /** Round A: the spars still lying on the sand, things washing in, set down by the fire, the far light, the cat. */
  spars: { x: number; y: number; z: number }[];
  washed: number;
  kept: number;
  far: { x: number; z: number; strength: number } | null;
  cat: { sitting: boolean } | null;
} | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    beach: st.beach,
    pile: st.pile.filter((h) => h).length,
    settlers: st.settlers.map((s) => ({ x: s.w.x, z: s.w.z, shown: s.w.shown, load: s.w.load, home: s.home, pose: s.w.still, busy: !!s.busy })),
    lit: st.lit,
    fire: st.fire,
    night: st.night,
    done: st.done,
    spars: st.spars.filter((sp) => sp.h && !sp.taken).map((sp) => ({ ...sp.at })),
    washed: st.washed.length,
    kept: st.kept.length,
    far: st.far ? { x: st.far.x, z: st.far.z, strength: farLightStrength(st.far.t) } : null,
    cat: st.cat ? { sitting: st.cat.sitting } : null,
  };
}

export default defineSystem<State>({
  id: 'lights.landfall',
  order: 38,
  create(ctx) {
    const st: State = { barrelGold: 0, stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, empire: null, shape: null, dressing: null, paths: new Paths(), beach: null, house: null, settlers: [], pile: [], want: 0, landed: [], wreck: null, wreckAt: [NaN, NaN, NaN, NaN], strewn: [], hearth: null, flames: [], glow: null, lit: false, lighting: false, fire: 0, night: false, done: false, puffs: [], twos: new Twos(0.3), off: () => {}, opened: 0, rock: null, level: 0, glowNow: 0, untap: () => {}, spars: [], sparsLaid: false, sparTotal: 0, washed: [], kept: [], far: null, cat: null, offEmpire: () => {}, dawn: false, held: false, pair: null };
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
    // Round A: the interface's hand over a spar (the first night: they are hard to find in the dark).
    setSparsSource(ctx.stage, {
      list: () => (st.empire && firstNight(st.empire) ? st.spars.map((sp, i) => ({ i, key: sp.key, ...sp.at, ok: !sp.taken && !!sp.h })).filter((q) => q.ok) : []),
      tap: (i) => tapSpar(st, i),
      fire: () => st.beach?.fire ?? null,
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
      st.offEmpire();
      st.offEmpire = () => {};
      st.empire = empire;
      // Round A: the first night's fire held (never down to embers): the blocks it earned rise from it.
      st.barrelGold = 0;
      if (empire) {
        const offHeld = empire.on('fireHeld', (p) => {
          const f = st.beach?.fire;
          if (f && p.blocks > 0) riseTo(st.stage, f.x, f.y + 0.6, f.z, Math.min(4, p.blocks), { card: 'blocks' });
        });
        // (Home 10) A spar's barrel paid in gold: its coin rises from the barrel when it is opened (barrelPay),
        // not from the first house now.
        const offSpar = empire.on('earned', (p) => {
          if (p.why !== 'spar') return;
          st.barrelGold++;
          coinTaken(st.stage, p.at);
        });
        st.offEmpire = () => {
          offHeld();
          offSpar();
        };
      }
    }
    if (!empire || !st.shape) return;
    if (!st.beach) setUp(st, empire);
    step(st, dt);
    // Voyage (Stage 2, marked): once the boat is repaired she is drawn afloat (src/life/lights/sea), launched
    // from where the wreck lay: the wreck is put away in the same frame.
    if ((empire as { boat?: { repaired: boolean } }).boat?.repaired) st.wreck?.setVisible(false);
    else {
      // (Sea 16) Before the mend the wreck lies where the sea says: on the beach, or floated round to her pier.
      const w = seaOf(st.stage)?.wreck;
      const at = st.wreckAt;
      if (w && st.wreck && (w.x !== at[0] || w.z !== at[1] || w.yaw !== at[2] || w.y !== at[3])) {
        [at[0], at[1], at[2], at[3]] = [w.x, w.z, w.yaw, w.y];
        st.wreck.setMatrix(fly(w.x, w.y, w.z, w.yaw, w.pitch, w.roll, 1, M));
      }
    }
  },
  dispose(st) {
    st.off();
    setFirePoint(st.stage, null);
    setSparsSource(st.stage, null);
    st.untap();
    st.offEmpire();
    clear(st);
    states.delete(st.stage);
  },
});

