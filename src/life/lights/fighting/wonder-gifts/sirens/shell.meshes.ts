// The Sirens' shell by itself (Sea 55): the conch in a sprig of coral, two feathers under it.
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { drawShell } from '@/parts/actors/ships/items/sirens-shell';
import { cached } from '@/parts/lights/art';
import { blade, tube } from '@/parts/ground/kit';

export const shellItemMesh = (): MeshData =>
  cached('item-sirens-shell', () => {
    const b = new MeshBuilder({ ink: 'item-sirens-shell' }), NONE = airborne(PATTERN.none);
    b.setPattern(NONE);
    drawShell(b, [0, 0.35, 0.75], 0.95);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.22, up = 0.3 + 0.12 * ((i * 3) % 4);
      b.with({ color: '#e5705f', pattern: NONE, ink: 'coral' }, () => tube(b, [[0, -0.95, 0], [x, -0.7, 0.1], [x * 2, -0.7 + up, 0.12 * (i % 2 ? 1 : -1)]], [0.11, 0.08, 0.03], { seg: 7, capEnd: true }));
    }
    for (const s of [1, -1]) b.with({ color: s > 0 ? '#8d86bd' : '#e4dcf0', pattern: NONE, ink: `feather${s}` }, () => blade(b, [[0, -0.85, -0.1], [s * 0.45, -0.7, -0.35], [s * 0.85, -0.35, -0.5], [s * 1.05, 0.15, -0.5]], [0.08, 0.2, 0.18, 0.02], [0, 0.2, 1]));
    return b.build();
  });
