// Loaves, the Mole town's want: one load meets it for +8; its lines are said in every language.
import { describe, expect, test } from 'vitest';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { wantsOf } from '@/empire/lights/neighbours/slots';
import type { Ctx } from '@/empire/lights/shared/context';
import loaves from './loaves.rules';
import lines from './loaves.lines';

describe('loaves', () => {
  test('a load of bread meets it, for the standing of a want; a basket of loaves stands on her pier', () => {
    expect(loaves.want).toMatchObject({ good: 'loaves', loads: 1, standing: STANDING.want, sets: 'bread-basket' });
  });

  test('installed, it is a want of the empire', () => {
    const ctx = {} as Ctx;
    loaves.install({ ctx, bag: {}, seed: 1 });
    expect(wantsOf(ctx).map((w) => w.name)).toEqual(['loaves']);
  });

  test('its lines are in its lines file, in every language', () => {
    for (const lang of Object.values(lines.byLang)) for (const k of Object.values(loaves.want.lines)) expect((lang as Record<string, unknown>)[k]).toBeTruthy();
  });
});
