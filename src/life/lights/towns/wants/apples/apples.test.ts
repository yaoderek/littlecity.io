// Apples, a town's want: one load meets it for +8; its lines are said in every language.
import { describe, expect, test } from 'vitest';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { wantsOf } from '@/empire/lights/neighbours/slots';
import type { Ctx } from '@/empire/lights/shared/context';
import apples from './apples.rules';
import lines from './apples.lines';

describe('apples', () => {
  test('a load of apples meets it, for the standing of a want', () => {
    expect(apples.want).toMatchObject({ good: 'apples', loads: 1, standing: STANDING.want });
  });

  test('installed, it is a want of the empire', () => {
    const ctx = {} as Ctx;
    apples.install({ ctx, bag: {}, seed: 1 });
    expect(wantsOf(ctx).map((w) => w.name)).toEqual(['apples']);
  });

  test('its lines are in its lines file, in every language', () => {
    for (const lang of Object.values(lines.byLang)) for (const k of Object.values(apples.want.lines)) expect((lang as Record<string, unknown>)[k]).toBeTruthy();
  });
});
