// No raid while she fights (Fighting, order 05b): the holds the duel's show keeps on the raids.

import { describe, expect, it } from 'vitest';
import { FIGHT_OVER, holdRaids, type Holds } from './duel.show';

function fake(): { calls: [string, boolean][]; holdRaids(why: string, on: boolean): void } {
  const calls: [string, boolean][] = [];
  return { calls, holdRaids: (why, on) => void calls.push([why, on]) };
}
const fresh = (): Holds => ({ helm: false, fight: false, quiet: 0 });
const idle = { helm: false, shot: false, pressed: false };

describe('holdRaids', () => {
  it('holds for the helm while a helm is taken, said once each way', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, idle);
    expect(e.calls).toEqual([]);
    holdRaids(e, h, 0.1, { ...idle, helm: true });
    holdRaids(e, h, 0.1, { ...idle, helm: true });
    expect(e.calls).toEqual([['helm', true]]);
    holdRaids(e, h, 0.1, idle);
    expect(e.calls).toEqual([['helm', true], ['helm', false]]);
  });

  it("holds for the fight from a foe's first shot, not from its ring", () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: false, pressed: true });
    expect(e.calls).toEqual([['helm', true]]);
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    expect(e.calls).toEqual([['helm', true], ['fight', true]]);
  });

  it('keeps the fight held while a foe bears, and lifts it FIGHT_OVER seconds after the last one stopped', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    for (let t = 0; t < 30; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: true });
    expect(h.fight).toBe(true);
    for (let t = 0; t < FIGHT_OVER - 0.5; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(true);
    // (A ring again before the time is up: the quiet starts over.)
    holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: true });
    for (let t = 0; t < FIGHT_OVER - 0.5; t += 0.5) holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(true);
    holdRaids(e, h, 0.5, { helm: true, shot: false, pressed: false });
    expect(h.fight).toBe(false);
    expect(e.calls).toEqual([['helm', true], ['fight', true], ['fight', false]]);
  });

  it('the fight outlasts the helm: leaving the helm under fire lifts only the helm', () => {
    const e = fake(), h = fresh();
    holdRaids(e, h, 0.1, { helm: true, shot: true, pressed: true });
    holdRaids(e, h, 0.1, { helm: false, shot: false, pressed: true });
    expect(e.calls).toEqual([['helm', true], ['fight', true], ['helm', false]]);
    expect(h.fight).toBe(true);
  });
});
