// Ladders (09a): 1,200 gold, 6 people, 90 s; nothing at home; ashore 6 men, over a timber wall in 10 s and the gate
// open from inside 10 s later.
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import ground from '../ground.rules';
import { SQUADS_BAG, squadNamed } from '../squads';
import { withBarracks } from '../testing';
import ladders from './ladders.rules';

beforeAll(async () => {
  await loadContentRules();
});

describe('ladders', () => {
  test('its numbers', () => {
    expect(squadNamed('ladders')).toBe(ladders);
    expect(ladders).toMatchObject({ price: 1200, people: 6, seconds: 90, home: null, ashore: { men: 6, ladders: { over: 10, opens: 10 } } });
  });

  test('trained by name in 90 s, its kind saved; nothing at home', () => {
    const { e, at } = withBarracks(1300, [ground]);
    const g = contentOf(e, ground)!;
    const [b] = e.barracks();
    expect(g.canTrain(b!.key, 'ladders')).toBe(true);
    const before = (e.snapshot() as { gold: number }).gold;
    expect(g.train(b!.key, 'ladders')).toBe(true);
    const id = e.squads()[0]!.id;
    expect((e.snapshot() as { gold: number }).gold).toBe(before - 1200);
    const t = play(e, 89, at);
    expect(e.squads()[0]!.state).toBe('training');
    play(e, 2, t);
    expect(e.squads()[0]!.state).toBe('ready');
    expect(g.kindOf(id)).toBe('ladders');
    expect(((e.snapshot() as { content: Record<string, { kinds: Record<string, string> }> }).content[SQUADS_BAG]!.kinds)[id]).toBe('ladders');
    expect(g.homePieces(() => ({ x: 0, z: 0 }))).toEqual([]);
  });
});
