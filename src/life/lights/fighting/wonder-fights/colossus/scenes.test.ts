// (Fighting 25) The Colossus's prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FULL } from '../../../../../../tests/helpers/tier';
import ankles from './colossus-ankles.scene';
import fight from './colossus-fight.scene';
import won from './colossus-won.scene';

describe('the Colossus: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([
    [fight, 0, 0],
    [ankles, 0, 1],
    [won, 1, 0.97],
  ] as const)('%# opens at her helm, its chains as told', (scene, west, wrist) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const c = (JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, { chains?: Record<string, number> }> }).content;
    expect(c['colossus-fight']?.chains).toMatchObject({ west, wrist });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
