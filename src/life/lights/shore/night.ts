// The first night at the landing (discovery-a proposal 5, "Keep the fire in"): where things lie and come
// from. Owner: Shore. Pure, but for the far beacon's registry.
//
//   the spars      five lengths of the wreck's mast and yard on the sand round the hull, each a tap
//                  target through the night (a settler carries it to the fire and throws it on)
//   the edge       each spar thrown on brings the next of five things to the edge of the light, in order:
//                    a barrel      washed up on the tide line, rolled up to the fire (+10 gold)
//                    a survivor    a fourth one, walking in out of the mist to the fire
//                    a sea chest   on the tide line on the other side, carried up (+2 blocks)
//                    a far light   answering out in the mist toward the dead beacon of chapter 3 for five
//                                  seconds, then gone (everybody at the fire turns to look)
//                    the cat       the ship's cat, walking in along the shore to sit by the fire

import type { LifeStage } from '@/life/api';

export interface P2 {
  x: number;
  z: number;
}

/** How long the far light answers, seconds (and how long it takes to come and go within that). */
export const FAR_LIGHT = 5, FAR_FADE = 0.9;
/** How far past the light's edge the far light shows, columns (out in the mist, still in the picture). */
export const FAR_PAST = 6;

/**
 * Where the five spars lie: round the wreck on its landward side and its ends, a little apart, each turned
 * along the sand (`yaw`). `land(x, z)` says a point is dry land; spars only lie there (fewer if there is no room).
 */
export function sparSpots(wreck: { x: number; z: number; yaw: number }, fire: P2, land: (x: number, z: number) => boolean, n = 5): { x: number; z: number; yaw: number }[] {
  // Along the hull (its bow) and across it, toward the fire (landward).
  const ax = Math.sin(wreck.yaw), az = Math.cos(wreck.yaw);
  let cx = -az, cz = ax;
  if ((fire.x - wreck.x) * cx + (fire.z - wreck.z) * cz < 0) {
    cx = -cx;
    cz = -cz;
  }
  // Candidates: beside the hull, off its bow and stern, and a little further up the sand.
  const offs: [number, number, number][] = [
    [1.1, 1.05, 0.3],
    [-1.2, 1.25, -0.4],
    [2.3, 0.4, 1.2],
    [-2.3, 0.5, -1.1],
    [0.1, 1.9, 1.4],
    [1.9, 1.7, 0.7],
    [-1.6, 2.1, -0.2],
    [0.9, 2.6, 2.1],
  ];
  const out: { x: number; z: number; yaw: number }[] = [];
  for (const [along, across, turn] of offs) {
    if (out.length >= n) break;
    // A third of the way from where they fell toward the fire: dragged up the sand, within a short run of it.
    const x0 = wreck.x + ax * along + cx * across, z0 = wreck.z + az * along + cz * across;
    const x = x0 + (fire.x - x0) * 0.3, z = z0 + (fire.z - z0) * 0.3;
    if (!land(x, z) || Math.hypot(x - fire.x, z - fire.z) < 1.4) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 0.8)) continue;
    out.push({ x, z, yaw: wreck.yaw + turn });
  }
  return out;
}

/**
 * A point on the tide line near the edge of the light: dry land with water just past it outward from the
 * fire, `reach - 1.5` to `reach - 5` columns out, at the bearing nearest `bearing` (radians, a person's
 * heading: 0 along +z). Its `sea` is a column and a half out on the water (where a thing washes in from).
 */
export function tidePoint(fire: P2, reach: number, bearing: number, land: (x: number, z: number) => boolean): { at: P2; sea: P2 } | null {
  let best: { at: P2; sea: P2; d: number } | null = null;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const sx = Math.sin(a), sz = Math.cos(a);
    for (let r = reach - 1.5; r >= Math.max(2, reach - 5); r -= 0.5) {
      const x = fire.x + sx * r, z = fire.z + sz * r;
      if (!land(x, z) || land(x + sx * 0.9, z + sz * 0.9)) continue;
      let turn = Math.abs(a - bearing) % (Math.PI * 2);
      if (turn > Math.PI) turn = Math.PI * 2 - turn;
      const d = turn + (reach - r) * 0.04;
      if (!best || d < best.d) best = { at: { x, z }, sea: { x: x + sx * 1.5, z: z + sz * 1.5 }, d };
      break;
    }
  }
  return best ? { at: best.at, sea: best.sea } : null;
}

/**
 * Where somebody comes in from out of the mist: on land, `reach + 2.5` columns out at the bearing nearest
 * `bearing`, with land all the way in to the fire (so they are seen walking in). Null if there is none.
 */
export function mistPoint(fire: P2, reach: number, bearing: number, land: (x: number, z: number) => boolean): P2 | null {
  for (let k = 0; k <= 36; k++) {
    const a = bearing + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 18);
    const sx = Math.sin(a), sz = Math.cos(a);
    const far = reach + 2.5;
    let ok = true;
    for (let r = 1.5; r <= far && ok; r += 0.5) ok = land(fire.x + sx * r, fire.z + sz * r);
    if (ok) return { x: fire.x + sx * far, z: fire.z + sz * far };
  }
  return null;
}

/** The bearing (a person's heading, 0 along +z) from a to b. */
export const bearingOf = (a: P2, b: P2): number => Math.atan2(b.x - a.x, b.z - a.z);

/** Where the far light answers: toward the beacon, past the edge of the light, never past the beacon itself. */
export function farLightAt(fire: P2, beacon: P2, reach: number): P2 {
  const d = Math.hypot(beacon.x - fire.x, beacon.z - fire.z) || 1;
  const r = Math.min(d, reach + FAR_PAST);
  return { x: fire.x + ((beacon.x - fire.x) / d) * r, z: fire.z + ((beacon.z - fire.z) / d) * r };
}

/** The far light's strength `t` seconds after it was lit: up, held, and gone at FAR_LIGHT (eased, no flicker). */
export function farLightStrength(t: number): number {
  if (t <= 0 || t >= FAR_LIGHT) return 0;
  const up = Math.min(1, t / FAR_FADE), down = Math.min(1, (FAR_LIGHT - t) / FAR_FADE);
  const k = Math.min(up, down);
  return k * k * (3 - 2 * k);
}

// ── the dead beacon (the shell's: WorldPlan.finds) ──────────────────────

const beacons = new WeakMap<LifeStage, P2>();

/** The shell says where chapter 3's dead beacon is (WorldPlan.finds), so the far light answers from its way. */
export function setFarBeacon(stage: LifeStage, at: P2 | null): void {
  if (at) beacons.set(stage, { x: at.x, z: at.z });
  else beacons.delete(stage);
}

export function farBeaconOf(stage: LifeStage): P2 | null {
  return beacons.get(stage) ?? null;
}

/** The beacon of a world's finds nearest the fire, or null. */
export function nearestBeacon(finds: readonly { kind: string; x: number; z: number }[], fire: P2): P2 | null {
  let best: P2 | null = null, bd = Infinity;
  for (const f of finds) {
    if (f.kind !== 'beacon') continue;
    const d = Math.hypot(f.x - fire.x, f.z - fire.z);
    if (d < bd) {
      bd = d;
      best = { x: f.x, z: f.z };
    }
  }
  return best;
}

// ── the spars, as the interface's hand finds them ───────────────────────

export interface SparsSource {
  /** The spars lying on the sand that may be tapped now (the first night), with their place. */
  list(): readonly { i: number; key?: string | null; x: number; y: number; z: number }[];
  /** As a tap on spar i: the nearest settler free fetches it. */
  tap(i: number): boolean;
  /** Where the fire is (the hand goes over the spar nearest it). */
  fire(): P2 | null;
}
const sparSources = new WeakMap<LifeStage, SparsSource>();
export function setSparsSource(stage: LifeStage, src: SparsSource | null): void {
  if (src) sparSources.set(stage, src);
  else sparSources.delete(stage);
}
export function sparsOf(stage: LifeStage): SparsSource | null {
  return sparSources.get(stage) ?? null;
}
