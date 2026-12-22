// (Fighting 25) In a great fight only the fight speaks.
import { describe, expect, test } from 'vitest';
import type { LifeStage } from '@/life/api';
import { hushed, hushPassing, passLine, setPassing } from '../../tag/passing';
import { ofTheFight } from './quiet.show';

describe('in a great fight', () => {
  test('the sea\'s passing lines are quiet, the fight\'s own are not, and a raid\'s hush is its own', () => {
    const stage = {} as LifeStage, said: string[] = [];
    setPassing(stage, (l) => void said.push(l.key));
    let on = true, raid = false;
    hushPassing(stage, (key) => on && !ofTheFight(key), 'fight');
    hushPassing(stage, () => raid);
    for (const key of ['sealife-whale', 'sea-told', 'kraken-nospear', 'serpent', 'isles', 'sea-duel-sunk']) passLine(stage, { key, text: key });
    expect(said).toEqual(['kraken-nospear', 'serpent', 'isles', 'sea-duel-sunk']);
    raid = true;
    expect(hushed(stage, 'serpent')).toBe(true);
    [raid, on] = [false, false];
    passLine(stage, { key: 'sea-told', text: '' });
    expect(said.at(-1)).toBe('sea-told');
    hushPassing(stage, null, 'fight');
    hushPassing(stage, null);
    expect(hushed(stage, 'sea-told')).toBe(false);
  });
});
