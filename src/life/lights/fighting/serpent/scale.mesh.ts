// The serpent's scale as she wears it (Fighting 24): a figurehead carved after the serpent she beat, its neck rising off her
// stem and arching forward, its head looking out over her bow. The serpent's own head (./serpent.meshes.ts), made small, its
// crest and its collar gilt. In half beams: +Z toward her bow, +Y up, its foot at the head of her stem.
// Stood on the ship she steers by ../../ships/dress.ts.

import { translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fin } from '@/life/lights/sea/life/sealife.meshes';
import { fly } from '@/life/motion/pose';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { eyeMesh, frillMesh, HEAD, headMesh, HUE, jawMesh } from './serpent.meshes';

const GILT = '#f2c04a', GILT_DEEP = '#cf8f32';

/** The way its neck stands: from under her rail up and forward (y, z), and its radius there. */
const NECK: readonly (readonly [number, number, number])[] = [[-0.3, 0.0, 0.2], [-0.12, 0.13, 0.31], [0.22, 0.24, 0.28], [0.6, 0.2, 0.25], [0.94, 0.12, 0.23], [1.22, 0.18, 0.22], [1.4, 0.36, 0.2]];

export function figureheadMesh(): MeshData {
  return cached('serpent-figurehead', () => {
    const b = new MeshBuilder({ ink: 'serpent-figurehead' });
    b.setPattern(airborne(PATTERN.none)).setInk('neck');
    b.setColor(HUE.skin);
    tube(b, NECK.map(([y, z]): Vec3 => [0, y, z]), NECK.map((n) => n[2]), { seg: 14 });
    // Its throat: cream plates down its front, each lapped by the one over it.
    b.setInk('throat');
    for (let i = 0; i + 1 < NECK.length; i++) for (const h of [0.25, 0.75]) {
      const [y0, z0, r0] = NECK[i]!, [y1, z1, r1] = NECK[i + 1]!, y = y0 + (y1 - y0) * h, z = z0 + (z1 - z0) * h, r = r0 + (r1 - r0) * h;
      b.setColor(h < 0.5 ? HUE.belly : HUE.plate);
      lump(b, 0, y, z + r * 0.42, r * 0.78, 0.14, r * 0.72, { seg: 12, rings: 6 });
    }
    // Its crest down the back of its neck, gilt: a leaf at each bend, swept down.
    b.setInk('crest');
    for (let i = 1; i < NECK.length - 1; i++) {
      const [y, z, r] = NECK[i]!;
      const pts: Vec3[] = [[0, y + 0.2, z - r * 0.8], [0, y + 0.1, z - r - 0.2], [0, y - 0.16, z - r - 0.3], [0, y - 0.1, z - r * 0.8]];
      fin(b, pts, i % 2 ? GILT : mixColor(GILT, HUE.crestEdge, 0.4));
    }
    // A gilt collar where it stands on her stem, and a scroll each side running back along her bow.
    b.setInk('collar').setColor(GILT);
    b.at(translation(0, -0.16, 0.13), () => b.lathe([[0.3, -0.09], [0.41, -0.05], [0.43, 0.02], [0.38, 0.08], [0.3, 0.1]], { segments: 14 }));
    for (const s of [1, -1]) {
      b.setColor(GILT_DEEP);
      tube(b, [[s * 0.3, -0.2, 0.1], [s * 0.42, -0.3, -0.25], [s * 0.58, -0.28, -0.6], [s * 0.66, -0.12, -0.84], [s * 0.66, 0.1, -0.84], [s * 0.6, 0.2, -0.64], [s * 0.56, 0.1, -0.5]], [0.1, 0.09, 0.08, 0.065, 0.055, 0.045, 0.02], { seg: 8 });
    }
    // Its head: the serpent's own, looking a little up and ahead, its jaw just open.
    const S = 0.46;
    b.at(fly(0, 1.46, 0.42, 0, 0.06, 0, S), () => {
      b.add(headMesh());
      b.add(jawMesh(), fly(0, HEAD.jaw.y, HEAD.jaw.z, 0, -0.16));
      const e = HEAD.eye;
      for (const s of [1, -1] as const) {
        b.add(eyeMesh(), fly(s * e.x, e.y, e.z, s * e.out, e.up));
        b.add(frillMesh(s), fly(s * HEAD.frill.x, HEAD.frill.y, HEAD.frill.z, s * 0.75));
      }
    });
    return b.build();
  });
}
