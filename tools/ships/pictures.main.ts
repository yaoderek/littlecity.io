// The ships' pictures for the shipyard's shop (Home 37), drawn from the very meshes that sail the sea: no browser and no
// graphics card. A three-quarter view on paper, inked where the game inks. Run: node tools/ships/pictures.mjs
import { multiply, scaling, translation, type Mat4Like } from '@/core/mat4';
import { drawingOf } from '@/empire/voyage/sailing';
import { SHIP_LIST } from '@/empire/lights/sea/tuning';
import { boatOf } from '@/empire/lights/sea/boats';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage, SpawnSpec } from '@/life/api';
import { billowSails } from '@/life/lights/ships/billow';
import { rocketMesh } from '@/life/lights/sea/firework/art';
import { TUBED } from '@/life/lights/sea/firework/tune';
import { lidMesh, tubeMesh } from '@/life/lights/sea/missile/art';
import { missileMesh } from '@/life/lights/sea/missile/body';
import { lidOf, STANDS } from '@/life/lights/sea/missile/deck.show';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { drawFan, FAN, tubeAt } from '@/parts/actors/ships/boats/firecracker/firecracker';
import { MISSILE_HATCH } from '@/parts/actors/ships/boats/submersible/submersible';
import { EMPIRE_STYLE } from '@/parts/actors/ships/empire/style';
import { PLANE_KINDS, planeBombMesh, planeMesh, PLANES, propMesh, type PlaneKind } from '@/parts/lights/planes/planes';
import { allParts } from '@/gen/discover';
import type { Actor, ShapePlan } from '@/resolve/plan';

const SS = 3;
/** Degrees round from her beam toward her bow, and above the water. */
const TURN = 32, RISE = 20;
const INK = [58, 47, 42] as const;

export interface Piece { mesh: MeshData; m: Mat4Like; on: boolean }

function stageOf(pieces: Piece[], parts: { actor(a: Actor, env: { plan: ShapePlan }): { mesh: MeshData } }): LifeStage {
  const add = (mesh: MeshData, at: Mat4Like): InstanceHandle => {
    const p: Piece = { mesh, m: Array.from(at as ArrayLike<number>), on: true };
    pieces.push(p);
    return { setMatrix: (m: Mat4Like) => void (p.m = Array.from(m as ArrayLike<number>)), setVisible: (v: boolean) => void (p.on = v), setParams: () => {}, release: () => void (p.on = false) } as unknown as InstanceHandle;
  };
  return {
    spawnMesh: add,
    spawn: (s: SpawnSpec, at: Mat4Like) => add(parts.actor({ id: 'picture', type: (s as { actor: string }).actor, variant: s.variant, params: s.params, at: null, rule: 'picture', hash: 1 } as unknown as Actor, { plan: { world: { seed: 5 } } as unknown as ShapePlan }).mesh, at),
  } as unknown as LifeStage;
}

/** Her picture in colour and as lines alone (white on nothing), RGBA, W × H. */
export const draw = (kind: string): ReturnType<typeof paint> => paint(piecesOf(kind), { fit: kind === 'skiff' ? 0.76 : 1 });

/** Her meshes as she stands for her picture: a ship, or a plane. */
export function piecesOf(kind: string): Piece[] {
  const pieces: Piece[] = [];
  const plane = PLANE_KINDS.find((k) => `plane-${k}` === kind);
  if (plane) planePieces(pieces, plane);
  else shipPieces(pieces, kind);
  return pieces;
}

function shipPieces(pieces: Piece[], kind: string): void {
  const d = drawingOf(kind as never) as { hull: never; scale: number };
  const body = new ShipBody(stageOf(pieces, allParts() as never), d.hull, 2, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 1, { style: EMPIRE_STYLE.hers });
  const hull = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  if (kind === 'freighter') body.stow(11, 0.95);
  for (let i = 0; i < 40; i++) body.trim(0.1, { lee: -0.35, along: 0.9, strength: 0.6 }, 1);
  // Her yards braced round, so that the square sails show their faces.
  body.brace = 0.8;
  body.pose(hull, 0.25);
  billowSails(body, hull, 1, 0.9, 0.6, 1, 0.1, 3, 1);
  // (Look 11) The submersible's missile stands in her open hatch, turned over left to right as the whole picture is: its number reads.
  if (kind === 'submersible') {
    const at = translation(0, MISSILE_HATCH.y + 0.06, MISSILE_HATCH.z), { size, up } = STANDS;
    for (const [mesh, m] of [[tubeMesh(), at], [lidMesh(), lidOf(at, 1)], [missileMesh(), multiply(multiply(at, fly(0, up - 0.79 * size, 0, 0, Math.PI / 2, 2.75, size, [])), scaling(-1, 1, 1))]] as const) pieces.push({ mesh, m, on: true });
  }
  // (Fighting 44) Her fan stands on its own turntable, which the game draws: here with every tube loaded.
  const n = boatOf(kind)?.tubes?.rack;
  if (n) {
    const b = new MeshBuilder({ ink: 'firecracker-fan' }), at = translation(0, FAN.y, FAN.z);
    drawFan(b, n);
    pieces.push({ mesh: b.build(), m: at, on: true });
    for (let i = 0; i < n; i++) {
      const t = tubeAt(i, n);
      pieces.push({ mesh: rocketMesh(), m: multiply(at, fly(t.mouth[0] - t.dir[0] * 0.15, t.mouth[1] - t.dir[1] * 0.15, t.mouth[2] - t.dir[2] * 0.15, t.yaw, t.up, 0, TUBED, [])), on: true });
    }
  }
}
/** (Fighting 48) A plane as she flies: her propellers still, her bombs hung. */
function planePieces(pieces: Piece[], kind: PlaneKind): void {
  const at = fly(0, 3, 0, 0, 0.08, -0.12, 1, []);
  pieces.push({ mesh: planeMesh(kind), m: at, on: true });
  for (const p of PLANES[kind].props) pieces.push({ mesh: propMesh(kind), m: multiply(at, fly(p.at[0], p.at[1], p.at[2], 0, 0, 0.5, 1, [])), on: true });
  for (const b of PLANES[kind].bombs) pieces.push({ mesh: planeBombMesh(), m: multiply(at, fly(b[0], b[1], b[2], 0, 0, 0, PLANES[kind].bombSize, [])), on: true });
}

/** Pieces painted as the ships are. `flip`: seen the right way round (the ships' pictures are mirrored); `ink`: the outline's half width. (Home 42: tools/ui-icons.) */
export function paint(pieces: readonly Piece[], o: { fit?: number; w?: number; h?: number; turn?: number; rise?: number; flip?: boolean; ink?: number } = {}): { w: number; h: number; colour: Uint8Array; lines: Uint8Array } {
  const W = o.w ?? 640, H = o.h ?? 480, thick = o.ink ?? 3, side = o.flip ? -1 : 1;
  const a = ((o.turn ?? TURN) * Math.PI) / 180, e = ((o.rise ?? RISE) * Math.PI) / 180;
  // Her bow (+z) to the right of the picture and a little toward the eye.
  const right = [-Math.sin(a) * side, 0, Math.cos(a) * side], out = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
  const up = [-Math.cos(a) * Math.sin(e), Math.cos(e), -Math.sin(a) * Math.sin(e)];
  const sun = [out[0]! * 0.45 - right[0]! * 0.5, 0.75, out[2]! * 0.45 - right[2]! * 0.5];
  const sl = Math.hypot(...(sun as [number, number, number]));
  const w = W * SS, h = H * SS;
  interface Tri { p: number[]; c: number[]; id: number }
  const tris: Tri[] = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  pieces.forEach((q, n) => {
    if (!q.on) return;
    const { position: P, normal: N, color: C, inkId } = q.mesh, m = q.m as number[];
    for (let v = 0; v + 2 < P.length / 3; v += 3) {
      const p: number[] = [], c: number[] = [];
      let wet = 0;
      for (let k = 0; k < 3; k++) {
        const i = (v + k) * 3, X = P[i]!, Y = P[i + 1]!, Z = P[i + 2]!;
        const wx = m[0]! * X + m[4]! * Y + m[8]! * Z + m[12]!, wy = m[1]! * X + m[5]! * Y + m[9]! * Z + m[13]!, wz = m[2]! * X + m[6]! * Y + m[10]! * Z + m[14]!;
        if (wy < 0) wet++;
        const nx = m[0]! * N[i]! + m[4]! * N[i + 1]! + m[8]! * N[i + 2]!, ny = m[1]! * N[i]! + m[5]! * N[i + 1]! + m[9]! * N[i + 2]!, nz = m[2]! * N[i]! + m[6]! * N[i + 1]! + m[10]! * N[i + 2]!;
        const nl = Math.hypot(nx, ny, nz) || 1, lit = (nx * sun[0]! + ny * sun[1]! + nz * sun[2]!) / nl / sl;
        const s = lit > 0.12 ? 1.04 : lit > -0.25 ? 0.88 : 0.74;
        const sx = wx * right[0]! + wy * right[1]! + wz * right[2]!, sy = wx * up[0]! + wy * up[1]! + wz * up[2]!;
        p.push(sx, sy, wx * out[0]! + wy * out[1]! + wz * out[2]!, wy);
        c.push(Math.min(255, C[i]! * s), Math.min(255, C[i + 1]! * s), Math.min(255, C[i + 2]! * s));
      }
      if (wet === 3) continue;
      for (let k = 0; k < 3; k++) if (p[k * 4 + 3]! >= 0) {
        x0 = Math.min(x0, p[k * 4]!); x1 = Math.max(x1, p[k * 4]!); y0 = Math.min(y0, p[k * 4 + 1]!); y1 = Math.max(y1, p[k * 4 + 1]!);
      }
      tris.push({ p, c, id: n * 65536 + inkId[v]! + 1 });
    }
  });
  const k = (o.fit ?? 1) * Math.min((w * 0.94) / (x1 - x0), (h * 0.94) / (y1 - y0)), ox = w / 2 - (k * (x0 + x1)) / 2, oy = h / 2 + (k * (y0 + y1)) / 2;
  const depth = new Float32Array(w * h).fill(-1e9), id = new Int32Array(w * h), rgb = new Float32Array(w * h * 3);
  for (const t of tris) {
    const q = t.p, X = [0, 4, 8].map((i) => ox + k * q[i]!), Y = [1, 5, 9].map((i) => oy - k * q[i]!);
    const area = (X[1]! - X[0]!) * (Y[2]! - Y[0]!) - (X[2]! - X[0]!) * (Y[1]! - Y[0]!);
    if (Math.abs(area) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(h - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(w - 1, Math.ceil(Math.max(...X))); x++) {
      const b = ((x + 0.5 - X[0]!) * (Y[2]! - Y[0]!) - (X[2]! - X[0]!) * (y + 0.5 - Y[0]!)) / area, g = ((X[1]! - X[0]!) * (y + 0.5 - Y[0]!) - (x + 0.5 - X[0]!) * (Y[1]! - Y[0]!)) / area, f = 1 - b - g;
      if (b < -1e-4 || g < -1e-4 || f < -1e-4) continue;
      if (f * q[3]! + b * q[7]! + g * q[11]! < 0) continue; // under water
      const z = f * q[2]! + b * q[6]! + g * q[10]!, at = y * w + x;
      if (z <= depth[at]!) continue;
      depth[at] = z; id[at] = t.id;
      for (let j = 0; j < 3; j++) rgb[at * 3 + j] = f * t.c[j]! + b * t.c[3 + j]! + g * t.c[6 + j]!;
    }
  }
  // Ink: her outline thick, the seams between her pieces thin.
  const ink = new Uint8Array(w * h);
  const stamp = (x: number, y: number, r: number): void => {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.5 && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) ink[(y + j) * w + x + i] = 1;
  };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const at = y * w + x, A = id[at]!;
    for (const step of [1, w]) {
      const B = id[at + step]!;
      if (A === B) continue;
      stamp(x, y, !A || !B ? thick : Math.abs(depth[at]! - depth[at + step]!) * k > 26 ? Math.ceil(thick * 0.6) : Math.ceil(thick / 3));
    }
  }
  const colour = new Uint8Array(W * H * 4), lines = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0, l = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const at = (y * SS + j) * w + x * SS + i;
      if (ink[at]) { r += INK[0]; g += INK[1]; b += INK[2]; n++; l++; } else if (id[at]) { r += rgb[at * 3]!; g += rgb[at * 3 + 1]!; b += rgb[at * 3 + 2]!; n++; }
    }
    const px = (y * W + x) * 4;
    if (n) colour.set([r / n, g / n, b / n, (255 * n) / SS / SS], px);
    if (l) lines.set([234, 243, 255, (255 * l) / SS / SS], px);
  }
  return { w: W, h: H, colour, lines };
}
export const KINDS: readonly string[] = [...SHIP_LIST, 'freighter', ...PLANE_KINDS.map((k) => `plane-${k}`)];
