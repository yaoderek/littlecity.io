// The water the missile bursts out of, and the ring of vapour its boom throws open (Look 11). Owner: Look.
//
//   the curtain  a thin sleeve of water thrown up round its way, open in the middle, its rim torn into fingers
//   the drops    what the fingers break into: a handful of small ones flung together
//   the foam     torn white water spreading flat over the sea, thinning to nothing at its edges
//   the vapour   wisps in a broken ring, each thin and soft at both ends, a breath of the flame's warmth on its inner side
//
// By night the water is not left to the dark (it stood there as purple boulders): it is pale by itself, and lit from below by the fire.

import type { Vec3 } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';

const ROWS = [0, 0.22, 0.48, 0.76, 1] as const, UP: readonly Vec3[] = [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
/** From its foot to its fingers' tips: outside, inside. */
const WATER = {
  day: [['#bfe0ec', '#d6ebf2', '#eaf5f7', '#ffffff'], ['#ffe9c4', '#f6efdf', '#e9f3f5', '#fafdfd']],
  night: [['#e39a72', '#b79fb4', '#a3aedb', '#c4d0f2'], ['#ffc06c', '#f0a873', '#c4aabb', '#c4d0f2']],
} as const;

/** 1 across at its foot, 1 tall at its tallest finger, half as wide again at its lip. */
export function curtainMesh(look: 0 | 1, night: boolean): MeshData {
  return cached(`missile-curtain-${look}-${night}`, () => {
    const b = new MeshBuilder({ ink: 'missile-curtain' }), n = 84, reach: number[] = [];
    // (A whole sheet, its lip torn into short fingers of their own width and height, and curling outward.)
    while (reach.length < n) {
      const wide = Math.min(n - reach.length, 6 + Math.floor(6 * rand(reach.length, look, 'finger'))), tall = 0.7 + 0.3 * rand(reach.length, look, 'tall');
      for (let i = 0; i < wide; i++) reach.push(tall * (0.68 + 0.32 * Math.sin((Math.PI * (i + 0.5)) / Math.max(3, wide))));
    }
    const at = (i: number, k: number): Vec3 => {
      const a = ((i % n) / n) * Math.PI * 2, up = k * reach[i % n]!, r = 0.46 + 0.16 * up + 0.42 * up ** 4 + 0.02 * Math.sin(a * 9 + look);
      return [Math.cos(a) * r, up, Math.sin(a) * r];
    };
    b.setPattern(airborne(PATTERN.glow)).setInk('curtain');
    for (const [side, tints] of WATER[night ? 'night' : 'day'].entries())
      for (let r = 0; r + 1 < ROWS.length; r++) {
        b.setColor(tints[r]!);
        for (let i = 0; i < n; i++)
          for (const t of [[at(i, ROWS[r]!), at(i, ROWS[r + 1]!), at(i + 1, ROWS[r + 1]!)], [at(i, ROWS[r]!), at(i + 1, ROWS[r + 1]!), at(i + 1, ROWS[r]!)]]) b.polygon(side ? t.reverse() : t, { normals: UP });
      }
    return b.build();
  });
}

/** Drops flung together: twelve small round ones within half of the origin. */
export function dropsMesh(look: 0 | 1 | 2, night: boolean): MeshData {
  return cached(`missile-drops-${look}-${night}`, () => {
    const b = new MeshBuilder({ ink: 'missile-drops' });
    b.setPattern(airborne(PATTERN.glow)).setInk('drops');
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + look, far = 0.5 * Math.sqrt((i + 0.4) / 12), y = (rand(i, look, 'y') - 0.5) * 0.9, r = 0.016 + 0.03 * rand(i, look, 'r') ** 2 + 0.008;
      b.setColor(night ? (y < -0.1 ? '#e6bfae' : '#c4d0f2') : y < -0.1 ? '#dceef4' : '#ffffff');
      b.at([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, Math.cos(a) * far, y, Math.sin(a) * far, 1], () => b.lathe([[0, -r], [r * 0.7, -r * 0.7], [r, 0], [r * 0.72, r * 0.72], [r * 0.3, r * 1.12], [0, r * 1.22]], { segments: 8 }));
    }
    return b.build();
  });
}

/** A strip from `from` to `to` (radians) round a ring `r` out, `wide` at its middle, soft at both edges and both ends. `lay` puts it in its plane. */
function wisp(b: MeshBuilder, from: number, to: number, r: number, wide: number, strong: number, lay: (x: number, y: number) => Vec3, normal: Vec3): void {
  const n = Math.max(6, Math.ceil((to - from) * 10)), back: Vec3 = [-normal[0], -normal[1], -normal[2]];
  const at = (i: number, k: number): { p: Vec3; e: number } => {
    const u = i / n, a = from + (to - from) * u, swell = Math.sin(Math.PI * u) ** 0.7, q = r + 0.03 * Math.sin(a * 7 + from * 5) + k * wide * (0.25 + 0.75 * swell);
    return { p: lay(Math.cos(a) * q, Math.sin(a) * q), e: k === 0 ? strong * swell : 0 };
  };
  for (let i = 0; i < n; i++)
    for (const [k, l] of [[-1, 0], [0, 1]] as const) {
      const q = [at(i, k), at(i, l), at(i + 1, l), at(i + 1, k)];
      b.quad(q[0]!.p, q[1]!.p, q[2]!.p, q[3]!.p, { edge: q.map((v) => v.e), normals: [normal, normal, normal, normal] });
      q.reverse();
      b.quad(q[0]!.p, q[1]!.p, q[2]!.p, q[3]!.p, { edge: q.map((v) => v.e), normals: [back, back, back, back] });
    }
}

/** Torn foam lying on the sea, 1 out at its rim. */
export function foamMesh(): MeshData {
  return cached('missile-foam', () => {
    const b = new MeshBuilder({ ink: 'missile-foam' });
    b.setPattern(MIST).setColor('#f4fbfc').setInk('foam');
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, r = 0.35 + 0.6 * ((i * 0.618) % 1), long = (0.5 + 0.7 * rand(i, 'foam')) / (0.4 + r);
      wisp(b, a, a + long, r, 0.045 + 0.06 * rand(i, 'wide'), 0.9, (x, y) => [x, 0.004 * i, y], [0, 1, 0]);
    }
    return b.build();
  });
}

/** The boom's broken ring of vapour, about 1 out, round Z; `warm`: only what of it the flame lights, on its inner side. */
export function vapourMesh(look: 0 | 1, warm: boolean): MeshData {
  return cached(`missile-vapour-${look}-${warm}`, () => {
    const b = new MeshBuilder({ ink: 'missile-vapour' });
    b.setPattern(MIST).setColor(warm ? '#ff9c3a' : '#f7fbfd').setInk('vapour');
    for (let i = 0, a = look; a < look + Math.PI * 2 - 0.25; i++) {
      const long = 0.5 + 0.9 * rand(i, look, 'long'), r = 0.95 + 0.09 * rand(i, look, 'out'), z = 0.12 * (rand(i, look, 'z') - 0.5);
      if (warm) wisp(b, a, a + long, r - 0.035, 0.036, 1, (x, y) => [x, y, z + 0.004], [0, 0, 1]);
      else {
        wisp(b, a, a + long, r, 0.034 + 0.026 * rand(i, look, 'wide'), 1, (x, y) => [x, y, z], [0, 0, 1]);
        // (A finer one torn off it, a little further out.)
        if (i % 2) wisp(b, a + long * 0.3, a + long * 1.1, r + 0.09, 0.016, 0.65, (x, y) => [x, y, z - 0.05], [0, 0, 1]);
      }
      a += long * (0.8 + 0.35 * rand(i, look, 'gap'));
    }
    return b.build();
  });
}
