// (Fighting 24) The serpent's prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FULL } from '../../../../../tests/helpers/tier';
import coil from './serpent-coil.scene';
import won from './serpent-won.scene';
import up from './serpent.scene';

describe('the serpent: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([up, coil, won])('$id opens at her helm with the serpent dealt', (scene) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const c = (JSON.parse(JSON.stringify(r.boot.state.empire)) as { content: Record<string, Record<string, unknown> & { prepared?: { name: string } }> }).content;
    expect(c.deck?.prepared?.name).toBe('serpent');
    expect(c.serpent?.prep).toBe(scene === coil ? 'coil' : scene === won ? 'won' : undefined);
    // (The kraken's own line never talks over it.)
    expect(c.kraken?.warned).toBe(true);
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
