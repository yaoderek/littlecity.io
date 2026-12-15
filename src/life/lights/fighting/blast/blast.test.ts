// One blast (Slice 02): her ball on a tower of blocks at range comes down on it, and the blast breaks it.

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { defineRules } from '@/empire/lights/shared/content';
import { createMischiefEngine } from '@/life/mischief/engine';
import { resolveShape } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { ruinStage } from '@/world/damage';
import { applyEdit, emptyWorld } from '@/world/world';
import { gunSea, HER, off } from '../guns/sea';
import { shotOf, SHOT } from './arc';

describe('a shot on blocks', () => {
  test('her ball laid past a tower at range comes down on the tower, and the blast breaks it', () => {
    // A stone tower four storeys high, 11.5 columns off her, on flat land; she aims just past it.
    const terrain = flatTerrain(3);
    const b = new TownBuilder(emptyWorld(3), terrain);
    b.tower(20, 10, { floors: 4, color: 1 });
    let world = b.world;
    const at = shotOf(world, 8.5, 10.5, 21.5, 10.5);
    expect(at).not.toBeNull();
    expect(Math.floor(at!.x)).toBe(20);
    expect(at!.u).toBeGreaterThan(0.8);
    expect(at!.u).toBeLessThan(1);

    const engine = createMischiefEngine(1);
    engine.sync(resolveShape(world, terrain));
    engine.blast([at!.x, at!.y, at!.z], SHOT.power);
    for (const e of engine.takeEdits()) world = applyEdit(world, terrain, e);
    // The storey it struck is rubble, and the storeys on it fall with it.
    for (let y = 1; y <= 4; y++) expect(ruinStage(world.blocks.get(key(20, y, 10))?.ruin)).toBe(3);
    // Rubble stops no ball: the next one flies on to where it was laid.
    expect(shotOf(world, 8.5, 10.5, 21.5, 10.5)).toBeNull();
  });

  test('a ball over open water meets nothing; one into a tall wall stops at it; the lob clears a low one', () => {
    const wall: [number, Block][] = [0, 1, 2, 3, 4, 5].map((y) => [key(15, y, 10), { kind: 'wall', color: 0, rot: 0, seq: y + 1 }]);
    const low: [number, Block][] = [0, 1, 2].map((y) => [key(15, y, 30), { kind: 'wall', color: 0, rot: 0, seq: y + 10 }]);
    const w: World = { ...emptyWorld(3), blocks: new Map([...wall, ...low]) };
    expect(shotOf(w, 8.5, 20.5, 19.5, 20.5)).toBeNull();
    const s = shotOf(w, 8.5, 10.5, 19.5, 10.5)!;
    expect(Math.floor(s.x)).toBe(15);
    // (2026-12-15, Derek: the ball ran too flat and came down short on a low wall before the circle.)
    expect(shotOf(w, 8.5, 30.5, 19.5, 30.5)).toBeNull();
  });

  test('a ball meets the land: it comes down on a hill in its way, never through it', () => {
    // A ridge six cells high across columns 14 to 15; the sea either side.
    const ground = (x: number) => (x === 14 || x === 15 ? 6 : 0);
    const s = shotOf(null, 8.5, 10.5, 19.5, 10.5, undefined, undefined, ground)!;
    expect(s).not.toBeNull();
    expect(Math.floor(s.x)).toBe(14);
    expect(shotOf(null, 8.5, 10.5, 12.5, 10.5, undefined, undefined, ground)).toBeNull();
  });

  test("her gun's fall on a tower is on the blocks: it has a height, and comes down sooner", () => {
    // A tower 11 columns off her bow, in the rules' own world; her hand fires just past it.
    const blocks = new Map<number, Block>();
    for (let y = 0; y < 4; y++) blocks.set(key(HER.x, y, HER.z - 11), { kind: 'tower', color: 1, rot: 0, seq: y + 1 });
    const world: World = { ...emptyWorld(3), blocks };
    const land = defineRules({
      name: 'tower-land',
      read: () => ({}),
      install({ ctx }) {
        ctx.world = world;
        return {};
      },
    });
    const sea = gunSea({ more: [land] });
    sea.put(off(90, 30));
    sea.run(0.2);
    expect(sea.g.fireAt(off(0, 12))).toBe(true);
    const ball = sea.g.balls[0]!;
    expect(ball.y).toBeDefined();
    expect(Math.floor(ball.z)).toBe(HER.z - 11);
    sea.run(2);
    const fall = sea.g.falls.at(-1)!;
    expect(fall.y).toBeDefined();
    expect(Math.floor(fall.z)).toBe(HER.z - 11);
  });
});
