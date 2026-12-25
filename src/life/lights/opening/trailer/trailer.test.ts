// The opening film's clock, its words and its limits (Slice 07, 09), without a card.
import { describe, expect, test } from 'vitest';
import { LANGS } from '@/i18n/index';
import { onWall, profile, wallAt, type Wall } from '../../films/ink/water';
import lines from '../opening.lines';
import { FILM, WORDS } from './beats';
import { canWrite } from './hand';
import { AT } from './way';
import { beamOff, burns } from './world';

describe('the opening film', () => {
  test('its moments follow one another, and it is over within 47 seconds', () => {
    const all = [AT.out, AT.wind, AT.sail, AT.bow, AT.speck, AT.bolt, AT.under, AT.eye, AT.arm, AT.blow, AT.cups, AT.look, AT.thrown, AT.lands, AT.still, AT.falls, FILM.white, ...FILM.wash, FILM.down, FILM.length];
    all.forEach((t, i) => expect(t).toBeGreaterThan(all[i - 1] ?? 0));
    expect(FILM.length).toBeLessThan(47);
  });
  test('one line at a time, none in the storm, each up long enough to be read twice in every language', () => {
    WORDS.forEach((w, i) => {
      if (i) expect(w.from).toBeGreaterThanOrEqual(WORDS[i - 1]!.gone);
      expect(w.gone <= AT.sail || w.from >= FILM.wash[0]).toBe(true);
      // (At 26 letters a second, or 12 characters.)
      for (const l of LANGS) {
        const text = lines.byLang[l][w.key] as string, pace = /[぀-鿿가-힯]/.test(text) ? 12 : 26;
        expect(w.gone - w.from, `${w.key} ${l}`).toBeGreaterThan((2 * text.length) / pace);
      }
    });
  });
  test('the hand has every letter of the languages it writes', () => {
    for (const l of ['en', 'es', 'fr', 'pt', 'de', 'tr'] as const) for (const w of WORDS) expect(canWrite(lines.byLang[l][w.key] as string), `${l} ${w.key}`).toBe(true);
  });
  test('the beam is on her at each of its passes, and has stopped there when it goes out', () => {
    for (const p of AT.pass.slice(0, 2)) expect(Math.abs(beamOff(p))).toBeLessThan(0.02);
    expect(Math.abs(beamOff(AT.falter))).toBeLessThan(0.12);
    expect(beamOff(AT.out) - beamOff(AT.falter)).toBeCloseTo(0, 3);
    expect(burns(1.5)).toBe(0);
    expect(burns(AT.falter)).toBe(1);
    expect(burns(AT.out)).toBe(0);
  });
  test('the great lamp never flashes more than three times in any second', () => {
    const turns: number[] = [];
    let was = burns(11), up = false;
    for (let t = 11; t < 14; t += 1 / 120) {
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
