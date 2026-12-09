import { describe, expect, test } from 'vitest';
import { findDuplicateFaces, validateMesh } from '@/gen/checks';
import { generateTerrain } from '@/terrain/terrain';
import { massesMesh, trianglesOf } from './masses';
import { barrelMesh, bottleMesh, chartMarkMesh, coilMesh, crateMesh, fogMesh, gullMesh, rockMesh, sackMesh, serpentHeadMesh, shoalMesh, spoutMesh, wakeMesh, whaleMesh } from './models';
import { planeMesh } from './plane';
import { quarters } from './region';
import { allChunks } from '@/core/grid';

describe('the sea view: meshes', () => {
  test('the floating things are sound meshes in their budgets', () => {
    const all = { crate: crateMesh(), barrel: barrelMesh(), bottle: bottleMesh(), sack: sackMesh(), rock: rockMesh(), shoal: shoalMesh(), gull: gullMesh(), fog: fogMesh(), whale: whaleMesh(), spout: spoutMesh(), coil: coilMesh(), head: serpentHeadMesh(), wake: wakeMesh(0.6), mark: chartMarkMesh(true) };
    for (const [name, m] of Object.entries(all)) {
      expect(validateMesh(m), name).toEqual([]);
      expect(findDuplicateFaces(m), name).toBe(0);
      expect(trianglesOf(m), name).toBeLessThan(2500);
    }
  });

  test('a far region costs a few thousand triangles; the pencil outline has no buildings', () => {
    const t = generateTerrain(41, 2);
    const lite = massesMesh(t, null, 'r');
    const pencil = massesMesh(t, null, 'r', true);
    expect(validateMesh(lite)).toEqual([]);
    expect(trianglesOf(lite)).toBeLessThan(8000);
    expect(trianglesOf(pencil)).toBeLessThanOrEqual(trianglesOf(lite));
  });

  test('the open sea is finest at its middle', () => {
    const m = planeMesh(0, 0, 1000, 8);
    expect(validateMesh(m)).toEqual([]);
    expect(trianglesOf(m)).toBe(2 * 16 * 16);
  });

  test('a chunk is built in four quarters that cover it exactly', () => {
    for (const c of allChunks()) {
      const q = quarters(c);
      const cols = q.reduce((n, p) => n + (p.x1 - p.x0 + 1) * (p.z1 - p.z0 + 1), 0);
      expect(cols).toBe((c.x1 - c.x0 + 1) * (c.z1 - c.z0 + 1));
    }
  });
});

describe('the chart rose', () => {
  test('lies flat and faces up', async () => {
    const { roseMesh } = await import('./rose');
    const m = roseMesh();
    expect(validateMesh(m)).toEqual([]);
    let down = 0;
    for (let i = 1; i < m.normal.length; i += 3) if (m.normal[i]! < 0.99) down++;
    expect(down).toBe(0);
  });
});
