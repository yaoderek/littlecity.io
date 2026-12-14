// Asking a town to join (Neighbours 05): a friendly town's berth wears "Ask Hale to join: 800 gold" instead of her
// hail; E pays and she joins (the next costs 1,200); short of gold E says "Not enough gold yet" and takes nothing;
// her "is yours" is said once over her pier after the joining is played.

import { afterEach, describe, expect, it } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { STANDING } from '@/empire/lights/neighbours/tuning';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { addLines } from '@/i18n';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import harbourLines from '@/life/lights/towns/kinds/harbour/harbour.lines';
import apples from '@/life/lights/towns/wants/apples/apples.rules';
import applesLines from '@/life/lights/towns/wants/apples/apples.lines';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import { useTownsAtSea } from '@/life/lights/towns/hail';
import { forgetJoins, joined, takeJoins, tickJoin, YOURS_AFTER } from '@/life/lights/towns/join';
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
const BERTH = { x: 110, z: 90 };
const hale: WorldTown = { ...HALE, berth: BERTH, banner: { x: 120, y: 2, z: 90 }, cells: 0 } as WorldTown;

/** Hale met at `standing`, with `gold` in hand. */
function empire(gold: number, standing: number = STANDING.friendly): Empire {
  const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold, baseSeq: 1, boatRepaired: true, towns: { hale: { met: true, standing } } }, 0, CONTENT);
  e.setTowns([HALE, TOWNS[1]!]);
  e.setLighthouses([]);
  const t = town(orchardTown);
  e.see(t.world, t.shape, t.dressing, null);
  play(e, 1);
  return e;
}

const said: SeaLine[] = [];
const told: string[] = [];

function atSea(e: Empire): void {
  useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0.8, bell: () => {} });
  useSea({} as never, { say: (l: SeaLine) => (said.push(l), () => {}) } as never);
}

function world(e: Empire): ActWorld {
  return {
    empire: e,
    voyage: { boat: { x: 106, z: 90.5, heading: 0, speed: 0, throttle: 0 }, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null } as unknown as ActWorld['voyage'],
    finds: [],
    status: () => ({ found: true, done: false }),
    mist: () => 2,
    town: () => true,
    tell: (l) => told.push(l),
  };
}

afterEach(() => {
  useTownsAtSea(null);
  forgetJoins();
  said.length = 0;
  told.length = 0;
});

describe('asking a town to join', () => {
  it('a friendly town\'s berth wears "Ask Hale to join: 800 gold", not her hail; E pays and she joins', () => {
    const e = empire(1000);
    atSea(e);
    const w = world(e);
    const o = ringed(inReach(allActs(), w), null)!;
    expect(o.act.name).toBe('join');
    expect(o.target.id).toBe('hale');
    expect(o.act.word(w, o.target)).toBe('Ask Hale to join: 800 gold');
    expect(inReach(allActs(), w).some((q) => q.act.name === 'hail')).toBe(false);
    expect(o.act.do(w, o.target)).toBe(true);
    expect(e.gold).toBe(200);
    expect(e.towns().find((q) => q.id === 'hale')!.joined).toBe(true);
    expect(neighboursOf(e).joinPrice('far')).toBe(1200);
    // Joined: she is yours; nothing more is asked at her pier (no join, no hail, no give).
    expect(inReach(allActs(), w).some((q) => q.act.name === 'join')).toBe(false);
    expect(inReach(allActs(), w).some((q) => q.act.name === 'hail' || q.act.name === 'give')).toBe(false);
  });

  it('short of gold the word stays and E says "Not enough gold yet", taking nothing', () => {
    const e = empire(500);
    atSea(e);
    const w = world(e);
    const o = ringed(inReach(allActs(), w), null)!;
    expect(o.act.name).toBe('join');
    expect(o.act.word(w, o.target)).toBe('Ask Hale to join: 800 gold');
    expect(o.act.do(w, o.target)).toBe(false);
    expect(told).toEqual(['Not enough gold yet']);
    expect(e.gold).toBe(500);
    expect(e.towns().find((q) => q.id === 'hale')!.joined).toBe(false);
  });

  it('not friendly: no join word, her hail as before', () => {
    const e = empire(1000, STANDING.start);
    atSea(e);
    const w = world(e);
    expect(inReach(allActs(), w).some((q) => q.act.name === 'join')).toBe(false);
    expect(ringed(inReach(allActs(), w), null)?.act.word(w, ringed(inReach(allActs(), w), null)!.target)).toBe('Ask Hale what she needs');
  });

  it('her joining is played once: her people asked onto her pier, and "Hale is yours" said once after a moment', () => {
    const e = empire(1000);
    atSea(e);
    joined('hale');
    expect(takeJoins()).toEqual(['hale']);
    expect(takeJoins()).toEqual([]);
    tickJoin(YOURS_AFTER / 2);
    expect(said).toEqual([]);
    for (let i = 0; i < 10; i++) tickJoin(0.5);
    expect(said.map((l) => l.text)).toEqual(['Hale is yours']);
  });
});
