// The isle ship's isle and its bomb (Fighting 31), of the Floating Isles' own colours: green on top, a point of grey rock below.
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { translation } from '@/core/mat4';
import { lump, mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE, RAMPS } from '@/style/palette';

const NONE = airborne(PATTERN.none);
const GREEN = '#8fbf5a', ROCK = '#b9b0a6', DARK = '#978e88', LEAF = '#6fa24d', IRON = '#5b5760';

/** The isle, its green's radius 1, its green at y 0, its point at ISLE_POINT. */
export const ISLE_POINT = -1.25;
export const isleMesh = (): MeshData =>
  cached('gift-isle', () => {
    const b = new MeshBuilder({ ink: 'gift-isle' });
    b.setPattern(NONE);
    // Its rock: a broken cone, wider ledges by the top.
    b.setInk('rock').setColor(ROCK);
    b.lathe([[0.1, ISLE_POINT], [0.3, -0.95], [0.42, -0.66], [0.7, -0.5], [0.8, -0.24], [0.98, -0.12]], { segments: 9 });
    b.setInk('rock-low').setColor(DARK);
    lump(b, 0.46, -0.55, 0.2, 0.26, 0.3, 0.24);
    lump(b, -0.38, -0.62, -0.26, 0.24, 0.32, 0.24);
    // Its green, falling a little over the edge.
    b.setInk('green').setColor(GREEN);
    b.lathe([[0.94, -0.2], [1.06, -0.08], [1.0, 0.04], [0.6, 0.1], [0, 0.12]], { segments: 14 });
    // A house the size of a hut, a round tree, a bush, a flag of smoke would be too much.
    b.setInk('wall').setColor(PALETTE.white).box([-0.52, 0.06, -0.18], [-0.06, 0.42, 0.24]);
    b.setInk('roof').setColor('#d9674e');
    const y = 0.42, h = 0.3;
    b.quad([-0.6, y - 0.03, 0.31], [0.02, y - 0.03, 0.31], [0.02, y + h, 0.03], [-0.6, y + h, 0.03]);
    b.quad([0.02, y - 0.03, -0.25], [-0.6, y - 0.03, -0.25], [-0.6, y + h, 0.03], [0.02, y + h, 0.03]);
    b.tri([-0.52, y, 0.24], [-0.52, y, -0.18], [-0.52, y + h - 0.04, 0.03]);
    b.tri([-0.06, y, -0.18], [-0.06, y, 0.24], [-0.06, y + h - 0.04, 0.03]);
    b.setInk('door').setColor(RAMPS.wood[5]!).box([-0.36, 0.08, 0.235], [-0.22, 0.32, 0.26]);
    b.setInk('trunk').setColor(RAMPS.wood[5]!);
    tube(b, [[0.42, 0.05, -0.2], [0.44, 0.6, -0.22]], [0.07, 0.05], { seg: 6 });
    b.setInk('crown').setColor(LEAF);
    smoothBall(b, 0.44, 0.82, -0.22, 0.36, 0.34, 0.36, 12, 8);
    b.setInk('bush').setColor(mixColor(LEAF, GREEN, 0.4));
    smoothBall(b, 0.34, 0.16, 0.46, 0.2, 0.15, 0.2, 10, 6);
    // The iron ring under it its chain and its bomb hang from.
    b.setInk('ring').setColor(IRON);
    b.at(translation(0, ISLE_POINT, 0), () => b.lathe([[0.08, -0.12], [0.16, -0.06], [0.16, 0.12], [0.1, 0.2]], { segments: 10 }));
    return b.build();
  });

/** A bomb, radius 1, its fuse cap up: iron with a red band. */
export const bombMesh = (): MeshData =>
  cached('gift-bomb', () => {
    const b = new MeshBuilder({ ink: 'gift-bomb' });
    b.setPattern(NONE).setInk('bomb').setColor(IRON);
    smoothBall(b, 0, 0, 0, 1, 1.05, 1, 14, 9);
    b.setInk('band').setColor(PALETTE.red);
    b.lathe([[1.0, -0.2], [1.06, -0.16], [1.06, 0.16], [1.0, 0.2]], { segments: 16 });
    b.lathe([[0.36, 0.95], [0.36, 1.25], [0, 1.25]], { segments: 10 });
    return b.build();
  });
