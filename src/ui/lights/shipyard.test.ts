// The shipyard's card and a ship's card (shipyard.ts): what they list and offer, as the rules number it. The cards
// themselves are looked at in the browser.

import { describe, expect, test } from 'vitest';
import type { Ship, TownState, Yard } from './api';
import { SHIP_ROWS } from '@/empire/lights/tuning';
import { becomesLine, herName, ladderOf, nextLine, nextSaid, offersOf, shipBars, shipFor, shipName, shipOffer, shipPicture, shipRole, slipFor, slipLine, yardCardOf } from './shipyard';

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
  test('(Home 30) what the next level takes, wherever it joins the yard, and the ship it opens', () => {
    expect(nextLine({ grow: { part: 'shed', cols: [], y: 1, more: 4 } })).toBe('yard.more-house');
    expect(nextLine({ grow: { part: 'quay', cols: [], y: 0, more: 3 } })).toBe('yard.more-dock');
    expect(nextLine({ grow: null })).toBeNull();
    expect(nextLine({})).toBeNull();
  });
  test('(Home 30) a piece held against the yard: how many more, or what it becomes; elsewhere, or another piece, nothing', () => {
    const slip = { kind: 'slip' as const, cols: [{ x: 5, z: 10 }, { x: 6, z: 10 }], y: 0, dx: 0, dz: 1, n: 1, x: 5, z: 10 };
    const y = { pieces: [slip], grow: { part: 'long' as const, cols: [], y: 0, more: 2, onto: [{ x: 9, z: 12 }] } };
    expect(becomesLine([y], 'dock', 7, 10)).toBe('yard.becomes-more');
    expect(becomesLine([y], 'dock', 7, 10, 2)).toBe('yard.becomes');
    expect(becomesLine([y], 'dock', 9, 13)).toBe('yard.becomes-more');
    expect(becomesLine([y], 'dock', 20, 10)).toBeNull();
    expect(becomesLine([y], 'house', 7, 10)).toBeNull();
    expect(becomesLine([{ ...y, grow: null }], 'dock', 7, 10)).toBeNull();
  });
  test('(Sea 28) the ladder: five tiers, those it stands at ticked, the next, the rest; each the ship it opens', () => {
    const l = ladderOf({ slip: 2, tier: 2 });
    expect(l.map((r) => r.state)).toEqual(['done', 'done', 'next', 'later', 'later']);
    expect(l.map((r) => r.part)).toEqual(['slip', 'shed', 'long', 'quay', 'loft']);
    expect(l.map((r) => r.ship)).toEqual(['skiff', 'cog', 'pathfinder', 'frigate', 'galleon']);
    expect(ladderOf({ slip: 0 }).map((r) => r.state)).toEqual(['next', 'later', 'later', 'later', 'later']);
    expect(ladderOf({ slip: 5, tier: 5 }).every((r) => r.state === 'done')).toBe(true);
    // Under the next step: how it is built and what it opens; a Dock of the slip to put back; no room beside it.
    expect(nextSaid({ grow: { part: 'quay', cols: [{ x: 1, z: 1 }], y: 0 } })).toBe('yard.more-dock');
    expect(nextSaid({ grow: { part: 'slip', cols: [{ x: 1, z: 1 }], y: 0 } })).toBe('yard.mend');
    expect(nextSaid({ grow: { part: 'loft', cols: [], y: 1, cramped: true } })).toBe('yard.cramped');
    expect(nextSaid({ grow: null })).toBeNull();
  });
  test('two rows: Explore (skiff, pathfinder) and Fight (cog, galleon, frigate, ironclad)', () => {
    expect(SHIP_ROWS).toEqual({ explore: ['skiff', 'pathfinder'], fight: ['cog', 'galleon', 'frigate', 'ironclad'] });
  });
  test('the bars: the skiff fastest, the pathfinder next and sees furthest, the frigate the most guns', () => {
    const b = (k: Parameters<typeof shipBars>[0]) => shipBars(k, ['skiff', 'cog', 'galleon', 'pathfinder', 'frigate']);
    expect(b('skiff').speed).toBe(1);
    expect(b('pathfinder').speed).toBeGreaterThan(b('frigate').speed);
    expect(b('frigate').speed).toBeGreaterThan(b('galleon').speed);
    expect(b('pathfinder').sight).toBe(1);
    expect(b('frigate').guns).toBe(1);
    expect(b('frigate').guns).toBeGreaterThan(b('galleon').guns);
    expect(b('pathfinder').guns).toBeLessThan(b('galleon').guns / 4);
    // (Sea 40) The ironclad, once the yard offers her: the most guns of all.
    expect(shipBars('ironclad').guns).toBe(1);
    expect(shipBars('frigate').guns).toBeLessThan(1);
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

describe("(Sea 34) the shipyard's card made plain: its rows", () => {
  const ALL: Yard['offers'] = [
    { kind: 'galleon', price: 5000, minutes: 1, can: false },
    { kind: 'skiff', price: 150, minutes: 0.25, can: true },
    { kind: 'frigate', price: 2400, minutes: 1, can: false },
    { kind: 'cog', price: 400, minutes: 0.5, can: true },
    { kind: 'pathfinder', price: 1800, minutes: 0.75, can: false },
  ];
  const quay = { part: 'quay' as const, cols: [{ x: 1, z: 1 }], y: 0 };
  test('its level; the slip free; what it builds first in tier order, then what it cannot, each with the one thing it needs', () => {
    const c = yardCardOf({ slip: 3, tier: 3, offers: ALL, grow: quay, building: null }, 1200, [], null);
    expect(c.level).toBe(3);
    expect(c.slip).toEqual({ state: 'free' });
    expect(c.tiles.map((x) => [x.kind, x.can])).toEqual([
      ['skiff', true],
      ['cog', true],
      ['pathfinder', true],
      ['frigate', false],
      ['galleon', false],
    ]);
    // Short of gold: how much more.
    expect(c.tiles.map((x) => x.short)).toEqual([0, 0, 600, 1200, 3800]);
    // The next tier's ship: its part in plain words and "Show me"; further on, the level it needs.
    expect(c.tiles[3]).toMatchObject({ need: 'yard.why-level', show: true });
    expect(c.tiles[4]).toMatchObject({ need: 'yard.why-level', show: false });
    expect(c.tiles.slice(0, 3).every((x) => x.need === null && !x.show)).toBe(true);
    expect(c.grow).toEqual({ said: 'yard.more-dock', show: true, top: false });
  });
  test('the ship on the slip and her progress; then launched; the launch forgotten once she is gone', () => {
    const ships = [{ id: 1, kind: 'skiff' as const, state: 'building' as const, progress: 0.4 }];
    expect(yardCardOf({ slip: 1, offers: ALL, grow: null, building: 1 }, 0, ships, null).slip).toEqual({ state: 'building', id: 1, kind: 'skiff', progress: 0.4 });
    const out = [{ id: 1, kind: 'skiff' as const, state: 'idle' as const, progress: 1 }];
    expect(yardCardOf({ slip: 1, offers: ALL, grow: null, building: null }, 0, out, 1).slip).toEqual({ state: 'launched', id: 1, kind: 'skiff' });
    expect(yardCardOf({ slip: 1, offers: ALL, grow: null, building: null }, 0, [], 1).slip).toEqual({ state: 'free' });
    // A new one on the slip is said before the last launch.
    const both = [...out, { id: 2, kind: 'skiff' as const, state: 'building' as const, progress: 0.1 }];
    expect(yardCardOf({ slip: 1, offers: ALL, grow: null, building: 2 }, 0, both, 1).slip).toMatchObject({ state: 'building', id: 2 });
  });
  test('a yard missing a slip Dock: everything locked, the skiff asks for the Dock back; cramped: no Show me; the top: whole', () => {
    const lost = yardCardOf({ slip: 0, tier: 0, offers: ALL, grow: { part: 'slip', cols: [{ x: 1, z: 1 }], y: 0 }, building: null }, 9999, [], null);
    expect(lost.tiles.every((x) => !x.can)).toBe(true);
    expect(lost.tiles[0]).toMatchObject({ kind: 'skiff', need: 'yard.why-slip', show: true });
    expect(lost.grow).toMatchObject({ said: 'yard.mend', show: true });
    const cramped = yardCardOf({ slip: 4, offers: ALL, grow: { part: 'loft', cols: [], y: 1, cramped: true }, building: null }, 0, [], null);
    expect(cramped.tiles.find((x) => x.kind === 'galleon')).toMatchObject({ need: 'yard.why-level', show: false });
    expect(cramped.grow).toMatchObject({ said: 'yard.cramped', show: false });
    const top = yardCardOf({ slip: 5, offers: ALL, grow: null, building: null }, 9999, [], null);
    expect(top.tiles.every((x) => x.can && x.short === 0)).toBe(true);
    expect(top.grow).toEqual({ said: 'yard.top', show: false, top: true });
  });
  test('her name by her id and each kind its two-word role', () => {
    expect(herName(1)).toBe('names.0');
    expect(herName(13)).toBe('names.0 2');
    for (const k of ['skiff', 'cog', 'pathfinder', 'frigate', 'galleon'] as const) expect(shipRole(k)).toBe(`yard.role-${k}`);
  });
});
