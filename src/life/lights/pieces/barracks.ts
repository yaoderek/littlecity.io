// The barracks' places and the drill (Stage 5a; pieces owner). Pure: where a barracks' porch, doors and drill ground
// are (from the shape plan, the role R-K04 gave and its yard, src/rules/roles/barracks.lib.ts), and where each man
// of a squad stands at a moment of the drill. ./barracks.system.ts walks and draws them.
//
// The drill: the squad in two ranks along the house (one, when four or fewer drill), facing it; then right face, a few paces along the yard in
// step, halt, about turn, back past the middle to the far end, halt, about turn, back to the middle, left face,
// and stand. Over and over, a round about every half minute. Nobody turns on the spot in a jump: every turn
// takes a moment, and everybody steps off together (one stride for the squad).

import { CELL_H, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, opposite, type CellKey, type Dir4 } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { barracksOf, type BarracksYard } from '@/rules/roles/barracks.lib';

export interface P3 {
  x: number;
  y: number;
  z: number;
}

export interface BarracksPlace {
  /** As the rules key it: `barracks@<the house's lowest cell>`. */
  key: string;
  house: StructureId;
  /** The ground's world y. */
  y: number;
  /** The main door (on the wall's face) and the porch before it (where helmet and spear are handed out), facing out. */
  door: P3;
  porch: P3 & { heading: number };
  /** The two at the gate: either side of the porch, facing out. */
  gate: readonly (P3 & { heading: number })[];
  /** Just out of the back door, in the yard. */
  back: P3;
  /** The drill ground: its middle, the way along the house (u), the way out from it (v), its length along u. */
  drill: { x: number; z: number; ux: number; uz: number; vx: number; vz: number; length: number };
}

const centre = (c: CellKey): P3 => ({ x: keyX(c) + 0.5, y: keyY(c) * CELL_H, z: keyZ(c) + 0.5 });
const headingOf = (dx: number, dz: number): number => Math.atan2(dx, dz);

/** The barracks of a town, from its shape plan. */
export function barracksPlaces(shape: ShapePlan): BarracksPlace[] {
  return barracksOf(shape).map((y) => placeOf(shape, y));
}

function placeOf(shape: ShapePlan, b: BarracksYard): BarracksPlace {
  const cells = shape.structures.get(b.house)!.cells;
  const key = `barracks@${Math.min(...cells)}`;
  const front = opposite(b.side) as Dir4;
  const [ux, uz] = DIR4[b.along]!;
  const [vx, vz] = DIR4[b.side]!;
  const yLevel = keyY(b.row[0]!) * CELL_H;
  // The main door: the door feature on the front at the ground storey (else the middle of the front).
  const doors = (shape.featuresByStructure.get(b.house) ?? []).filter((f) => f.type === 'door' && f.cell !== undefined && f.dir !== undefined && keyY(f.cell) === keyY(b.row[0]!));
  const main = doors.find((f) => (f.params as { main?: number } | undefined)?.main === 1) ?? doors[0];
  const doorCell = main?.cell ?? b.row[Math.floor((b.row.length - 1) / 2)]!;
  const doorDir = (main?.dir ?? front) as Dir4;
  const [dx, dz] = DIR4[doorDir]!;
  const dc = centre(doorCell);
  const door = { x: dc.x + dx * 0.5, y: yLevel, z: dc.z + dz * 0.5 };
  const porch = { x: dc.x + dx * 0.85, y: yLevel, z: dc.z + dz * 0.85, heading: headingOf(dx, dz) };
  // Either side of the door, a step out, facing out (along the wall: across the door's way).
  const [sx, sz] = [-dz, dx];
  const gate = [1, -1].map((k) => ({ x: dc.x + dx * 0.72 + sx * 0.34 * k, y: yLevel, z: dc.z + dz * 0.72 + sz * 0.34 * k, heading: headingOf(dx, dz) }));
  // The back door: by the middle of the drill ground, as K11 draws it.
  let bd = b.drill.from;
  for (let i = 0; i < Math.floor((b.drill.length - 1) / 2); i++) bd = neighbor(bd, b.along);
  const bc = centre(bd === NO_CELL ? b.drill.from : bd);
  const back = { x: bc.x - vx * 0.22, y: yLevel, z: bc.z - vz * 0.22 };
  // The drill ground's middle: half its length along from its first square, a square out (two deep).
  const f0 = centre(b.drill.from);
  const drill = { x: f0.x + ux * (b.drill.length - 1) * 0.5 + vx * 0.5, z: f0.z + uz * (b.drill.length - 1) * 0.5 + vz * 0.5, ux, uz, vx, vz, length: b.drill.length };
  return { key, house: b.house, y: yLevel, door, porch, gate, back, drill };
}

// ── the drill ────────────────────────────────────────────────────────────────────────────────────────

/** Files apart in a rank, and ranks apart (columns). */
export const FILE = 0.42, RANK = 0.6;
/** The marching pace (columns a second): slow and deliberate. */
export const DRILL_PACE = 0.55;
/** Seconds standing to attention, turning, halting. */
const STAND = 4, TURN = 0.45, HALT = 0.6, ABOUT = 0.6;

/** Men in a rank: four or fewer stand in one, more in two. */
const perRank = (n: number): number => (n <= 4 ? n : Math.ceil(n / 2));

/** Where man `i` of `n` stands in the ranks (two ranks, the front nearer the house; one of four or fewer): along u and out along v from the middle. */
export function rankSlot(i: number, n: number): { along: number; out: number } {
  if (n <= 4) return { along: (i - (n - 1) / 2) * FILE, out: 0 };
  const per = perRank(n);
  const rank = i < per ? 0 : 1;
  const k = rank === 0 ? i : i - per;
  const inRank = rank === 0 ? per : n - per;
  return { along: (k - (inRank - 1) / 2) * FILE, out: rank === 0 ? -RANK / 2 : RANK / 2 };
}

/** How far the squad marches each way from the middle, for a drill ground of `length` squares and `n` men. */
export function reachOf(length: number, n: number): number {
  const per = perRank(n);
  return Math.max(0, (length - (per - 1) * FILE) / 2 - 0.45);
}

/** The drill's moment: the squad's offset along u, which way it faces (an angle from facing the house, + toward +u), and whether it steps. */
export interface DrillMoment {
  off: number;
  /** 0 facing the house; π/2 facing +u; −π/2 (or 3π/2) facing −u. */
  turn: number;
  marching: boolean;
  /** Distance marched in the round so far (the squad's stride). */
  marched: number;
  /** Which part of the round (for tests). */
  part: 'stand' | 'turn' | 'march' | 'halt' | 'about';
}

/** The round of the drill: its parts in order, with how long each takes. */
function roundOf(reach: number): { part: DrillMoment['part']; secs: number; off0: number; off1: number; turn0: number; turn1: number }[] {
  const P = Math.PI / 2;
  if (reach < 0.1) {
    // No room to march: stand, then about turn twice where they stand.
    return [
      { part: 'stand', secs: STAND, off0: 0, off1: 0, turn0: 0, turn1: 0 },
      { part: 'about', secs: ABOUT * 1.5, off0: 0, off1: 0, turn0: 0, turn1: 2 * P },
      { part: 'halt', secs: STAND / 2, off0: 0, off1: 0, turn0: 2 * P, turn1: 2 * P },
      { part: 'about', secs: ABOUT * 1.5, off0: 0, off1: 0, turn0: 2 * P, turn1: 4 * P },
    ];
  }
  const m = reach / DRILL_PACE;
  return [
    { part: 'stand', secs: STAND, off0: 0, off1: 0, turn0: 0, turn1: 0 },
    { part: 'turn', secs: TURN, off0: 0, off1: 0, turn0: 0, turn1: P },
    { part: 'march', secs: m, off0: 0, off1: reach, turn0: P, turn1: P },
    { part: 'halt', secs: HALT, off0: reach, off1: reach, turn0: P, turn1: P },
    { part: 'about', secs: ABOUT, off0: reach, off1: reach, turn0: P, turn1: 3 * P },
    { part: 'march', secs: 2 * m, off0: reach, off1: -reach, turn0: 3 * P, turn1: 3 * P },
    { part: 'halt', secs: HALT, off0: -reach, off1: -reach, turn0: 3 * P, turn1: 3 * P },
    { part: 'about', secs: ABOUT, off0: -reach, off1: -reach, turn0: 3 * P, turn1: 5 * P },
    { part: 'march', secs: m, off0: -reach, off1: 0, turn0: 5 * P, turn1: 5 * P },
    { part: 'halt', secs: HALT, off0: 0, off1: 0, turn0: 5 * P, turn1: 5 * P },
    { part: 'turn', secs: TURN, off0: 0, off1: 0, turn0: 5 * P, turn1: 4 * P },
  ];
}

/** The seconds one round of the drill takes. */
export function roundSecs(reach: number): number {
  return roundOf(reach).reduce((a, p) => a + p.secs, 0);
}

/** The drill at `t` seconds since it began. */
export function drillAt(t: number, reach: number): DrillMoment {
  const parts = roundOf(reach);
  const total = parts.reduce((a, p) => a + p.secs, 0);
  let s = ((t % total) + total) % total;
  let marched = 0;
  for (const p of parts) {
    if (s <= p.secs) {
      const k = p.secs > 0 ? s / p.secs : 1;
      // A turn eases in and out (a smooth quarter turn on the heel), a march goes at an even pace.
      const e = p.part === 'march' ? k : k * k * (3 - 2 * k);
      const off = p.off0 + (p.off1 - p.off0) * k;
      return { off, turn: p.turn0 + (p.turn1 - p.turn0) * e, marching: p.part === 'march', marched: marched + Math.abs(off - p.off0), part: p.part };
    }
    marched += Math.abs(p.off1 - p.off0);
    s -= p.secs;
  }
  return { off: 0, turn: 0, marching: false, marched, part: 'stand' };
}

/** Where man `i` of `n` stands at a drill moment, and his heading (0 along +z, as a Walker's). */
export function drillSpot(place: BarracksPlace, i: number, n: number, m: DrillMoment): P3 & { heading: number } {
  const d = place.drill;
  const r = rankSlot(i, n);
  const a = r.along + m.off, o = r.out;
  const x = d.x + d.ux * a + d.vx * o, z = d.z + d.uz * a + d.vz * o;
  // Facing the house is −v; turning by `turn` toward +u.
  const face = Math.atan2(-d.vx, -d.vz);
  const toU = Math.atan2(d.ux, d.uz);
  // The sense of a quarter turn from −v to +u (a right or left face, as the house lies).
  const sense = Math.sign(Math.sin(toU - face)) || 1;
  return { x, y: place.y, z, heading: face + sense * m.turn };
}
