// The whole chart painted as the map paints it (tools/chart-look.mjs): today's world on a seed, its trees and roofs
// read straight from its pieces, no mist.
import '@/life/lights/towns/grow';
import { keyX, keyZ } from '@/core/grid';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { make } from '@/world/big/geography/geography';
import { inNear, SLOTS, slotBox } from '@/world/big/chart';
import { REGIONS } from '@/world/big/regions';
import { TOWERS } from '@/world/big/towers';
import { chartPainter, chartWorld, coverOf, mapScale } from '@/render/worldmap';

export interface LookOptions {
  seed: number;
  rect: number[] | null;
  /** Pixels a column in the picture (the painter's own scale, mapScale, boxed down). */
  px: number;
  stats: boolean;
  /** (World 17) Which land: 5 (a new Empire's) or 4 (landing 7's). */
  land?: 4 | 5;
  /** (World 15) Rings this many columns round home's fire (none: no ring), and home marked. */
  rings?: number[];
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
  const S = mapScale(size), W = size * S;
  const f = Math.max(1, Math.round(S / o.px));
  const cw = r[2] - r[0], ch = r[3] - r[1];
  const width = Math.floor((cw * S) / f), height = Math.floor((ch * S) / f);
  const rgb = new Uint8Array(width * height * 3);
  // The painter's own picture (8 a column) of the rows asked for, held whole and boxed down.
  const full = new Uint8ClampedArray(W * W * 4);
  chartPainter(world, full, [r[0], r[1], r[2], r[3]]).step((r[3] - r[1]) * S);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let a = 0, b = 0, c = 0;
      for (let j = 0; j < f; j++) {
        for (let i = 0; i < f; i++) {
          const s = ((r[1] * S + y * f + j) * W + r[0] * S + x * f + i) * 4;
          a += full[s]!;
          b += full[s + 1]!;
          c += full[s + 2]!;
        }
      }
      const d = (y * width + x) * 3, n = f * f;
      rgb[d] = a / n;
      rgb[d + 1] = b / n;
      rgb[d + 2] = c / n;
    }
  }
  o.log(`painted ${Date.now() - t0} ms`);
  if (o.rings?.length) markHome(rgb, width, height, r, S / f, g.plan.landing.fire, o.rings);
  return { width, height, rgb };
}

/**
 * (World 15) Home marked on the picture: a dot at the fire, ringed, and a dashed ring `rings` columns round it (the
 * first strong, the rest faint), so what lies within a short sail of home in every direction can be read at a glance.
 */
function markHome(rgb: Uint8Array, width: number, height: number, r: readonly number[], k: number, fire: { x: number; z: number }, rings: readonly number[]): void {
  const cx = (fire.x + 0.5 - r[0]!) * k, cy = (fire.z + 0.5 - r[1]!) * k;
  const put = (x: number, y: number, c: readonly number[], a = 1): void => {
    const px = Math.round(x), py = Math.round(y);
    if (px < 0 || py < 0 || px >= width || py >= height) return;
    const d = (py * width + px) * 3;
    for (let i = 0; i < 3; i++) rgb[d + i] = Math.round(rgb[d + i]! * (1 - a) + c[i]! * a);
  };
  const disc = (x: number, y: number, rad: number, c: readonly number[], a = 1): void => {
    for (let dy = -Math.ceil(rad); dy <= rad; dy++) for (let dx = -Math.ceil(rad); dx <= rad; dx++) if (dx * dx + dy * dy <= rad * rad) put(x + dx, y + dy, c, a);
  };
  rings.forEach((cols, i) => {
    const rad = cols * k, n = Math.ceil(rad * 2 * Math.PI);
    const w = Math.max(1, k * (i === 0 ? 1.6 : 0.9));
    for (let s = 0; s < n; s++) {
      const a = (s / n) * Math.PI * 2;
      // Dashed: eight dashes a ring's quarter.
      if (Math.floor((a / (Math.PI * 2)) * 64) % 2) continue;
      disc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, w, [255, 255, 255], i === 0 ? 0.95 : 0.6);
    }
  });
  disc(cx, cy, Math.max(4, k * 4.5), [255, 255, 255]);
  disc(cx, cy, Math.max(3, k * 3.2), [200, 40, 50]);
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
    if (!height[i] || seen[i] || inNear(i % size, Math.floor(i / size))) continue;
    let n = 0, x0 = size, x1 = 0, z0 = size, z1 = 0;
    const q = [i];
    seen[i] = 1;
    while (q.length) {
      const c = q.pop()!, x = c % size, z = (c - x) / size;
      n++;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
      for (const d of [-1, 1, -size, size]) {
        const e = c + d;
        if (e < 0 || e >= size * size || seen[e] || !height[e] || (Math.abs(d) === 1 && Math.floor(e / size) !== z)) continue;
        seen[e] = 1;
        q.push(e);
      }
    }
    sizes.push(n);
    widest = Math.max(widest, x1 - x0 + 1, z1 - z0 + 1);
    if (Math.max(x1 - x0, z1 - z0) >= 130) log(`  wide island ${x0},${z0} to ${x1},${z1}`);
  }
  sizes.sort((a, b) => b - a);
  log(`islands beyond the near sea: ${sizes.length}; widest ${widest} across; biggest ${sizes.slice(0, 8).join(', ')} columns`);
  const trees = pieces.filter((p) => p[2] === 'tree' && !inNear(p[0], p[1])).length;
  log(`pieces beyond the near sea: ${pieces.filter((p) => !inNear(p[0], p[1])).length} (trees ${trees})`);
}

/** The geography alone (no world, no pieces), a pixel a column, in a few seconds: for shaping the chains. */
export function quick(o: LookOptions): { width: number; height: number; rgb: Uint8Array } {
  const t0 = Date.now();
  const g = make(undefined, o.land);
  o.log(`geography ${Date.now() - t0} ms`);
  const size = g.size, rgb = new Uint8Array(size * size * 3);
  const mix = (a: number[], b: number[], t: number): number[] => a.map((v, i) => v + (b[i]! - v) * t);
  const far = [127, 180, 230], sea = [150, 200, 235], shelf = [191, 233, 232], shoal = [211, 242, 234];
  const mats = [[0, 0, 0], [236, 220, 160], [168, 212, 122], [190, 170, 140]];
  const trees = new Set(g.trees);
  for (let k = 0; k < size * size; k++) {
    let c: number[];
    const h = g.height[k]!;
    if (h) {
      c = trees.has(k) ? [90, 150, 80] : mix(mats[g.material[k]!]!, [120, 100, 80], Math.min(0.5, (h - 1) * 0.03));
      // Lit from the north-west: the slope toward the light brighter.
      const x = k % size, z = (k - x) / size;
      const hx = g.height[Math.max(0, x - 1) + z * size]! - g.height[Math.min(size - 1, x + 1) + z * size]!;
      const hz = g.height[x + Math.max(0, z - 1) * size]! - g.height[x + Math.min(size - 1, z + 1) * size]!;
      const lit = Math.max(-1, Math.min(1, (hx + hz) * 0.35));
      c = lit > 0 ? mix(c, [255, 250, 235], lit * 0.35) : mix(c, [60, 50, 70], -lit * 0.45);
    }
    else {
      const s = g.shelf[k]! / 255;
      c = s < 0.35 ? mix(far, sea, s / 0.35) : s < 0.7 ? mix(sea, shelf, (s - 0.35) / 0.35) : mix(shelf, shoal, (s - 0.7) / 0.3);
    }
    rgb.set(c, k * 3);
  }
  const dot = (x: number, z: number, c: number[]): void => {
    if (x >= 0 && z >= 0 && x < size && z < size) rgb.set(c, (x + z * size) * 3);
  };
  for (const s of SLOTS) {
    const [x0, z0, x1, z1] = slotBox(s);
    for (let x = x0; x < x1; x++) {
      dot(x, z0, [80, 40, 40]);
      dot(x, z1 - 1, [80, 40, 40]);
    }
    for (let z = z0; z < z1; z++) {
      dot(x0, z, [80, 40, 40]);
      dot(x1 - 1, z, [80, 40, 40]);
    }
  }
  for (const r of REGIONS) {
    for (const p of r.places) {
      for (let d = -2; d <= 2; d++) {
        dot(p.x + d, p.z, [220, 40, 40]);
        dot(p.x, p.z + d, [220, 40, 40]);
      }
    }
  }
  // (World 11) The lookout towers: a diamond in their people's colour (the Red Sails' red, the Grey Court's slate), rimmed white.
  for (const t of TOWERS) {
    for (let dz = -4; dz <= 4; dz++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.abs(dx) + Math.abs(dz);
        if (d <= 3) dot(t.x + dx, t.z + dz, t.people === 'red-sails' ? [200, 55, 40] : [55, 65, 90]);
        else if (d === 4) dot(t.x + dx, t.z + dz, [255, 255, 255]);
      }
  }
  if (o.stats) {
    stats(g.height, size, [], o.log);
    // The cliff faces (a face a level, each side of a column): what the ground costs to draw.
    let faces = 0, high = 0;
    for (let k = size; k < size * size; k++) {
      faces += Math.abs(g.height[k]! - g.height[k - 1]!) + Math.abs(g.height[k]! - g.height[k - size]!);
      if (g.height[k]! >= 12) high++;
    }
    o.log(`cliff faces ${faces}, columns 12 or higher ${high}`);
  }
  return { width: size, height: size, rgb };
}
