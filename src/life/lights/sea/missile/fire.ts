// The missile's fire (Look 11). Owner: Look. Every piece from its bell at the origin back along -Z, 1 long and about 1 wide,
// so that ./missile.show.ts stretches it. Seen from behind they lie one round the other: a white heart going to amber at its
// tip and a crown of small orange tongues round its foot (two looks, shown in turn, so it licks). Burning harder its heart is
// another, beaded white and gold all down its length. It keeps to its bell's width: the eye behind sees over it to the paint.

import { rotationX } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { mixColor } from '@/parts/ground/kit';

const BACK = rotationX(-Math.PI / 2);

/** The heart of it: white at the bell, then straw, then amber to a fine tip. */
const HEART = [[0.26, 0], [0.34, 0.05], [0.36, 0.12], [0.33, 0.24], [0.27, 0.4], [0.19, 0.6], [0.1, 0.8], [0, 1]] as const;
const HEAT = ['#fffdf0', '#fff8d8', '#fff0ae', '#ffe07a', '#ffcb52', '#ffb03c', '#fb9231'] as const;
export function flameHeartMesh(): MeshData {
  return cached('missile-flame-heart', () => {
    const b = new MeshBuilder({ ink: 'missile-flame' });
    b.setPattern(airborne(PATTERN.glow)).setInk('flame');
    b.at(BACK, () => HEAT.forEach((c, i) => b.setColor(c).lathe([[...HEART[i]!], [...HEART[i + 1]!]], { segments: 16 })));
    return b.build();
  });
}

/** The tongues round its foot: each its own length, curling out and in again to a point, orange going to red. */
export function flameTonguesMesh(look: 0 | 1): MeshData {
  return cached(`missile-flame-tongues-${look}`, () => {
    const b = new MeshBuilder({ ink: 'missile-flame' }), n = 7;
    b.setPattern(airborne(PATTERN.glow)).setInk('flame');
    for (let i = 0; i < n; i++) {
      const a = ((i + look * 0.5) / n) * Math.PI * 2, long = 0.3 + 0.26 * rand(i, look, 'long'), lean = (rand(i, look, 'lean') - 0.5) * 0.7, m = 6;
      const at = (t: number, s: number, out: number): [number, number, number] => {
        const w = 0.34 * Math.sin(Math.PI * Math.min(1, 0.32 + 0.68 * t)) ** 0.8, r = 0.36 + 0.09 * Math.sin(Math.PI * Math.min(1, t * 1.25)) - 0.04 * t + out * (1 - t), q = a + lean * t * t + s * w;
        return [Math.cos(q) * r, Math.sin(q) * r, -t * long];
      };
      for (let k = 0; k < m; k++) {
        const t = k / m, u = (k + 1) / m;
        b.setColor(mixColor('#ffa938', '#ee5a28', Math.min(1, u * 1.15)));
        // (A leaf with a ridge down its back: two faces out, two in.)
        for (const s of [1, -1] as const) {
          const p = [at(t, 0, 0.05), at(t, s, 0), at(u, s, 0), at(u, 0, 0.05)];
          if (s > 0) p.reverse();
          b.polygon(p);
          b.polygon([...p].reverse());
        }
      }
    }
    return b.build();
  });
}

/** Burning harder: its heart in beads, white where it swells and gold where it draws in, each less than the last. */
export function flameHardMesh(): MeshData {
  return cached('missile-flame-hard', () => {
    const b = new MeshBuilder({ ink: 'missile-flame' }), line: [number, number][] = [[0.3, 0], [0.4, 0.07], [0.36, 0.14], [0.2, 0.23], [0.3, 0.33], [0.27, 0.39], [0.14, 0.47], [0.22, 0.56], [0.2, 0.61], [0.09, 0.69], [0.15, 0.77], [0.13, 0.81], [0.05, 0.88], [0, 1]];
    const tints = ['#fffdf0', '#fffbe2', '#ffd45c', '#ffd45c', '#fff9dc', '#ffc64c', '#ffc64c', '#fff3c2', '#ffb43e', '#ffb43e', '#ffe690', '#ff9d34', '#f98130'];
    b.setPattern(airborne(PATTERN.glow)).setInk('flame');
    b.at(BACK, () => tints.forEach((c, i) => b.setColor(c).lathe([line[i]!, line[i + 1]!], { segments: 16 })));
    return b.build();
  });
}
