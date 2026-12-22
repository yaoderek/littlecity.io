// Platform 14c: a prepared scene works its world out district by district (src/app/lights-ready.ts Stage), then
// hands the world to the game, which used to work every district out again (1.7 s of a ready scene's start).
// The scene's resolver lends what it worked out; the game's, made next over the same island, takes it: the
// very same districts, dressed as they were, nothing worked out again. Taken once, and only with the same options.
import { afterEach, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { createDistrictResolver, districtsDressed, districtsShaped, setDressFocus } from './districts';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

describe('a ready scene lends its districts to the game (Platform 14c)', () => {
  test('the next resolver over the island takes them as they are, once', () => {
    setMapSize(256);
    const ow = generateOneWorld(3, 256);
    const scene = createDistrictResolver(ow.terrain, {}, true);
    const shape = scene.update(ow.world);
    const dressing = scene.poll()!.dressing;

    // Other options: nothing is taken (and it stays lent).
    const phone = createDistrictResolver(ow.terrain, { maxTier: 1 });
    const other = phone.update(ow.world);
    expect([...other.structures.values()].some((s) => shape.structures.get(s.id) === s)).toBe(false);

    const shaped = districtsShaped();
    const game = createDistrictResolver(ow.terrain);
    const mine = game.update(ow.world);
    expect(districtsShaped()).toBe(shaped);
    // The very same structures, and nothing dressed again.
    expect(mine.structures.size).toBe(shape.structures.size);
    for (const [id, s] of mine.structures) expect(s).toBe(shape.structures.get(id));
    const n = districtsDressed();
    const got = game.poll()!.dressing;
    expect(districtsDressed()).toBe(n);
    expect(got.props.map((p) => p.id).sort()).toEqual(dressing.props.map((p) => p.id).sort());

    // Taken once: a third resolver works it all out again.
    const again = createDistrictResolver(ow.terrain).update(ow.world);
    expect(districtsShaped()).toBeGreaterThan(shaped);
    expect([...again.structures.values()].some((s) => shape.structures.get(s.id) === s)).toBe(false);
  }, 60_000);
});
