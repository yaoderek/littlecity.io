// (Fighting 39) When what it stands on goes, it falls: the rule itself, as a blast goes by it and as an old save opens.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { CELL_H, edgeKey, key, setMapSize } from '@/core/grid';
import { withDamage } from '@/gen/damage/damage';
import { allGenerators, allParts } from '@/gen/discover';
import { createMischiefEngine } from '@/life/mischief/engine';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { LIFTED, packRuin, ruinStage } from './damage';
import { hanging, settled } from './stands';
import { applyEdit, emptyWorld } from './world';

beforeAll(() => setMapSize(96));
afterAll(() => setMapSize(48));

/** Two marble blocks with a house and a flag over them, and another tower of it beside, a flag on its top. */
function town() {
  const t = flatTerrain(3), b = new TownBuilder(emptyWorld(3), t);
  const y = 1;
  b.block('marble', 20, y, 20).block('marble', 20, y + 1, 20).block('house', 20, y + 2, 20).block('flag', 20, y + 3, 20);
  b.block('marble', 40, y, 40).block('flag', 40, y + 1, 40);
  return { w: b.world, t, y };
}

describe('nothing hangs in the air', () => {
  test('a block blown out brings down what stood on it, whatever it is, and nothing further off', () => {
    const { w, t, y } = town();
    const e = createMischiefEngine(1);
    e.sync(resolveShape(w, t));
    e.applyDamage(key(20, y, 20), 'blast', 3);
    let next = w;
    for (const edit of e.takeEdits()) next = applyEdit(next, t, edit);
    for (let k = 0; k < 4; k++) expect(ruinStage(next.blocks.get(key(20, y + k, 20))!.ruin)).toBe(3);
    expect(next.blocks.get(key(40, y + 1, 40))!.ruin).toBeUndefined();
    expect(hanging(next, t)).toEqual([]);
    expect(e.takeFallen().length).toBe(2);
  });

  test('a save from before, with a house and a flag over rubble, opens with them down; a whole one is the same world', () => {
    const { w, t, y } = town();
    expect(settled(w, t)).toBe(w);
    const blocks = new Map(w.blocks);
    for (const k of [0, 1]) blocks.set(key(20, y + k, 20), { ...blocks.get(key(20, y + k, 20))!, ruin: packRuin({ stage: 3, cause: 'blast' }) });
    const old = { ...w, blocks };
    expect(hanging(old, t).length).toBe(1);
    const opened = settled(old, t);
    expect(hanging(opened, t)).toEqual([]);
    expect(ruinStage(opened.blocks.get(key(20, y + 3, 20))!.ruin)).toBe(3);
  });

  test('what is drawn of a ruin comes down too: a pillar high on a column, and a fenced garden over a deck that is gone or was lifted out', () => {
    const t = flatTerrain(3), b = new TownBuilder(emptyWorld(3), t);
    for (let y = 1; y < 12; y++) b.block(y % 3 === 2 ? 'marble' : 'pillar', 20, y, 20);
    b.block('marble', 40, 1, 40).block('marble', 40, 2, 40).block('marble', 40, 3, 40);
    b.edit({ type: 'placeFloor', cell: key(40, 4, 40), floor: 'garden' });
    for (const side of ['E', 'S'] as const) b.edit({ type: 'placeEdge', edge: edgeKey(40, 4, 40, side), kind: 'fence' });
    for (const ruin of [packRuin({ stage: 3, cause: 'blast' }), LIFTED]) {
      const world = { ...b.world, blocks: new Map([...b.world.blocks].map(([c, q]) => [c, { ...q, ruin }])) };
      const plan = resolveShape(world, t), gen = withDamage(allGenerators());
      for (const s of plan.structures.values()) {
        const p = gen.build(s, plan, allParts()).mesh.position;
        if (s.kind === 'garden' || s.kind === 'fence') expect(p.length, s.kind).toBe(0);
        // (The column stood twelve levels high.)
        for (let i = 1; i < p.length; i += 3) expect(p[i]!, s.kind).toBeLessThan(5 * CELL_H);
      }
    }
  });
});
