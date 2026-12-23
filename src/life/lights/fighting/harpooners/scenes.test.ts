// (Fighting 27) The Harpooners' prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FULL } from '../../../../../tests/helpers/tier';
import hers from './harpoon-hers.scene';
import drag from './harpooner-drag.scene';
import pack from './harpooner-pack.scene';
import won from './harpooner-won.scene';
import one from './harpooner.scene';

describe('the Harpooners: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([one, drag, pack, won, hers])('$id opens at her helm, the hunt dealt', (scene) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const e = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: unknown[]; content: Record<string, Record<string, unknown> & { prepared?: { name: string } }> };
    const c = e.content;
    if (scene === hers) {
      expect(c.harpooners?.harpoon).toBe(true);
      expect(c.deck?.prepared).toBeUndefined();
    } else {
      expect(c.deck?.prepared?.name).toBe('harpooners');
      expect(c.harpooners?.prep).toBe({ harpooner: 'near', 'harpooner-drag': 'drag', 'harpooner-pack': 'pack', 'harpooner-won': 'won' }[scene.id]);
    }
    expect(e.ships).toHaveLength(scene === pack ? 5 : 1);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
