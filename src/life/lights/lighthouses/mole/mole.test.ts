// The Mole Light's rules (number 5: held by the town of its mole; carry her the bread she wants, then its gold;
// relit, she joins for no gold) through createEmpire with the neighbours' content; an old save loads.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents, type Find, type Town } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import apples from '@/life/lights/towns/wants/apples/apples.rules';
import loaves from '@/life/lights/towns/wants/loaves/loaves.rules';
import lines from './mole.lines';
import mole, { moleTownOf, N } from './mole.rules';

const FINDS: Find[] = [1, 2, 3, 4, 5].map((n) => ({ id: n === 1 ? 'beacon' : `beacon-${n}`, kind: 'beacon', x: 60 + n * 30, z: 100, landmass: 1 }) as Find);
// The Mole Light on Penmarsh's mole (the beacon-5 column); Hale far from it.
const PEN: Town = { id: 'pen', name: 'Penmarsh', x: 214, z: 104, landmass: 3, seed: 5, makes: 'wool', wants: 'apples' };
const HALE: Town = { id: 'hale', name: 'Hale', x: 120, z: 40, landmass: 2, seed: 77, makes: 'wool', wants: 'apples' };
const harbourOf = (t: Town) => ({ ...t, character: 'harbour' as const });
const GOLD = CHAIN.gold[N - 1]!;
const LIT = FINDS.slice(0, 4).map((f) => ({ id: f.id, x: f.x, z: f.z }));
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;
const CONTENT = [mole, harbour, apples, loaves];

/** Chapter 4, the boat mended, 1 to 4 lit, every beacon seen; Penmarsh met and friendly; `over` laid on the save. */
function opened(over: Record<string, unknown> = {}, pen: Town = PEN): Empire {
  const e = createEmpire(
    1,
    { ...base, chapter: 4, gold: 5000, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, towns: { pen: { met: true, standing: STANDING.friendly }, hale: { met: true, standing: STANDING.friendly } }, ...over },
    0,
    CONTENT,
  );
  e.setTowns([harbourOf(HALE), harbourOf(pen)]);
  e.setFinds(FINDS);
  return e;
}
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}
const joined = (e: Empire, id: string) => e.towns().find((t) => t.id === id)!.joined === true;

describe('The Mole Light', () => {
  test('held by the town of its mole: she wants bread first, is never asked to join for gold, and it is guarded until her want is met', () => {
    const e = opened();
    const me = contentOf(e, mole)!;
    expect(me.place).toMatchObject({ n: 5, id: 'beacon-5' });
    expect(me.town()).toEqual({ id: 'pen', name: 'Penmarsh', want: 'loaves', met: false });
    const n = neighboursOf(e);
    expect(n.wantOf('pen')?.name).toBe('loaves');
    expect(n.joinWhy('pen')).toBe('lighthouse');
    expect(n.joinPrice('pen')).toBeNull();
    // Her terms are not in her hail; Hale's still are.
    expect(n.hailWords('pen').map((w) => w.key)).not.toContain('harbour.terms');
    expect(n.hailWords('hale').map((w) => w.key)).toContain('harbour.terms');
    expect(me.state()).toBe('dead');
    expect(e.relightBlock('beacon-5')).toBe('guarded');
    expect(e.relight('beacon-5')).toBeNull();
    expect(e.gold).toBe(5000);
  });

  test('her bread given: contested, then its gold last and whole; relit, she joins for no gold, once; the next town still 800', () => {
    const e = opened({ content: { '@neighbours': { hold: 'loaves', towns: { pen: { hailed: true, met: [] } } } } });
    const me = contentOf(e, mole)!;
    const n = neighboursOf(e);
    expect(n.give('pen')).toBeNull();
    expect(me.town()!.met).toBe(true);
    play(e, 1);
    expect(me.state()).toBe('contested');
    // Met, her next want is her kind's again; she is still the Mole Light's until it is lit.
    expect(n.joinWhy('pen')).toBe('lighthouse');
    expect(e.relightBlock('beacon-5')).toBeNull();
    const joins = heard(e, 'joined');
    const gifts = heard(e, 'lighthouseGift');
    expect(e.relight('beacon-5')).not.toBeNull();
    expect(e.gold).toBe(5000 - GOLD);
    expect(me.state()).toBe('lit');
    expect(joined(e, 'pen')).toBe(true);
    expect(joins).toEqual([{ town: 'pen' }]);
    expect(gifts).toEqual([{ id: 'beacon-5', name: 'mole' }]);
    expect(n.joinWhy('pen')).toBe('joined');
    expect(n.joinPrice('hale')).toBe(800);
    // Loaded again: lit, joined, nothing called twice.
    const again = opened(e.snapshot() as Record<string, unknown>);
    const g2 = heard(again, 'lighthouseGift');
    play(again, 1);
    expect(contentOf(again, mole)!.state()).toBe('lit');
    expect(joined(again, 'pen')).toBe(true);
    expect(again.relight('beacon-5')).toBeNull();
    expect(g2).toEqual([]);
  });

  test('a town that bakes her own bread wants apples instead', () => {
    const e = opened({}, { ...PEN, makes: 'loaves' });
    expect(contentOf(e, mole)!.town()!.want).toBe('apples');
    expect(neighboursOf(e).wantOf('pen')?.name).toBe('apples');
  });

  test('the town of its mole: the nearest after the first, none without a place', () => {
    expect(moleTownOf({ x: 210, z: 100 }, [HALE, PEN, { ...HALE, id: 'x', x: 300, z: 300 }])?.id).toBe('pen');
    expect(moleTownOf({ x: 120, z: 40 }, [HALE])).toBeNull();
    expect(moleTownOf(null, [HALE, PEN])).toBeNull();
  });

  test('an old save loads: no bag of its own, no neighbours bag, a broken one; lit before this (no hold, never joined by it)', () => {
    for (const bag of [undefined, null, 'junk', 7, []]) {
      const e = opened({ content: { mole: bag, '@neighbours': bag } });
      expect(contentOf(e, mole)!.state()).toBe('dead');
      expect(neighboursOf(e).wantOf('pen')?.name).toBe('loaves');
    }
    const lit = opened({ relit: [...LIT, { id: 'beacon-5', x: FINDS[4]!.x, z: 100 }] });
    expect(contentOf(lit, mole)!.state()).toBe('lit');
    expect(joined(lit, 'pen')).toBe(false);
    expect(neighboursOf(lit).joinWhy('pen')).toBeNull();
    expect(neighboursOf(lit).joinPrice('pen')).toBe(800);
  });

  test('its gift line', () => {
    expect(lines.byLang.en['mole.gift']).toBe('Her harbour joins you');
  });
});
