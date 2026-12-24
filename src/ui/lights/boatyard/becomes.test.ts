// (Home 30) A Dock held against a Boatyard says what it makes there, as against a shipyard.
import { expect, test } from 'vitest';
import { key } from '@/core/grid';
import { boatyardBecomes } from './card';

test('the level the Docks in hand make and its boats, or how many more; nothing away from it, at its top or with its slip broken', () => {
  const y = { slip: 1, more: 3, onto: [key(12, 0, 5)], pieces: [{ kind: 'slip', cols: [{ x: 10, z: 5 }, { x: 11, z: 5 }], y: 0, dx: 0, dz: 1, n: 1, x: 10, z: 5 }] } as unknown as Parameters<typeof boatyardBecomes>[0][number];
  expect(boatyardBecomes([y], 'dock', 13, 5)).toBe('boatyard.becomes-more');
  expect(boatyardBecomes([y], 'dock', 9, 5, 3)).toBe('boatyard.becomes');
  expect(boatyardBecomes([y], 'dock', 20, 5)).toBeNull();
  expect(boatyardBecomes([y], 'house', 13, 5)).toBeNull();
  expect(boatyardBecomes([{ ...y, more: null }], 'dock', 13, 5)).toBeNull();
  expect(boatyardBecomes([{ ...y, slip: 0 }], 'dock', 13, 5)).toBeNull();
});
