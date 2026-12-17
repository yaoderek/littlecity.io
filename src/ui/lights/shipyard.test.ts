// The shipyard's card and a ship's card (shipyard.ts): what they list and offer, as the rules number it. The cards
// themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Ship, TownState, Yard } from './api';
import { SHIP_ROWS } from '@/empire/lights/tuning';
import { ladderOf, nextLine, nextSaid, offersOf, shipBars, shipFor, shipName, shipOffer, shipPicture, slipFor, slipLine, whyNot } from './shipyard';

const OFFERS: Yard['offers'] = [
  { kind: 'skiff', price: 150, minutes: 2, can: true },
  { kind: 'cog', price: 600, minutes: 4, can: true },
  { kind: 'galleon', price: 2500, minutes: 12, can: false },
];
const town = (id: string, stance: TownState['stance'], met = true): TownState => ({ id, met, standing: stance === 'friendly' ? 60 : 30, stance, route: false, visitDue: null });
const ship = (o: Partial<Ship>): Ship => ({ id: 1, kind: 'cog', state: 'idle', progress: 1, route: null, yard: 'yard@1', ...o });

describe("the shipyard's card", () => {
  test('(Sea 24) a yard of two tiers: the galleon pencilled with why; short of gold marked', () => {
    const rows = offersOf({ slip: 2, offers: OFFERS }, 1500);
    expect(rows.map((r) => [r.kind, r.fits, r.short])).toEqual([
      ['skiff', true, false],
      ['cog', true, false],
      ['galleon', false, true],
    ]);
    expect(rows[2]!.need).toBe(5);
    expect(offersOf({ slip: 5, offers: OFFERS }, 100).every((r) => r.fits && r.short)).toBe(true);
  });
  test('every ship has a name, a line, a picture and the yard tier she needs', () => {
    for (const k of ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate'] as const) {
      expect(shipName(k).length).toBeGreaterThan(2);
      expect(shipFor(k).length).toBeGreaterThan(5);
      expect(shipPicture(k)).toMatch(/^<svg class="lc-ship-pic" viewBox="0 0 32 24"/);
    }
    expect([slipFor('skiff'), slipFor('cog'), slipFor('pathfinder'), slipFor('frigate'), slipFor('galleon')]).toEqual([1, 2, 3, 4, 5]);
  });
  test('(Sea 24) why a ship waits: the next tier\'s piece, or a bigger yard; what the next tier opens', () => {
    expect(whyNot(1, 2)).toBe('yard.why-shed');
    expect(whyNot(2, 3)).toBe('yard.why-long');
    expect(whyNot(3, 4)).toBe('yard.why-quay');
    expect(whyNot(4, 5)).toBe('yard.why-loft');
    expect(whyNot(1, 5)).toBe('yard.why-more');
    expect(nextLine({ grow: { part: 'shed', cols: [], y: 1 } })).toBe('yard.next-shed');
    expect(nextLine({ grow: null })).toBeNull();
    expect(nextLine({})).toBeNull();
  });
  test('(Sea 28) the ladder: five tiers, those it stands at ticked, the next, the rest; each the ship it opens', () => {
    const l = ladderOf({ slip: 2, tier: 2 });
    expect(l.map((r) => r.state)).toEqual(['done', 'done', 'next', 'later', 'later']);
    expect(l.map((r) => r.part)).toEqual(['slip', 'shed', 'long', 'quay', 'loft']);
    expect(l.map((r) => r.ship)).toEqual(['skiff', 'cog', 'pathfinder', 'frigate', 'galleon']);
    expect(ladderOf({ slip: 0 }).map((r) => r.state)).toEqual(['next', 'later', 'later', 'later', 'later']);
    expect(ladderOf({ slip: 5, tier: 5 }).every((r) => r.state === 'done')).toBe(true);
    // Under the next step: how it is built and what it opens; a Dock of the slip to put back; no room beside it.
    expect(nextSaid({ grow: { part: 'quay', cols: [{ x: 1, z: 1 }], y: 0 } })).toBe('yard.next-quay');
    expect(nextSaid({ grow: { part: 'slip', cols: [{ x: 1, z: 1 }], y: 0 } })).toBe('yard.mend');
    expect(nextSaid({ grow: { part: 'loft', cols: [], y: 1, cramped: true } })).toBe('yard.cramped');
    expect(nextSaid({ grow: null })).toBeNull();
  });
  test('two rows: Explore (skiff, pathfinder) and Fight (cog, galleon, frigate)', () => {
    expect(SHIP_ROWS).toEqual({ explore: ['skiff', 'pathfinder'], fight: ['cog', 'galleon', 'frigate'] });
  });
  test('the bars: the skiff fastest, the pathfinder next and sees furthest, the frigate the most guns', () => {
    const b = (k: Parameters<typeof shipBars>[0]) => shipBars(k);
    expect(b('skiff').speed).toBe(1);
    expect(b('pathfinder').speed).toBeGreaterThan(b('frigate').speed);
    expect(b('frigate').speed).toBeGreaterThan(b('galleon').speed);
    expect(b('pathfinder').sight).toBe(1);
    expect(b('frigate').guns).toBe(1);
    expect(b('frigate').guns).toBeGreaterThan(b('galleon').guns);
    expect(b('pathfinder').guns).toBeLessThan(b('galleon').guns / 4);
    for (const k of ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate'] as const) for (const v of Object.values(b(k))) expect(v).toBeGreaterThanOrEqual(0);
  });
  test("the slip's line: what the wrights are at and the seconds left, in words", () => {
    expect(slipLine('pathfinder', 0)).toBe('laying the keel · 45 s');
    expect(slipLine('frigate', 0.5)).toMatch(/ · 30 s$/);
    expect(slipLine('frigate', 0.99)).toBe('stepping the mast · 1 s');
  });
});

describe("a ship's card", () => {
  test('an idle cog: trade with each friendly town not already served', () => {
    const towns = [town('a', 'friendly'), town('b', 'friendly'), town('c', 'neutral'), town('d', 'friendly', false)];
    expect(shipOffer(ship({}), towns, [ship({ id: 2, state: 'route', route: 'b' })])).toEqual({ kind: 'towns', towns: ['a'] });
    expect(shipOffer(ship({}), [town('c', 'neutral')], [])).toEqual({ kind: 'none' });
  });
  test('on her route: whom she trades with (Call her home); a skiff: the helm', () => {
    expect(shipOffer(ship({ state: 'route', route: 'a' }), [], [])).toEqual({ kind: 'trading', town: 'a' });
    expect(shipOffer(ship({ kind: 'skiff' }), [], [])).toEqual({ kind: 'helm' });
    expect(shipOffer(ship({ kind: 'pathfinder' }), [], [])).toEqual({ kind: 'helm' });
    expect(shipOffer(ship({ kind: 'frigate' }), [], [])).toEqual({ kind: 'helm' });
  });
});
