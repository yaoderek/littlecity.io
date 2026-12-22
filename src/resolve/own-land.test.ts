// Platform 33: a district's land reads as the whole map's tables with only its own columns on them, however many
// districts are read in between, and what its rules worked out can be let go and asked again.
import { afterEach, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { defineFact } from './facts/api';
import { distToFloor } from './facts/distance.fact';
import { joinedValue, letFactsGo } from './district-work';
import { resolveShape } from './index';
import { joinables } from './joined';
import { ownLand } from './own-land';

afterEach(() => setMapSize(48));

describe("a district's own land", () => {
  test('reads as its own columns and open sea, laid out again after others were read', () => {
    setMapSize(256);
    const { terrain } = generateOneWorld(3, 256);
    const lands = Array.from({ length: 7 }, (_, p) => ownLand(terrain, Int32Array.from({ length: 9000 }, (_, k) => k * 7 + p)));
    for (let round = 0; round < 2; round++) {
      lands.forEach((land, p) => {
        const { height, material } = land;
        for (let i = 0; i < 65536; i++) {
          const its = i % 7 === p && i < 63000;
          if (height[i] !== (its ? terrain.height[i] : 0) || material[i] !== (its ? terrain.material[i] : 0)) throw new Error(`column ${i} of ${p}`);
        }
      });
      // Only the last few keep their tables.
      expect(lands.map((l) => l.laidOut)).toEqual([false, false, false, true, true, true, true]);
    }
  });

  test('facts let go are worked out again the same, and those the world asked for are kept', () => {
    setMapSize(256);
    const ow = generateOneWorld(3, 256);
    const plan = resolveShape(ow.world, ow.terrain);
    let made = 0;
    const counted = defineFact('counted', () => ++made);
    const before = distToFloor(plan.facts), joined = joinables().map((f) => joinedValue(plan, f));
    expect(plan.facts.get(counted)).toBe(1);
    letFactsGo(plan);
    letFactsGo(plan);
    expect(plan.facts.get(counted)).toBe(2);
    joinables().forEach((f, i) => expect(plan.facts.get(f), f.factName).toBe(joined[i]));
    expect(plan.facts.shape).toBe(plan);
    const after = distToFloor(plan.facts);
    for (let i = 0; i < 65536; i += 13) expect(after.at(i % 256, i >> 8)).toBe(before.at(i % 256, i >> 8));
  });
});
