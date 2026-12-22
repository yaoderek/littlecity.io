import { describe, expect, it } from 'vitest';
import { createLead, HELP, helpFoe, wordsIn } from './aim-help';

const her = { x: 0, z: 0 };
const foe = (id: string, x: number, z = 0, reach = 10) => ({ id, x, z, reach });

describe("the Fire button's aim help", () => {
  it('takes the nearest foe in reach, and none past it', () => {
    expect(helpFoe([foe('a', 8), foe('b', 5), foe('c', 30)], her, null, null)).toBe('b');
    expect(helpFoe([foe('c', 11)], her, null, null)).toBeNull();
  });
  it('stays on the foe it is on while held, a little past the reach, then lets it go', () => {
    expect(helpFoe([foe('a', 10 + HELP.slack - 0.1), foe('b', 5)], her, null, 'a')).toBe('a');
    expect(helpFoe([foe('a', 10 + HELP.slack + 0.1), foe('b', 5)], her, null, 'a')).toBe('b');
  });
  it('goes first to the foe the player tapped', () => {
    expect(helpFoe([foe('a', 9), foe('b', 5)], her, 'a', 'b')).toBe('a');
  });
  it('leads a foe that sails on by where it will be, and forgets one that jumped', () => {
    const lead = createLead();
    for (let i = 0; i <= 120; i++) lead.step(1 / 60, [{ id: 'a', x: (i / 60) * 3, z: 0 }]);
    const at = lead.at({ id: 'a', x: 6, z: 0 }, 2);
    expect(at.x).toBeGreaterThan(11.5);
    expect(at.x).toBeLessThan(12.1);
    lead.step(1 / 60, [{ id: 'a', x: 90, z: 0 }]);
    expect(lead.at({ id: 'a', x: 90, z: 0 }, 2).x).toBe(90);
    expect(lead.at({ id: 'nobody', x: 1, z: 2 }, 2)).toEqual({ x: 1, z: 2 });
  });
  it('counts words as a reader does, numbers aside', () => {
    expect(wordsIn('Too close for the mortar')).toBe(5);
    expect(wordsIn('Relight · 800 gold')).toBe(2);
    expect(wordsIn('撒网')).toBeGreaterThan(0);
  });
});
