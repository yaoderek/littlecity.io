// The first dawn's prepared scene (Platform 09b) opens as the shell opens it: the sky in the last of the first night,
// first light a few seconds on.
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { readyBoot } from '../lights-ready';
import { skyNow } from '../lights';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test('first-dawn: the night nearly over, first light a few seconds on', () => {
  const boot = readyBoot(new URLSearchParams('empire=new&ready=first-dawn'), 1_800_000_000_000, []);
  let phase = (boot.state.sky as { phase: number }).phase;
  expect(skyNow(phase).part).toBe('night');
  // The sky's loop is a town day of 480 s: 20 s on, it is dawn.
  phase = (phase + 20 / 480) % 1;
  expect(skyNow(phase).part).toBe('dawn');
});
