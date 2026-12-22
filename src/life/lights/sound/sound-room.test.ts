// The sound room opens as the shell opens it (src/app/lights-ready.ts `readyScene`), and its page has every sound.
import { beforeAll, expect, test } from 'vitest';
import { readyScene, FOUND } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import scene from './sound-room.scene';

beforeAll(async () => void (await loadContentRules()));

test('sound-room: found by its address, made from the voyage’s scene, the camera left where it was', () => {
  expect(FOUND.some((s) => s.id === 'sound-room')).toBe(true);
  const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
  const plain = readyScene(scene.from, 7, 1_700_000_000_000, []);
  expect(r.look).toEqual(plain.look);
  expect(typeof r.up).toBe('function');
});
