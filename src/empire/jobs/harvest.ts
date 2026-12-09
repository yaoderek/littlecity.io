// The harvest (design 10): a farmhand's mowing from their own eyes, in a ripe wheat field in late summer
// and autumn. The rules are ./mower.ts; the field's cut state is the town's own (src/life/town/chains/
// harvest.ts), so the swathe that falls is the one the town draws and the farmhands would have cut.
//
// Walk with the stick or W A S D (the eye is a person's, just over the ears of the wheat); swing the
// scythe with a press, or a sideways sweep of a finger. Each swing takes the row in front; a swing begun
// as the last ends is a clean stroke and takes two. A square mown down, press again at its stubble to bind
// its stalks into a stook. Hares and larks break from the standing wheat as it falls.

import { CELL_H, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { addLook, applyLook, newLook } from '@/fly/look';
import { flyFov } from '@/fly/lens';
import { WHEAT_ROWS } from '@/gen/floor/gardens';
import { t } from '@/i18n';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly, place } from '@/life/motion/pose';
import type { Person } from '@/life/people/crowd';
import { livingTownOf, setAside } from '@/life/people/reach';
import type { Board } from '@/life/town/board';
import { bindStook, harvestTime, holdField, mowRows, wheatGrowth, type Field, type HarvestChain } from '@/life/town/chains/harvest';
import { FLOOR } from '@/style/ground';
import type { EmpireStage, Job, JobContext } from '../api';
import { held, jobMeshes, stretch } from './art';
import type { FrameInput } from './input';
import { createMower, SQUARE_PAY, squarePay, standingEdge, stepMower, swingPhase, type Mower } from './mower';
import { paidThisYear, recordHarvest } from './record';
import { createJobSound, type JobSound } from './sound';
import { createNearWheat, STRIP_CAP } from './stalks';

/** Mow a field: the farmhand whose work it is (their field is found from them), or a field by its id. */
export type HarvestTarget = { person: Person } | { field: string; x: number; z: number };

/** A farmhand's eye: a tall one, so the field's top is seen stretching away over the ears of the wheat. */
const EYE_HEIGHT = 0.47;
const PITCH = { least: -70, most: 20, start: -30 } as const;
/** Walking pace (squares a second) and the stick's turn (degrees a second, on a touch screen). */
const WALK = 1.15;
const TURN = 110;
/** How far in front the blade reaches: the standing edge must be this near (squares). */
const REACH = 0.8;
/** At most this many hares and larks about at once. */
const CRITTERS = { hares: 1, larks: 3 } as const;

type V3 = [number, number, number];
/** The mower stays this far (world units) inside the field's outer edge: the points round him that must be field. */
const MARGIN = 0.08;
const IN_FIELD: readonly (readonly [number, number])[] = [[0, 0], [MARGIN, 0], [-MARGIN, 0], [0, MARGIN], [0, -MARGIN]];
const DEG = Math.PI / 180;

/**
 * A step from `from` toward (nx, nz), along each axis on its own so a wall is slid along: x first, then z from
 * where x left it. (Both tried from the old place, an accepted z put x back: a mower could only walk across
 * the field where its end stopped him.)
 */
export function slide(from: { x: number; z: number }, nx: number, nz: number, ok: (x: number, z: number) => boolean): { x: number; z: number } {
  const x = ok(nx, from.z) ? nx : from.x;
  return { x, z: ok(x, nz) ? nz : from.z };
}

/** The harvest chain of a board, if the town runs one. */
export function harvestOf(board: Board): HarvestChain | null {
  return (board.chains.find((c) => c.id === 'harvest') as HarvestChain | undefined) ?? null;
}

/** The wheat stands ripe for the scythe now (late summer and autumn, not in winter). */
export function ripe(board: Board): boolean {
  return harvestTime(board) && board.season.season !== 'winter' && wheatGrowth(board) >= 1;
}

/** Every square of a field (the chain's posts are only some of them; the whole field is drawn and mown). */
export function fieldCells(board: Board, f: Field): readonly CellKey[] {
  return board.shape?.structures.get(f.structure)?.cells ?? f.cells.map((c) => c.cell);
}

/** A field's earner key (design 6.2: the kind and its smallest cell), which its yearly pay is kept by. */
export function fieldKey(cells: readonly CellKey[]): string {
  return `wheat-field@${Math.min(...cells)}`;
}

/** Squares of a field still standing (not mown down). */
export function standing(f: Field, cells: readonly CellKey[]): number {
  return cells.filter((c) => (f.cut.get(c) ?? 0) < WHEAT_ROWS).length;
}

/** A farmhand of a ripe field with wheat still standing: the hand button's test. */
export function harvestHandOf(board: Board, p: Person): Field | null {
  if (!p.visible || !ripe(board)) return null;
  const chain = harvestOf(board);
  const f = chain?.fields.find((x) => x.hands.includes(p) && !x.player) ?? null;
  return f && standing(f, fieldCells(board, f)) > 0 ? f : null;
}

interface Critter {
  kind: 'hare' | 'lark';
  handles: [InstanceHandle, InstanceHandle];
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  seed: number;
}

export interface HarvestHost {
  stage: LifeStage;
  size(): { w: number; h: number };
  /** A small window (a phone): fewer stalks. */
  phone?(): boolean;
  /** The quality governor is at one of its rough levels: the thin stalks, fewer of them. */
  rough?(): boolean;
}

export function createHarvest(host: HarvestHost): Job<HarvestTarget> & { debug(): unknown } {
  const { stage } = host;
  let ctx: JobContext | null = null;
  let empire: EmpireStage | null = null;
  let board: Board | null = null;
  let field: Field | null = null;
  let person: Person | null = null;
  let mower: Mower | null = null;
  let sound: JobSound | null = null;
  const eye = { x: 0, y: 0, z: 0, yaw: 0, pitch: PITCH.start as number, bob: 0 };
  const look = newLook();
  let cells = new Set<CellKey>();
  /** The field's squares by column. */
  let columns = new Map<number, CellKey>();
  /** Squares with a stroke in them that was not clean. */
  const rough = new Set<CellKey>();
  /** Squares the player mowed down this time and has not bound: bound when they leave, so their stalks never vanish. */
  const unbound = new Set<CellKey>();
  let seed = 0;
  let flushes = 0;
  let snath: InstanceHandle | null = null;
  const wheat = createNearWheat({
    stage,
    cap: () => (host.rough?.() ? STRIP_CAP.rough : host.phone?.() ? STRIP_CAP.phone : STRIP_CAP.desktop),
    thin: () => host.rough?.() === true,
  });
  let blade: InstanceHandle | null = null;
  const stalks: { h: InstanceHandle; x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; t: number }[] = [];
  const critters: Critter[] = [];
  let lastHint = '';
  let note: { text: string; until: number } | null = null;
  let mown = 0;
  /** A step on behind the standing edge after a cut (where to). */
  let stepBehind: { x: number; z: number } | null = null;
  /** The eye's dip as a stroke goes through (1 at the cut, dying away). */
  let kick = 0;
  const m: Mat4 = new Array<number>(16).fill(0);

  const hint = (text: string): void => {
    if (text === lastHint) return;
    lastHint = text;
    ctx?.hint(text || null);
  };
  const say = (text: string, seconds = 2): void => {
    note = { text, until: (mower?.clock ?? 0) + seconds };
  };

  /** The ground's top at (x, z) and whether a person can stand there (land, nothing built in the way). */
  const groundAt = (x: number, z: number): { y: number; walk: boolean } => {
    const shape = board?.shape;
    const cx = Math.floor(x), cz = Math.floor(z);
    if (!shape || !inColumnBounds(cx, cz)) return { y: 0, walk: false };
    const h = shape.facts.terrain.height[columnIndex(cx, cz)] ?? 0;
    if (h === 0) return { y: h * CELL_H, walk: false };
    const blocked = shape.facts.kinds.has(key(cx, h, cz));
    const field = columns.get(columnIndex(cx, cz));
    if (field !== undefined) return { y: keyY(field) * CELL_H + FLOOR.gardenLift, walk: true };
    return { y: h * CELL_H, walk: !blocked };
  };

  /** Inside the field: on one of its squares, with a margin from its outer edge (a field's squares by column). */
  const inField = (x: number, z: number): boolean => {
    for (const [dx, dz] of IN_FIELD) if (cellAt(x + dx, z + dz) === null) return false;
    return true;
  };

  /** The field's square under a point, if it is one (by its column: whatever level the field lies at). */
  const cellAt = (x: number, z: number): CellKey | null => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return inColumnBounds(cx, cz) ? (columns.get(columnIndex(cx, cz)) ?? null) : null;
  };

  const forward = (): [number, number] => [-Math.sin(eye.yaw * DEG), -Math.cos(eye.yaw * DEG)];

  /** The standing square the blade can reach now, the side it is cut from, and how far its edge is. */
  const inReach = (): { cell: CellKey; from: 0 | 2 } | null => {
    const f = field!;
    const [fx, fz] = forward();
    let best: { cell: CellKey; from: 0 | 2; d: number } | null = null;
    for (const k of [0.3, 0.55, 0.8]) {
      const c = cellAt(eye.x + fx * k, eye.z + fz * k);
      if (c === null) continue;
      const cut = f.cut.get(c) ?? 0;
      if (cut >= WHEAT_ROWS) continue;
      const cz = keyZ(c), cx = keyX(c);
      const from: 0 | 2 = cut > 0 ? (f.from.get(c) ?? 0) : eye.z < cz + 0.5 ? 0 : 2;
      const edge = standingEdge(cz, cut, from);
      // Square to the standing edge (along z), and within the square across (along x).
      const dz = Math.abs(edge - eye.z);
      const dx = Math.max(0, cx - eye.x, eye.x - (cx + 1));
      const d = Math.hypot(dx, dz);
      if (d <= REACH && (!best || d < best.d)) best = { cell: c, from, d };
    }
    return best ? { cell: best.cell, from: best.from } : null;
  };

  /** The square in front, mown down, its stalks not yet bound. */
  const toBind = (): CellKey | null => {
    const f = field!;
    const [fx, fz] = forward();
    for (const k of [0.35, 0.65]) {
      const c = cellAt(eye.x + fx * k, eye.z + fz * k);
      if (c === null || (f.cut.get(c) ?? 0) < WHEAT_ROWS) continue;
      const stook = f.stooks.get(c);
      if (stook && board!.count(stook, 'sheaf') === 0) return c;
    }
    return null;
  };

  const flyStalks = (x: number, y: number, z: number, n: number): void => {
    for (let i = 0; i < n; i++) {
      const r = (w: string): number => rand(seed, 'stalk', w, mower!.strokes, i);
      let s = stalks.find((q) => q.t >= 0.7);
      if (!s) {
        if (stalks.length >= 14) continue;
        s = { h: stage.spawnMesh(jobMeshes().stalk, place(x, y, z)), x, y, z, vx: 0, vy: 0, vz: 0, spin: 0, t: 1 };
        stalks.push(s);
      }
      // Off the blade and away from the mower, low.
      const a = Math.atan2(x - eye.x, z - eye.z) + (r('a') - 0.5) * 1.6;
      Object.assign(s, { x: x + (r('x') - 0.5) * 0.2, y, z, vx: Math.sin(a) * 0.45, vy: 0.45 + r('u') * 0.4, vz: Math.cos(a) * 0.45, spin: (r('s') - 0.5) * 14, t: 0 });
      s.h.setVisible(true);
    }
  };

  /** A hare or a lark breaks from the standing wheat near the cut. */
  const flush = (near: CellKey): void => {
    const f = field!;
    const n = flushes++;
    const r = (w: string): number => rand(seed, 'flush', w, n);
    const roll = r('what');
    const kind = roll < 0.07 ? 'hare' : roll < 0.22 ? 'lark' : null;
    if (!kind || critters.filter((c) => c.kind === kind).length >= (kind === 'hare' ? CRITTERS.hares : CRITTERS.larks)) return;
    // From a square still standing, the nearest one past the cut.
    const from = [...cells].filter((c) => c !== near && (f.cut.get(c) ?? 0) < WHEAT_ROWS - 2).sort((a, b) => Math.hypot(keyX(a) - eye.x, keyZ(a) - eye.z) - Math.hypot(keyX(b) - eye.x, keyZ(b) - eye.z))[0];
    if (from === undefined) return;
    const x = keyX(from) + 0.2 + r('x') * 0.6, z = keyZ(from) + 0.2 + r('z') * 0.6;
    const y = groundAt(x, z).y;
    // Away from the mower.
    const away = Math.atan2(x - eye.x, z - eye.z) + (r('turn') - 0.5) * 0.9;
    const ms = jobMeshes();
    const handles: [InstanceHandle, InstanceHandle] = kind === 'hare' ? [stage.spawnMesh(ms.hareA, place(x, y, z, away)), stage.spawnMesh(ms.hareB, place(x, y, z, away))] : [stage.spawnMesh(ms.larkUp, place(x, y, z, away)), stage.spawnMesh(ms.larkDown, place(x, y, z, away))];
    handles[1].setVisible(false);
    const speed = kind === 'hare' ? 2.6 : 1.4;
    critters.push({ kind, handles, x, y, z, vx: Math.sin(away) * speed, vy: kind === 'lark' ? 0.9 : 0, vz: Math.cos(away) * speed, t: 0, seed: n });
    if (kind === 'lark') sound?.trill(1);
    else sound?.thump(0.6);
  };

  const moveCritters = (dt: number): void => {
    for (let i = critters.length - 1; i >= 0; i--) {
      const c = critters[i]!;
      c.t += dt;
      const twos = Math.floor(c.t * 12) % 2;
      if (c.kind === 'hare') {
        // Bounds across the stubble, jinking now and then; it runs on out of sight.
        const jink = Math.floor(c.t / 0.55);
        if (rand(seed, 'jink', c.seed, jink) < 0.08 * dt * 60) {
          const a = Math.atan2(c.vx, c.vz) + (rand(seed, 'jinkby', c.seed, jink) - 0.5) * 1.4;
          c.vx = Math.sin(a) * 2.6;
          c.vz = Math.cos(a) * 2.6;
        }
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        const g = groundAt(c.x, c.z);
        const hop = Math.abs(Math.sin(c.t * 9)) * 0.06;
        c.y = (g.y || c.y) + hop;
      } else {
        // Up and away in a climbing spiral, singing.
        const a = Math.atan2(c.vx, c.vz) + dt * 0.8;
        c.vx = Math.sin(a) * 1.4;
        c.vz = Math.cos(a) * 1.4;
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        c.y += c.vy * dt;
        if (Math.floor(c.t / 1.3) !== Math.floor((c.t - dt) / 1.3)) sound?.trill(Math.max(0, 1 - c.t / 8));
      }
      const yaw = Math.atan2(c.vx, c.vz);
      c.handles[0].setVisible(twos === 0);
      c.handles[1].setVisible(twos === 1);
      c.handles[twos].setMatrix(place(c.x, c.y, c.z, yaw, c.kind === 'lark' ? 1.4 : 1));
      // Far off and out of sight (over the hedges, up into the sky): let go.
      if (Math.hypot(c.x - eye.x, c.z - eye.z) > 16 || c.y > eye.y + 9) {
        c.handles[0].release();
        c.handles[1].release();
        critters.splice(i, 1);
      }
    }
  };

  /** The scythe, held: the snath from the hands down to the heel, the blade along the ground; swung right to left. */
  const drawScythe = (): void => {
    const phase = swingPhase(mower!);
    // The swing: from the right round to the left, quick through the middle; at rest it waits on the right.
    const s = phase > 0 ? Math.sin((phase * Math.PI) / 2) ** 1.4 : 0;
    const back = phase > 0.75 ? (phase - 0.75) / 0.25 : 0;
    const angle = (0.55 - 1.5 * s) * (1 - back) + 0.55 * back * back;
    const yaw = eye.yaw * DEG;
    // Horizontal axes of the body: forward and right.
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const around = (a: number, r: number, f: number): [number, number] => {
      const ca = Math.cos(a), sa = Math.sin(a);
      // Rotate the body-frame point (r, f) by `a` (positive: toward the right).
      const rr = r * ca + f * sa, ff = -r * sa + f * ca;
      return [eye.x + rx * rr + fx * ff, eye.z + rz * rr + fz * ff];
    };
    const ground = eye.y - EYE_HEIGHT;
    const [hx, hz] = around(angle * 0.5, 0.07, 0.13);
    const hands: V3 = [hx, eye.y - 0.17 - s * 0.03, hz];
    // The heel sweeps the mown strip between the mower and the standing edge, its point into the wheat.
    const [kx, kz] = around(angle, 0.0, 0.36);
    // Low through the stalks, where a scythe cuts.
    const heel: V3 = [kx, ground + 0.045, kz];
    snath?.setMatrix(stretch(heel, hands, 0.0075, m));
    // The blade: from the heel out along the way it sweeps (to the left), flat over the stubble.
    // The way the heel moves as the swing goes round to the left: the blade leads, along it.
    const tx = -rx * Math.cos(angle) + fx * Math.sin(angle), tz = -rz * Math.cos(angle) + fz * Math.sin(angle);
    const tl = Math.hypot(tx, tz) || 1;
    const X: V3 = [tx / tl, 0, tz / tl];
    const Z: V3 = [X[2], 0, -X[0]]; // X × up
    const k = 1.25;
    m[0] = X[0] * k; m[1] = 0; m[2] = X[2] * k; m[3] = 0;
    m[4] = 0; m[5] = k; m[6] = 0; m[7] = 0;
    m[8] = Z[0] * k; m[9] = 0; m[10] = Z[2] * k; m[11] = 0;
    m[12] = heel[0]; m[13] = heel[1]; m[14] = heel[2]; m[15] = 1;
    blade?.setMatrix(held(m));
  };

  const release = (): void => {
    snath?.release();
    blade?.release();
    snath = blade = null;
    for (const s of stalks) s.h.release();
    stalks.length = 0;
    for (const c of critters) {
      c.handles[0].release();
      c.handles[1].release();
    }
    critters.length = 0;
  };

  const pose = (): void => {
    const { w, h } = host.size();
    // A swing turns the shoulders a little with it, and the stroke dips the eye.
    const swing = mower ? swingPhase(mower) : 0;
    const turn = swing > 0 ? Math.sin(swing * Math.PI * 2) * 1.6 : 0;
    ctx?.eye({ eye: [eye.x, eye.y + eye.bob - kick * 0.012, eye.z], yaw: eye.yaw + turn, pitch: eye.pitch - kick * 2.2, fov: flyFov(w / h) });
  };

  const cut = (rows: 1 | 2, clean: boolean): void => {
    const f = field!, e = empire!;
    const at = inReach();
    if (!at) {
      sound?.swish(0.5, 0.35, 0.22);
      return;
    }
    const before = f.cut.get(at.cell) ?? 0;
    stepBehind = null;
    if (!clean) rough.add(at.cell);
    const now = mowRows(f, at.cell, rows, at.from);
    sound?.swish(0.35, 0.8, 0.3);
    if (clean) sound?.note(2 + (mower!.strokes % 4), 0.35);
    const cx = keyX(at.cell) + 0.5, cz = standingEdge(keyZ(at.cell), now, f.from.get(at.cell) ?? at.from);
    flyStalks(cx + (eye.x - cx) * 0.2, groundAt(cx, cz).y + 0.3, cz, clean ? 6 : 3);
    // The body leans into the stroke: a small dip of the eye.
    kick = clean ? 1 : 0.7;
    flush(at.cell);
    // The mower walks on behind the standing edge as it goes back, a step at a time with the swings.
    const [, fz] = forward();
    if (now < WHEAT_ROWS && Math.abs(fz) > 0.7 && Math.abs(cz - eye.z) > 0.42) stepBehind = { x: eye.x, z: cz - Math.sign(cz - eye.z) * 0.36 };
    if (before < WHEAT_ROWS && now >= WHEAT_ROWS) {
      unbound.add(at.cell);
      // The square is down: paid once a year for each square of the field.
      const fk = fieldKey([...cells]);
      const clean = !rough.has(at.cell);
      const ledger = e as EmpireStage & { mow?(field: string, coins: number, at?: CellKey | null): number };
      let coins: number;
      if (ledger.mow) {
        // The ledger pays it unless the field has paid all its squares this year, and counts it toward requests.
        coins = ledger.mow(fk, clean ? SQUARE_PAY.clean : SQUARE_PAY.rough, at.cell);
      } else {
        coins = squarePay(clean, paidThisYear(e, fk), cells.size);
        if (coins > 0) {
          e.pay(coins, 'harvest', at.cell);
          recordHarvest(e, fk, 1);
        }
        e.jobDone('harvest', 1);
      }
      if (coins > 0) {
        mown++;
        sound?.note(clean ? 6 : 4, 0.8);
      } else say(t('This field has paid for this year.'), 2.4);
      rough.delete(at.cell);
      if (standing(f, [...cells]) === 0) say(t('The whole field is mown.'), 3);
    }
  };

  const job: Job<HarvestTarget> & { debug(): unknown } = {
    id: 'harvest',
    start(c, target) {
      const life = livingTownOf(stage);
      board = life?.town.board ?? null;
      const chain = board ? harvestOf(board) : null;
      if (!board || !chain || !ripe(board)) return false;
      if ('person' in target) {
        person = target.person;
        field = chain.fields.find((f) => f.hands.includes(target.person)) ?? null;
        eye.x = person.x;
        eye.z = person.z;
        eye.yaw = (((person.heading / DEG + 180) % 360) + 540) % 360 - 180;
      } else {
        person = null;
        field = chain.fields.find((f) => f.id === target.field) ?? null;
        eye.x = target.x;
        eye.z = target.z;
        eye.yaw = 0;
      }
      const all = field ? fieldCells(board, field) : [];
      if (!field || standing(field, all) === 0) return false;
      ctx = c;
      empire = c.empire;
      cells = new Set(all);
      columns = new Map(all.map((c) => [columnIndex(keyX(c), keyZ(c)), c]));
      // Facing the nearest standing square.
      const dist = (c: CellKey): number => Math.hypot(keyX(c) + 0.5 - eye.x, keyZ(c) + 0.5 - eye.z);
      const near = all.filter((c) => (field!.cut.get(c) ?? 0) < WHEAT_ROWS).sort((a, b) => dist(a) - dist(b))[0];
      if (near !== undefined) {
        // Stepped up to its standing edge (north or south, whichever is on the farmhand's side, or begun),
        // facing into it: the first swing takes its first row.
        const cut = field.cut.get(near) ?? 0;
        const from: 0 | 2 = cut > 0 ? (field.from.get(near) ?? 0) : eye.z < keyZ(near) + 0.5 ? 0 : 2;
        const edge = standingEdge(keyZ(near), cut, from);
        // Just inside the square (a field often has a fence round it: the mower is inside it).
        eye.x = keyX(near) + 0.5;
        eye.z = from === 0 ? edge + 0.1 : edge - 0.1;
        eye.yaw = from === 0 ? 180 : 0;
      }
      eye.y = groundAt(eye.x, eye.z).y + EYE_HEIGHT;
      eye.pitch = PITCH.start;
      seed = (empire.state.seed ^ field.structure * 7919) | 0;
      flushes = 0;
      mown = 0;
      rough.clear();
      unbound.clear();
      mower = createMower();
      holdField(board, field, true);
      for (const h of field.hands) if (h) setAside(stage, h, true);
      const ms = jobMeshes();
      snath = stage.spawnMesh(ms.snath, place(0, -50, 0));
      blade = stage.spawnMesh(ms.blade, place(0, -50, 0));
      sound = createJobSound(seed);
      lastHint = '';
      note = null;
      pose();
      return true;
    },
    step(dt, input) {
      if (!mower || !field || !ctx) return;
      const fi = input as FrameInput;
      // Looking: the mouse; on a touch screen the stick turns (a finger's sideways sweep is the scythe).
      if (!fi.touch) addLook(look, input.dx, input.dy);
      else look.dy += input.dy * 0.6;
      applyLook(eye, look);
      eye.pitch = Math.max(PITCH.least, Math.min(PITCH.most, eye.pitch));
      // Walking.
      const [fx, fz] = forward();
      const rx = -fz, rz = fx;
      let mx = input.moveX;
      const my = input.moveY;
      if (fi.touch) {
        eye.yaw -= mx * TURN * dt;
        mx = 0;
      }
      const len = Math.hypot(mx, my);
      if (len > 0.05) {
        const k = (WALK * dt) / Math.max(1, len);
        // Slower through standing wheat.
        const here = cellAt(eye.x, eye.z);
        const wading = here !== null && (field.cut.get(here) ?? 0) < WHEAT_ROWS ? 0.6 : 1;
        const nx = eye.x + (fx * my + rx * mx) * k * wading, nz = eye.z + (fz * my + rz * mx) * k * wading;
        const now = groundAt(eye.x, eye.z);
        // Along each axis on its own, so a wall is slid along, not stuck to. The mower keeps to the field: its
        // squares, and no nearer its outer edge than a step (never out onto the path beside it).
        const was = { x: eye.x, z: eye.z };
        const to = slide(was, nx, nz, (x, z) => {
          const g = groundAt(x, z);
          return g.walk && (inField(x, z) || !inField(was.x, was.z)) && Math.abs(g.y - now.y) < CELL_H * 0.6;
        });
        eye.x = to.x;
        eye.z = to.z;
        eye.y += (groundAt(eye.x, eye.z).y + EYE_HEIGHT - eye.y) * Math.min(1, dt * 10);
        eye.bob = Math.abs(Math.sin(mower.clock * 7)) * 0.006;
      } else if (stepBehind) {
        const dx = stepBehind.x - eye.x, dz = stepBehind.z - eye.z, d = Math.hypot(dx, dz);
        const k = Math.min(1, (1.4 * dt) / (d || 1));
        if (d < 0.01 || !groundAt(eye.x + dx * k, eye.z + dz * k).walk || !inField(eye.x + dx * k, eye.z + dz * k)) stepBehind = null;
        else {
          eye.x += dx * k;
          eye.z += dz * k;
          eye.bob = Math.abs(Math.sin(mower.clock * 9)) * 0.004;
        }
      } else eye.bob *= 0.8;
      if (len > 0.05) stepBehind = null;
      // A press at a mown square's stubble binds a stook; anywhere else it swings.
      let go = input.pressed;
      if (go && !mower.swing && !inReach()) {
        const c = toBind();
        if (c !== null && board && bindStook(board, field, c)) {
          unbound.delete(c);
          sound?.thump(1);
          go = false;
        }
      }
      for (const e of stepMower(mower, dt, go, fi.touch ? input.dx : 0, fi.touch === true)) {
        if (e.type === 'swing') sound?.swish(e.clean ? 0.6 : 0.45, 0.3, 0.2);
        if (e.type === 'cut') cut(e.rows, e.clean);
      }
      // Stalks off the blade, the hares and larks.
      for (const s of stalks) {
        if (s.t >= 0.7) continue;
        s.t += dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        s.vy -= 2.4 * dt;
        s.y += s.vy * dt;
        if (s.t >= 0.7) s.h.setVisible(false);
        else s.h.setMatrix(fly(s.x, s.y, s.z, s.spin * s.t, s.spin * s.t * 1.3, s.spin * s.t * 0.7, 0.6));
      }
      moveCritters(dt);
      wheat.update(dt, { x: eye.x, z: eye.z, rightX: Math.cos(eye.yaw * DEG), rightZ: -Math.sin(eye.yaw * DEG) }, field, cells);
      kick = Math.max(0, kick - dt * 4);
      pose();
      drawScythe();
      if (note && mower.clock < note.until) hint(note.text);
      else {
        note = null;
        hint(inReach() ? (fi.touch ? t('Sweep a finger sideways to swing. Swing again as it comes back for a clean stroke.') : t('Click to swing. Swing again as it comes back for a clean stroke.')) : toBind() !== null ? t('Press to bind the stalks into a stook') : t('Walk up to the standing wheat'));
      }
    },
    end() {
      wheat.dispose(field);
      // The stalks left lying stand up as stooks on the stubble (the farmhands bind what the player left): drawn
      // by the job while it ran, they would otherwise be gone from the town's picture the moment it ends.
      if (board && field) for (const c of unbound) bindStook(board, field, c);
      unbound.clear();
      if (board && field) holdField(board, field, false);
      if (field) for (const h of field.hands) if (h) setAside(stage, h, false);
      if (person) setAside(stage, person, false);
      release();
      sound?.dispose();
      sound = null;
      mower = null;
      field = null;
      person = null;
      board = null;
      ctx = null;
      empire = null;
    },
    debug() {
      return field && mower ? { field: field.id, eye: { ...eye }, strokes: mower.strokes, mown, standing: standing(field, [...cells]), cut: [...field.cut], reach: inReach(), cells: [...cells], strips: wheat.drawn } : null;
    },
  };
  return job;
}
