// (World 13b) The Iron City's ironworks: sound drawings, and every piece stands on a block the city really has (the
// block a blast breaks to bring it down).
import { describe, expect, test } from 'vitest';
import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { findDuplicateFaces, validateMesh } from '@/gen/checks';
import { triangleCount } from '@/gen/mesh';
import { makeIronCity } from '../../wonders/iron-city';
import { chimneys, CLOCK, cranes, SEA_GATE } from '../../wonders/iron-city.plan';
import { onOwnMap } from '../../wonders/kit';
import { clockMesh, craneMesh, gateBridgeMesh, gateGrilleMesh, stackMesh } from './iron-works.meshes';
import { ironWorks } from './iron-works.show';

describe('the Iron City’s ironworks', () => {
  test('its drawings are sound, no face lying in another, each a few hundred triangles', () => {
    const all = { stack: stackMesh(12.8), 'short stack': stackMesh(10.4), crane: craneMesh(8.4), clock: clockMesh(CLOCK.r), gate: gateBridgeMesh(SEA_GATE.span, 1.1), grille: gateGrilleMesh(SEA_GATE.span, 9.85) };
    for (const [name, mesh] of Object.entries(all)) {
      expect(validateMesh(mesh), name).toEqual([]);
      expect(findDuplicateFaces(mesh), name).toBe(0);
      expect(triangleCount(mesh), name).toBeLessThan(1600);
    }
  });

  test('eight stacks, eight cranes, four clock faces, the sea gate and its portcullis: each on a block of the city', () => {
    const w = makeIronCity();
    const blocks = onOwnMap(w.across, () => new Map<string, string>(w.blocks.map(([c, b]) => [`${keyX(c)},${keyY(c)},${keyZ(c)}`, b.kind])));
    const works = ironWorks();
    expect(works).toHaveLength(chimneys().length + cranes().length + 4 + 2);
    expect([chimneys().length, cranes().length]).toEqual([8, 8]);
    for (const p of works) {
      for (const on of [p.on, ...(p.also ?? [])]) expect(blocks.get(on.join(',')), `the block at ${on.join(',')}`).toBe('marble');
      // Its foot is on that block's top, or (the clock, the gate) at its side.
      expect(p.y).toBeGreaterThanOrEqual(p.on[1] * CELL_H - 0.2);
    }
    // The portcullis alone goes with the boom.
    expect(works.filter((p) => p.boom)).toHaveLength(1);
    // A stack's top (where its smoke comes out) is well over the inner wall's walk (level 18), a crane's jib over the outer wall's.
    for (const c of chimneys()) expect(c.top).toBeGreaterThanOrEqual(20);
  });
});
