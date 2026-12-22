// (Fighting 25) The Floating Isles' prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FULL } from '../../../../../../tests/helpers/tier';
import fight from './floating-isles-fight.scene';
import won from './floating-isles-won.scene';

describe('the Floating Isles: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([
    [fight, [0, 0, 0, 0, 0]],
    [won, [0.97, 1, 0, 0, 1]],
  ] as const)('%# opens at her helm, its chains as told', (scene, chains) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const c = (JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, { chains?: number[] }> }).content;
    expect(c['floating-isles-fight']?.chains).toEqual(chains);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
