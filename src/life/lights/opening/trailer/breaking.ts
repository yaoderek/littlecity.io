// The end of the great wave (Look 13): the one that has carried her up comes to land, stands hollow behind her, breaks, throws her up
// the beach and drains off it. The wave is hung on her way, not she on its: wherever she goes she lies in its water. Pure. Owner: Look.

import { mixSection, sectionAt, type Section } from '../../films/ink/breaker';
import { clamp, lerp, smooth, type V3 } from '../../films/ink/maths';
import { back, profile, wallAt, type Wall } from '../../films/ink/water';
import { flow, type Points } from './flow';
import { AT, ridden, tide, turned } from './way';

/** From here on it is this wave (it is the other, till then), and wholly so a second later. */
export const COMES = { from: AT.top + 0.2, whole: AT.over + 0.55 } as const;
/** The lip strikes the water; she is on the sand; the last of its body is only a sheet of water. */
export const BREAKS = AT.broke, SANDS = AT.falls + 2.5, SPENT = SANDS + 1.15;

const say = (p: Points, t: number): number => flow(p, t, 0.12);
/** How old it is at her (./../../films/ink/breaker.ts sectionAt), how high it stands, how far out for that. */
const AGE: Points = [[AT.falls - 0.3, -1], [AT.falls + 0.08, -0.5], [AT.falls + 0.42, 0], [BREAKS - 0.35, 0.3], [BREAKS, 1], [BREAKS + 0.6, 2], [SANDS + 0.2, 3]];
const TALL: Points = [[AT.over, 38], [AT.falls - 0.4, 23], [AT.falls, 16], [BREAKS - 0.2, 12.5], [BREAKS + 0.4, 9.2], [SANDS - 0.4, 3.2], [SANDS, 1.4], [SANDS + 0.5, 0.95], [SPENT, 0.16], [SPENT + 0.4, 0.02]];
const LONG: Points = [[BREAKS, 1], [SANDS - 0.4, 1.4], [SANDS, 2], [SPENT, 6]];
/** How far up its face she is, or on what of its front. */
const UP: Points = [[AT.over, 0.92], [AT.over + 0.35, 0.74], [AT.over + 0.7, 0.56], [AT.falls - 0.1, 0.43], [AT.falls + 0.25, 0.35], [BREAKS - 0.4, 0.23], [BREAKS - 0.04, 0.06], [BREAKS + 0.35, 0.17], [SANDS, 0.2]];
/** Her own way in: over the water toward the land, and across it. */
const WAY: Points = [[AT.top, -36], [AT.over, -30.8], [AT.over + 0.4, -22.8], [AT.over + 0.8, -15.6], [AT.falls, -10.6], [AT.falls + 0.5, -3.4], [BREAKS, 8], [BREAKS + 0.42, 14.8], [SANDS - 0.4, 19.4], [SANDS - 0.05, 22.9], [SANDS + 0.3, 23.4], [SANDS + 6, 23.4]];
const ACROSS: Points = [[AT.over, 54.4], [AT.falls, 56.6], [SANDS, 56.8], [SANDS + 6, 56.8]];
/** Once she is aground it runs on past her, and stops. */
const ON: Points = [[SANDS - 0.1, 0], [SANDS + 0.5, 1.6], [SPENT, 2.2], [SPENT + 1, 2]];

/** (It is not thrown over while she is on its top.) */
const CURL = tide(COMES.from)!.curl;
const has = new Map<number, Wall>();
/** The wave at `t`, from `COMES.from` on (null: there is none, or no more of it than the sheet on the sand). */
export function breaking(t: number): Wall | null {
  if (t < COMES.from || t > SPENT + 0.4) return null;
  const kept = has.get(t);
  if (kept) return kept;
  const k = smooth(COMES.from, COMES.whole, t), was = tide(Math.min(t, AT.falls))!, x = say(ACROSS, t), age = say(AGE, t), run = t * 1.5;
  const ages = [age - 0.55 * smooth(1.75, 1.1, age), age, Math.min(3, age + lerp(0.8, 0.45, smooth(0.3, 0.9, age)))] as const, old: Section = { face: profile(CURL), back: back(CURL) };
  const at = ([0.55, 1, 0.94] as const).map((h, i) => mixSection(old, sectionAt(ages[i]!, lerp(i ? h : lerp(h, 0.27, smooth(0.9, 1.5, age)), 0.8, smooth(2.2, 3, age))), k)) as unknown as [Section, Section, Section];
  // Toward the eye it comes later: from there its front is seen, not its top.
  const late = 1.05 * smooth(0.5, 1.4, age) * (1 - smooth(SANDS, SPENT, t));
  for (const s of [at[0].face, at[0].back]) for (const p of s) p[0]! -= late;
  const day = smooth(AT.top, AT.falls + 0.6, t), white = smooth(1.4, 2.2, age);
  const w: Wall = {
    at: [was.at[0], lerp(was.at[1], -0.15, k), 0], yaw: 0, tall: lerp(was.tall, say(TALL, t), k), long: 340, fall: 1, seed: 0.9, curl: CURL, foam: 0.62, foot: lerp(lerp(was.foot ?? 0, 5, smooth(COMES.from, AT.over, t)), -9, smooth(AT.over + 0.45, AT.falls + 0.1, t)), over: (was.over ?? 0) * (1 - k),
    ragged: { k: lerp(was.ragged!.k, 0.12, smooth(COMES.from - 0.1, AT.over + 0.2, t)), bend: lerp(was.ragged!.bend, 60, k), run },
    ages: { at, age: ages, x: x - was.at[0], near: 13, far: 20, long: lerp(1, say(LONG, t), k), lobes: 2.2 * white * smooth(0.1, 3, say(TALL, t)), between: [35 - was.at[0], 65 - was.at[0], 0] },
    dawn: [1, 0.86, 0.5, 0.95 * day * k],
  };
  // It stands where she lies in it.
  const v = say(UP, t), foot = wallAt(w, [], (x - was.at[0]) / 340, v)[2], stands = say(WAY, t) - foot + say(ON, t);
  w.at = [w.at[0], w.at[1], lerp(was.at[2], stands, k)];
  w.ages = { ...w.ages!, between: [35 - was.at[0], 65 - was.at[0], smooth(-13, -5, w.at[2] + 0.4 * w.tall)] };
  if (has.size > 900) has.clear();
  has.set(t, w);
  return w;
}

/** Her in it, till the sand has her: where, and how she lies. */
export function carried(t: number): { at: V3; yaw: number; pitch: number; roll: number } {
  const w = breaking(Math.max(t, COMES.from + 1e-3)), k = smooth(COMES.from, AT.over + 0.35, t), x = say(ACROSS, t), z = say(WAY, t), from = ridden(Math.min(t, AT.falls));
  if (!w) return { at: [x, 0, z], yaw: 0, pitch: 0, roll: 0 };
  const u = (x - w.at[0]) / w.long, v = say(UP, t), p = wallAt(w, [], u, v), d = Math.min(0.08, 1.2 / Math.max(6, w.tall * 2));
  // (She lies along her own length on it: from where her stern is to where her bow is, not on a point.)
  const f = wallAt(w, [], u, clamp(v - d * 1.4, 0, 1)), b = wallAt(w, [], u, clamp(v + d * 1.4, 0, 1)), l = wallAt(w, [], u - 0.8 / 340, v), r = wallAt(w, [], u + 0.8 / 340, v), low = smooth(6, 2.5, w.tall);
  const way: V3 = [0.16 * Math.sin(t * 2.1), (f[1] - b[1]) * lerp(0.8, 0.35, low), Math.max(0.35, f[2] - b[2]) + 0.25], heel: V3 = [-(r[1] - l[1]) * 0.6 + 0.1 * Math.sin(t * 3.1), 1.6, 0], lies = turned(way, heel), lie = turned(from.fwd, from.up);
  return { at: [lerp(from.at[0], p[0], k), lerp(from.at[1], p[1] - lerp(0.12, -0.05, smooth(BREAKS, BREAKS + 0.4, t)), k), lerp(from.at[2], p[2], k)], yaw: lerp(lie.yaw, lies.yaw, k), pitch: lerp(lie.pitch, lies.pitch, k), roll: lerp(lie.roll, lies.roll, k) };
}

/** The bay and the beach: how far up the sand the sheet stands, how far out the bay is drawn off, how far up it has been wet, how much of the sheet there is; how much foam lies where it was, how wet, how torn its edge is. */
export interface Sands { up: number; back: number; wet: number; sheet: number; foam: number; damp: number; torn: number }
export const LAST = AT.falls + 6.1;
export function sands(t: number): Sands | null {
  if (t < AT.top - 0.4 || t >= LAST) return null;
  const s = SANDS, up = say([[s - 0.9, -9], [s - 0.35, -1], [s + 0.15, 2.2], [s + 0.75, 2.8], [s + 1.1, 3], [s + 1.5, 2.8], [s + 2.3, 1.9], [s + 3.1, -0.4], [s + 3.6, -1.6]], t);
  return {
    up, back: 13 * smooth(AT.top - 0.4, AT.over + 0.5, t) * (1 - smooth(s - 0.9, s - 0.2, t)), wet: say([[s - 1, 0.6], [s - 0.35, 0.8], [s + 0.15, 2.4], [s + 0.75, 2.9], [s + 1.1, 3.1], [s + 6, 3.1]], t),
    sheet: smooth(s - 0.8, s - 0.1, t) * (1 - smooth(LAST - 0.9, LAST - 0.1, t)), foam: smooth(s + 1, s + 1.5, t) * (1 - smooth(s + 1.8, LAST - 0.1, t)), damp: 1 - 0.0 * t, torn: smooth(s - 0.4, s + 0.6, t) * 0.8 + 0.2,
  };
}
