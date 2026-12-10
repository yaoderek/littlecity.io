// The finds of chapter 3, "Into the mist", as they are drawn and tapped (design 4, 6, 8). Owner: Finds.
//
//   seen        a find is drawn from the moment its column is seen (the mist draws it in pencil until a
//               light reaches it); the first time, the rules are told (`found`: the bell, the name and the
//               map's mark are the interface's, on the Empire's `found` event)
//   a wreck     on her reef, broken, her ribs bare, a torn sail, gulls on her. With the boat lying by her, a
//               bubble; a tap and a settler rows across from the boat, the crates are handed down into the
//               rowing boat, he rows them back, and as they come alongside the rules pay (`salvage`): the
//               blocks fly to the Blocks count as cards, the gold rises as the rules' coin; she is left
//               picked clean
//   a ruin      the old empire's buildings (the world's own ruined blocks) with ivy on their walls, moss, a
//               fallen column, a carved stone, a lone arch or a temple's steps, crows on the broken tops.
//               The town does not mend them by itself (the mischief director's `keep`); once a light
//               reaches them, a mend bubble; a tap (`mend`) and the town's builders come with scaffolding
//               (the game's own mending), the crows fly off, and the mended building is the player's (the
//               rules pay its discovery)
//   a beacon    a tall dark stone lamp tower on its headland, cold. Relit (the Voyage owner's landing, or the
//               card): the fire catches in its bowl and burns warm, a slow beam turns at night, the
//               keeper's fire burns at its foot
//   the timber  a stand of tall dark firs over the good timber's trees; the first one felled pays the rules'
//               salvage (`goodTimber` tells the jobs which trees they are)
//
// Tapping a find (not its bubble) tells the interface to open its card (`tellFinds`).
// Caps: gulls 3/2/0 a wreck, crows 3/2/0 a ruin, ivy 3/2/1 a building; at the rough levels no firelight
// and the lamp does not breathe.

import { CELL_H, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import { hash, rand } from '@/core/rand';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import { cardMesh, type CardPicture } from '@/parts/lights/art';
import { hearthMesh } from '@/parts/lights/landfall';
import { BEACON, beaconMesh, carvedStoneMesh, crateMesh, crowMesh, fallenColumnMesh, firMesh, ivyMesh, lampMesh, mossMesh, oldArchMesh, reefMesh, reefWreckMesh, templeStepsMesh } from '@/parts/lights/finds';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { beamLevel, beamYaw } from '../../dusk/beam.behaviour';
import { fxOf } from '../../fx/fx';
import { firelightMesh, flameMesh } from '../../mischief/meshes';
import { mischiefOf } from '../../mischief/director';
import { easeInOut, easeOut } from '../../motion/ease';
import { fly, place } from '../../motion/pose';
import { onTwos } from '../../motion/twos';
import { riseTo } from '../gold.system';
import { groundY } from '../paths';
import { addTapTargets, hitSphere, type TapTarget } from '../taps';
import { capFor, facingCamera, MeshPool, rough, zoomScale } from '../view';
import { bubbleOf, findsOf, isHut, tellFinds, type Find, type FindsHost } from './finds';
import { beaconLay, ruinLay, timberTrees, wreckLay, type BeaconLay, type RuinLay, type WreckLay } from './layout';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
const M2 = new Array<number>(16).fill(0);

/** Seconds the beacon's fire takes to catch. */
export const CATCH = 2.5;
/** The rowing boat's speed, columns a second, and its seconds alongside the wreck loading. */
export const ROW = { pace: 0.7, load: 2.2 } as const;

/** A bird sitting on a find, now and then turning its head (smoothly) to look about. */
interface Sitter {
  h: InstanceHandle;
  at: { x: number; y: number; z: number };
  yaw: number;
  from: number;
  to: number;
  turn: number;
  next: number;
  /** Flying off: seconds since it rose, or -1. */
  off: number;
  /** Drawn this much bigger than the part (to read from the whole view). */
  size: number;
}

interface Drawn {
  find: Find;
  handles: InstanceHandle[];
  sitters: Sitter[];
  wreck?: { lay: WreckLay; hull: InstanceHandle; clean: boolean };
  ruin?: { lay: RuinLay; ivy: InstanceHandle[]; mended: boolean };
  beacon?: { lay: BeaconLay; lamp: InstanceHandle; beam: InstanceHandle | null; flames: InstanceHandle[]; glow: InstanceHandle | null; level: number; seed: number };
  timber?: { firs: Map<CellKey, InstanceHandle> };
  /** Where its name is written and its tap sphere: the top of what is drawn, and a radius. */
  top: { x: number; y: number; z: number };
  r: number;
}

interface Row {
  find: Find;
  h: InstanceHandle;
  crates: InstanceHandle[];
  legs: { from: { x: number; z: number }; to: { x: number; z: number }; t: number; len: number }[];
  leg: number;
  wait: number;
  loaded: boolean;
  paid: boolean;
}

interface State {
  stage: LifeStage;
  signals: Signals;
  seed: number;
  host: FindsHost | null;
  shape: ShapePlan | null;
  drawn: Map<string, Drawn>;
  pool: MeshPool;
  again: number;
  rows: Row[];
  /** The good timber's trees standing when last looked (a fall is a felling). */
  timberWas: Set<CellKey> | null;
  /** The ruins' buildings the town leaves as they are (not yet mended). */
  keep: Set<StructureId>;
  /** Bubbles drawn this frame: where, for the taps. */
  bubbles: Map<string, { x: number; y: number; z: number; r: number; kind: 'salvage' | 'mend' }>;
  untap: () => void;
}

const states = new WeakMap<LifeStage, State>();

// ──────────────────────────────────────────────────────── drawing a find ──

function sitter(stage: LifeStage, h: InstanceHandle, at: { x: number; y: number; z: number; yaw: number }, seed: number, size = 1): Sitter {
  const s: Sitter = { h, at, yaw: at.yaw, from: at.yaw, to: at.yaw, turn: 1, next: 2 + rand(seed, 'sit') * 5, off: -1, size };
  h.setMatrix(place(at.x, at.y, at.z, at.yaw, size, size, size, M));
  void stage;
  return s;
}

function makeDrawn(st: State, f: Find): Drawn | null {
  const shape = st.shape!;
  const stage = st.stage;
  const d: Drawn = { find: f, handles: [], sitters: [], top: { x: f.x + 0.5, y: 1, z: f.z + 0.5 }, r: 1.2 };
  const add = (mesh: MeshData, m: Mat4Like): InstanceHandle => {
    const h = stage.spawnMesh(mesh, m);
    d.handles.push(h);
    return h;
  };
  const status = st.host!.rules.status(f.id);
  if (f.kind === 'wreck') {
    const lay = wreckLay(shape, f, st.seed);
    add(reefMesh(), place(lay.reef.x, lay.reef.y, lay.reef.z, lay.reef.yaw, 1.6, 1.2, 1.6, M));
    const hull = stage.spawnMesh(reefWreckMesh(status.done), fly(lay.hull.x, lay.hull.y, lay.hull.z, lay.hull.yaw, lay.hull.pitch, lay.hull.roll, 1, M));
    d.wreck = { lay, hull, clean: status.done };
    const gulls = capFor(3, 2, 0);
    lay.perches.slice(0, gulls).forEach((p, i) => {
      const h = stage.spawn({ actor: 'gull' }, HIDDEN);
      d.sitters.push(sitter(stage, h, p, hash(st.seed, f.id, 'gull', i), 1.6));
    });
    d.top = { x: lay.hull.x, y: SEA_Y + 1.6, z: lay.hull.z };
    d.r = 1.8;
  } else if (f.kind === 'ruin') {
    const lay = ruinLay(shape, f, st.seed, isHut(f));
    const per = capFor(3, 2, 1);
    const ivy: InstanceHandle[] = [];
    lay.ivy.forEach((p, i) => {
      if (i % 3 >= per) return;
      ivy.push(add(ivyMesh(i), place(p.x, p.y, p.z, p.yaw, 1.6, 1.25, 1, M)));
    });
    lay.moss.forEach((p, i) => add(mossMesh(i), place(p.x, p.y, p.z, p.yaw, 1, 1, 1, M)));
    for (const p of lay.props) {
      const mesh = p.kind === 'arch' ? oldArchMesh() : p.kind === 'steps' ? templeStepsMesh() : p.kind === 'column' ? fallenColumnMesh() : carvedStoneMesh();
      add(mesh, place(p.x, p.y, p.z, p.yaw, 1, 1, 1, M));
    }
    const mended = status.done;
    if (!mended) {
      lay.crows.slice(0, capFor(3, 2, 0)).forEach((p, i) => d.sitters.push(sitter(stage, stage.spawnMesh(crowMesh(), HIDDEN), p, hash(st.seed, f.id, 'crow', i), 1.5)));
    }
    d.ruin = { lay, ivy, mended };
    d.top = { x: lay.bubble.x, y: lay.bubble.y - 0.6, z: lay.bubble.z };
    d.r = isHut(f) ? 1.3 : 2.4;
  } else if (f.kind === 'beacon') {
    const lay = beaconLay(shape, f);
    const p = lay.foot;
    add(beaconMesh(), place(p.x, p.y, p.z, p.yaw, 1, 1, 1, M));
    if (lay.fire) add(hearthMesh(), place(lay.fire.x, lay.fire.y, lay.fire.z, 0.3, 1.4, 1.4, 1.4, M));
    const lamp = stage.spawnMesh(lampMesh(), HIDDEN);
    d.beacon = { lay, lamp, beam: null, flames: [], glow: null, level: status.done ? 1 : 0, seed: hash(st.seed, 'beacon', f.id) };
    d.top = { x: p.x, y: p.y + BEACON.top + 0.3, z: p.z };
    d.r = 1.1;
  } else if (f.kind === 'timber') {
    d.timber = { firs: new Map() };
    d.top = { x: f.x + 0.5, y: groundY(shape, f.x, f.z) + 2.9, z: f.z + 0.5 };
    d.r = 2.2;
  } else return null;
  return d;
}

function release(d: Drawn): void {
  for (const h of d.handles) h.release();
  for (const s of d.sitters) s.h.release();
  d.wreck?.hull.release();
  if (d.beacon) {
    d.beacon.lamp.release();
    d.beacon.beam?.release();
    d.beacon.glow?.release();
    for (const h of d.beacon.flames) h.release();
  }
  if (d.timber) for (const h of d.timber.firs.values()) h.release();
}

/** Birds sit, now and then turning to look about; a bird flying off rises and goes out over the land. */
function sit(d: Drawn, dt: number, seconds: number): void {
  for (const s of d.sitters) {
    if (s.off >= 0) {
      s.off += dt;
      const t = s.off;
      const up = easeOut(Math.min(1, t / 3)) * 3.5;
      const out = t * 2.2;
      s.h.setMatrix(t > 4 ? HIDDEN : place(s.at.x + Math.sin(s.yaw) * out, s.at.y + up, s.at.z + Math.cos(s.yaw) * out, s.yaw, s.size, s.size, s.size, M));
      continue;
    }
    s.next -= dt;
    if (s.next <= 0) {
      s.from = s.yaw;
      s.to = s.at.y > 0 ? s.from + (rand(seconds, s.at.x, 'look') - 0.5) * 2.2 : s.from;
      s.turn = 0;
      s.next = 4 + rand(seconds, s.at.z, 'wait') * 6;
    }
    if (s.turn < 1) {
      s.turn = Math.min(1, s.turn + dt / 0.6);
      s.yaw = s.from + (s.to - s.from) * easeInOut(s.turn);
      s.h.setMatrix(place(s.at.x, s.at.y, s.at.z, s.yaw, s.size, s.size, s.size, M));
    }
  }
}

function drawBeacon(st: State, d: Drawn, dt: number, lit: boolean): void {
  const b = d.beacon!;
  b.level = Math.max(0, Math.min(1, b.level + (lit ? dt / CATCH : -dt / CATCH)));
  const p = b.lay.foot;
  const seconds = st.signals.time.seconds;
  const lv = easeOut(b.level);
  if (lv <= 0.01) b.lamp.setMatrix(HIDDEN);
  else {
    // The fire in the bowl: steady, breathing a little (calm, never flickering).
    const breathe = rough() ? 1 : 1 + 0.04 * Math.sin(seconds * 1.7 + b.seed);
    b.lamp.setMatrix(place(p.x, p.y + BEACON.bowl - 0.02, p.z, seconds * 0.2, 1.5 * lv, 1.5 * lv * breathe, 1.5 * lv, M));
    b.lamp.setParams(1);
  }
  // A slow beam at night, from the lamp.
  const night = beamLevel(st.signals.time) * lv;
  if (night > 0.01) {
    b.beam ??= st.stage.spawn({ actor: 'lighthouse-beam', params: { reach: 9 } }, HIDDEN);
    b.beam.setMatrix(place(p.x, p.y + BEACON.bowl + 0.2, p.z, beamYaw(seconds * 0.6, b.seed), 1, 1, 1, M));
    b.beam.setParams(night);
  } else b.beam?.setMatrix(HIDDEN);
  // The keeper's fire at its foot.
  const f = b.lay.fire;
  if (!f) return;
  while (b.flames.length < 3) b.flames.push(st.stage.spawnMesh(flameMesh(b.flames.length), HIDDEN));
  const drawing = Math.floor(onTwos(seconds) * 6);
  for (let k = 0; k < 3; k++) {
    const h = b.flames[k]!;
    if (lv < 0.05 || drawing % 3 !== k) {
      h.setMatrix(HIDDEN);
      continue;
    }
    h.setMatrix(place(f.x, f.y + 0.06, f.z, b.seed % 6, 0.55 * lv, 0.75 * lv * (0.9 + 0.2 * rand(drawing, 'keeper')), 0.55 * lv, M));
    h.setParams(1);
  }
  if (!rough()) {
    b.glow ??= st.stage.spawnMesh(firelightMesh(), HIDDEN);
    const dark = 1 - st.signals.time.light;
    b.glow.setMatrix(lv > 0.05 ? place(f.x, f.y - 0.1, f.z, 0, 1.4, 1.1, 1.4, M) : HIDDEN);
    b.glow.setParams((0.01 + 0.14 * dark * dark) * lv);
  }
}

/** The good timber's firs: one over each of its trees still standing. Returns the trees standing. */
function drawTimber(st: State, d: Drawn): Set<CellKey> {
  const firs = d.timber!.firs;
  const standing = new Set(timberTrees(st.shape!, d.find));
  for (const [c, h] of firs) {
    if (standing.has(c) && !felling.has(c)) continue;
    h.release();
    firs.delete(c);
  }
  for (const c of standing) {
    if (firs.has(c) || felling.has(c)) continue;
    const s = rand(st.seed, 'fir', c);
    firs.set(c, st.stage.spawnMesh(firMesh(c), place(keyX(c) + 0.5, keyY(c) * CELL_H, keyZ(c) + 0.5, s * 6.28, 0.92 + 0.16 * s, 0.92 + 0.16 * s, 0.92 + 0.16 * s, M)));
  }
  return standing;
}

// ─────────────────────────────────────────────────── salvage, by rowing boat ──

function startRow(st: State, f: Find): boolean {
  const d = st.drawn.get(f.id);
  const boat = st.host?.boat();
  if (!d?.wreck || !boat || st.rows.some((r) => r.find.id === f.id)) return false;
  const side = d.wreck.lay.side;
  const at = { x: boat.x + 0.5, z: boat.z + 0.5 };
  const len = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.max(0.5, Math.hypot(b.x - a.x, b.z - a.z));
  const h = st.stage.spawn({ actor: 'rower', params: { look: 3 } }, HIDDEN);
  st.rows.push({ find: f, h, crates: [], legs: [{ from: at, to: side, t: 0, len: len(at, side) }, { from: side, to: at, t: 0, len: len(side, at) }], leg: 0, wait: 0, loaded: false, paid: false });
  return true;
}

function pay(st: State, row: Row): void {
  row.paid = true;
  const got = st.host!.rules.salvage(row.find.id);
  const p = row.legs[1]!.to;
  for (const c of row.crates) c.release();
  row.crates = [];
  if (!got) return;
  // The crates go up as blocks to the Blocks count; the gold rises as the rules' coin (the town's `earned`).
  riseTo(st.stage, p.x, SEA_Y + 0.4, p.z, Math.min(4, Math.max(1, Math.round(got.blocks / 3))), { card: 'blocks', big: 1.1, up: 1.2, spread: 0.6 });
  // (The gold rises by itself: the rules' `earned` at the wreck, the town's coin.)
}

function rowStep(st: State, row: Row, dt: number): boolean {
  const leg = row.legs[row.leg];
  if (!leg) {
    row.h.release();
    return false;
  }
  if (row.wait > 0) {
    row.wait -= dt;
  } else leg.t = Math.min(1, leg.t + (dt * ROW.pace) / leg.len);
  const e = easeInOut(leg.t);
  const x = leg.from.x + (leg.to.x - leg.from.x) * e, z = leg.from.z + (leg.to.z - leg.from.z) * e;
  // A rower faces aft: the boat's bow goes the way it travels.
  const yaw = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
  const bob = Math.sin(st.signals.time.seconds * 1.8 + row.find.x) * 0.012;
  row.h.setMatrix(fly(x, SEA_Y + bob, z, yaw, 0, bob * 2, 2, M));
  row.crates.forEach((c, i) => {
    const back = -0.24 - i * 0.17;
    c.setMatrix(place(x + Math.sin(yaw) * back, SEA_Y + 0.07 + bob + (i === 2 ? 0.13 : 0), z + Math.cos(yaw) * back, yaw + i * 0.4, 0.6, 0.6, 0.6, M2));
  });
  if (leg.t < 1) return true;
  if (row.leg === 0 && !row.loaded) {
    // Alongside her: the crates are handed down into the boat, and she is picked clean.
    row.loaded = true;
    row.wait = ROW.load;
    for (let i = 0; i < 3; i++) row.crates.push(st.stage.spawnMesh(crateMesh(), HIDDEN));
    const d = st.drawn.get(row.find.id);
    if (d?.wreck && !d.wreck.clean) {
      d.wreck.hull.release();
      const l = d.wreck.lay.hull;
      d.wreck.hull = st.stage.spawnMesh(reefWreckMesh(true), fly(l.x, l.y, l.z, l.yaw, l.pitch, l.roll, 1, M));
      d.wreck.clean = true;
    }
    return true;
  }
  if (row.wait > 0) return true;
  if (row.leg === 1 && !row.paid) pay(st, row);
  row.leg++;
  if (row.leg >= row.legs.length) {
    // Alongside the boat again: taken aboard.
    row.h.release();
    return false;
  }
  return true;
}

// ───────────────────────────────────────────────────────────── the frame ──

/** Taps a find's bubble: a wreck's salvage, a ruin's mend. True if it was done. */
export function tapBubble(stage: LifeStage, id: string): boolean {
  const st = states.get(stage);
  const host = st?.host;
  if (!st || !host) return false;
  const f = host.finds.find((q) => q.id === id);
  if (!f) return false;
  const b = st.bubbles.get(id);
  if (b) fxOf(stage).play({ actor: 'puff', variant: 'pop' }, 0.35, (t, out) => place(b.x, b.y, b.z, 0, 0.4 + t, 0.4 + t, 0.4 + t, out), { smooth: true });
  if (f.kind === 'wreck') return startRow(st, f);
  if (f.kind === 'ruin') {
    if (!host.rules.mend(id)) return false;
    // The town's builders take it from here; the crows go.
    const d = st.drawn.get(id);
    if (d) for (const s of d.sitters) if (s.off < 0) s.off = 0;
    st.again = 0;
    return true;
  }
  return false;
}

function look(st: State): void {
  const host = st.host!;
  const shape = st.shape!;
  const keep = new Set<StructureId>();
  for (const f of host.finds) {
    const mist = host.mist(f.x, f.z);
    const s = host.rules.status(f.id);
    if (mist >= 1 && !s.found) host.rules.found(f.id);
    if (!st.drawn.has(f.id) && (mist >= 1 || s.found)) {
      const d = makeDrawn(st, f);
      if (d) st.drawn.set(f.id, d);
    }
    // The ruins not yet mended are left as they are: the town does not mend them by itself.
    if (f.kind === 'ruin' && !host.rules.status(f.id).done) {
      const lay = ruinLay(shape, f, st.seed, isHut(f));
      for (const b of lay.buildings) keep.add(b.sid);
      // The old empire's buildings came (or went) since it was laid out (a world given its ruins after it was
      // first seen): laid out again round them, before the player has touched it.
      const d = st.drawn.get(f.id);
      const cells = (l: RuinLay): string => l.buildings.map((b) => b.cells.join(',')).join('|');
      if (d?.ruin && cells(d.ruin.lay) !== cells(lay)) {
        release(d);
        st.drawn.delete(f.id);
        const again = makeDrawn(st, f);
        if (again) st.drawn.set(f.id, again);
      }
    }
  }
  st.keep = keep;
  // Timber: the first tree felled pays the stand's salvage.
  const timber = host.finds.find((f) => f.kind === 'timber');
  const d = timber && st.drawn.get(timber.id);
  if (timber && d?.timber) {
    const now = drawTimber(st, d);
    if (st.timberWas && !host.rules.status(timber.id).done) {
      const gone = [...st.timberWas].filter((c) => !now.has(c));
      if (gone.length && host.rules.status(timber.id).found) {
        const got = host.rules.salvage(timber.id);
        const c = gone[0]!;
        if (got) riseTo(st.stage, keyX(c) + 0.5, keyY(c) * CELL_H + 0.6, keyZ(c) + 0.5, Math.min(6, Math.max(1, Math.round(got.blocks / 2))), { card: 'blocks', big: 1.2 });
      }
    }
    st.timberWas = now;
  }
}

function frame(st: State, dt: number): void {
  const host = st.host!;
  const seconds = st.signals.time.seconds;
  st.again -= dt;
  if (st.again <= 0) {
    st.again = 0.5;
    look(st);
  }
  st.rows = st.rows.filter((r) => rowStep(st, r, dt));
  st.pool.begin();
  st.bubbles.clear();
  const k = zoomScale(1.3, 4.2);
  const boat = host.boat();
  for (const d of st.drawn.values()) {
    const f = d.find;
    sit(d, dt, seconds);
    const s = host.rules.status(f.id);
    if (d.beacon) drawBeacon(st, d, dt, s.done);
    if (d.ruin && !d.ruin.mended && s.done) {
      // Mended: the ivy goes with the scaffolding once the last building is sound again.
      const shape = st.shape!;
      const mending = d.ruin.lay.buildings.some((b) => b.cells.some((c) => {
        const blk = shape.world.blocks.get(c);
        return !!blk?.ruin;
      }));
      if (!mending) {
        d.ruin.mended = true;
        for (const h of d.ruin.ivy) h.setMatrix(HIDDEN);
      }
    }
    const kind = st.rows.some((r) => r.find.id === f.id) ? null : bubbleOf(f, s, host.mist(f.x, f.z), boat);
    if (!kind) continue;
    const at = kind === 'mend' ? d.ruin!.lay.bubble : { x: d.wreck!.lay.hull.x, y: SEA_Y + 1.5, z: d.wreck!.lay.hull.z };
    const bob = rough() ? 0 : Math.sin((onTwos(seconds) + (hash(0, f.id) % 10) * 0.1) * 2.4) * 0.05 * k;
    const pic: CardPicture = kind === 'salvage' ? 'chest' : 'build';
    st.pool.draw(`card:${pic}:false`, () => cardMesh(pic, false), facingCamera(at.x, at.y + bob - 0.25 * k, at.z, k * 1.3, M));
    st.bubbles.set(f.id, { x: at.x, y: at.y + 0.05 * k, z: at.z, r: Math.max(0.45, 0.3 * k), kind });
  }
  st.pool.end();
}

function targets(st: State): TapTarget[] {
  const out: TapTarget[] = [];
  for (const [id, b] of st.bubbles) out.push({ hit: (o, d) => hitSphere(o, d, b, b.r), act: () => void tapBubble(st.stage, id) });
  for (const d of st.drawn.values()) {
    const c = { x: d.top.x, y: d.top.y - d.r * 0.8, z: d.top.z };
    // (A little further than its bubble, so the bubble over it wins.)
    out.push({ hit: (o, dir) => {
      const t = hitSphere(o, dir, c, d.r);
      return t === null ? null : t + 0.5;
    }, act: () => tellFinds(st.stage, { type: 'tapped', find: d.find }) });
  }
  return out;
}

function clear(st: State): void {
  for (const d of st.drawn.values()) release(d);
  st.drawn.clear();
  for (const r of st.rows) {
    r.h.release();
    for (const c of r.crates) c.release();
  }
  st.rows = [];
  st.pool.begin();
  st.pool.end();
  st.bubbles.clear();
  st.timberWas = null;
  st.keep = new Set();
}

// ─────────────────────────────────────────────────────────── for others ──

/** Trees the jobs are felling now (their own falling tree is drawn; the fir over it steps aside). */
const felling = new Set<CellKey>();
let goodTrees: ReadonlySet<CellKey> = new Set();

/**
 * The good timber's trees (for the jobs: felling one of these pays more). Read any time; empty outside an
 * empire or before the stand has been seen.
 */
export function goodTimber(): ReadonlySet<CellKey> {
  return goodTrees;
}

/** The jobs are felling this tree (true) or done with it (false): the fir drawn over it steps aside meanwhile. */
export function fellingTimber(cell: CellKey, on: boolean): void {
  if (on) felling.add(cell);
  else felling.delete(cell);
}

/** Where a find's name is written (the top of what is drawn), or null if it is not drawn yet. */
export function findTop(stage: LifeStage, id: string): { x: number; y: number; z: number } | null {
  const d = states.get(stage)?.drawn.get(id);
  return d ? { ...d.top } : null;
}

/** The finds as the town draws them (tests, the pictures). */
export function findsOn(stage: LifeStage): { drawn: string[]; bubbles: { id: string; kind: string }[]; rows: { id: string; leg: number; loaded: boolean }[]; keep: number[]; clean: string[]; lit: { id: string; level: number }[]; firs: number; sitters: number } | null {
  const st = states.get(stage);
  if (!st) return null;
  const ds = [...st.drawn.values()];
  return {
    drawn: ds.map((d) => d.find.id),
    bubbles: [...st.bubbles].map(([id, b]) => ({ id, kind: b.kind })),
    rows: st.rows.map((r) => ({ id: r.find.id, leg: r.leg, loaded: r.loaded })),
    keep: [...st.keep],
    clean: ds.filter((d) => d.wreck?.clean).map((d) => d.find.id),
    lit: ds.filter((d) => d.beacon).map((d) => ({ id: d.find.id, level: d.beacon!.level })),
    firs: ds.reduce((n, d) => n + (d.timber?.firs.size ?? 0), 0),
    sitters: ds.reduce((n, d) => n + d.sitters.filter((s) => s.off < 0).length, 0),
  };
}

export default defineSystem<State>({
  id: 'lights.finds',
  order: 43,
  create(ctx) {
    const st: State = { stage: ctx.stage, signals: ctx.signals, seed: ctx.seed, host: null, shape: null, drawn: new Map(), pool: new MeshPool(ctx.stage), again: 0, rows: [], timberWas: null, keep: new Set(), bubbles: new Map(), untap: () => {} };
    st.untap = addTapTargets(ctx.stage, () => targets(st));
    // The ruins of the old empire wait for the player: the town's own mending leaves them be.
    mischiefOf(ctx.stage).keep = (sid) => st.host !== null && st.keep.has(sid);
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    // (What is drawn stays where it was laid out; the ruins' buildings are looked at afresh in `look`.)
    st.shape = next.shape;
    st.again = 0;
  },
  update(st, dt, _signals, ctx) {
    const host = findsOf(ctx.stage);
    if (host !== st.host) {
      clear(st);
      st.host = host;
    }
    if (!host || !st.shape) {
      goodTrees = new Set();
      return;
    }
    frame(st, dt);
    const timber = host.finds.find((f) => f.kind === 'timber');
    goodTrees = timber && st.timberWas ? st.timberWas : new Set();
  },
  dispose(st) {
    st.untap();
    clear(st);
    st.pool.release();
    states.delete(st.stage);
  },
});
