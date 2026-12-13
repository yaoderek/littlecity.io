// Foes (order 02a): any rules can put foes in the world and be told when one is struck; the Empire lists them all.
import { describe, expect, it } from 'vitest';
import { createEmpire } from '../empire';
import { defineRules, type ContentRules } from '../shared/content';
import type { Ctx } from '../shared/context';
import { FOE_HULL, foesOf, herOf, strikeFoe, tellHer } from './foes';

/** A content that claims two foes, counts the hits each takes, and hands out its context. */
function target(): { rules: ContentRules; ctx: () => Ctx; struck: string[] } {
  const struck: string[] = [];
  let kept: Ctx | null = null;
  const rules = defineRules<{ taken: number }, Ctx>({
    name: 'target',
    read: (saved) => ({ taken: typeof (saved as { taken?: unknown } | undefined)?.taken === 'number' ? (saved as { taken: number }).taken : 0 }),
    install({ ctx, bag }) {
      kept = ctx;
      ctx.claimFoes(
        'target',
        () => [
          { id: 'target-a', x: 10.5, z: 20.5, hits: 3, taken: bag.taken, afloat: true, heading: 90 },
          { id: 'target-b', x: 30, z: 5, r: 2, hits: 1, taken: 0, afloat: false },
        ],
        (id) => {
          struck.push(id);
          if (id === 'target-a') bag.taken++;
        },
      );
      return {};
    },
  });
  return { rules, ctx: () => kept!, struck };
}

describe('foes', () => {
  it('a foe claimed is listed by the Empire, with its owner, radius and heading', () => {
    const t = target();
    const e = createEmpire(1, null, 0, [t.rules]);
    expect(e.foes()).toEqual([
      { id: 'target-a', owner: 'target', x: 10.5, z: 20.5, r: FOE_HULL, hits: 3, taken: 0, afloat: true, heading: 90 },
      { id: 'target-b', owner: 'target', x: 30, z: 5, r: 2, hits: 1, taken: 0, afloat: false, heading: null },
    ]);
  });

  it('a foe struck tells its owner, and the list shows the hit; an unknown foe is not struck', () => {
    const t = target();
    const e = createEmpire(1, null, 0, [t.rules]);
    expect(strikeFoe(t.ctx(), 'target-a')).toBe(true);
    expect(strikeFoe(t.ctx(), 'nobody')).toBe(false);
    expect(t.struck).toEqual(['target-a']);
    expect(e.foes()[0]!.taken).toBe(1);
    // (Its owner's own bag: kept through a save.)
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [target().rules]);
    expect(back.foes()[0]!.taken).toBe(1);
  });

  it('no foes in an empire with none claimed; a list that throws or lies has none', () => {
    expect(createEmpire(1, null, 0, []).foes()).toEqual([]);
    let ctx: Ctx | null = null;
    const bad = defineRules({
      name: 'bad',
      read: () => ({}),
      install({ ctx: c }) {
        ctx = c;
        c.claimFoes('bad', () => {
          throw new Error('broken');
        }, () => {});
        c.claimFoes('worse', () => [null, { id: 4 }, { id: 'nan', x: NaN, z: 0 }] as never, () => {});
        return {};
      },
    });
    const e = createEmpire(1, null, 0, [bad]);
    expect(e.foes()).toEqual([]);
    expect(foesOf(ctx!)).toEqual([]);
  });

  it('is told where she is, and when', () => {
    const t = target();
    createEmpire(1, null, 0, [t.rules]);
    expect(herOf(t.ctx())).toBeNull();
    tellHer(t.ctx(), { x: 4, z: 5, heading: 30 });
    expect(herOf(t.ctx())).toEqual({ x: 4, z: 5, heading: 30, at: 0 });
    tellHer(t.ctx(), { x: NaN, z: 5, heading: 30 });
    expect(herOf(t.ctx())!.x).toBe(4);
  });

  it('old saves load as they did: no foe is saved', () => {
    const e = createEmpire(1, null, 0, []);
    expect(Object.keys((e.snapshot() as { content: object }).content)).toEqual([]);
  });
});
