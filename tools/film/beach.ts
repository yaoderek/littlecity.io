// The game's own beach, from what shore.mjs wrote down: the film's landing can be played and graphed without the game.
import type { EyePose } from '../../src/render/api';
import type { Her, Shore } from '../../src/life/lights/opening/trailer/landing';
import data from './shore.json';

const at = (rows: readonly number[][], b: number): number[] => {
  const f = Math.min(rows.length - 1.001, Math.max(0, (b - data.from) / data.step)), i = Math.floor(f), p = rows[i]!, q = rows[i + 1]!;
  return p.map((v, k) => v + (q[k]! - v) * (f - i));
};
export const BEACH: Shore = {
  eye: (b): EyePose => { const e = at(data.eye, b); return { eye: [e[0]!, e[1]!, e[2]!], yaw: e[3]!, pitch: e[4]!, fov: e[5]!, roll: e[6]! }; },
  her: (b): Her => { const h = at(data.her, b); return { x: h[0]!, y: h[1]!, z: h[2]!, yaw: h[3]!, pitch: h[4]!, roll: h[5]! }; },
  edge: data.edge, dir: data.dir, sea: data.sea, strand: data.strand,
  ground: (x, z) => { const up = (x - data.edge.x) * data.dir.x + (z - data.edge.z) * data.dir.z; return up < 0 ? 0 : up < 4 ? 1 : 2; },
};
