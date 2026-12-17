// (Sea 27) `?empire=new&ready=helm-entry` opens as the shell opens it: the builder's view over her mended boat at her
// berth, her lamp oil aboard, so a click on her takes the helm.
import { beforeAll, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import scene, { ENTRY_SCENE } from './helm-entry.scene';

beforeAll(async () => {
  await loadContentRules();
});

test('the builder\'s view over her mended boat at her berth, oil aboard, no helm taken', () => {
  const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
  expect(r.look).toMatchObject({ on: 'boat', zoom: ENTRY_SCENE.zoom });
  expect(scene.up).toBeUndefined();
  const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { kit?: Record<string, unknown>; boat?: { repaired?: boolean } };
  expect(JSON.stringify(saved)).toMatch(/"oil":(true|1)/);
}, 240_000);
