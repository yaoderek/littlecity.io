// The opening film's clock and its limits (Slice 07, 09), without a card.
import { describe, expect, test } from 'vitest';
import { onWall, profile, wallAt, type Wall } from '../../films/ink/water';
import { FILM, TITLE } from './beats';
import { AT } from './way';
import { beamOff, burns } from './world';

describe('the opening film', () => {
  test('its moments follow one another, and it is over within 48 seconds', () => {
    const all = [AT.out, AT.wind, AT.sail, AT.bow, AT.speck, AT.bolt, AT.under, AT.eye, AT.arm, AT.blow, AT.coil, AT.grip, AT.hang, AT.draw, AT.thrown, AT.lands, FILM.under, AT.top, AT.over, AT.falls, FILM.touch, FILM.hers, FILM.sand, FILM.down, TITLE.go, TITLE.gone, FILM.length];
    all.forEach((t, i) => expect(t).toBeGreaterThan(all[i - 1] ?? 0));
    expect(FILM.length).toBeLessThan(48);
  });
  test('the beam is on her at each of its passes, and has stopped there when it goes out', () => {
    for (const p of AT.pass.slice(0, 2)) expect(Math.abs(beamOff(p))).toBeLessThan(0.02);
    expect(Math.abs(beamOff(AT.falter))).toBeLessThan(0.12);
    expect(beamOff(AT.out) - beamOff(AT.falter)).toBeCloseTo(0, 3);
    expect(burns(AT.lit[0])).toBe(0);
    expect(burns(AT.falter)).toBe(1);
    expect(burns(AT.out)).toBe(0);
  });
  test('the great lamp never flashes more than three times in any second', () => {
    const turns: number[] = [];
    let was = burns(6), up = false;
    for (let t = 6; t < 9; t += 1 / 120) {
      const b = burns(t);
      if (b > was + 1e-6 && !up) {
        turns.push(t);
        up = true;
      } else if (b < was - 1e-6) up = false;
      was = b;
    }
    for (const t of turns) expect(turns.filter((u) => u >= t && u < t + 1).length).toBeLessThanOrEqual(3);
  });
  test('a boat set on the foot of the wave is on it', () => {
    const w: Wall = { at: [0, -4, -58], yaw: 0, tall: 74, long: 165, fall: 0.3, curl: 0.7, seed: 2.2 }, prof = profile(0.7), f = onWall(w, prof, -14, 13);
    let best = 9;
    for (let v = 0; v < 0.6; v += 0.002) {
      const p = wallAt(w, prof, -14 / 165, v);
      if (Math.abs(p[2] - 13) < 0.4) best = Math.min(best, Math.abs(p[1] - f.y));
    }
    expect(best).toBeLessThan(0.3);
    expect(f.pitch).toBeGreaterThan(0);
  });
});
