// The race's buoys (Sea 43): a fat can striped red and cream on a tarred float, a staff with a pennant; the start's is gold and
// chequered. Owner: Sea. Their feet at the water, about 2.4 tall.

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { cached } from '@/parts/lights/art';

const RED = '#d9523f', CREAM = '#f7ecd2', TAR = '#45434a', GOLD = '#f0b83c', STAFF = '#8a5a34';

/** Two-sided, a cloth from its hoist (x 0) out to x 1, waved. */
function cloth(b: MeshBuilder, y: number, w: number, h: number, tail: number, paint: (i: number, j: number) => string, n = 6, m = 4): void {
  const at = (i: number, j: number): Vec3 => {
    const u = i / n, v = j / m - 0.5;
    return [0.05 + u * w, y + v * h * (1 - (1 - tail) * u), Math.sin(u * 5.2) * 0.09 * u];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.with({ color: paint(i, j), pattern: PATTERN.none, ink: `cloth-${paint(i, j)}` }, () => {
    b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
    b.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
  });
}

export const buoyMesh = (start: boolean): MeshData =>
  cached(`race-buoy:${start}`, () => {
    const b = new MeshBuilder({ ink: `race-buoy-${start}` });
    b.with({ color: TAR, pattern: PATTERN.none, ink: 'float' }, () => b.lathe([[0, -0.3], [0.62, -0.25], [0.74, 0], [0.7, 0.17], [0.55, 0.24]], { segments: 16 }));
    const bands = start ? [GOLD, CREAM, GOLD, CREAM] : [RED, CREAM, RED, CREAM];
    const r = (k: number): number => 0.55 - 0.36 * k * k;
    bands.forEach((color, i) => b.with({ color, pattern: PATTERN.none, ink: `band${i}` }, () => b.lathe([[r(i / 4), 0.24 + i * 0.26], [r((i + 0.5) / 4), 0.37 + i * 0.26], [r((i + 1) / 4), 0.5 + i * 0.26], ...(i === 3 ? ([[0, 1.29]] as [number, number][]) : [])], { segments: 16 })));
    b.with({ color: STAFF, pattern: PATTERN.planks, ink: 'staff' }, () => stick(b, [0, 1.2, 0], [0, 2.5, 0], 0.075));
    if (start) cloth(b, 2.12, 1.15, 0.72, 1, (i, j) => ((i + j) % 2 ? '#3c3a44' : CREAM));
    else cloth(b, 2.2, 0.95, 0.55, 0.12, () => RED, 6, 2);
    return b.build();
  });
