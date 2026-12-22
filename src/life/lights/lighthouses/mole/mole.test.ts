// The Mole Light's rules (number 5: no goal, never lit by hand; its town lights it as she joins) through createEmpire
// with the neighbours' content; an old save loads.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type Find, type Town } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import mole, { moleTownOf } from './mole.rules';

const FINDS: Find[] = [1, 3, 4, 5].map((n) => ({ id: n === 1 ? 'beacon' : `beacon-${n}`, kind: 'beacon', x: 60 + n * 30, z: 100, landmass: 1 }) as Find);
// The Mole Light on Penmarsh's mole (the beacon-5 column); Hale far from it.
const PEN: Town = { id: 'pen', name: 'Penmarsh', x: 214, z: 104, landmass: 3, seed: 5, makes: 'wool', wants: 'apples' };
const HALE: Town = { id: 'hale', name: 'Hale', x: 120, z: 40, landmass: 2, seed: 77, makes: 'wool', wants: 'apples' };
const harbourOf = (t: Town) => ({ ...t, character: 'harbour' as const });
const LIT = FINDS.slice(0, 3).map((f) => ({ id: f.id, x: f.x, z: f.z }));
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;

/** Chapter 4, the boat mended, the near sea's three lit; Penmarsh met and friendly; `over` laid on the save. */
function opened(over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(
    1,
    { ...base, chapter: 4, gold: 5000, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, towns: { pen: { met: true, standing: STANDING.friendly }, hale: { met: true, standing: STANDING.friendly } }, ...over },
    0,
    [mole, harbour],
  );
  e.setTowns([harbourOf(HALE), harbourOf(PEN)]);
  e.setFinds(FINDS);
  return e;
}

describe('The Mole Light', () => {
  test('never the goal, never lit by hand; its town joins as any other does and lights it by itself, once', () => {
    const e = opened();
    const me = contentOf(e, mole)!;
    expect(me.place).toMatchObject({ n: 5, id: 'beacon-5' });
    expect(e.nextLighthouse()).toBeNull();
    expect(e.relight('beacon-5')).toBeNull();
    play(e, 1);
    expect(me.state()).toBe('dead');
    const n = neighboursOf(e);
    n.hail('pen');
    expect(n.joinWhy('pen')).toBeNull();
    const relit: string[] = [];
    e.on('relit', (p) => relit.push(p.id));
    expect(e.askToJoin('pen')).toBe(true);
    play(e, 1);
    expect(me.state()).toBe('lit');
    expect(relit).toEqual(['beacon-5']);
    const again = opened(e.snapshot() as Record<string, unknown>);
    again.on('relit', (p) => relit.push(p.id));
    play(again, 1);
    expect(contentOf(again, mole)!.state()).toBe('lit');
    expect(relit).toHaveLength(1);
  });

  test('another town joining leaves it dark', () => {
    const e = opened();
    neighboursOf(e).hail('hale');
    expect(e.askToJoin('hale')).toBe(true);
    play(e, 1);
    expect(contentOf(e, mole)!.state()).toBe('dead');
  });

  test('the town of its mole: the nearest after the first, none without a place', () => {
    expect(moleTownOf({ x: 210, z: 100 }, [HALE, PEN, { ...HALE, id: 'x', x: 300, z: 300 }])?.id).toBe('pen');
    expect(moleTownOf({ x: 120, z: 40 }, [HALE])).toBeNull();
    expect(moleTownOf(null, [HALE, PEN])).toBeNull();
  });

  test('an old save loads: a broken bag; lit by hand before (it stays lit, its town still free to join)', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { hold: 'loaves', towns: { pen: { hailed: true, met: ['loaves'], loads: 1 } } }]) expect(contentOf(opened({ content: { mole: bag, '@neighbours': bag } }), mole)!.state()).toBe('dead');
    const lit = opened({ relit: [...LIT, { id: 'beacon-5', x: FINDS[3]!.x, z: 100 }] });
    play(lit, 1);
    expect(contentOf(lit, mole)!.state()).toBe('lit');
    expect(lit.towns().find((t) => t.id === 'pen')!.joined ?? false).toBe(false);
  });
});
