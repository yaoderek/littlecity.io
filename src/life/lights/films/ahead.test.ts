// What a film will show from far off is asked for before it is seen (Platform 38).
import { describe, expect, it } from 'vitest';
import { SLOTS } from '@/world/big/chart';
import { Ahead, shownIn } from './ahead';
import type { Shot } from './shots';

describe('(Platform 38) what a film is about to show', () => {
  it('is the wonder its eye looks to, not the one behind it', () => {
    const s = SLOTS[0]!, off = s.across / 2 + 80;
    const shot = (ahead: number): Shot[] => [{ till: 3, from: { eye: [0, 8, 0], at: [0, 8, ahead], fov: 40 }, to: { eye: [0, 8, 0], at: [0, 8, ahead], fov: 40 } }];
    // Heading 0 is toward −z: she lies south of it, her bow to it.
    const f = { x: s.x, z: s.z + off, heading: 0, side: 1 as const };
    expect(shownIn(shot(50), f, 1.6).map((o) => o.id)).toContain(s.id);
    expect(shownIn(shot(-50), f, 1.6).map((o) => o.id)).not.toContain(s.id);
  });
  it('is asked for one after another, the next once the last is whole', () => {
    const asked: number[] = [];
    let whole = false;
    const view = { expectAt: (x: number) => void asked.push(x), expectWhole: () => whole };
    const a = new Ahead([1, 2].map((x) => ({ id: `${x}`, x, z: 0, reach: 10, at: 0 })));
    a.step(view);
    a.step(view);
    expect(asked).toEqual([1]);
    whole = true;
    a.step(view);
    a.step(view);
    expect(asked).toEqual([1, 2]);
    a.step(undefined);
  });
});
