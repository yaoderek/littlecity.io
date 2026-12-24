// The scenes of the Shop’s new things, opened as the shell opens it (Sea 43).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import belt from './belt.rules';
import aid from './shop-aid.scene';
import hull from './shop-hull.scene';
import fight from './shop-new.scene';
import shop from '../shop.rules';

beforeAll(async () => {
  await loadContentRules();
});

describe('the scenes of the Shop’s new things', () => {
  test.each([
    { scene: fight, on: ['kitesail', 'grapnel', 'mines', 'smoke'], store: 'decoy', dye: 1 },
    { scene: aid, on: ['anchor', 'bell', 'decoy', 'rocket'], store: 'oars', dye: 4 },
    { scene: hull, on: ['oars', 'ram', 'maiden', 'keel'], store: 'bell', dye: 3 },
  ] as const)('$scene.id: her galleon at the helm, four new things on her, the rest in her store, her sails dyed', { timeout: 120_000 }, ({ scene, on, store, dye }) => {
    const now = 1_700_000_000_000, r = readyScene(scene.from, 7, now, [], scene);
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), now, foundRules());
    const sh = contentOf(e, shop)!, her = e.ships().find((s) => s.kind === 'galleon')!;
    expect(sh.on(her.id)).toEqual(on);
    expect(sh.stock(store)).toBe(1);
    expect(sh.look(her.id).dye).toBe(dye);
    expect((r.boot.state as { voyage?: { craft?: unknown } }).voyage?.craft).toBe(her.id);
    expect(contentOf(e, belt)!.below).toHaveLength(1);
    expect(r.up).toBeTypeOf('function');
  });
});
