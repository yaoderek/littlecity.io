// (Fighting 52) The last ring's shield: a dome nothing thrown at it from outside gets through. What flies by itself (the missile,
// the firework rockets, a mortar's shell) bursts on it; what is under it is untouched. A cannonball is too small and too fast for it,
// and a ship sails in under its rim: from within, it stops nothing she throws at what is within. Pure.
//
// Up and down: the last battle's rules (../last-battle). Drawn: ../last-battle/last-shield.show.ts, which ripples it where `struck` says.

export interface Dome {
  /** Its middle; how wide it is on the water (columns), and how high (world units). */
  x: number;
  z: number;
  r: number;
  high: number;
}
export interface DomeStruck {
  n: number;
  x: number;
  y: number;
  z: number;
  /** How hard: a missile 1, a shell a half, a rocket less. */
  power: number;
}
/** Under it: this share of its size (the rest is its skin, on which things burst). */
const UNDER = 0.96, SKIN = 0.018;
let dome: Dome | null = null, struck: DomeStruck[] = [], n = 0;

export function raiseDome(d: Dome | null): void {
  dome = d;
}
export const domeNow = (): Dome | null => dome;
/** The last few that burst on it. */
export const domeStruck = (): readonly DomeStruck[] => struck;
export function strikeDome(p: { x: number; y: number; z: number }, power: number): void {
  struck = [...struck.slice(-7), { n: ++n, x: p.x, y: p.y, z: p.z, power }];
}
/** How far out a point lies: 1 on the skin. */
const lies = (d: Dome, x: number, y: number, z: number): number => Math.hypot((x - d.x) / d.r, (z - d.z) / d.r, Math.max(0, y) / d.high);
export const underDome = (x: number, y: number, z: number): boolean => dome !== null && lies(dome, x, y, z) < UNDER;
/** On its skin, as near as anything flies in a step; `wide`: so many times that. */
export const onDome = (x: number, y: number, z: number, wide = 1): boolean => dome !== null && Math.abs(lies(dome, x, y, z) - 1) < SKIN * wide;
/** It stands between the two. */
export const domeParts = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean => dome !== null && underDome(a.x, a.y, a.z) !== underDome(b.x, b.y, b.z);
/** Where a way from outside meets it first (`at` gives the point `u` of the way along), or null. */
export function meetsDome(at: (u: number) => readonly [number, number, number]): { u: number; x: number; y: number; z: number } | null {
  if (!dome) return null;
  const from = at(0);
  if (lies(dome, ...from) <= 1) return null;
  for (let i = 1; i <= 80; i++) {
    const p = at(i / 80);
    if (lies(dome, ...p) <= 1) return { u: i / 80, x: p[0], y: p[1], z: p[2] };
  }
  return null;
}
