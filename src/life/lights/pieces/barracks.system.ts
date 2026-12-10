// The barracks' squads (Stage 5a, chapter 6; pieces owner). Their fixed things are the props' (K11,
// src/parts/lights/barracks.ts); the rules say who is trained, who is ready and who is aboard
// (src/empire/lights: `barracks()`, `squads()`, event `trained`).
//
//   training     eight of the town come walking from their homes, one after another, to the barracks' porch;
//                there each is handed a helmet and a spear at the rack, goes in at the door and out at the back
//                into the yard, and falls in: two ranks of four. They drill (./barracks.ts: in step, along the
//                yard and back, turning about) for the two minutes
//   trained      they halt facing the hall and the front man takes up the squad's small banner
//   off duty     by day two stand at the gate (either side of the barracks' door) and two at the pier, the rest
//                drill in the yard (one squad drills at a time; another rests indoors); a squad being trained
//                has the yard. By night everybody sleeps in the barracks but the two at the gate, with torches
//   aboard       (`board`) they march to the quay in a file and go up her plank one by one
//   a raid       the squads at home turn out as a castle's garrison does (src/life/raid/sally.ts reads them
//                through `addGarrisons`): the alarm, out of the door at the double, to the landing, the brawl,
//                the cheer, home. Nothing for the Defence owner to call.
//
// Nothing appears or vanishes where it can be seen: people come out of doors and go in at them. A town opened with
// a squad already drilling (or aboard) shows it where it is. Caps: 48 men drawn (16 on a phone, none at the rough
// levels: the squads still turn out against a raid there, unseen as the rest of the town's people are).

import { CELL_H, DIR4, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import type { Barracks, Squad } from '@/empire/lights-api';
import { bannerColor } from '@/gen/flag/draw';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { squadBannerMesh } from '@/parts/lights/barracks';
import { toolMesh, TOOL_PIECE, type Tool } from '@/parts/people/extras';
import { applyHold } from '@/parts/people/hands';
import { buildPerson, lookOf, PIECES, rigOf, type Look, type Rig } from '@/parts/people/person';
import { poseOf, rigMatrices, sitDrop, type Pose } from '@/parts/people/pose';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { phrase } from '@/core/phrase';
import { footing, groundOf, type Foot } from '../../people/footing';
import { addGarrisons, type GarrisonView } from '../../people/garrison.system';
import type { Soldier, Troop } from '../../people/troop';
import { empireOf, landingOf, type TownEmpire } from '../empire';
import { nodeNear, Paths, straight } from '../paths';
import { shipsOf } from '../ships/show';
import { capFor, rough, standAt } from '../view';
import type { Pt } from '../walker';
import { barracksPlaces, drillAt, drillSpot, reachOf, type BarracksPlace, type P3 } from './barracks';

/** What the squads read of the empire (the shell's Empire; a fake in tests). */
export type SquadEmpire = TownEmpire & { barracks?(): readonly Barracks[]; squads?(): readonly Squad[] };

/** Seconds between two readings of the rules. */
const READ_EVERY = 0.5;
/** Walking pace (columns a second), and at the double. */
const PACE = 0.8, DOUBLE = 1.15;
/** Seconds between one recruit setting out from home and the next. */
const MUSTER_GAP = 0.9;
/** Seconds at the rack (helmet on, spear taken), and indoors between the front door and the back. */
const AT_RACK = 0.9, THROUGH = 1.2;
const HELMET = '#8d8e99';
const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SQUAD_TITLE = phrase('The squad marches out to meet the raiders!');

type Where = 'out' | 'yard' | 'in' | 'aboard';
type Step =
  | { k: 'walk'; to: P3; straight?: boolean; run?: boolean; started?: boolean }
  | { k: 'face'; heading: number; secs: number }
  | { k: 'arm' }
  | { k: 'in' }
  | { k: 'pause'; secs: number }
  | { k: 'out'; at: P3; heading: number; yard: boolean }
  | { k: 'drill' }
  | { k: 'stand'; heading: number; torch?: boolean }
  | { k: 'aboard' };

/** One man of a squad: a townsman, then (from the rack) in a helmet with a spear. */
class Man {
  readonly civil: Look;
  readonly armedLook: Look;
  rig: Rig;
  armed = false;
  private pieces: InstanceHandle[] | null = null;
  private tool: { kind: Tool; h: InstanceHandle } | null = null;
  private local = new Float32Array(96);
  private world = new Float32Array(96);
  x = 0;
  y = 0;
  z = 0;
  heading = 0;
  shown = false;
  where: Where = 'in';
  torch = false;
  /** What he is doing now and what comes next. */
  steps: Step[] = [];
  /** His standing order (compared each reading: a new one sets him off). */
  order = '';
  t = 0;
  private line: Pt[] = [];
  private lens: number[] = [0];
  private s = 0;
  stride = 0;
  pace = PACE;
  moving = false;

  constructor(seed: number, readonly index: number) {
    const lookSeed = (rand(seed, 'recruit', index) * 1e9) >>> 0;
    this.civil = lookOf(lookSeed, false);
    this.armedLook = { ...this.civil, hat: 'helmet', hatColor: HELMET, hairStyle: 'short' };
    this.rig = rigOf(this.civil);
    this.stride = rand(seed, 'stride', index);
  }

  get look(): Look {
    return this.armed ? this.armedLook : this.civil;
  }

  setLine(points: readonly Pt[]): void {
    this.line = [{ x: this.x, y: this.y, z: this.z }, ...points];
    this.lens = [0];
    for (let i = 1; i < this.line.length; i++) {
      const a = this.line[i - 1]!, b = this.line[i]!;
      this.lens.push(this.lens[i - 1]! + Math.hypot(b.x - a.x, b.z - a.z) + Math.abs(b.y - a.y) * 0.5);
    }
    this.s = 0;
  }

  /** Walks on along his line; true when at its end. */
  walk(dt: number): boolean {
    const total = this.lens[this.lens.length - 1]!;
    if (this.s >= total - 1e-6) {
      this.moving = false;
      return true;
    }
    const step = dt * this.pace;
    this.s = Math.min(total, this.s + step);
    this.stride += step / (0.8 * 2.4);
    let i = 1;
    while (i < this.lens.length - 1 && this.lens[i]! < this.s) i++;
    const a = this.line[i - 1]!, b = this.line[i]!;
    const seg = this.lens[i]! - this.lens[i - 1]! || 1;
    const k = Math.max(0, Math.min(1, (this.s - this.lens[i - 1]!) / seg));
    this.x = a.x + (b.x - a.x) * k;
    this.y = a.y + (b.y - a.y) * k;
    this.z = a.z + (b.z - a.z) * k;
    if (Math.hypot(b.x - a.x, b.z - a.z) > 1e-4) this.heading = Math.atan2(b.x - a.x, b.z - a.z);
    this.moving = true;
    return this.s >= total - 1e-6;
  }

  /** Draws him in a pose (`still` when standing), the spear or torch in his right hand once armed. */
  draw(stage: LifeStage, pose: Pose, colour: string, ground: ReturnType<typeof groundOf>, sit = false): void {
    if (!this.pieces) {
      const meshes = buildPerson(this.look, `recruit-${this.index}-${this.armed ? 'a' : 'c'}`);
      this.pieces = PIECES.map((p) => stage.spawnMesh(meshes[p], HIDDEN));
    }
    const tool: Tool | null = this.armed ? (this.torch ? 'torch' : 'pike') : null;
    if (this.tool && this.tool.kind !== tool) {
      this.tool.h.release();
      this.tool = null;
    }
    if (tool && !this.tool) this.tool = { kind: tool, h: stage.spawnMesh(toolOf(tool, colour), HIDDEN) };
    if (tool) applyHold(pose, this.rig, { tool, load: null, hold: null, anchor: null });
    rigMatrices(this.look, pose, this.local, sit ? sitDrop(this.rig, 0) : 0, this.rig);
    let px = this.x, py = this.y, pz = this.z;
    if (ground && footing(ground, px, py, pz, foot)) {
      px = foot.x;
      py = foot.y;
      pz = foot.z;
    }
    const sc = this.look.scale, c = Math.cos(this.heading) * sc, sn = Math.sin(this.heading) * sc;
    const m = this.world;
    for (let i = 0; i < 6; i++) {
      const k = i * 16;
      for (let col = 0; col < 4; col++) {
        const o = k + col * 4;
        const lx = this.local[o]!, ly = this.local[o + 1]!, lz = this.local[o + 2]!;
        m[o] = c * lx + sn * lz + (col === 3 ? px : 0);
        m[o + 1] = sc * ly + (col === 3 ? py : 0);
        m[o + 2] = -sn * lx + c * lz + (col === 3 ? pz : 0);
        m[o + 3] = col === 3 ? 1 : 0;
      }
    }
    for (let i = 0; i < 5; i++) this.pieces[i]!.setMatrix(m.subarray(i * 16, i * 16 + 16));
    if (this.tool) {
      const p = TOOL_PIECE[this.tool.kind] * 16;
      this.tool.h.setMatrix(m.subarray(p, p + 16));
    }
    this.shown = true;
  }

  /** Helmet and spear: drawn as a soldier from now on (his own clothes under the helmet). */
  arm(): void {
    if (this.armed) return;
    this.armed = true;
    this.rig = rigOf(this.armedLook);
    this.dropPieces();
  }

  hide(): void {
    if (this.pieces) for (const p of this.pieces) p.setMatrix(HIDDEN);
    this.tool?.h.setMatrix(HIDDEN);
    this.shown = false;
  }

  private dropPieces(): void {
    if (this.pieces) for (const p of this.pieces) p.release();
    this.pieces = null;
  }

  release(): void {
    this.dropPieces();
    this.tool?.h.release();
    this.tool = null;
  }
}

const foot: Foot = { x: 0, y: 0, z: 0 };
const tools = new Map<string, MeshData>();
function toolOf(tool: Tool, colour: string): MeshData {
  const k = `${tool}:${colour}`;
  let m = tools.get(k);
  if (!m) tools.set(k, (m = toolMesh(tool, colour)));
  return m;
}
const STILL = (): Pose => ({ legL: 0, legR: 0, armL: 0, armR: 0, outL: 0.08, outR: 0.08, lean: 0, lift: 0, twist: 0 });

interface Show {
  id: number;
  barracks: string;
  state: Squad['state'];
  men: Man[];
  /** Seconds the drill has run (it runs only while every man in it is in his place). */
  drillT: number;
  /** The drill's men, in order (its key: who is in it). */
  drillKey: string;
  banner: InstanceHandle | null;
  /** What the raid sees of it (only while it is ready at home), and its soldiers. */
  view: GarrisonView & { troop: Troop };
  soldiers: Soldier[];
}

interface State {
  stage: LifeStage;
  seed: number;
  empire: SquadEmpire | null;
  offs: (() => void)[];
  shape: ShapePlan | null;
  dressing: DressingPlan | null;
  paths: Paths;
  places: BarracksPlace[];
  shows: Map<number, Show>;
  clock: number;
  again: number;
  first: boolean;
  night: boolean;
  colour: number;
  views: GarrisonView[];
}

/** The empire's colour: the first Flag placed, as its banner flies it. */
function flagColour(shape: ShapePlan | null): number {
  let best = 0, seq = Infinity;
  if (shape) for (const b of shape.world.blocks.values()) if (b.kind === 'flag' && b.seq < seq) [best, seq] = [b.color, b.seq];
  return best;
}

/** The town's homes' doors (houses with a main door), nearest the porch first: a step out from each. */
function homesNear(shape: ShapePlan, place: BarracksPlace): P3[] {
  const out: (P3 & { d: number })[] = [];
  for (const f of shape.features) {
    if (f.type !== 'door' || f.cell === undefined || f.dir === undefined || (f.params as { main?: number } | undefined)?.main !== 1) continue;
    const s = f.structure;
    if (s === undefined || s === place.house || shape.structures.get(s)?.kind !== 'house') continue;
    const role = shape.roles.get(s)?.role;
    if (role && role !== 'cottage' && role !== 'townhouse' && role !== 'row-house') continue;
    const [dx, dz] = DIR4[f.dir]!;
    const x = keyX(f.cell) + 0.5 + dx * 0.6, z = keyZ(f.cell) + 0.5 + dz * 0.6;
    out.push({ x, y: keyY(f.cell) * CELL_H, z, d: Math.hypot(x - place.porch.x, z - place.porch.z) });
  }
  return out.sort((a, b) => a.d - b.d);
}

function release(s: Show): void {
  for (const m of s.men) m.release();
  s.banner?.release();
  s.banner = null;
}

const states = new WeakMap<LifeStage, State>();

/** The squads as the town shows them (tests, the pictures). */
export function barracksOn(stage: LifeStage): { places: readonly BarracksPlace[]; squads: readonly { id: number; state: string; drillT: number; men: readonly { order: string; where: Where; armed: boolean; shown: boolean; x: number; z: number; heading: number; steps: number }[] }[] } | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    places: st.places,
    squads: [...st.shows.values()].map((s) => ({
      id: s.id,
      state: s.state,
      drillT: s.drillT,
      men: s.men.map((m) => ({ order: m.order, where: m.where, armed: m.armed, shown: m.shown, x: m.x, z: m.z, heading: m.heading, steps: m.steps.length })),
    })),
  };
}

export default defineSystem<State>({
  id: 'lights.pieces.barracks',
  order: 46,
  create(ctx) {
    const st: State = {
      stage: ctx.stage, seed: ctx.seed, empire: null, offs: [], shape: null, dressing: null, paths: new Paths(), places: [], shows: new Map(),
      clock: 0, again: 0, first: true, night: false, colour: 0, views: [],
    };
    states.set(ctx.stage, st);
    addGarrisons(ctx.stage, () => st.views);
    return st;
  },
  sync(st, next: { shape: ShapePlan; dressing: DressingPlan | null }) {
    st.shape = next.shape;
    st.dressing = next.dressing;
    st.paths.sync(next.shape, next.dressing);
    st.places = barracksPlaces(next.shape);
    st.colour = flagColour(next.shape);
    st.again = 0;
  },
  update(st, dt, signals, ctx) {
    const empire = empireOf(ctx.stage) as SquadEmpire | null;
    if (empire !== st.empire) attach(st, empire);
    if (!empire || !empire.squads || (st.places.length === 0 && st.shows.size === 0)) {
      if (st.views.length) st.views = [];
      return;
    }
    st.clock += dt;
    st.night = signals.time.isNight;
    st.again -= dt;
    if (st.again <= 0) {
      st.again = READ_EVERY;
      read(st, empire);
    }
    const ground = groundOf(ctx.stage);
    const colour = bannerColor(st.colour);
    const most = rough() ? 0 : capFor(48, 16, 0);
    let drawn = 0;
    for (const s of st.shows.values()) {
      const place = st.places.find((p) => p.key === s.barracks) ?? null;
      const out = s.view.out;
      if (out) {
        // Out against a raid: drawn where the sally has them (its own banner at their head).
        s.men.forEach((m, i) => {
          const f = out.soldiers[i];
          if (!f || f.hidden || drawn >= most) return m.hide();
          drawn++;
          m.x = f.x;
          m.y = f.y;
          m.z = f.z;
          m.heading = f.heading;
          m.torch = false;
          const pose = f.pose === 'walk' || f.pose === 'run' ? poseOf(f.pose, f.stride, 0) : f.pose === 'cheer' || f.pose === 'sit' ? poseOf(f.pose, f.stride, i) : STILL();
          m.draw(ctx.stage, pose, colour, ground, f.pose === 'sit');
        });
        s.banner?.setMatrix(HIDDEN);
        continue;
      }
      stepShow(st, s, place, dt);
      let carrier: Man | null = null;
      for (const m of s.men) {
        if (!m.shown || drawn >= most) {
          m.hide();
          continue;
        }
        drawn++;
        const marching = m.moving || (m.order.startsWith('drill') && m.steps[0]?.k === 'drill' && drillAt(s.drillT, reachOf(place?.drill.length ?? 3, drillers(s))).marching);
        const pose = marching ? poseOf('walk', m.stride, 0) : STILL();
        m.draw(ctx.stage, pose, colour, ground);
        if (!carrier && m.armed && !m.order.startsWith('post')) carrier = m;
      }
      // The squad's small banner, at the front man's shoulder (once trained).
      if (s.state !== 'training' && carrier) {
        s.banner ??= ctx.stage.spawnMesh(squadBannerMesh(st.colour), HIDDEN);
        const c = Math.cos(carrier.heading), sn = Math.sin(carrier.heading);
        const side = 0.1;
        s.banner.setMatrix(placeAt(carrier.x - c * side, carrier.y + 0.02, carrier.z + sn * side, carrier.heading + Math.PI / 2));
      } else s.banner?.setMatrix(HIDDEN);
      // What the raid reads: where each man is now (the door for those indoors), the gate the porch.
      if (place) keepSoldiers(st, s, place);
    }
  },
  dispose(st) {
    attach(st, null);
    addGarrisons(st.stage, null);
    states.delete(st.stage);
  },
});

const M = new Array<number>(16).fill(0);
function placeAt(x: number, y: number, z: number, yaw: number): Mat4Like {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  M[0] = c;
  M[1] = 0;
  M[2] = -s;
  M[3] = 0;
  M[4] = 0;
  M[5] = 1;
  M[6] = 0;
  M[7] = 0;
  M[8] = s;
  M[9] = 0;
  M[10] = c;
  M[11] = 0;
  M[12] = x;
  M[13] = y;
  M[14] = z;
  M[15] = 1;
  return M;
}

function attach(st: State, e: SquadEmpire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  for (const s of st.shows.values()) release(s);
  st.shows.clear();
  st.views = [];
  st.first = true;
  st.empire = e;
  if (!e) return;
  st.offs.push(
    e.on('trained', (p) => {
      // Trained: they halt where they are, face the hall, and the front man takes up the banner.
      const s = st.shows.get(p.squad);
      if (s) s.drillT = 0;
    }),
  );
}

/** How many of a squad are in its drill now. */
const drillers = (s: Show): number => Math.max(1, s.men.filter((m) => m.order.startsWith('drill')).length);

/** Reads the rules: the squads, which barracks each is at, and each man's standing order. */
function read(st: State, e: SquadEmpire): void {
  const squads = e.squads?.() ?? [];
  const barracks = e.barracks?.() ?? [];
  const training = new Map(barracks.filter((b) => b.training).map((b) => [b.training!.squad, b] as const));
  // Squads gone (lost at sea, the barracks gone): let go.
  const ids = new Set(squads.map((q) => q.id));
  for (const [id, s] of st.shows) {
    if (ids.has(id)) continue;
    release(s);
    st.shows.delete(id);
  }
  const first = st.first;
  st.first = false;
  for (const q of squads) {
    let s = st.shows.get(q.id);
    const place = st.places.find((p) => p.key === q.barracks);
    if (!s) {
      if (!place) continue;
      s = newShow(st, q);
      st.shows.set(q.id, s);
      // Seen as the town opens (or well into training): already where they would be.
      const progress = training.get(q.id)?.training?.progress ?? 1;
      if (first || q.state !== 'training' || progress > 0.15) settle(s, q.state);
      else muster(st, s, place);
    }
    if (s.state === 'training' && q.state !== 'training') s.drillT = 0;
    s.state = q.state;
  }
  orders(st);
}

function newShow(st: State, q: Squad): Show {
  const men = Array.from({ length: 8 }, (_, i) => new Man(st.seed + 7919 * q.id, i));
  const soldiers: Soldier[] = men.map((_, i) => ({ index: i, x: 0, y: 0, z: 0, heading: 0, pose: 'stand', stride: 0, torch: false, visible: false, node: -1 }));
  const view = {
    key: `squad-${q.id}`,
    castle: { gate: null as { node: number; dx: number; dz: number } | null },
    troop: { soldiers } as unknown as Troop,
    ride: null,
    colour: bannerColor(st.colour),
    out: null,
    title: SQUAD_TITLE,
  };
  return { id: q.id, barracks: q.barracks, state: q.state, men, drillT: 0, drillKey: '', banner: null, view: view as unknown as Show['view'], soldiers };
}

/** The recruits come from their homes: one after another, to the porch, armed at the rack, through the hall to the yard. */
function muster(st: State, s: Show, place: BarracksPlace): void {
  const homes = st.shape ? homesNear(st.shape, place) : [];
  s.men.forEach((m, i) => {
    const home = homes.length ? homes[i % Math.min(homes.length, 8)]! : place.porch;
    const y = place.y;
    m.where = 'in';
    m.x = home.x;
    m.y = y;
    m.z = home.z;
    m.order = 'drill';
    m.steps = [
      { k: 'pause', secs: i * MUSTER_GAP },
      { k: 'out', at: { x: home.x, y, z: home.z }, heading: Math.atan2(place.porch.x - home.x, place.porch.z - home.z), yard: false },
      { k: 'walk', to: place.porch },
      { k: 'face', heading: place.porch.heading + Math.PI, secs: AT_RACK },
      { k: 'arm' },
      { k: 'walk', to: place.door, straight: true },
      { k: 'in' },
      { k: 'pause', secs: THROUGH },
      { k: 'out', at: place.back, heading: Math.atan2(place.drill.vx, place.drill.vz), yard: true },
      { k: 'drill' },
    ];
    m.t = 0;
  });
}

/** Seen already at it: every man armed and in his place (orders() sets where). */
function settle(s: Show, state: Squad['state']): void {
  for (const m of s.men) {
    m.arm();
    m.where = state === 'aboard' || state === 'ashore' ? 'aboard' : 'in';
    m.order = '';
    m.steps = [];
    m.hide();
  }
}

/** Who stands where: the gate, the pier, the drill, indoors, aboard (see the top of this file). */
function orders(st: State): void {
  const e = st.empire!;
  const pier = e.producers().find((p) => p.kind === 'pier');
  const fire = landingOf(st.stage)?.fire ?? null;
  let pierTaken = false;
  for (const place of st.places) {
    const here = [...st.shows.values()].filter((s) => s.barracks === place.key).sort((a, b) => a.id - b.id);
    const training = here.find((s) => s.state === 'training');
    const ready = here.filter((s) => s.state === 'ready');
    const give = (m: Man, order: string): void => {
      if (m.order === order) return;
      m.order = order;
      plan(st, m, order, place, pier ? pierSpots(st.shape, pier.at, fire) : null);
    };
    for (const s of here) {
      if (s.state === 'aboard' || s.state === 'ashore') for (const m of s.men) give(m, s.state === 'aboard' ? 'aboard' : 'gone');
    }
    if (training) for (const m of training.men) if (m.order === 'drill' || m.steps.length === 0) give(m, 'drill');
    ready.forEach((s, k) => {
      s.men.forEach((m, i) => {
        let order = 'in';
        if (k === 0 && i < 2) order = st.night ? `post:gate${i}:torch` : `post:gate${i}`;
        else if (!st.night && pier && !pierTaken && ((ready.length > 1 && k === 1 && i < 2) || (ready.length === 1 && k === 0 && (i === 2 || i === 3)))) order = `post:pier${i % 2}`;
        else if (!st.night && k === 0 && !training) order = 'drill';
        give(m, order);
      });
    });
    if (pier && ready.length) pierTaken = true;
    // The drill re-forms when who is in it changes: everybody to his new place, the round from its start.
    for (const s of here) {
      const key = s.men.filter((m) => m.order === 'drill').map((m) => m.index).join(',');
      if (key === s.drillKey) continue;
      s.drillKey = key;
      s.drillT = 0;
      for (const m of s.men) if (m.order === 'drill' && m.steps.length === 1 && m.steps[0]!.k === 'drill' && m.where === 'yard') m.steps = [{ k: 'walk', to: { x: m.x, y: m.y, z: m.z }, straight: true }, { k: 'drill' }];
    }
  }
}

/** The two at the pier: either side of it, looking out to sea (away from the fire). */
function pierSpots(shape: ShapePlan | null, at: CellKey, fire: { x: number; z: number } | null): (P3 & { heading: number })[] {
  const p = standAt(shape, at);
  const ax = fire ? p.x - (fire.x + 0.5) : 0, az = fire ? p.z - (fire.z + 0.5) : 1;
  const d = Math.hypot(ax, az) || 1;
  const ox = -az / d, oz = ax / d;
  const heading = Math.atan2(ax, az);
  return [1, -1].map((k) => ({ x: p.x + ox * 0.24 * k, y: p.y, z: p.z + oz * 0.24 * k, heading }));
}

/** Sets a man off toward his order from wherever he is. */
function plan(st: State, m: Man, order: string, place: BarracksPlace, pier: (P3 & { heading: number })[] | null): void {
  const steps: Step[] = [];
  // First out of where he is, if his order is elsewhere.
  const toYard = order === 'drill';
  if (m.where === 'aboard' && order !== 'aboard' && order !== 'gone') {
    const q = shipsOf(st.stage)?.quay();
    steps.push({ k: 'out', at: q ? q.shore : place.porch, heading: 0, yard: false });
  }
  if (m.where === 'in' && order !== 'in' && order !== 'aboard' && order !== 'gone') {
    steps.push({ k: 'pause', secs: 0.4 + m.index * 0.35 });
    steps.push(toYard ? { k: 'out', at: place.back, heading: Math.atan2(place.drill.vx, place.drill.vz), yard: true } : { k: 'out', at: place.door, heading: place.porch.heading, yard: false });
  } else if (m.where === 'yard' && !toYard) {
    steps.push({ k: 'walk', to: place.back, straight: true }, { k: 'in' }, { k: 'pause', secs: THROUGH });
    if (order !== 'in') steps.push({ k: 'out', at: place.door, heading: place.porch.heading, yard: false });
  } else if ((m.where === 'out' || m.where === 'aboard') && toYard) {
    steps.push({ k: 'walk', to: place.door }, { k: 'in' }, { k: 'pause', secs: THROUGH }, { k: 'out', at: place.back, heading: Math.atan2(place.drill.vx, place.drill.vz), yard: true });
  }
  if (order === 'drill') steps.push({ k: 'drill' });
  else if (order === 'in') {
    if (m.where === 'out' || m.where === 'aboard') steps.push({ k: 'walk', to: place.door }, { k: 'in' });
  } else if (order === 'aboard') {
    const q = shipsOf(st.stage)?.quay();
    if (m.where === 'yard') steps.unshift({ k: 'walk', to: place.back, straight: true }, { k: 'in' }, { k: 'pause', secs: THROUGH });
    if (m.where !== 'out' && m.where !== 'aboard') steps.push({ k: 'pause', secs: m.index * 0.5 }, { k: 'out', at: place.door, heading: place.porch.heading, yard: false });
    if (q) {
      const size = shipsOf(st.stage)?.size ?? 256;
      const wx = (q.water % size) + 0.5, wz = Math.floor(q.water / size) + 0.5;
      const d = Math.hypot(wx - q.shore.x, wz - q.shore.z) || 1;
      steps.push({ k: 'walk', to: q.shore }, { k: 'walk', to: { x: q.shore.x + ((wx - q.shore.x) / d) * 0.4, y: q.shore.y + 0.05, z: q.shore.z + ((wz - q.shore.z) / d) * 0.4 }, straight: true });
    }
    steps.push({ k: 'aboard' });
  } else if (order === 'gone') {
    steps.push({ k: 'aboard' });
  } else if (order.startsWith('post:')) {
    // 'post:gate0', 'post:pier1' (and ':torch' by night).
    const gate = order.startsWith('post:gate');
    const i = Number(order.charAt('post:gate'.length)) || 0;
    const spot = gate ? place.gate[i] : pier?.[i];
    if (spot) steps.push({ k: 'walk', to: spot, straight: gate }, { k: 'stand', heading: spot.heading, torch: order.endsWith(':torch') });
    else steps.push({ k: 'walk', to: place.door }, { k: 'in' });
  }
  m.steps = steps;
  m.t = 0;
}

/** Steps a squad's men through their orders; the drill's clock runs while every man in it is in his place. */
function stepShow(st: State, s: Show, place: BarracksPlace | null, dt: number): void {
  if (!place) {
    for (const m of s.men) m.hide();
    return;
  }
  const n = drillers(s);
  const reach = reachOf(place.drill.length, n);
  const inDrill = s.men.filter((m) => m.order === 'drill');
  const ready = inDrill.length > 0 && inDrill.every((m) => m.steps.length === 1 && m.steps[0]!.k === 'drill' && m.where === 'yard');
  if (ready) s.drillT += dt;
  const moment = drillAt(s.drillT, reach);
  const index = new Map(inDrill.map((m, i) => [m, i] as const));
  for (const m of s.men) {
    m.t += dt;
    m.torch = false;
    const step = m.steps[0];
    if (!step) {
      if (m.where === 'in' || m.where === 'aboard') m.shown = false;
      continue;
    }
    switch (step.k) {
      case 'pause':
        if (m.t >= step.secs) next(m);
        break;
      case 'out':
        m.x = step.at.x;
        m.y = step.at.y;
        m.z = step.at.z;
        m.heading = step.heading;
        m.where = step.yard ? 'yard' : 'out';
        m.shown = true;
        next(m);
        break;
      case 'walk': {
        if (!step.started) {
          step.started = true;
          // Setting off: the way (the walking graph's, or straight in the yard and up to a door).
          const way = step.straight || m.where === 'yard' ? straight(st.shape, m, step.to) : st.paths.way(m, step.to);
          m.setLine(way.map((p) => ({ ...p, y: p.y ?? step.to.y })));
          m.pace = step.run ? DOUBLE : PACE;
        }
        m.shown = true;
        if (m.walk(dt)) next(m);
        break;
      }
      case 'face':
        m.heading = turnToward(m.heading, step.heading, dt * 4);
        m.moving = false;
        if (m.t >= step.secs) next(m);
        break;
      case 'arm':
        m.arm();
        next(m);
        break;
      case 'in':
        m.where = 'in';
        m.hide();
        next(m);
        break;
      case 'aboard':
        m.where = 'aboard';
        m.hide();
        m.steps = [];
        break;
      case 'stand':
        m.moving = false;
        m.heading = turnToward(m.heading, step.heading, dt * 3);
        m.torch = !!step.torch;
        break;
      case 'drill': {
        const i = index.get(m) ?? 0;
        const spot = drillSpot(place, i, n, moment);
        if (!ready) {
          // Not all in their places yet: to his own place, then stand to face the hall.
          const d = Math.hypot(spot.x - m.x, spot.z - m.z);
          if (d > 0.02) {
            m.steps.unshift({ k: 'walk', to: spot, straight: true });
            m.t = 0;
            break;
          }
          m.heading = turnToward(m.heading, spot.heading, dt * 3);
          m.moving = false;
          break;
        }
        m.x = spot.x;
        m.z = spot.z;
        m.y = place.y;
        m.heading = spot.heading;
        m.moving = false;
        m.stride = moment.marched / (0.8 * 2.4);
        break;
      }
    }
  }
}

function next(m: Man): void {
  m.steps.shift();
  m.t = 0;
  m.moving = false;
}

/** Turns a heading toward another by at most `by` radians. */
function turnToward(h: number, to: number, by: number): number {
  let d = to - h;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d) <= by ? to : h + Math.sign(d) * by;
}

/** The raid's view of a ready squad: each man where he is (indoors: at the door), the gate the porch. */
function keepSoldiers(st: State, s: Show, place: BarracksPlace): void {
  const nav = st.dressing?.nav, shape = st.shape;
  const home = s.state === 'ready' && !!nav && !!shape;
  if (!home) {
    st.views = st.views.filter((v) => v !== s.view);
    return;
  }
  if (!st.views.includes(s.view)) st.views = [...st.views, s.view];
  const gateNode = nodeNear(nav!, shape!, place.porch);
  (s.view.castle as { gate: { node: number; dx: number; dz: number } | null }).gate = gateNode >= 0 ? { node: gateNode, dx: Math.sin(place.porch.heading), dz: Math.cos(place.porch.heading) } : null;
  s.men.forEach((m, i) => {
    const sd = s.soldiers[i]!;
    const indoors = !m.shown;
    const p = indoors ? place.porch : m;
    sd.x = p.x;
    sd.y = indoors ? place.y : m.y;
    sd.z = p.z;
    sd.heading = indoors ? place.porch.heading : m.heading;
    sd.visible = !indoors;
    sd.pose = 'stand';
    sd.node = nodeNear(nav!, shape!, p);
  });
}
