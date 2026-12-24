// The Colossus's fist (Fighting 31), cast in bronze gone green in its folds: a cuff, four fingers rolled in over the palm, the thumb across
// them. Its knuckles look along +Z, its cuff is behind it; about 1 across. Hot, it glows like a forge.
import { compose, rotationX, translation } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';

const TONES = { cold: { skin: '#c98f45', dark: '#a86f33', band: '#6fa394' }, hot: { skin: '#ff9b3d', dark: '#e2622a', band: '#ffd36b' } } as const;

export const fistMesh = (hot: boolean): MeshData =>
  cached(`gift-fist-${hot}`, () => {
    const c = TONES[hot ? 'hot' : 'cold'], b = new MeshBuilder({ ink: 'gift-fist' });
    b.setPattern(airborne(PATTERN.none));
    // The cuff: a flared band round the wrist, and the wrist.
    b.at(compose(translation(0, 0, 0), rotationX(Math.PI / 2)), () => {
      b.setInk('wrist').setColor(c.dark).lathe([[0.27, -0.42], [0.25, 0.1]], { segments: 14 });
      b.setInk('cuff').setColor(c.band).lathe([[0, -0.62], [0.4, -0.62], [0.42, -0.5], [0.36, -0.3], [0.27, -0.28]], { segments: 14 });
    });
    // The back of the hand and the palm.
    b.setInk('hand').setColor(c.skin);
    smoothBall(b, 0, 0.02, 0.26, 0.47, 0.38, 0.4, 14, 9);
    // Four fingers, each rolled from its knuckle forward, down and in.
    for (let i = 0; i < 4; i++) {
      const x = -0.345 + i * 0.23, r = i === 3 ? 0.105 : 0.12, reach = [0.62, 0.68, 0.66, 0.59][i]!;
      b.setInk(`finger${i}`).setColor(c.skin);
      tube(b, [[x, 0.24, 0.3], [x, 0.24, reach - 0.06], [x, 0.09, reach + 0.05], [x, -0.12, reach + 0.02], [x, -0.24, reach - 0.14], [x, -0.18, 0.34]], [r * 0.95, r * 1.12, r * 1.08, r, r, r * 0.8], { seg: 8, capEnd: true });
    }
    // The thumb, folded across the first two.
    b.setInk('thumb').setColor(c.dark);
    tube(b, [[-0.46, -0.06, 0.2], [-0.5, -0.18, 0.44], [-0.36, -0.27, 0.66], [-0.08, -0.28, 0.72]], [0.13, 0.14, 0.13, 0.11], { seg: 8, capEnd: true });
    return b.build();
  });
