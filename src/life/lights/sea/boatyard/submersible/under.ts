// The submersible as she shows through the water when she is down (Sea 43): plainly a submarine, never a fish or a whale. A long
// straight-sided hull rounded at the bow and drawn in at the stern, its plates' joints and their rivets, the brass ring and lit
// glass of her eye, a row of lit portholes down each side, the conning tower standing on her back with its hatch, square planes
// and a turning screw. Laid flat on the surface in washes (MIST, nothing inked) in her own copper, cooled by the water over her:
// each wash a hair above the last. Owner: Sea. Placed by ./dive.show.ts.

import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';
import { bothSides, lying, mix } from '../../life/sealife.meshes';

const SEA = '#4f8fc0';
/** A colour of hers with this much water over it. */
const wet = (c: string, k = 0.36): [number, number, number] => mix(c, SEA, k);

/** Half her outline, bow to stern: straight along her sides, so nothing about her swims. */
const HULL: readonly (readonly [number, number])[] = [[0, 1.95], [0.2, 1.9], [0.36, 1.76], [0.47, 1.52], [0.52, 1.2], [0.52, 0.4], [0.52, -0.7], [0.46, -1.1], [0.33, -1.5], [0.16, -1.86], [0, -1.92]];
const widthAt = (z: number): number => {
  for (let i = 0; i + 1 < HULL.length; i++) {
    const [w0, z0] = HULL[i]!, [w1, z1] = HULL[i + 1]!;
    if (z <= z0 && z >= z1) return w0 + ((w1 - w0) * (z0 - z)) / (z0 - z1 || 1);
  }
  return 0;
};
const round = (x: number, z: number, r: number, n = 16, rz = r): [number, number][] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * rz]);
const box = (x: number, z: number, w: number, l: number): [number, number][] => [[x - w, z - l], [x + w, z - l], [x + w, z + l], [x - w, z + l]];

export const PORTS = [1.05, 0.7, 0.35, -0.35, -0.7] as const;
/** Where her screw turns and where her tower stands, along her. */
export const SCREW_Z = -2.02, TOWER_Z = 0.02;

export const underMesh = (): MeshData =>
  cached('boat-under', () => {
    const b = new MeshBuilder({ ink: 'boat-under' });
    b.setPattern(MIST).setInk('under');
    let y = 0;
    const wash = (c: [number, number, number], ...shapes: (readonly (readonly [number, number])[])[]): void => {
      b.setColor(c);
      for (const s of shapes) lying(b, s, y);
      y += 0.006;
    };
    const line = wet('#5d3a2c', 0.45);
    // Her planes, square plates on the stern: the edge of each, then the plate.
    const plane = (s: number, out: number): [number, number][] => [[s * 0.1, -1.24 + out], [s * (0.66 + out), -1.42 + out], [s * (0.66 + out), -1.7 - out], [s * 0.1, -1.7 - out]];
    wash(line, plane(1, 0.035), plane(-1, 0.035), bothSides(HULL.map(([x, z]) => [x > 0 ? x + 0.04 : 0, z + (z > 1.9 ? 0.04 : z < -1.9 ? -0.04 : 0)])));
    wash(wet('#5fa896'), plane(1, 0), plane(-1, 0));
    wash(wet('#a8623f', 0.3), bothSides(HULL));
    // The light on her round back.
    wash(wet('#d98a58', 0.26), bothSides(HULL.map(([x, z]) => [x * 0.74, z * 0.985])));
    wash(wet('#f0b184', 0.24), bothSides(HULL.map(([x, z]) => [x * 0.34, z * 0.93])));
    // Joints between her plates, right across her.
    wash(line, ...[1.42, 0.52, -0.52, -1.08].map((z) => box(0, z, widthAt(z), 0.018)));
    // The fin of her rudder on the middle line; the brass ring of the eye.
    wash(wet('#5fa896', 0.2), box(0, -1.62, 0.04, 0.26));
    wash(wet('#f0c35c', 0.1), round(0, 1.66, 0.25), ...[1, -1].flatMap((s) => PORTS.map((z) => round(s * 0.37, z, 0.105, 12))));
    // The tower: its foot's shade, the wall, the brass lip, the hatch and its wheel.
    wash(line, round(0, TOWER_Z, 0.32, 20, 0.46));
    wash(wet('#d98a58', 0.12), round(0, TOWER_Z, 0.285, 20, 0.425));
    wash(wet('#f0c35c', 0.08), round(0, TOWER_Z + 0.08, 0.215, 18));
    wash(wet('#a8623f', 0.12), round(0, TOWER_Z + 0.08, 0.16, 18));
    wash(wet('#f0c35c', 0.08), box(0, TOWER_Z + 0.08, 0.14, 0.022), box(0, TOWER_Z + 0.08, 0.022, 0.14));
    // The missile's hatch behind it.
    wash(wet('#d8503f', 0.16), round(0, -0.74, 0.27, 18));
    wash(wet('#f0c35c', 0.08), round(0, -0.74, 0.21, 18));
    return b.build();
  });

/** Her lights through the water: the eye and the portholes, and the soft round each throws. */
export const underLights = (): MeshData =>
  cached('boat-under-lights', () => {
    const b = new MeshBuilder({ ink: 'boat-under-lights' });
    b.setPattern(MIST).setInk('lights').setColor('#ffd873');
    lying(b, round(0, 1.66, 0.19), 0.09);
    for (const s of [1, -1]) for (const z of PORTS) lying(b, round(s * 0.37, z, 0.072, 12), 0.09);
    b.setColor('#fff3c4');
    lying(b, round(0.02, 1.68, 0.1), 0.096);
    for (const s of [1, -1]) for (const z of PORTS) lying(b, round(s * 0.37, z, 0.036, 10), 0.096);
    return b.build();
  });

/** The light her eye throws ahead of her through the water. */
export const underBeam = (): MeshData =>
  cached('boat-under-beam', () => {
    const b = new MeshBuilder({ ink: 'boat-under-beam' });
    b.setPattern(MIST).setInk('beam').setColor('#ffe9a8');
    lying(b, [[-0.16, 1.9], [0.16, 1.9], [0.62, 3.5], [0.35, 3.72], [0, 3.8], [-0.35, 3.72], [-0.62, 3.5]]);
    return b.build();
  });

/** Her periscope, standing out of the water over her tower: a brass tube, its head turned ahead with a lit lens, foam about its foot. */
export const periscopeMesh = (): MeshData =>
  cached('boat-periscope', () => {
    const b = new MeshBuilder({ ink: 'boat-periscope' });
    b.setPattern(MIST).setInk('foam').setColor('#ffffff');
    lying(b, round(0, 0, 0.2, 16, 0.24), 0.05);
    b.setColor('#8fc0e4');
    lying(b, round(0, 0, 0.14, 16, 0.17), 0.056);
    b.setPattern(airborne(PATTERN.none)).setInk('tube').setColor('#f0c35c');
    stick(b, [0, -0.1, 0], [0, 0.72, 0], 0.13);
    b.boxAt([0, 0.78, 0.07], [0.2, 0.18, 0.34]);
    b.setPattern(airborne(PATTERN.glow)).setInk('lens').setColor('#fff3c4');
    b.boxAt([0, 0.78, 0.25], [0.14, 0.12, 0.03]);
    return b.build();
  });

/** Her screw from above: two blades across her, narrowed as it turns (scaled across by the drawing). */
export const underScrew = (): MeshData =>
  cached('boat-under-screw', () => {
    const b = new MeshBuilder({ ink: 'boat-under-screw' });
    b.setPattern(MIST).setInk('screw').setColor(wet('#f0c35c', 0.15));
    lying(b, [[0, 0.05], [0.34, 0.07], [0.38, 0], [0.34, -0.07], [0, -0.05], [-0.34, -0.07], [-0.38, 0], [-0.34, 0.07]]);
    return b.build();
  });

/** One bubble seen through the water: a pale round with a bright edge, 1 across. */
export const bubbleMesh = (): MeshData =>
  cached('boat-under-bubble', () => {
    const b = new MeshBuilder({ ink: 'boat-under-bubble' });
    b.setPattern(MIST).setInk('bubble').setColor('#ffffff');
    lying(b, round(0, 0, 0.5, 14));
    b.setColor('#a9d4ee');
    lying(b, round(0, 0, 0.36, 14), 0.006);
    b.setColor('#ffffff');
    lying(b, round(-0.12, 0.12, 0.11, 8), 0.012);
    return b.build();
  });
