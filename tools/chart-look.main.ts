// The whole chart painted as the map paints it (tools/chart-look.mjs): today's world on a seed, its trees and roofs
// read straight from its pieces, no mist.
import '@/life/lights/towns/grow';
import { keyX, keyZ } from '@/core/grid';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { chartPainter, chartWorld, coverOf, MAP_SCALE } from '@/render/worldmap';

export interface LookOptions {
  seed: number;
  rect: number[] | null;
  /** Pixels a column in the picture (the painter's MAP_SCALE boxed down). */
  px: number;
  stats: boolean;
  log(line: string): void;
}

export function main(o: LookOptions): { width: number; height: number; rgb: Uint8Array } {
  const t0 = Date.now();
  const g = generateEmpireWorld(o.seed, { landing: LANDING });
  const size = g.plan.size;
  const kinds = new Map<number, string>();
  for (const [c, b] of g.world.blocks) kinds.set(c, b.kind);
  const { cover, tone } = coverOf(size, kinds, g.world.floors);
  o.log(`world ${Date.now() - t0} ms, ${g.world.blocks.size} pieces`);
  if (o.stats) stats(g.terrain.height, size, [...g.world.blocks].map(([c, b]) => [keyX(c), keyZ(c), b.kind]), o.log);
  const r = (o.rect ?? [0, 0, size, size]) as [number, number, number, number];
  const world = chartWorld({ size, height: g.terrain.height, material: g.terrain.material, cover, tone, shelf: g.terrain.shelf });
  const S = MAP_SCALE, W = size * S;
  const f = Math.max(1, Math.round(S / o.px));
  const cw = r[2] - r[0], ch = r[3] - r[1];
  const width = Math.floor((cw * S) / f), height = Math.floor((ch * S) / f);
  const rgb = new Uint8Array(width * height * 3);
  // A band of rows at a time, painted into one strip and boxed down, so the whole 8192 picture is never held.
  const BAND = 16;
  for (let z = r[1]; z < r[3]; z += BAND) {
    const z1 = Math.min(r[3], z + BAND);
    const strip = new Uint8ClampedArray(W * (z1 - z) * S * 4);
    // The painter writes at row py * W: hand it a view moved back by the rows above the band.
    const p = chartPainterAt(world, strip, [r[0], z, r[2], z1], z * S * W * 4);
    p();
    for (let y = Math.floor(((z - r[1]) * S) / f); y < Math.floor(((z1 - r[1]) * S) / f) && y < height; y++) {
      for (let x = 0; x < width; x++) {
        let a = 0, b = 0, c = 0;
        for (let j = 0; j < f; j++) {
          for (let i = 0; i < f; i++) {
            const s = (((y * f + j) - (z - r[1]) * S) * W + r[0] * S + x * f + i) * 4;
            a += strip[s]!;
            b += strip[s + 1]!;
            c += strip[s + 2]!;
          }
        }
        const d = (y * width + x) * 3, n = f * f;
        rgb[d] = a / n;
        rgb[d + 1] = b / n;
        rgb[d + 2] = c / n;
      }
    }
  }
  o.log(`painted ${Date.now() - t0} ms`);
  return { width, height, rgb };
}

/** The painter over a strip that holds only the band's rows: an array that reads as the whole picture moved. */
function chartPainterAt(world: ReturnType<typeof chartWorld>, strip: Uint8ClampedArray, rect: [number, number, number, number], offset: number): () => void {
  const shifted = new Proxy(strip, {
    set(t, k, v) {
      (t as unknown as Record<number, number>)[Number(k) - offset] = v as number;
      return true;
    },
    get(t, k) {
      return typeof k === 'string' && /^\d+$/.test(k) ? t[Number(k) - offset] : Reflect.get(t, k);
    },
  }) as Uint8ClampedArray;
  const p = chartPainter(world, shifted, rect);
  return () => void p.step((rect[3] - rect[1]) * MAP_SCALE);
}

/** The land's share of each block and the islands' sizes (land joined by its four sides). */
function stats(height: Uint8Array, size: number, pieces: [number, number, string][], log: (l: string) => void): void {
  const B = 256;
  for (let bz = 0; bz < size / B; bz++) {
    const row: string[] = [];
    for (let bx = 0; bx < size / B; bx++) {
      let n = 0;
      for (let z = bz * B; z < (bz + 1) * B; z++) for (let x = bx * B; x < (bx + 1) * B; x++) if (height[x + z * size]! > 0) n++;
      row.push(`${((n / (B * B)) * 100).toFixed(1)}%`);
    }
    log(`land  ${row.join('  ')}`);
  }
  const seen = new Uint8Array(size * size);
  const sizes: number[] = [];
  let widest = 0;
  for (let i = 0; i < size * size; i++) {
    if (!height[i] || seen[i] || (i % size < B && i < B * size)) continue;
    let n = 0, x0 = size, x1 = 0, z0 = size, z1 = 0;
    const q = [i];
    seen[i] = 1;
    while (q.length) {
      const c = q.pop()!, x = c % size, z = (c - x) / size;
      n++;
      x0 = Math.min(x0, x), x1 = Math.max(x1, x), z0 = Math.min(z0, z), z1 = Math.max(z1, z);
      for (const d of [-1, 1, -size, size]) {
        const e = c + d;
        if (e < 0 || e >= size * size || seen[e] || !height[e] || (Math.abs(d) === 1 && Math.floor(e / size) !== z)) continue;
        seen[e] = 1;
        q.push(e);
      }
    }
    sizes.push(n);
    widest = Math.max(widest, x1 - x0 + 1, z1 - z0 + 1);
  }
  sizes.sort((a, b) => b - a);
  log(`islands beyond the near sea: ${sizes.length}; widest ${widest} across; biggest ${sizes.slice(0, 8).join(', ')} columns`);
  const trees = pieces.filter((p) => p[2] === 'tree' && !(p[0] < B && p[1] < B)).length;
  log(`pieces beyond the near sea: ${pieces.filter((p) => !(p[0] < B && p[1] < B)).length} (trees ${trees})`);
}
