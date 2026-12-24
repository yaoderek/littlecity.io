// (Slice 06) The evening a film brings is the picture's alone: the game's own hour is never touched, and none is left behind.
import { afterEach, describe, expect, it } from 'vitest';
import { timeAt } from '@/life/signals';
import { eveningOf, setEvening } from './evening';

afterEach(() => setEvening(0));
describe('the evening of a film', () => {
  const day = timeAt(0.3, 5);
  it('none told: the time itself', () => {
    expect(day.part).toBe('day');
    expect(eveningOf(day)).toBe(day);
    const before = JSON.stringify(eveningOf(day));
    setEvening(0.6);
    expect(JSON.stringify(eveningOf(day))).not.toBe(before);
    setEvening(0);
    expect(JSON.stringify(eveningOf(day))).toBe(before);
  });
  it('leaves the game’s clock as it was', () => {
    const was = JSON.stringify(day);
    setEvening(1);
    eveningOf(day);
    expect(JSON.stringify(day)).toBe(was);
  });
});
