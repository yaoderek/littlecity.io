// The Colossus's bones (World 18): how long its limbs are, and where every part of it stands for a pose. Pure, and it imports
// nothing, so that the tool that shapes it (tools/colossus) reads the same numbers.
//
// World units about its middle (x east, z south, y up from the sea floor's zero): it looks toward −Z.

export type V3 = [number, number, number];

export const LEG = { thigh: 10.1, shin: 9.7, ankle: 2.0 } as const;
export const ARM = { upper: 8.0, fore: 7.4, grip: 1.75, palm: 2.6 } as const;
/** Its head as drawn against as it was shaped. */
export const HEAD = {
  size: 0.92,
  /** As shaped: an eye (the other across x = 0), and the inner end of a brow. */
  eye: { x: 1.12, y: 3.35, z: -2.05, r: 0.62 },
  brow: [0.42, 4.02, -2.72],
} as const;

/** Its joints: where its ankles stand, its pelvis at rest, and each joint in the frame of what carries it. */
export const BODY = {
  sole: 4.8,
  ankles: { west: [-10, 4.8 + LEG.ankle, 0.9], east: [10, 4.8 + LEG.ankle, 0.5] },
  /** How far its feet are turned out (radians). */
  toes: { west: 0.5, east: -0.3 },
  pelvis: [0.8, 25.9, 0.4],
  hip: [2.9, -0.9, 0],
  waist: [0, 1.0, 0],
  shoulder: [5.7, 8.7, 0.1],
  neck: [0, 11.7, -0.25],
  /** The palm that holds its lighthouse up: it never moves, whatever the rest of it does. */
  palm: [14, 46.1, 0],
} as const;

export type PartName =
  | 'pelvis' | 'chest' | 'head' | 'eyes' | 'lids' | 'brow-west' | 'brow-east' | 'hand-east'
  | 'upper-west' | 'fore-west' | 'upper-east' | 'fore-east'
  | 'thigh-west' | 'shin-west' | 'foot-west' | 'thigh-east' | 'shin-east' | 'foot-east';
export const PARTS: readonly PartName[] = [
  'pelvis', 'chest', 'head', 'eyes', 'lids', 'brow-west', 'brow-east', 'hand-east', 'upper-west', 'fore-west', 'upper-east', 'fore-east',
  'thigh-west', 'shin-west', 'foot-west', 'thigh-east', 'shin-east', 'foot-east',
];
/** A frame for every part (column by column, as the game's matrices). */
export type Frames = Record<PartName, number[]>;
export const newFrames = (): Frames => Object.fromEntries(PARTS.map((p) => [p, new Array<number>(16).fill(0)])) as Frames;

/** How it holds itself: turns in radians (pitch: forward and down, roll: its west side down, yaw: to the west). */
export interface Pose {
  /** Its pelvis moved off its rest. */
  px: number;
  py: number;
  pz: number;
  hipRoll: number;
  hipYaw: number;
  /** Its chest on its pelvis. */
  pitch: number;
  roll: number;
  yaw: number;
  /** Its head on its chest. */
  nod: number;
  turn: number;
  tilt: number;
  /** How far its eyes are open (0 shut to 1 wide), and how it looks (1 wrath, −1 sorrow). */
  lids: number;
  wrath: number;
  /** Its west fist (where its chain is held), about its middle. */
  fist: V3;
  /** Its feet off the ground. */
  liftWest: number;
  liftEast: number;
}
/** At rest: its weight on its east hip, its chest leaning back over it, its head bowed a little to the west. */
export const REST: Readonly<Pose> = {
  px: 0, py: 0, pz: 0, hipRoll: 0.11, hipYaw: 0.06, pitch: -0.02, roll: -0.19, yaw: -0.1, nod: 0.16, turn: 0.14, tilt: 0.06, lids: 0.45, wrath: -0.4,
  fist: [-12.6, 22.5, -4.2], liftWest: 0, liftEast: 0,
};

/** The frame turned by yaw, then pitch, then roll, standing at (x, y, z) of `on` (or of the world). */
function joint(on: readonly number[] | null, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, m: number[]): void {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  // yaw about y, then pitch about x (forward is −z: down in front), then roll about z.
  const xx = a * e - b * d * f, xy = c * f, xz = -b * e - a * d * f;
  const yx = -a * f - b * d * e, yy = c * e, yz = b * f - a * d * e;
  const zx = b * c, zy = d, zz = a * c;
  if (!on) {
    m[0] = xx; m[1] = xy; m[2] = xz; m[4] = yx; m[5] = yy; m[6] = yz; m[8] = zx; m[9] = zy; m[10] = zz;
    m[12] = x; m[13] = y; m[14] = z;
  } else {
    for (let i = 0; i < 3; i++) {
      const p = on[i]!, q = on[4 + i]!, r = on[8 + i]!;
      m[i] = p * xx + q * xy + r * xz;
      m[4 + i] = p * yx + q * yy + r * yz;
      m[8 + i] = p * zx + q * zy + r * zz;
      m[12 + i] = p * x + q * y + r * z + on[12 + i]!;
    }
  }
  m[3] = m[7] = m[11] = 0;
  m[15] = 1;
}

/** A length of limb from (ax, ay, az) toward (bx, by, bz), hanging down its −Y, its front as near (fx, fy, fz) as it goes. */
function length(ax: number, ay: number, az: number, bx: number, by: number, bz: number, fx: number, fy: number, fz: number, m: number[]): void {
  let yx = ax - bx, yy = ay - by, yz = az - bz;
  let l = Math.sqrt(yx * yx + yy * yy + yz * yz) || 1;
  yx /= l; yy /= l; yz /= l;
  const k = fx * yx + fy * yy + fz * yz;
  let zx = k * yx - fx, zy = k * yy - fy, zz = k * yz - fz;
  l = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1;
  zx /= l; zy /= l; zz /= l;
  m[0] = yy * zz - yz * zy; m[1] = yz * zx - yx * zz; m[2] = yx * zy - yy * zx; m[3] = 0;
  m[4] = yx; m[5] = yy; m[6] = yz; m[7] = 0;
  m[8] = zx; m[9] = zy; m[10] = zz; m[11] = 0;
  m[12] = ax; m[13] = ay; m[14] = az; m[15] = 1;
}

/** Two lengths (u, v) from the joint at `from`'s (jx, jy, jz) to (tx, ty, tz), bent toward (px, py, pz); front: that way (1) or away from it (−1). */
function reach(from: readonly number[], jx: number, jy: number, jz: number, tx: number, ty: number, tz: number, u: number, v: number, px: number, py: number, pz: number, front: 1 | -1, upper: number[], lower: number[]): void {
  const ax = from[0]! * jx + from[4]! * jy + from[8]! * jz + from[12]!;
  const ay = from[1]! * jx + from[5]! * jy + from[9]! * jz + from[13]!;
  const az = from[2]! * jx + from[6]! * jy + from[10]! * jz + from[14]!;
  let dx = tx - ax, dy = ty - ay, dz = tz - az;
  const far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, d = Math.min(far, (u + v) * 0.9995);
  dx /= far; dy /= far; dz /= far;
  const along = (u * u - v * v + d * d) / (2 * d), off = Math.sqrt(Math.max(0, u * u - along * along));
  const k = px * dx + py * dy + pz * dz;
  let qx = px - k * dx, qy = py - k * dy, qz = pz - k * dz;
  const l = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
  qx /= l; qy /= l; qz /= l;
  const ex = ax + dx * along + qx * off, ey = ay + dy * along + qy * off, ez = az + dz * along + qz * off;
  length(ax, ay, az, ex, ey, ez, qx * front, qy * front, qz * front, upper);
  length(ex, ey, ez, ax + dx * d, ay + dy * d, az + dz * d, qx * front, qy * front, qz * front, lower);
}

/** Every part's frame for a pose, about its middle. Its feet and its lighthouse stay where they are; its joints find the way between. */
export function stand(p: Readonly<Pose>, out: Frames): Frames {
  const B = BODY;
  joint(null, B.pelvis[0] + p.px, B.pelvis[1] + p.py, B.pelvis[2] + p.pz, p.hipYaw, 0, p.hipRoll, out.pelvis);
  joint(out.pelvis, B.waist[0], B.waist[1], B.waist[2], p.yaw, p.pitch, p.roll, out.chest);
  joint(out.chest, B.neck[0], B.neck[1], B.neck[2], p.turn, p.nod, p.tilt, out.head);
  const S = HEAD.size, E = HEAD.eye, R = HEAD.brow;
  joint(out.head, 0, E.y * S, E.z * S, 0, 0, 0, out.eyes);
  // (A lid is half a shell: shut, its rim lies low before the eye; open, it is turned back under the brow.)
  joint(out.head, 0, E.y * S, E.z * S, 0, 0.42 - 0.95 * p.lids, 0, out.lids);
  for (const w of [-1, 1] as const) joint(out.head, R[0] * w * S, (R[1] - (p.wrath > 0 ? 0.3 : 0.2) * p.wrath) * S, (R[2] - 0.1 * Math.max(0, p.wrath)) * S, 0, 0, w * (0.02 + 0.3 * p.wrath), w < 0 ? out['brow-west'] : out['brow-east']);
  // Its legs: the knees forward and out.
  for (const w of [-1, 1] as const) {
    const west = w < 0, a = west ? B.ankles.west : B.ankles.east, lift = west ? p.liftWest : p.liftEast, toe = west ? B.toes.west : B.toes.east;
    const foot = west ? out['foot-west'] : out['foot-east'];
    joint(null, a[0], a[1] + lift, a[2] - lift * 0.25, toe, -0.05 * lift, 0, foot);
    reach(out.pelvis, B.hip[0] * w, B.hip[1], B.hip[2], a[0], a[1] + lift, a[2] - lift * 0.25, LEG.thigh, LEG.shin, w * 0.45, 0.25, -1, 1, west ? out['thigh-west'] : out['thigh-east'], west ? out['shin-west'] : out['shin-east']);
  }
  // Its east arm holds the light up, the elbow out and down; its hand level under it.
  joint(null, B.palm[0], B.palm[1], B.palm[2], 0.25, 0, 0, out['hand-east']);
  reach(out.chest, B.shoulder[0], B.shoulder[1], B.shoulder[2], B.palm[0], B.palm[1] - ARM.palm, B.palm[2] + 0.1, ARM.upper, ARM.fore, 0.75, -0.75, 0.35, -1, out['upper-east'], out['fore-east']);
  // Its west arm swings the ball: the elbow out and back.
  reach(out.chest, -B.shoulder[0], B.shoulder[1], B.shoulder[2], p.fist[0], p.fist[1], p.fist[2], ARM.upper, ARM.fore + ARM.grip, -0.85, -0.3, 0.6, -1, out['upper-west'], out['fore-west']);
  return out;
}
