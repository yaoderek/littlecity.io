// (Fighting 25) The Drowned Cathedral's prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FULL } from '../../../../../../tests/helpers/tier';
import fight from './cathedral-fight.scene';
import won from './cathedral-won.scene';

describe('the Drowned Cathedral: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([
    [fight, { verse: 0, rung: false, singers: [0, 0, 0, 0, 0] }],
    [won, { verse: 2, rung: true, singers: [1, 1, 0.99, 1, 1] }],
  ] as const)('%# opens at her helm, its verse as told', (scene, bag) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const c = (JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, unknown> }).content;
    expect(c['cathedral-fight']).toMatchObject(bag);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
