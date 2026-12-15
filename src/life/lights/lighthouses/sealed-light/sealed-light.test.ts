// The Sealed Light's rules (number 9: capped in stone, its price not offered until the Big One breaks the cap; broken,
// never sealed again; then its gold, and a Monument piece once) through createEmpire with the powers' drawer; its
// card's words; an old save loads.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { addLines } from '@/i18n';
import powers from '@/life/lights/fighting/powers/powers.rules';
import { gateFor, spentWhereItFalls } from '@/life/lights/raid/pay';
import { guardedWords } from '@/ui/lights/finds';
import lines from './sealed-light.lines';
import sealed, { BREAKER, COURT, N, STONE } from './sealed-light.rules';

const FINDS: Find[] = Array.from({ length: 10 }, (_, i) => ({ id: i === 0 ? 'beacon' : `beacon-${i + 1}`, kind: 'beacon', x: 40 + (i + 1) * 30, z: 100, landmass: i + 1 }) as Find);
const ID = `beacon-${N}`;
const TOWER = FINDS[N - 1]!;
const GOLD = CHAIN.gold[N - 1]!;
const LIT = FINDS.slice(0, N - 1).map((f) => ({ id: f.id, x: f.x, z: f.z }));
const CONTENT = [sealed, powers];
const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;

/** Chapter 8, the boat mended, 1 to 8 lit, every beacon seen, 10,000 gold; `over` laid on the save. */
function opened(over: Record<string, unknown> = {}, content = CONTENT): Empire {
  const e = createEmpire(1, { ...base, chapter: 8, gold: 10000, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, ...over }, 0, content);
  e.setFinds(FINDS);
  // (Its first ticks claim its stone, as the game's first frames do: the very first is no time at all.)
  tick(e);
  tick(e);
  return e;
}
let clock = 0;
function tick(e: Empire): void {
  clock += 1;
  e.tick(clock * 1000, clock);
}
const tray = (e: Empire) => e.specials().find((s) => s.piece === 'monument')?.held ?? 0;
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}

describe('The Sealed Light', () => {
  test('sealed: guarded, no relight; only the Big One near it breaks it; then its gold, lit, a Monument once', () => {
    const e = opened();
    const me = contentOf(e, sealed)!;
    const p = contentOf(e, powers)!;
    expect(me.place).toMatchObject({ n: N, id: ID });
    expect(me.stone()).toEqual({ x: TOWER.x + 0.5, z: TOWER.z + 0.5 });
    expect(me.broken()).toBe(false);
    expect(me.state()).toBe('dead');
    expect(e.relightBlock(ID)).toBe('guarded');
    const gold = e.gold;
    expect(e.relight(ID)).toBeNull();
    expect(e.gold).toBe(gold);
    // Lightning, the bomb, fog and the wave never break it, nor a Big One dropped far off.
    for (const name of ['lightning', 'bomb']) {
      expect(p.buyPower(name)).toBe(true);
      p.usePower(name, { x: TOWER.x + 0.5, z: TOWER.z + 0.5 });
    }
    expect(p.buyPower(BREAKER)).toBe(true);
    expect(p.usePower(BREAKER, { x: TOWER.x + 10, z: TOWER.z })?.broke).toEqual([]);
    tick(e);
    expect(me.broken()).toBe(false);
    expect(e.relightBlock(ID)).toBe('guarded');
    // The Big One within its reach: broken, contested, and its price offered.
    expect(p.buyPower(BREAKER)).toBe(true);
    expect(p.usePower(BREAKER, { x: TOWER.x + 3, z: TOWER.z + 2 })?.broke).toEqual([STONE]);
    expect(me.broken()).toBe(true);
    tick(e);
    expect(me.state()).toBe('contested');
    expect(e.relightBlock(ID)).toBeNull();
    const gifts = heard(e, 'lighthouseGift');
    const before = e.gold, pieces = tray(e);
    expect(e.relight(ID)).not.toBeNull();
    expect(e.gold).toBe(before - GOLD);
    expect(me.state()).toBe('lit');
    expect(tray(e)).toBe(pieces + COURT);
    expect(gifts).toEqual([{ id: ID, name: 'sealed-light' }]);
    expect(e.relight(ID)).toBeNull();
    // Reopened from that save: lit and broken, no piece again.
    const again = opened(e.snapshot() as Record<string, unknown>);
    expect(contentOf(again, sealed)!.state()).toBe('lit');
    expect(contentOf(again, sealed)!.broken()).toBe(true);
    expect(tray(again)).toBe(pieces + COURT);
  });

  test('broken is never lost: kept in its own bag though the powers forget it', () => {
    const e = opened();
    const p = contentOf(e, powers)!;
    p.buyPower(BREAKER);
    p.usePower(BREAKER, { x: TOWER.x, z: TOWER.z });
    tick(e);
    const snap = e.snapshot() as { content: Record<string, unknown> };
    expect(snap.content['sealed-light']).toEqual({ broken: true });
    delete snap.content['@powers'];
    const again = opened(snap as unknown as Record<string, unknown>);
    expect(contentOf(again, sealed)!.broken()).toBe(true);
    expect(again.relightBlock(ID)).toBeNull();
  });

  test('dropped from the Tools drawer (the Mischief gate, then the drop): spent where it falls, and the cap breaks', () => {
    const e = opened();
    const p = contentOf(e, powers)!;
    const spent = spentWhereItFalls(gateFor(e, () => [], () => undefined), () => p);
    // None held: refused, nothing owed.
    expect(spent.gate('nuke', null)).toBe('No Big One held: buy it first');
    spent.fell([TOWER.x, 1, TOWER.z]);
    expect(p.held(BREAKER)).toBe(0);
    expect(p.buyPower(BREAKER)).toBe(true);
    // The gate lets it drop and owes it; the drop at the tower spends it there.
    expect(spent.gate('nuke', null)).toBeNull();
    expect(p.held(BREAKER)).toBe(1);
    spent.fell([TOWER.x + 0.5, 3.2, TOWER.z - 1]);
    expect(p.held(BREAKER)).toBe(0);
    expect(contentOf(e, sealed)!.broken()).toBe(true);
    // A second drop with nothing owed spends nothing; lightning is still spent at the gate.
    spent.fell([TOWER.x, 1, TOWER.z]);
    expect(p.buyPower('lightning')).toBe(true);
    expect(spent.gate('torch', null)).toBeNull();
    expect(p.held('lightning')).toBe(0);
  });

  test('broken but short of gold: it waits, still broken', () => {
    const e = opened({ gold: GOLD - 1, content: { 'sealed-light': { broken: true } } });
    expect(e.relightBlock(ID)).toBe('gold');
    expect(e.relight(ID)).toBeNull();
    expect(e.gold).toBe(GOLD - 1);
    expect(contentOf(e, sealed)!.broken()).toBe(true);
  });

  test('lit in an old save: lit and open, never given its piece', () => {
    const e = opened({ relit: [...LIT, { id: ID, x: TOWER.x, z: TOWER.z }] });
    const me = contentOf(e, sealed)!;
    expect(me.state()).toBe('lit');
    expect(me.broken()).toBe(true);
    expect(e.relight(ID)).toBeNull();
    expect(tray(e)).toBe(0);
  });

  test('a missing or broken bag never throws: sealed', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { broken: 'yes' }]) {
      expect(() => sealed.read(bag)).not.toThrow();
      const e = opened({ content: { 'sealed-light': bag } });
      expect(contentOf(e, sealed)!.broken()).toBe(false);
      expect(() => tick(e)).not.toThrow();
      expect(e.relightBlock(ID)).toBe('guarded');
    }
  });

  test('its card: capped in stone, the Big One and its price now, while sealed; its price once broken', () => {
    addLines(lines.byLang);
    const e = opened();
    expect(guardedWords(e, ID)).toBe('Capped in stone: only a power from above breaks it. The Big One · 1,000 gold');
    const p = contentOf(e, powers)!;
    p.buyPower(BREAKER);
    // One bought: the next is dearer, and the card says so.
    expect(guardedWords(e, ID)).toBe(`Capped in stone: only a power from above breaks it. The Big One · ${p.price(BREAKER).toLocaleString('en')} gold`);
    p.usePower(BREAKER, { x: TOWER.x, z: TOWER.z });
    expect(guardedWords(e, ID)).toBeNull();
    expect(lines.byLang.en['sealed-light.gift']).toBe('From the Grey Court: a Monument');
  });
});
