import { describe, expect, it } from 'vitest';
import { gloom, gloomGrade, setGloom } from './gloom';
import { gradeAt, type Grade } from './grade';

const at = (part: 'day' | 'night'): Grade => gradeAt({ part, phase: part === 'day' ? 0.3 : 0.8, light: part === 'day' ? 1 : 0 } as never);

describe('the light going down', () => {
  it('nothing told: the very same grade', () => {
    const g = at('day');
    expect(gloomGrade(g, 0)).toBe(g);
  });
  it('by day it goes down whole and lamps burn; at night it never grows lighter', () => {
    for (const part of ['day', 'night'] as const) {
      const g = at(part);
      let was = g;
      for (const k of [0.25, 0.5, 0.75, 1]) {
        const d = gloomGrade(g, k);
        for (let i = 0; i < 3; i++) {
          expect(d.tint[i]!).toBeLessThan(was.tint[i]!);
          expect(d.shade[i]!).toBeLessThan(was.shade[i]!);
        }
        expect(d.glow).toBeGreaterThanOrEqual(was.glow);
        was = d;
      }
      expect(was.glow).toBeGreaterThan(0.85);
    }
  });
  it('two who bring it at once: the darkest holds, and each takes its own away', () => {
    setGloom(0.6);
    setGloom(0.3, 'attack');
    expect(gloom()).toBe(0.6);
    setGloom(0);
    expect(gloom()).toBe(0.3);
    setGloom(0, 'attack');
    expect(gloom()).toBe(0);
  });
});
