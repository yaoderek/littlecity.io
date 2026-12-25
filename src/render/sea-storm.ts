// (Home 14) The opening's storm as the Empire's sea is drawn: what its surface shader is told of the swell, the great
// wave and the white water (shaders/storm.ts, inside SEA_DEPTH: compiled only into the Empire's materials). The
// opening (src/life/lights/opening/storm.system.ts) tells it once a frame; nothing told, nothing drawn. Free build
// never tells it.
//
// `stormLift` here is the shader's own `stormLift`, sum for sum, so what floats on that sea (her boat) is where the
// drawn water is. Keep the two alike.

import { STORM_BANK, STORM_GREAT, STORM_MEAN, STORM_SWELLS } from './shaders/storm';

export interface SeaStorm {
  /** The way the swells run (a unit vector on the ground). */
  dirX: number;
  dirZ: number;
  /** The storm's clock, seconds: the same clock, the same sea. */
  t: number;
  /** The swell, 0 a flat sea to 1 the storm's. */
  swell: number;
  /** Where the swells are counted from (columns). */
  ox: number;
  oz: number;
  /** The great wave: its crest (columns along from there), its height (columns), and how far it has broken (0 to 1). */
  greatAt: number;
  great: number;
  broken: number;
  /** The landing: the water's edge on her course, and the radius the swell runs in whole to. */
  landX: number;
  landZ: number;
  landR: number;
  /** The white water on the strand: its front (columns past the landing), how much (0 to 1); how far the sand is wet, how wet. */
  wash: number;
  washK: number;
  wet: number;
  wetK: number;
  /** Her hull's middle, her heading (radians, 0 along +z), and the white water round her (0 none to 1). */
  hullX: number;
  hullZ: number;
  hullYaw: number;
  hullK: number;
  /** (Home 16) 1: a slow device's storm, its white water drawn the cheap way (no cells); 0 or absent: the whole. */
  cheap?: number;
}

let told: SeaStorm | null = null;
let filming = false;

/** (Home 16) The opening's film is playing (from its first frame to the hand-over): the far world's work waits. */
export function setFilming(on: boolean): void {
  filming = on;
}
export function isFilming(): boolean {
  return filming;
}

let covered = false;
/** (Slice 07) A drawn film covers the whole page: the game's own picture is not drawn under it (src/app/main.ts). */
export function setCovered(on: boolean): void {
  covered = on;
}
export function isCovered(): boolean {
  return covered;
}

export function setSeaStorm(s: SeaStorm | null): void {
  told = s;
}

/** What the opening last told (null: no storm). */
export function seaStorm(): SeaStorm | null {
  return told;
}

/** The six rows the shader takes (uStorm), all zero for no storm. */
export function stormRows(s: SeaStorm | null, out: { set(x: number, y: number, z: number, w: number): unknown }[]): void {
  if (!s) {
    for (const v of out) v.set(0, 0, 0, 0);
    return;
  }
  out[0]!.set(s.dirX, s.dirZ, s.t, s.swell);
  out[1]!.set(s.ox, s.oz, s.greatAt, s.great);
  out[2]!.set(s.landX, s.landZ, s.landR, s.broken);
  out[3]!.set(s.wash, s.washK, s.wet, s.wetK);
  out[4]!.set(s.hullX, s.hullZ, s.hullYaw, s.hullK);
  out[5]?.set(s.cheap ?? 0, 0, 0, 0);
}

const smoothstep = (a: number, b: number, x: number): number => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const wave = (th: number): number => {
  const s = Math.max(0, 0.5 + 0.5 * Math.cos(th + 0.45 * (1 - Math.cos(th))));
  return s * Math.sqrt(s);
};

/** How far the storm's water stands above the sea's level at (x, z), `edge` columns from the shore (shaders/storm.ts `stormLift`). */
export function stormLift(s: SeaStorm, x: number, z: number, edge: number): number {
  const qx = x - s.ox, qz = z - s.oz;
  const u = qx * s.dirX + qz * s.dirZ, v = qx * -s.dirZ + qz * s.dirX;
  const dl = Math.hypot(x - s.landX, z - s.landZ);
  const zone = 1 - smoothstep(30, 46, dl);
  const landing = 1 - smoothstep(s.landR * 0.45, s.landR, dl);
  const env = mix(mix(0.22, 1, smoothstep(0.15, 2.6, edge)), 1, landing) * zone;
  const t = s.t;
  const [S1, S2, S3] = STORM_SWELLS;
  const w1 = wave(S1.k * (u - S1.speed * t) + 0.6 * Math.sin(v * 0.21 + 1) + 0.22 * Math.sin(v * 0.83 + 2));
  const w2 = wave(S2.k * (u * S2.cos + v * S2.sin - S2.speed * t) + S2.at);
  const w3 = wave(S3.k * (u * S3.cos + v * S3.sin - S3.speed * t) + S3.at);
  const group = 0.76 + 0.24 * Math.sin(v * 0.17 + u * 0.06 - t * 0.3);
  let h = s.swell * env * (S1.tall * group * (w1 - STORM_MEAN) + S2.tall * (w2 - STORM_MEAN) + S3.tall * (w3 - STORM_MEAN));
  const d = u - s.greatAt - 0.5 * Math.sin(v * 0.27 + 2);
  const front = mix(STORM_GREAT.face, STORM_GREAT.faceBroken, s.broken), back = STORM_GREAT.back;
  const g = d > 0 ? (d < front ? 0.5 + 0.5 * Math.cos((d / front) * Math.PI) : 0) : d > -back ? 0.5 + 0.5 * Math.cos((d / back) * Math.PI) : 0;
  h += s.great * g * mix(mix(0.45, 1, smoothstep(0.15, 2.2, edge)), 1, landing) * zone;
  if (edge < 0.3) h = Math.min(h, mix(STORM_BANK, Math.max(h, STORM_BANK), smoothstep(0.05, 0.3, edge)));
  return h;
}

