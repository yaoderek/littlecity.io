// Archers (09a): 1,500 gold, 6 people, 90 s; at home the defences' `archers-home`; ashore 6 men who fell from
// 4 columns off (the ground fight's tests show they are not felled while another squad of hers is met).
import { beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import ground from '../ground.rules';
import { squadNamed } from '../squads';
import { withBarracks } from '../testing';
import archers from './archers.rules';

beforeAll(async () => {
  await loadContentRules();
});

describe('archers', () => {
  test('its numbers', () => {
    expect(squadNamed('archers')).toBe(archers);
    expect(archers).toMatchObject({ price: 1500, people: 6, seconds: 90, home: 'archers', ashore: { men: 6, shoots: { reach: 4 } } });
  });

  test('trained by name; ready at home it is an archers piece where its barracks stands', () => {
    const { e, at } = withBarracks(1500, [ground]);
    const g = contentOf(e, ground)!;
    const [b] = e.barracks();
    expect(g.canTrain(b!.key, 'spears')).toBe(false);
    expect(g.train(b!.key, 'archers')).toBe(true);
    play(e, 91, at);
    expect(e.squads()[0]!.state).toBe('ready');
    expect(g.homePieces((k) => (k === b!.key ? { x: 5, z: 7 } : null))).toEqual([{ kind: 'archers', x: 5, z: 7 }]);
  });
});
