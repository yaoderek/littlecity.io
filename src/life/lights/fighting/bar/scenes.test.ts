// (Fighting 24) The health bar's prepared scenes open as the shell opens them.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import krakenBar from './kraken-bar.scene';
import patrolBar from './patrol-bar.scene';
import twoBars from './two-bars.scene';
import { FULL } from '../../../../../tests/helpers/tier';

type Saved = { content: { deck?: { prepared?: { name: string } }; kraken?: { prep?: string }; 'grey-navy'?: unknown; 'red-pair'?: unknown } };

describe('the health bar: scenes', () => {
  beforeAll(async () => {
    await loadContentRules();
  });
  test.runIf(FULL).each([krakenBar, patrolBar, twoBars])('$id opens at her helm with its foe', (scene) => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    const c = (JSON.parse(JSON.stringify(r.boot.state.empire)) as Saved).content;
    if (scene === patrolBar) expect(c['grey-navy']).toBeTruthy();
    else expect(c.deck?.prepared?.name).toBe('kraken');
    if (scene === krakenBar) expect(c.kraken?.prep).toBe('half');
    if (scene === twoBars) expect(c['red-pair']).toBeTruthy();
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
  });
});
