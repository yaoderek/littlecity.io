// What is drawn round the missile (Fighting 36): its hatch, the water it skims, the shots at it, the wind. Owner: Sea.
// Itself: ./body.ts. Its flame: ./fire.ts.

import { rotationX, translation } from '@/core/mat4';
import { rand } from '@/core/rand';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

const BRASS = '#f0c35c';

/** The submersible's hatch thrown open: the lid, hinged at the origin and lying along +Z when shut; and the dark of the tube under it. */
export function lidMesh(): MeshData {
  return cached('missile-lid', () => {
    const b = new MeshBuilder({ ink: 'missile-lid' });
    b.setColor(BRASS).setPattern(airborne(PATTERN.none)).setInk('lid');
    b.at(translation(0, 0, 0.27), () => {
      b.lathe([[0.29, 0], [0.29, 0.06], [0.18, 0.12], [0, 0.14]], { segments: 16 });
      b.lathe([[0, 0], [0.29, 0]], { segments: 16 });
    });
    return b.build();
  });
}
export function tubeMesh(): MeshData {
  return cached('missile-tube', () => {
    const b = new MeshBuilder({ ink: 'missile-tube' });
    b.setColor('#4a3a38').setPattern(airborne(PATTERN.none)).setInk('tube');
    b.lathe([[0.27, 0.005], [0, 0.005]], { segments: 16 });
    b.setColor(BRASS).setInk('rim');
    b.lathe([[0.3, -0.12], [0.3, 0.02], [0.25, 0.02], [0.25, 0]], { segments: 16 });
    return b.build();
  });
}

/**
 * (Skimming) One side's sheet of water thrown up behind it, 1 long back along -Z and curling out to +X (`side` 1) or -X:
 * one smooth curl, thin at its belly, down to nothing behind, its crest torn into rounded tongues. Two looks (`v`), shown
 * in turn, so it runs.
 */
export function skimMesh(side: 1 | -1, v: 0 | 1): MeshData {
  return cached(`missile-skim-${side}-${v}`, () => {
    const b = new MeshBuilder({ ink: 'missile-skim' }), n = 54;
    type P = [number, number, number];
    // (How far up the curl the water reaches: tongues of their own width and height, rounded at the tip, sharp between.)
    const reach: number[] = [];
    for (let j = 0; reach.length <= n; j++) {
      const wide = 4 + Math.floor(5 * rand(j, v, 'tongue')), tall = 0.62 + 0.38 * rand(j, v, 'tall');
      for (let i = 0; i < wide; i++) reach.push(tall * (0.6 + 0.4 * Math.sin((Math.PI * i) / wide)));
    }
    const at = (i: number, k: number): P => {
      const s = i / n, h = Math.sin(Math.PI * s ** 0.7) ** 0.8, up = k * reach[i]!;
      return [side * (0.05 + 0.42 * s + 0.7 * h * up * up), h * Math.sin(up * 1.9), -s - 0.16 * h * up];
    };
    b.setPattern(airborne(PATTERN.glow)).setInk('sheet');
    // (One way up for all of it: no fold is inked inside it.)
    const normals: P[] = [[0, 1, 0], [0, 1, 0], [0, 1, 0]], rows = [0, 0.3, 0.55, 0.8, 1];
    for (let r = 0; r + 1 < rows.length; r++) {
      b.setColor(r === 0 ? '#c4e0ec' : r === 1 ? '#e2f0f3' : PALETTE.white);
      for (let i = 0; i < n; i++)
        for (const t of [[at(i, rows[r]!), at(i + 1, rows[r]!), at(i + 1, rows[r + 1]!)], [at(i, rows[r]!), at(i + 1, rows[r + 1]!), at(i, rows[r + 1]!)]]) {
          b.polygon(t, { normals });
          b.polygon([...t].reverse(), { normals });
        }
    }
    return b.build();
  });
}

/** A gun's shot at it: a hot streak 1 long along Z. */
export function tracerMesh(): MeshData {
  return cached('missile-tracer', () => {
    const b = new MeshBuilder({ ink: 'missile-tracer' });
    b.setColor('#ffcf5c').setPattern(airborne(PATTERN.glow)).setInk('tracer');
    b.at(rotationX(Math.PI / 2), () => b.lathe([[0, -0.75], [0.03, -0.1], [0.05, 0.15], [0, 0.25]], { segments: 6 }));
    return b.build();
  });
}

/** The sonic boom's collar of vapour: round Z, 1 out at its lip, flaring back along -Z, its lip scalloped; seen from both sides. */
export function boomMesh(): MeshData {
  return cached('missile-boom', () => {
    const b = new MeshBuilder({ ink: 'missile-boom' }), n = 48;
    b.setPattern(airborne(PATTERN.glow)).setInk('collar');
    const at = (i: number, k: number): [number, number, number] => {
      const a = (i / n) * Math.PI * 2, r = 0.8 + 0.2 * k + 0.035 * k * Math.sin(a * 11) + 0.02 * k * Math.sin(a * 5 + 1);
      return [Math.cos(a) * r, Math.sin(a) * r, -0.16 * k * k];
    };
    for (const [k0, k1, color] of [[0, 0.5, '#dceef4'], [0.5, 1, PALETTE.white]] as const) {
      b.setColor(color);
      for (let i = 0; i < n; i++) {
        const p = [at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)];
        b.polygon(p);
        b.polygon([...p].reverse());
      }
    }
    return b.build();
  });
}

/** A line of rushing air: 1 long along Z, 1 wide, tapering both ways, seen from every side. */
export function windMesh(): MeshData {
  return cached('missile-wind', () => {
    const b = new MeshBuilder({ ink: 'missile-wind' });
    b.setColor(PALETTE.white).setPattern(MIST).setInk('wind');
    for (const [x, y] of [[1, 0], [0, 1]] as const)
      for (const s of [1, -1]) {
        const p: [number, number, number][] = [[-0.5 * x, -0.5 * y, 0], [0, 0, -0.5], [0.5 * x, 0.5 * y, 0], [0, 0, 0.5]];
        b.polygon(s > 0 ? p : p.reverse());
      }
    return b.build();
  });
}
