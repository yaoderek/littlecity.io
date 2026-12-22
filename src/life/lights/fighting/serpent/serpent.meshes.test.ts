// The serpent's drawings (Fighting 24): every face turned out (a face turned in is a hole in it), none over-heavy.
import { expect, test } from 'vitest';
import type { MeshData } from '@/gen/mesh';
import { chevronMesh, chipMesh, collarMesh, crestAt, discMesh, dropMesh, eyeMesh, frillMesh, headMesh, jawMesh, lengthMesh, lidMesh, shadowMesh, sliceMesh, steps, tailMesh, underMesh, washMesh } from './serpent.meshes';
import { BODY, girth } from './body';
import { figureheadMesh } from './scale.mesh';

const turnedIn = (m: MeshData): number => {
  const p = m.position, n = m.normal;
  let bad = 0;
  for (let i = 0; i < p.length; i += 9) {
    const ux = p[i + 3]! - p[i]!, uy = p[i + 4]! - p[i + 1]!, uz = p[i + 5]! - p[i + 2]!, vx = p[i + 6]! - p[i]!, vy = p[i + 7]! - p[i + 1]!, vz = p[i + 8]! - p[i + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
    if (l < 1e-6) continue;
    const s = (a: number): number => n[i + a]! + n[i + 3 + a]! + n[i + 6 + a]!;
    if ((x * s(0) + y * s(1) + z * s(2)) / l < -0.3) bad++;
  }
  return bad;
};

test('no face of it is turned in', () => {
  const all: Record<string, MeshData> = { head: headMesh(), jaw: jawMesh(), lid: lidMesh(), right: frillMesh(1), left: frillMesh(-1), tail: tailMesh(), length: lengthMesh(1, 0.5, 0), collar: collarMesh(0), under: underMesh(), shadow: shadowMesh(), wash: washMesh(), slice: sliceMesh(), disc: discMesh(), chevron: chevronMesh(), chip: chipMesh(), drop: dropMesh() };
  for (const [name, m] of Object.entries(all)) {
    // (A leaf of its crest is a little twisted at its root: both its sides are drawn, so nothing shows through.)
    expect(turnedIn(m), name).toBeLessThanOrEqual(name === 'length' ? 2 : 0);
  }
  // (Its eyes alone are lit flat, as if they faced her.)
  expect(turnedIn(figureheadMesh())).toBe(2 * turnedIn(eyeMesh()));
});
test('its body is light to draw, and few drawings make it', () => {
  let tris = 0;
  const kinds = new Set<string>();
  for (let i = 0; i < BODY.joints; i++) {
    const [t, c] = steps(girth((i + 1) / BODY.joints) / girth(i / BODY.joints), i < 1 ? 0 : crestAt((i + 0.5) / BODY.joints));
    kinds.add(`${t}-${c}-${i % 2}`);
    tris += lengthMesh(t, c, i % 2).position.length / 9;
  }
  expect(tris).toBeLessThan(32000);
  expect(figureheadMesh().position.length / 9).toBeLessThan(9000);
  expect(kinds.size).toBeLessThan(48);
});
