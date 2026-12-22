import { describe, expect, test } from 'vitest';
import { FIGHT, keepFight, keepPlace, placeOf, type FightKeeper, type FightNow, type Threat } from './which';
import { CALM, PLACES } from './pieces';

const DT = 0.1;
const calm: Threat = { on: false, boss: false, hurt: 0, nearly: 0, wins: 0, lost: false };
/** Plays `seconds` of the same threat; what happened in them. */
const run = (f: FightKeeper, seconds: number, t: Partial<Threat>): NonNullable<FightNow['did']>[] => {
  const did: NonNullable<FightNow['did']>[] = [];
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const n = f.step(DT, { ...calm, ...t });
    if (n.did) did.push(n.did);
  }
  return did;
};

describe('which music plays where', () => {
  const at = (helm: boolean, night = false, deep = false) => ({ helm, night, deep });
  test('home by day the calm three, sailing its own, the deep the uneasy one, the night the softest', () => {
    expect(PLACES[placeOf(at(false))]).toEqual(['little-city-piano', 'little-city-piano-2', 'little-city-piano-3']);
    expect(PLACES[placeOf(at(true))]).toEqual(['sail-1', 'sail-2']);
    expect(PLACES[placeOf(at(true, false, true))]).toEqual(['deep']);
    expect(PLACES[placeOf(at(false, true))]).toEqual(['night']);
    expect(PLACES[placeOf(at(true, true))]).toEqual(['night']);
    expect(placeOf(at(true, true, true))).toBe('deep');
    // The town is never "in the deep".
    expect(placeOf(at(false, false, true))).toBe('home');
    for (const ids of Object.values(PLACES)) for (const id of ids) expect(CALM[id]).toBeTruthy();
  });

  test('a change of place is believed once it has lasted: a hop over the edge of the deep turns nothing over', () => {
    const k = keepPlace(at(true));
    for (let i = 0; i < 20; i++) {
      for (let s = 0; s < 5; s += DT) expect(k.step(DT, at(true, false, true))).toBe('sail');
      for (let s = 0; s < 5; s += DT) expect(k.step(DT, at(true))).toBe('sail');
    }
    for (let s = 0; s < 15; s += DT) k.step(DT, at(true, false, true));
    expect(k.place).toBe('deep');
  });

  test('taking the helm turns the music to the sea within a few seconds', () => {
    const k = keepPlace(at(false));
    let s = 0;
    while (k.step(DT, at(true)) === 'home') s += DT;
    expect(s).toBeLessThan(6);
  });
});

describe('the music of a fight', () => {
  test('it starts within a moment of a real threat, and the two fights take turns', () => {
    const f = keepFight();
    expect(run(f, 5, {})).toEqual([]);
    expect(run(f, 0.3, { on: true })).toEqual(['start']);
    expect(f.now.piece).toBe('fight-1');
    expect(run(f, 20, {})).toEqual(['away']);
    expect(f.now.phase).toBe('calm');
    run(f, 0.3, { on: true });
    expect(f.now.piece).toBe('fight-2');
  });

  test('no flicker at the edge of a fight: in and out of reach for ten minutes, it starts once and never stops', () => {
    for (const [inside, outside] of [[0.2, 0.2], [1, 3], [2, 6], [0.5, 8.5], [4, 8]] as const) {
      const f = keepFight();
      const did: string[] = [];
      for (let s = 0; s < 600; s += inside + outside) did.push(...run(f, inside, { on: true }), ...run(f, outside, {}));
      expect(did, `${inside} s in, ${outside} s out`).toEqual(['start']);
    }
  });

  test('a foe back while the music fades finds it where it was: it comes back, it does not begin again', () => {
    const f = keepFight();
    run(f, 2, { on: true });
    expect(run(f, FIGHT.quiet + 2, {})).toEqual(['away']);
    expect(run(f, 1, { on: true })).toEqual(['back']);
    expect(f.now.piece).toBe('fight-1');
  });

  test('a flash shorter than a threat is nothing', () => {
    const f = keepFight();
    for (let i = 0; i < 50; i++) {
      expect(f.step(0.05, { ...calm, on: true }).did).toBeNull();
      expect(f.step(0.05, calm).did).toBeNull();
    }
  });

  test('the second layer comes when she is hurt or the foe nearly beaten, once, and stays', () => {
    const f = keepFight();
    run(f, 3, { on: true, hurt: 0.3, nearly: 0.3 });
    expect(f.now.second).toBe(false);
    run(f, 0.2, { on: true, hurt: 0.6 });
    expect(f.now.second).toBe(true);
    run(f, 5, { on: true });
    expect(f.now.second).toBe(true);
    const g = keepFight();
    run(g, 3, { on: true, nearly: 0.7 });
    expect(g.now.second).toBe(true);
  });

  test('a win ends in the close, once the last foe is off her; one of two beaten does not end it', () => {
    const f = keepFight();
    run(f, 5, { on: true });
    expect(run(f, 6, { on: true, wins: 1 })).toEqual([]);
    expect(run(f, 3, { wins: 2 })).toEqual(['win']);
    expect(f.now.phase).toBe('calm');
    // A win long ago is not this quiet's: she got away from the second.
    const g = keepFight();
    run(g, 2, { on: true });
    run(g, 30, { on: true, wins: 1 });
    expect(run(g, 20, { wins: 1 })).toEqual(['away']);
  });

  test('sunk: it stops, with no close; and wins before a fight are not its own', () => {
    const f = keepFight();
    run(f, 3, { on: true });
    expect(run(f, 1, { on: true, lost: true })).toEqual(['lost']);
    const g = keepFight();
    run(g, 1, { wins: 4 });
    run(g, 2, { on: true, wins: 4 });
    expect(run(g, 20, { wins: 4 })).toEqual(['away']);
  });

  test('a great foe has its own piece, takes over a lesser fight, and keeps it', () => {
    const f = keepFight();
    run(f, 1, { on: true, boss: true });
    expect(f.now.piece).toBe('boss');
    const g = keepFight();
    run(g, 2, { on: true });
    expect(run(g, 1, { on: true, boss: true })).toEqual(['swap']);
    expect(run(g, 5, { on: true })).toEqual([]);
    expect(g.now.piece).toBe('boss');
  });
});
