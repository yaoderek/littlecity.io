// The Red Fort's rules (number 6: the Red Sails' fort, guarded by five longships at their berths; all five sunk, the
// nation is beaten and the fort's beacon relit, free and at once) through createEmpire on seed 7's world; an old
// save in which the old fight beat them loads lit and asks nothing; one taken with the harbour open and the garrison
// still standing (before Slice 03 cut it) is won at once.
import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire, type Empire, type EmpireEvents } from '@/empire/lights-api';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { FORT_REACH } from '@/empire/lights/fighting/tuning';
import { generateEmpireWorld } from '@/world/big/empire-world';
import longship, { BERTH, LONGSHIP, longshipId } from '../../fighting/foes/longship/longship.rules';
import { addLines } from '@/i18n';
import lines from './red-fort.lines';

addLines(lines.byLang);
import redFort, { BAND, N, NATION, SHIPS, siteOf } from './red-fort.rules';

afterAll(() => setMapSize(48));

const { plan, terrain } = generateEmpireWorld(7);
const SIZE = Math.round(Math.sqrt(terrain.height.length));
const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SIZE && z < SIZE && terrain.height[x + z * SIZE] === 0;
const FORT = plan.nations.find((n) => n.id === NATION)!;
const ID = 'fort:red-sails';
let kept: Ctx | null = null;
const asker = defineRules({
  name: 'asker',
  read: () => ({}),
  install({ ctx }) {
    kept = ctx;
    return {};
  },
});
const CONTENT = [longship, redFort, asker];
const fixture = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(`../../../../empire/lights/lighthouses/fixtures/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;

/** An empire on seed 7's world, opened from `saved`, handed the world as the shell does. */
function opened(saved: unknown, settle = true): Empire {
  const e = createEmpire(7, saved, 1000, CONTENT);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses);
  e.setNations(plan.nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
  e.setWater(wet);
  if (settle) contentOf(e, redFort)!.settle(FORT);
  return e;
}
const fresh = (): Empire => opened({ ...(createEmpire(7, null, 0).snapshot() as Record<string, unknown>), chapter: 6, gold: 5000 });
let clock = 0;
const tick = (e: Empire, n = 1): void => {
  for (let i = 0; i < n; i++) {
    clock += 0.25;
    e.tick(clock * 1000, clock);
  }
};
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}
const theirs = (e: Empire) => e.foes().filter((f) => f.id.startsWith(`longship-${BAND}-`));
const stateOfSix = (e: Empire) => e.lighthouses().find((l) => l.id === ID)?.state;
const sink = (i: number): void => {
  for (let k = 0; k < LONGSHIP.hits; k++) strikeFoe(kept!, longshipId(BAND, i));
};
const snap = (e: Empire): Record<string, unknown> => JSON.parse(JSON.stringify(e.snapshot())) as Record<string, unknown>;

describe('the Red Fort', () => {
  test('the site: their berths by the jetty, their home water round the harbour and its mouth', () => {
    const site = siteOf(FORT);
    expect(site.berths).toHaveLength(SHIPS);
    expect(site.middle).toEqual({ x: FORT.x + 0.5, z: FORT.z + 0.5 });
    for (const b of site.berths) expect(Math.hypot(b.x - site.home.x, b.z - site.home.z)).toBeLessThan(site.home.r);
    expect(Math.hypot(FORT.mouth.x + 0.5 - site.home.x, FORT.mouth.z + 0.5 - site.home.z)).toBeLessThan(site.home.r);
  });

  test('the claim: number 6 is the fort, never bought, no Relight while it stands', () => {
    const e = fresh();
    tick(e, 2);
    const me = contentOf(e, redFort)!;
    expect(me.place).toMatchObject({ n: N, id: ID, kind: 'fort' });
    expect(me.state()).toBe('dead');
    expect(e.relightBlock(ID)).toBe('fort');
    expect(e.relight(ID)).toBeNull();
    expect(e.gold).toBe(5000);
  });

  test('guarded: five longships at their berths', () => {
    const e = fresh();
    tick(e, 2);
    const ships = theirs(e);
    expect(ships).toHaveLength(SHIPS);
    const site = siteOf(FORT);
    ships.forEach((f, i) => {
      // (Lighthouses 08b) At their berths, or a little off them so they lie apart.
      expect(Math.hypot(f.x - site.berths[i]!.x, f.z - site.berths[i]!.z)).toBeLessThanOrEqual(BERTH.reach * Math.SQRT2);
      expect(f.home).toMatchObject({ r: site.home.r });
    });
    expect(contentOf(e, redFort)!.open()).toBe(false);
    expect(contentOf(e, redFort)!.afloat()).toBe(SHIPS);
  });

  test('their ships sunk stay sunk through a save; all five down, the fort is hers', () => {
    const e = fresh();
    tick(e, 2);
    sink(0);
    sink(3);
    tick(e, 1);
    const me = contentOf(e, redFort)!;
    expect(me.state()).toBe('contested');
    expect(me.afloat()).toBe(3);
    // Loaded again, even with the longships' bag lost: the two sunk are not laid again.
    const s1 = snap(e) as { content: Record<string, unknown> };
    expect(s1.content['red-fort']).toMatchObject({ sunk: [0, 3] });
    delete s1.content.longship;
    const back = opened(s1);
    tick(back, 2);
    expect(theirs(back)).toHaveLength(3);
    expect(contentOf(back, redFort)!.state()).toBe('contested');
    // Sink the rest.
    const left = theirs(back).map((f) => f.id);
    for (const id of left) for (let k = 0; k < LONGSHIP.hits; k++) strikeFoe(kept!, id);
    tick(back, 1);
    const b = contentOf(back, redFort)!;
    expect(b.open()).toBe(true);
    expect(b.beaten()).toBe(true);
    const again = opened(snap(back));
    tick(again, 2);
    expect(theirs(again)).toHaveLength(0);
    expect(contentOf(again, redFort)!.beaten()).toBe(true);
  });

  test('four sunk wins nothing; the fifth, and the Red Sails are beaten and it is relit at once', () => {
    const e = fresh();
    tick(e, 2);
    for (let i = 0; i < SHIPS - 1; i++) sink(i);
    tick(e, 2);
    expect(contentOf(e, redFort)!.beaten()).toBe(false);
    for (let i = 0; i < SHIPS; i++) sink(i);
    const gifts = heard(e, 'lighthouseGift');
    const beaten = heard(e, 'beaten');
    tick(e, 2);
    const me = contentOf(e, redFort)!;
    expect(me.beaten()).toBe(true);
    expect(stateOfSix(e)).toBe('lit');
    expect(e.gold).toBe(5000);
    expect(gifts).toEqual([{ id: ID, name: 'red-fort' }]);
    expect(beaten).toHaveLength(1);
    expect(beaten[0]!.light).toMatchObject({ id: ID, great: true, reach: FORT_REACH });
    expect(e.lights().some((l) => l.id === ID && l.reach === FORT_REACH)).toBe(true);
    expect(e.litWater().some((w) => w.id === ID)).toBe(true);
    expect(e.nations().find((n) => n.id === NATION)?.beaten).toBe(true);
    expect((snap(e).nations as Record<string, unknown>)[NATION]).toMatchObject({ beaten: true, under: null, nextAt: null });
    expect(e.assaultDue).toBeNull();
    // Never again: a long while on, no assault, nothing given twice, and a save loads the same.
    const assaults = heard(e, 'assault');
    tick(e, 400);
    expect(assaults).toHaveLength(0);
    expect(gifts).toHaveLength(1);
    const back = opened(snap(e));
    const g2 = heard(back, 'lighthouseGift');
    tick(back, 4);
    expect(contentOf(back, redFort)!.beaten()).toBe(true);
    expect(stateOfSix(back)).toBe('lit');
    expect(theirs(back)).toHaveLength(0);
    expect(g2).toHaveLength(0);
  });

  test('old saves: the Red Sails beaten by the old fight loads lit, lays nothing and asks no fight; a save with no bag never throws', () => {
    const e = opened(fixture('save-red-sails-beaten'));
    tick(e, 4);
    expect(stateOfSix(e)).toBe('lit');
    expect(contentOf(e, redFort)!.beaten()).toBe(true);
    expect(contentOf(e, redFort)!.site()).toBeNull();
    expect(theirs(e)).toHaveLength(0);
    expect(e.assaultDue).toBeNull();
    for (const name of ['save-neither', 'save-beacon-lit', 'save-chain-broken']) {
      const o = opened(fixture(name), false);
      expect(() => tick(o, 4)).not.toThrow();
      expect(stateOfSix(o)).toBe('dead');
      expect(() => contentOf(o, redFort)!.settle(FORT)).not.toThrow();
      tick(o, 2);
      expect(theirs(o)).toHaveLength(SHIPS);
    }
    // (Slice 03) Taken with the harbour open and the garrison still standing (the landing to come): won at once, its
    // garrison's bag and `told` read and dropped.
    const waiting = { ...(createEmpire(7, null, 0).snapshot() as Record<string, unknown>), chapter: 6, gold: 5000 } as Record<string, unknown>;
    waiting.content = { 'red-fort': { site: siteOf(FORT), sunk: [0, 1, 2, 3, 4], laid: [0, 1, 2, 3, 4], open: true, told: true, beaten: false }, squads: { kinds: {}, mend: {}, garrisons: { 'red-fort': { beaten: false, standing: 12 } } } };
    const w = opened(waiting);
    expect(() => tick(w, 2)).not.toThrow();
    expect(contentOf(w, redFort)!.beaten()).toBe(true);
    expect(stateOfSix(w)).toBe('lit');
    // A broken bag reads as none.
    const broken = { ...(createEmpire(7, null, 0).snapshot() as Record<string, unknown>), content: { 'red-fort': { site: { middle: 'x' }, sunk: [9, -1, 'a'], open: 3 } } };
    const b = opened(broken);
    expect(() => tick(b, 2)).not.toThrow();
    expect(contentOf(b, redFort)!.open()).toBe(false);
  });

  test('its lines, in all nine languages', () => {
    for (const lang of ['en', 'zh', 'es', 'fr', 'pt', 'ja', 'ko', 'de', 'tr'] as const) {
      expect(Object.keys(lines.byLang[lang]).sort(), lang).toEqual(['red-fort.gift', 'red-fort.ships']);
      for (const k of ['red-fort.ships']) {
        const v = (lines.byLang[lang] as Record<string, string | { other: string }>)[k]!;
        expect(typeof v === 'string' ? v : v.other, `${lang} ${k}`).toContain('{n}');
      }
    }
    // (08b) What is left, as the tag says it.
    expect(lines.line('red-fort.ships', { n: 3 })).toBe('Sink their longships: 3 left');
    expect(lines.line('red-fort.ships', { n: 1 })).toBe('Sink their longship: 1 left');
  });
});
