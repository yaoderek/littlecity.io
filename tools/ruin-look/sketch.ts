// A ruin's shape drawn without a browser or the graphics card, in about a second: flat light, soft shade, an ink line where
// the ink changes. For the form only; the game's own renderer (./main.ts) has the last word.
//   node tools/ruin-sketch.mjs <kind> [yaw] [pitch]
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import type { MeshData } from '@/gen/mesh';
import { RUIN_ART, type RuinKind } from '@/parts/lights/ruins';

const W = 1440, H = 860;
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const chunk = (type: string, data: Buffer): Buffer => {
  const b = Buffer.concat([Buffer.from(type), data]);
  let c = 0xffffffff;
  for (const x of b) c = crcT[(c ^ x) & 255]! ^ (c >>> 8);
  const len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE((c ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, b, crc]);
};

export function sketch(file: string, items: { mesh: MeshData; x: number; dx?: number; y?: number; z?: number }[], yaw: number, pitch: number, px: number, mid: number): void {
  const col = new Uint8Array(W * H * 3), z = new Float32Array(W * H).fill(-1e9), ink = new Int32Array(W * H).fill(-1);
  for (let i = 0; i < W * H; i++) { col[i * 3] = 196; col[i * 3 + 1] = 224; col[i * 3 + 2] = 164; }
  const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // The eye looks from (sin yaw, up, cos yaw).
  const view = (x: number, y: number, zz: number): [number, number, number] => {
    const r = x * ca - zz * sa, f = x * sa + zz * ca;
    return [r, y * cp - f * sp, y * sp + f * cp];
  };
  items.forEach(({ mesh: m, x: ox, dx = 0, y: oy = 0, z: oz = 0 }, k) => {
    const n = m.position.length / 3, P = m.position, N = m.normal;
    for (let v = 0; v < n; v += 3) {
      const q = [0, 1, 2].map((j) => {
        const [a, b, c] = view(P[(v + j) * 3]! + dx, P[(v + j) * 3 + 1]! + oy, P[(v + j) * 3 + 2]! + oz);
        return [W / 2 + (a + ox) * px, H * 0.5 - (b - mid * cp) * px, c] as const;
      });
      const [a, b, c] = q as [typeof q[0], typeof q[0], typeof q[0]];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (area >= 0) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      const lit = [0, 1, 2].map((j) => {
        const nx = N[(v + j) * 3]!, ny = N[(v + j) * 3 + 1]!, nz = N[(v + j) * 3 + 2]!;
        const l = nx * (0.45 * ca + 0.35 * sa) + ny * 0.72 + nz * (-0.45 * sa + 0.35 * ca);
        return 0.7 + 0.32 * Math.max(-0.3, l);
      });
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area, w = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area, t = 1 - u - w;
        if (u < 0 || w < 0 || t < 0) continue;
        const d = u * a[2] + w * b[2] + t * c[2], i = x + y * W;
        if (d <= z[i]!) continue;
        z[i] = d;
        ink[i] = m.inkId[v]! + k * 70000;
        const s = u * lit[0]! + w * lit[1]! + t * lit[2]!;
        for (let h = 0; h < 3; h++) col[i * 3 + h] = Math.min(255, m.color[v * 3 + h]! * s);
      }
    }
  });
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = x + y * W, r = x + 1 < W ? i + 1 : i, d = y + 1 < H ? i + W : i;
    const edge = ink[i] !== ink[r] || ink[i] !== ink[d] || Math.abs(z[i]! - z[r]!) > 0.25 || Math.abs(z[i]! - z[d]!) > 0.25;
    for (let h = 0; h < 3; h++) raw[y * (W * 3 + 1) + 1 + x * 3 + h] = edge ? col[i * 3 + h]! * 0.55 : col[i * 3 + h]!;
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

const [kinds = 'observatory', yaw = '35', pitch = '28'] = (process.env.RUIN ?? '').split(' ');
mkdirSync('.context/ruins', { recursive: true });
for (const kind of kinds.split(',') as RuinKind[]) {
  const a = RUIN_ART[kind], g = 2.95, items: Parameters<typeof sketch>[1] = [{ mesh: a.ruin(), x: -g }, { mesh: a.whole(), x: g }];
  if (a.mover) items.push({ mesh: a.mover.mesh(), x: g, dx: a.mover.at[0], y: a.mover.at[1], z: a.mover.at[2] });
  sketch(`.context/ruins/${kind}-sketch.png`, items, (Number(yaw) * Math.PI) / 180, (Number(pitch) * Math.PI) / 180, 118, 2.3);
}
