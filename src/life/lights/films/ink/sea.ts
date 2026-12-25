// The film's sea, said in numbers (Slice 07): the very sums of ./glsl.ts SEA_SUM, so what floats on it is where it is drawn. Pure.

export interface Seas {
  /** Up to three: the way each runs (x, z), its length, its height. */
  wave: readonly (readonly [number, number, number, number])[];
  /** How fast they run, how steep they peak. */
  pace: number;
  peak: number;
  /** One great sea more: x, z, half its breadth, its height; the way it faces, how long its crest is. */
  hill?: readonly [number, number, number, number];
  hillWay?: readonly [number, number, number];
}

export function seaAt(s: Seas, t: number, x: number, z: number): number {
  let h = 0;
  s.wave.forEach(([dx, dz, long, tall], i) => {
    if (tall <= 0) return;
    const k = 6.2831853 / long, sp = Math.sqrt(9 * long) * 0.4, a = x * dx + z * dz, v = x * -dz + z * dx;
    const th = k * (a - sp * t * s.pace) + 1.3 * Math.sin(v * k * 0.33 + i * 2) + 0.5 * Math.sin(v * k * 0.81 + 1);
    const q = 0.5 + 0.5 * Math.cos(th + 0.55 * Math.sin(th)), c = q + (q * q * q - q) * s.peak, set = 0.72 + 0.28 * Math.sin(v * k * 0.22 + a * k * 0.09 + i * 4);
    h += tall * (c * set - 0.32);
  });
  if (s.hill && s.hill[3] > 0) {
    const [hx, hz, wide, tall] = s.hill, [dx, dz, long] = s.hillWay ?? [0, 1, 100], qx = x - hx, qz = z - hz, v = qx * -dz + qz * dx, a = qx * dx + qz * dz + 0.0025 * v * v;
    const g = Math.exp((-a * a) / (wide * wide * (a > 0 ? 0.22 : 1.4))) * Math.exp((-v * v) / (long * long));
    h = h + (h * 0.35 - h) * g + tall * g;
  }
  return h;
}
/** What the sea's shader is told of it. */
export function seaTold(s: Seas): Record<string, number[] | number[][]> {
  return { uWave: [0, 1, 2].map((i) => [...(s.wave[i] ?? [0, 1, 1, 0])]), uWaveM: [s.pace, s.peak, 0, 0], uHill: [...(s.hill ?? [0, 0, 1, 0])], uHillD: [...(s.hillWay ?? [0, 1, 1]), 0] };
}
/** How a hull lies on it: its height, and how far it is tipped along and across its heading (radians). */
export function lies(s: Seas, t: number, x: number, z: number, yaw: number, half = 1.7, beam = 0.7): { y: number; pitch: number; roll: number } {
  const fx = Math.sin(yaw), fz = Math.cos(yaw), b = seaAt(s, t, x + fx * half, z + fz * half), a = seaAt(s, t, x - fx * half, z - fz * half);
  const r = seaAt(s, t, x + fz * beam, z - fx * beam), l = seaAt(s, t, x - fz * beam, z + fx * beam);
  return { y: (a + b) / 2, pitch: -Math.atan2(b - a, half * 2), roll: Math.atan2(r - l, beam * 2) };
}
