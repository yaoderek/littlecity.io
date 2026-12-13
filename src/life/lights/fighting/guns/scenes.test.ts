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
  test('gun-chase: the long gun and the bow chaser fitted, the sloop laid', () => {
    const s = open('gun-chase');
    expect(s.content.gun).toMatchObject({ fitted: true, fits: { first: ['bow-chaser'] } });
    expect(JSON.stringify(s.content.sloop)).toContain('scene');
  });

  test('gun-swivel: the long gun and the swivel fitted, the sloop laid', () => {
    const s = open('gun-swivel');
    expect(s.content.gun).toMatchObject({ fitted: true, fits: { first: ['swivel'] } });
    expect(JSON.stringify(s.content.sloop)).toContain('scene');
  });

  test('power-fog: a fog on the water and one held', () => {
    const s = open('power-fog');
    expect(s.content['@powers']).toMatchObject({ held: { fog: 1 } });
    expect(s.content['@powers']!.fogs).toHaveLength(1);
  });

  test('power-wave: the sloop caught by a wave, one held', () => {
    const s = open('power-wave');
    expect(s.content['@powers']).toMatchObject({ held: { wave: 1 } });
    expect(Object.keys(s.content['@powers']!.late)).toHaveLength(1);
  });

  test('power-stone: a Big One held, the stone not broken by one dropped 10 columns off', () => {
    const s = open('power-stone');
    expect(s.powers['big-one']).toBe(1);
    expect(s.content['@powers']!.broken).toEqual([]);
  });
});
