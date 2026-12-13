// Foes (order 02a): any rules can put foes in the world and be told when one is struck; the Empire lists them all.
import { describe, expect, it } from 'vitest';
import { createEmpire } from '../empire';
import { defineRules, type ContentRules } from '../shared/content';
import type { Ctx } from '../shared/context';
import { claimShips, craftKey, crippledOf, FOE_HULL, foesOf, herOf, keepHull, moveFoe, prizesOf, shipsSeen, strikeFoe, takePrize, tellHer, wholeFoe, type FoeClaim } from './foes';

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

  it('an armed foe is listed with its gun, boarding, moves, home and speed; a lying gun leaves it unarmed', () => {
    let ctx: Ctx | null = null;
    const told: string[] = [];
    let at = { x: 40, z: 40, heading: 0 };
    const claims: FoeClaim[] = [
      { id: 'armed-a', x: 0, z: 0, hits: 4, taken: 0, afloat: true, heading: 0, armed: { reach: 10, lay: 3, wait: 6, reload: 5 }, boards: true, moves: 'hunt', home: { x: 40, z: 40, r: 18 }, speed: 2 },
      { id: 'armed-b', x: 5, z: 5, hits: 2, taken: 1, afloat: true, armed: { reach: 10, lay: 3, wait: 6, reload: 5 }, moves: 'sideways' as never, home: { x: 1, z: 1, r: -2 } },
      { id: 'armed-c', x: 9, z: 9, hits: 2, taken: 0, afloat: true, armed: { reach: 0, lay: 3, wait: 6, reload: 5 }, boards: true, moves: 'hunt' },
    ];
    const armed = defineRules({
      name: 'armed',
      read: () => ({}),
      install({ ctx: c }) {
        ctx = c;
        c.claimFoes('armed', () => [{ ...claims[0]!, ...at }, claims[1]!, claims[2]!], () => {}, {
          moved: (id, x, z, heading) => {
            told.push(`moved ${id}`);
            at = { x, z, heading };
          },
          whole: (id) => told.push(`whole ${id}`),
          prizes: () => [{ id: 'armed-p', x: 3, z: 4, heading: 90 }, { id: 'nan', x: NaN, z: 0, heading: 0 }],
          taken: (id) => told.push(`taken ${id}`),
        });
        return {};
      },
    });
    const e = createEmpire(1, null, 0, [armed]);
    const [a, b, c] = e.foes();
    expect(a).toEqual({ id: 'armed-a', owner: 'armed', x: 40, z: 40, r: FOE_HULL, hits: 4, taken: 0, afloat: true, heading: 0, armed: { reach: 10, lay: 3, wait: 6, reload: 5 }, boards: true, moves: 'hunt', home: { x: 40, z: 40, r: 18 }, speed: 2 });
    expect(b).toMatchObject({ armed: { reach: 10 }, boards: false, moves: 'drift', home: null, speed: 0 });
    expect(c!.armed).toBeUndefined();
    expect(c!.moves).toBeUndefined();
    // The duel moves it through its owner, forgets its hits, and takes its prizes.
    expect(moveFoe(ctx!, 'armed-a', 41, 42, 90)).toBe(true);
    expect(e.foes()[0]).toMatchObject({ x: 41, z: 42, heading: 90 });
    expect(moveFoe(ctx!, 'nobody', 1, 1, 0)).toBe(false);
    expect(moveFoe(ctx!, 'armed-a', NaN, 1, 0)).toBe(false);
    expect(wholeFoe(ctx!, 'armed-b')).toBe(true);
    expect(prizesOf(ctx!)).toEqual([{ id: 'armed-p', owner: 'armed', x: 3, z: 4, heading: 90 }]);
    expect(takePrize(ctx!, 'armed-p')).toBe(true);
    expect(takePrize(ctx!, 'armed-a')).toBe(false);
    expect(told).toEqual(['moved armed-a', 'whole armed-b', 'taken armed-p']);
  });

  it('a foe whose owner moves it itself is not moved; her craft is crippled only when her hull says so', () => {
    const t = target();
    createEmpire(1, null, 0, [t.rules]);
    expect(moveFoe(t.ctx(), 'target-a', 1, 1, 0)).toBe(false);
    expect(prizesOf(t.ctx())).toEqual([]);
    expect(crippledOf(t.ctx(), { kind: 'first', ship: null })).toBe(false);
    keepHull(t.ctx(), (c) => c.kind === 'cog');
    expect(crippledOf(t.ctx(), { kind: 'cog', ship: 2 })).toBe(true);
    expect(crippledOf(t.ctx(), { kind: 'first', ship: null })).toBe(false);
    tellHer(t.ctx(), { x: 4, z: 5, heading: 30, craft: { kind: 'cog', ship: 2 } });
    expect(herOf(t.ctx())).toEqual({ x: 4, z: 5, heading: 30, at: 0, craft: { kind: 'cog', ship: 2 } });
  });

  it('who a foe sees: her ship at the helm while she is told, and every ship claimed, once a craft; a list that throws or lies gives none', () => {
    const t = target();
    const e = createEmpire(1, null, 0, [t.rules]);
    const ctx = t.ctx();
    expect(shipsSeen(ctx)).toEqual([]);
    claimShips(ctx, 'fleet', () => [
      { craft: { kind: 'cog', ship: 2 }, x: 10, z: 11, heading: 90 },
      { craft: { kind: 'cog', ship: 3 }, x: NaN, z: 11, heading: 0 },
      { craft: { kind: 'galleon', ship: 4 }, x: 20, z: 21, heading: 0 },
    ]);
    claimShips(ctx, 'broken', () => {
      throw new Error('no');
    });
    claimShips(ctx, 'lying', () => 'nonsense' as never);
    expect(shipsSeen(ctx).map((x) => x.key)).toEqual(['cog-2', 'galleon-4']);
    expect(shipsSeen(ctx)[0]).toEqual({ craft: { kind: 'cog', ship: 2 }, key: 'cog-2', x: 10, z: 11, heading: 90, helm: false });
    // At the helm of cog 2: she is listed first, once, as hers.
    tellHer(ctx, { x: 12, z: 13, heading: 45, craft: { kind: 'cog', ship: 2 } });
    expect(shipsSeen(ctx).map((x) => [x.key, x.helm, x.x])).toEqual([['cog-2', true, 12], ['galleon-4', false, 20]]);
    // Off the helm half a second later: only the claimed.
    e.tick(0, 0);
    ctx.s.played += 0.6;
    expect(shipsSeen(ctx).map((x) => [x.key, x.helm, x.x])).toEqual([['cog-2', false, 10], ['galleon-4', false, 20]]);
    expect(craftKey({ kind: 'first', ship: null })).toBe('first');
    expect(craftKey({ kind: 'galleon', ship: 7 })).toBe('galleon-7');
  });

  it('old saves load as they did: no foe is saved', () => {
    const e = createEmpire(1, null, 0, []);
    expect(Object.keys((e.snapshot() as { content: object }).content)).toEqual([]);
  });
});
