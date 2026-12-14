// The towns' acts at sea (Neighbours 03): "Hail <name>" on her berth once she is in sight, "Take on 10 apples"
// at Home's pier while a hailed town wants apples and Home has them in stock, "Give <name> her apples" on her
// berth with them aboard; the net not offered while a town's act is.

import { afterEach, describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights-api';
import type { Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { addLines } from '@/i18n';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import harbourLines from '@/life/lights/towns/kinds/harbour/harbour.lines';
import apples from '@/life/lights/towns/wants/apples/apples.rules';
import applesLines from '@/life/lights/towns/wants/apples/apples.lines';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import { bringingIn, HAND, HOME_PIER, takeCarries, tickHail, useTownsAtSea } from '@/life/lights/towns/hail';
import { HULL } from '@/empire/voyage/sailing';
import { useSea, type SeaLine } from '../show';
import type { WorldTown } from '@/world/big/towns';
import actsLines from './acts.lines';
import { allActs, inReach, ringed, type ActWorld } from './index';
import lines from './towns.lines';

addLines(lines.byLang);
addLines(actsLines.byLang);
addLines(harbourLines.byLang);
addLines(applesLines.byLang);

const CONTENT = [harbour, apples, blocks, aLoad];
const HALE = { ...TOWNS[0]!, character: 'harbour' as const };
const HOME = { x: 30.5, z: 30.5 };
const BERTH = { x: 110, z: 90 };

/** An empire in chapter 4 seeing the orchard town, Hale a harbour; Home's orchard holding `stock` apples. */
function empire(stock = 0): Empire {
  const make = (extra: Record<string, unknown>): Empire => {
    const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true, ...extra }, 0, CONTENT);
    e.setTowns([HALE, TOWNS[1]!]);
    e.setLighthouses([]);
    const t = town(orchardTown);
    e.see(t.world, t.shape, t.dressing, null);
    play(e, 1);
    return e;
  };
  const e = make({});
  if (!stock) return e;
  const orchard = e.producers().find((p) => p.kind === 'orchard')!;
  const snap = e.snapshot() as { content: Record<string, Record<string, unknown>> };
  snap.content['@home'] = { ...snap.content['@home'], stock: { [orchard.key]: { apples: stock } } };
  return make(snap);
}

const hale: WorldTown = { ...HALE, berth: BERTH, banner: { x: 120, y: 2, z: 90 }, cells: 0 } as WorldTown;
let bells = 0;
const said: SeaLine[] = [];

function atSea(e: Empire): void {
  useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0.8, bell: () => bells++ });
  useSea({} as never, { say: (l: SeaLine) => (said.push(l), () => {}) } as never);
}

/** Her at (x, z), bow to the north; a shoal beside Hale's berth; everything seen unless `mist` says. */
function world(e: Empire, at: { x: number; z: number }, mist = 2): ActWorld {
  return {
    empire: e,
    voyage: { boat: { x: at.x, z: at.z, heading: 0, speed: 0, throttle: 0 }, berth: HOME, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null } as unknown as ActWorld['voyage'],
    finds: [{ id: 'shoal-1', kind: 'shoal', x: 107, z: 92 }] as unknown as ActWorld['finds'],
    status: () => ({ found: true, done: false }),
    mist: () => mist,
    town: () => true,
    tell: () => {},
  };
}

afterEach(() => {
  useTownsAtSea(null);
  bells = 0;
  said.length = 0;
});

describe("the towns' acts at sea", () => {
  it('her berth wears "Hail Hale" once she is in sight, and only near her', () => {
    const e = empire();
    atSea(e);
    const near = inReach(allActs(), world(e, { x: 106, z: 90.5 }));
    expect(ringed(near, null)?.act.name).toBe('hail');
    expect(ringed(near, null)?.target.id).toBe('hale');
    expect(ringed(near, null)!.act.word(world(e, { x: 106, z: 90.5 }), ringed(near, null)!.target)).toBe('Hail Hale');
    // (In the mist, or far off: not offered.)
    expect(inReach(allActs(), world(e, { x: 106, z: 90.5 }, 0)).some((o) => o.act.name === 'hail')).toBe(false);
    expect(inReach(allActs(), world(e, { x: 90, z: 90.5 })).some((o) => o.act.name === 'hail')).toBe(false);
  });

  it("the net is not offered while a town's act is; away from her it is", () => {
    const e = empire();
    atSea(e);
    const near = inReach(allActs(), world(e, { x: 106, z: 90.5 }));
    expect(near.map((o) => o.act.name)).not.toContain('net');
    useTownsAtSea(null);
    expect(inReach(allActs(), world(e, { x: 106, z: 90.5 })).map((o) => o.act.name)).toContain('net');
  });

  it('E hails her: met by it, the bell and her name the first time, then her lines one at a time over her pier', () => {
    const e = empire();
    atSea(e);
    const w = world(e, { x: 106, z: 90.5 });
    const o = ringed(inReach(allActs(), w), null)!;
    expect(e.towns().find((q) => q.id === 'hale')!.met).toBe(false);
    expect(o.act.do(w, o.target)).toBe(true);
    expect(e.towns().find((q) => q.id === 'hale')!.met).toBe(true);
    // (03b) Hailed, her berth says what a second E does.
    expect(o.act.word(w, o.target)).toBe('Ask Hale what she needs');
    expect(bells).toBe(1);
    expect(said).toEqual([expect.objectContaining({ ui: 'town-name', text: 'Hale', name: true })]);
    // Her lines: greeting, make, want; each held a few seconds before the next.
    for (let i = 0; i < 40; i++) tickHail(0.5);
    expect(said.slice(1).map((l) => l.text)).toEqual(['Hale here. Well met, neighbour.', 'We make wool.', 'We have no orchard here. Could you bring us a load of apples?']);
    expect(said.slice(1).every((l) => l.ui === 'town-says' && !l.name)).toBe(true);
    // Hailed again: no bell, no name; her want again.
    said.length = 0;
    o.act.do(w, o.target);
    for (let i = 0; i < 20; i++) tickHail(0.5);
    expect(bells).toBe(1);
    expect(said.map((l) => l.text)).toEqual(['We have no orchard here. Could you bring us a load of apples?']);
  });

  it('Home\'s pier wears "Take on 10 apples" once she is hailed and Home has apples, and only with the hold empty', () => {
    const e = empire(13);
    atSea(e);
    const home = world(e, HOME);
    expect(inReach(allActs(), home).some((o) => o.target.id === HOME_PIER)).toBe(false);
    neighboursOf(e).hail('hale');
    const o = ringed(inReach(allActs(), home), null)!;
    expect(o.act.name).toBe('take-on');
    expect(o.act.word(home, o.target)).toBe('Take on 10 apples');
    expect(o.act.do(home, o.target)).toBe(true);
    expect(neighboursOf(e).hold).toBe('apples');
    expect(takeCarries()).toEqual([{ kind: 'aboard', good: 'apples' }]);
    expect(inReach(allActs(), home).some((o) => o.target.id === HOME_PIER)).toBe(false);
  });

  it('with no apples in stock, Home\'s pier offers nothing', () => {
    const e = empire(0);
    atSea(e);
    neighboursOf(e).hail('hale');
    expect(inReach(allActs(), world(e, HOME)).some((o) => o.target.id === HOME_PIER)).toBe(false);
  });

  it('with her apples aboard her berth wears "Give Hale her apples" before her hail; E lands them and her want is met', () => {
    const e = empire(13);
    atSea(e);
    const n = neighboursOf(e);
    n.hail('hale');
    expect(n.takeOn('apples')).toBeNull();
    const w = world(e, { x: 106, z: 90.5 });
    const o = ringed(inReach(allActs(), w), null)!;
    expect(o.act.name).toBe('give');
    expect(o.act.word(w, o.target)).toBe('Give Hale her apples');
    expect(o.act.do(w, o.target)).toBe(true);
    expect(n.hold).toBeNull();
    expect(n.wantsMet('hale')).toEqual(['apples']);
    expect(takeCarries()).toEqual([{ kind: 'ashore', town: 'hale', good: 'apples', met: true }]);
    for (let i = 0; i < 20; i++) tickHail(0.5);
    expect(said.map((l) => l.text)).toContain('Apples! There will be pies in Hale tonight.');
    // (Given: her berth wears her hail act again, as a second E: "Ask Hale what she needs".)
    const after = ringed(inReach(allActs(), w), null)!;
    expect(after.act.name).toBe('hail');
    expect(after.act.word(w, after.target)).toBe('Ask Hale what she needs');
  });

  it('(03b) giving, she is brought in alongside her pier first, abreast then in, a hand off its side; only then are the crates carried', () => {
    const e = empire(13);
    // Her pier's head at 112.5, 90.5; land and docks from x 112 east.
    useTownsAtSea({ empire: e, towns: [hale], piers: new Map([['hale', { head: { x: 112.5, y: 0.8, z: 90.5 }, up: [{ x: 113.5, y: 0.8, z: 90.5 }] }]]), stand: () => 0.8, bell: () => {} });
    useSea({} as never, { say: (l: SeaLine) => (said.push(l), () => {}) } as never);
    const n = neighboursOf(e);
    n.hail('hale');
    expect(n.takeOn('apples')).toBeNull();
    const w = world(e, { x: 106, z: 90.5 });
    (w.voyage as unknown as { solid: (x: number, z: number) => boolean; craft: { kind: string } }).solid = (x) => x >= 112;
    (w.voyage as unknown as { craft: { kind: string } }).craft = { kind: 'first' };
    const o = ringed(inReach(allActs(), w), null)!;
    expect(o.act.do(w, o.target)).toBe(true);
    expect(bringingIn()).toBe(true);
    const her = w.voyage.boat;
    let wasOut = false;
    for (let i = 0; i < 200 && bringingIn(); i++) {
      tickHail(1 / 30);
      expect(her.x + HULL[1] / 2).toBeLessThan(112);
      if (Math.abs(her.x - (112 - HULL[1] / 2 - HAND)) > 0.5) wasOut = true;
    }
    expect(bringingIn()).toBe(false);
    expect(wasOut).toBe(true);
    expect(112 - (her.x + HULL[1] / 2)).toBeCloseTo(HAND, 5);
    expect(Math.round(her.heading) % 180).toBe(0);
    expect(her.speed).toBe(0);
  });
});
