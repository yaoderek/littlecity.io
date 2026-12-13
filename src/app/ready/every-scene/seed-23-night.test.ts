import { expect, test } from 'vitest';
import { readyScene } from '../../lights-ready';

// The first night on seed 23 has its house: the landing's first roof stands (it did not on landing 1).
test('seed 23, night: the first house stands', () => {
  expect(readyScene('night', 23, 1_800_000_000_000).at.get('h1')?.length).toBe(4);
}, 60_000);
