// The harbour town, a kind of town: it covers every character the town-maker draws, makes something in each; a second kind covering one of its characters throws.
import { describe, expect, test } from 'vitest';
import { CHARACTERS, defineKind, kindFor, kindsOf } from '@/empire/lights/neighbours/slots';
import type { Ctx } from '@/empire/lights/shared/context';
import harbour from './harbour.rules';

describe('the harbour town', () => {
  test('covers every character, and makes something in each', () => {
    expect([...harbour.kind.covers].sort()).toEqual([...CHARACTERS].sort());
    for (const c of CHARACTERS) expect(harbour.kind.makes[c]!.length).toBeGreaterThan(0);
  });

  test('installed, it is the kind of every town', () => {
    const ctx = {} as Ctx;
    harbour.install({ ctx, bag: {}, seed: 1 });
    expect(kindsOf(ctx).map((k) => k.name)).toEqual(['harbour']);
    for (const c of CHARACTERS) expect(kindFor(ctx, c)!.name).toBe('harbour');
    expect(kindFor(ctx, undefined)!.name).toBe('harbour');
  });

  test('a second kind covering one of its characters throws', () => {
    const ctx = {} as Ctx;
    harbour.install({ ctx, bag: {}, seed: 1 });
    const other = defineKind({ ...harbour.kind, name: 'other', covers: ['hill'] });
    expect(() => other.install({ ctx, bag: {}, seed: 1 })).toThrow(/hill/);
  });
});
