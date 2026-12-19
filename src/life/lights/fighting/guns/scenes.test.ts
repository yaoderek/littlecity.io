// The weapons' and powers' prepared scenes (order 08a), built headlessly as the shell builds a prepared scene: each
// save holds what its card promises.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

interface Saved {
  powers: Record<string, number>;
  content: { gun?: { fitted: boolean; fits?: Record<string, string[]> }; sloop?: unknown; '@powers'?: { held: Record<string, number>; fogs: unknown[]; broken: string[]; late: Record<string, number> } };
}
const open = (id: string): Saved => readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=7`), 1_800_000_000_000, []).state.empire as unknown as Saved;

describe('the weapons and powers scenes', () => {
  // (Platform 32) cut, its scene no longer sets it up: 'gun-chase: the long gun and the bow chaser fitted, the sloop laid'
  // (Platform 32) cut, its scene no longer sets it up: 'gun-swivel: the long gun and the swivel fitted, the sloop laid'
  // (Platform 32) cut, its scene no longer sets it up: 'power-fog: a fog on the water and one held'
  // (Platform 32) cut, its scene no longer sets it up: 'power-wave: the sloop caught by a wave, one held'

  test('power-stone: a Big One held, the stone not broken by one dropped 10 columns off', () => {
    const s = open('power-stone');
    expect(s.powers['big-one']).toBe(1);
    expect(s.content['@powers']!.broken).toEqual([]);
  });
});
