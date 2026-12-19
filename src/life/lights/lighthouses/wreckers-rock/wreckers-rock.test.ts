// Wreckers' Rock's rules (number 4: guarded by the wreckers' ship in its lee, holding till she is within its reach,
// then hunting; beaten, never back, and the lighthouse hers for its gold; their hoard home once) through createEmpire
// with the sloop, the duel and her gun; an old save loads.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents, type Find } from '@/empire/lights-api';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import duel from '@/life/lights/fighting/duel/duel.rules';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';
import gun from '@/life/lights/sea/acts/gun.rules';
import { readyScene } from '@/app/lights-ready';
import { addLines } from '@/i18n';
import { guardedWords } from '@/ui/lights/finds';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { OFF } from '../firstlight/firstlight.scene';
import lines from './wreckers-rock.lines';
import scene, { FAR, GOLD as SCENE_GOLD } from './wreckers-rock.scene';
import wonScene from './wreckers-rock-won.scene';
import wreckers, { HOLDS, HOME, LEE, leeOf, N, SHIP } from './wreckers-rock.rules';
import { layOut } from './wreckers-rock.show';
import { FULL } from '../../../../../tests/helpers/tier';

const LEE_FAR = LEE.far;

const FINDS: Find[] = [1, 2, 3, 4].map((n) => ({ id: n === 1 ? 'beacon' : `beacon-${n}`, kind: 'beacon', x: 40 + n * 30, z: 100, landmass: n }) as Find);
const SEA = 220;
/** The rock: a 6 × 6 islet under number 4 (160, 100); home's fire far to the west. */
const rock = (x: number, z: number): boolean => x >= 158 && x < 164 && z >= 97 && z < 103;
const water = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < SEA && z < SEA && !rock(x, z);
const GOLD = CHAIN.gold[N - 1]!;
const LIT = FINDS.slice(0, 3).map((f) => ({ id: f.id, x: f.x, z: f.z }));
/** A content that hands out its context (to strike their ship as her balls would). */
let kept: Ctx | null = null;
const asker = defineRules({
  name: 'asker',
  read: () => ({}),
  install({ ctx }) {
    kept = ctx;
    return {};
  },
});
const CONTENT = [wreckers, sloop, duel, gun, asker];
const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;

/** Chapter 4, the boat mended and her gun fitted, 1 to 3 lit, every beacon seen, 5,000 gold; `over` laid on the save. */
function opened(over: Record<string, unknown> = {}): Empire {
  const e = createEmpire(1, { ...base, chapter: 4, gold: 5000, boatRepaired: true, seen: FINDS.map((f) => f.id), relit: LIT, content: { gun: { fitted: true } }, ...over }, 0, CONTENT);
  e.setFire(20, 100);
  e.setWater(water);
  e.setFinds(FINDS);
  return e;
}
function heard<K extends keyof EmpireEvents>(e: Empire, k: K): EmpireEvents[K][] {
  const got: EmpireEvents[K][] = [];
  e.on(k, (p) => got.push(p));
  return got;
}
let clock = 0;
const tick = (e: Empire, n = 1): void => {
  for (let i = 0; i < n; i++) {
    clock += 0.25;
    e.tick(clock * 1000, clock);
  }
};
const theirs = (e: Empire) => e.foes().find((f) => f.id === `sloop-${SHIP}`) ?? null;
const her = (e: Empire, x: number, z: number) => contentOf(e, gun)!.her({ x, z, heading: 90, craft: { kind: 'first', ship: null } });

describe("Wreckers' Rock", () => {
  test('the lee (07b): open water off the rock on her side of it, room all round, clear of the landing', () => {
    const lee = leeOf({ x: 160, z: 100 }, { x: 20, z: 100 }, water)!;
    // Toward home's fire (west), off the rock, not behind it.
    expect(lee.x).toBeLessThan(158 - 2);
    expect(Math.hypot(lee.x - 160.5, lee.z - 100.5)).toBeLessThanOrEqual(LEE.far + 1);
    for (let dz = -LEE.clear; dz <= LEE.clear; dz++) for (let dx = -LEE.clear; dx <= LEE.clear; dx++) expect(water(Math.floor(lee.x) + dx, Math.floor(lee.z) + dz)).toBe(true);
    // Never on the landing: aside of where a boat lies off the tower.
    const off = { x: 155, z: 100 };
    const aside = leeOf({ x: 160, z: 100 }, { x: 20, z: 100 }, water, off)!;
    expect(Math.hypot(aside.x - (off.x + 0.5), aside.z - (off.z + 0.5))).toBeGreaterThanOrEqual(LEE.room);
    expect(aside.x).toBeLessThan(160);
    // A rock with land close on her side: the station swings to the open water.
    const cape = (x: number, z: number): boolean => water(x, z) && !(x >= 146 && x < 158 && z >= 96 && z < 112);
    const swung = leeOf({ x: 160, z: 100 }, { x: 20, z: 100 }, cape)!;
    expect(swung.z).toBeLessThan(97);
    // Land all along her side (a rock in a sound): the station is found round it, never on the landing.
    const sound = (x: number, z: number): boolean => water(x, z) && x >= 158;
    const round = leeOf({ x: 160, z: 100 }, { x: 20, z: 100 }, sound)!;
    expect(round).not.toBeNull();
    for (let dz = -LEE.clear + 1; dz <= LEE.clear - 1; dz++) for (let dx = -LEE.clear + 1; dx <= LEE.clear - 1; dx++) expect(sound(Math.floor(round.x) + dx, Math.floor(round.z) + dz)).toBe(true);
    expect(Math.hypot(round.x - 160.5, round.z - 100.5)).toBeGreaterThanOrEqual(LEE.near - 1);
    expect(leeOf({ x: 160, z: 100 }, null, () => false)).toBeNull();
  });

  test('guarded: their ship lies in the lee, holding, armed; the lighthouse cannot be bought while it floats', () => {
    const e = opened();
    tick(e, 2);
    const me = contentOf(e, wreckers)!;
    expect(me.place).toMatchObject({ n: 4, id: 'beacon-4' });
    const f = theirs(e)!;
    expect(f).toMatchObject({ owner: 'sloop', moves: 'hold', boards: true, home: { r: HOME } });
    expect(f.x).toBeLessThan(158);
    expect(Math.hypot(f.x - 160.5, f.z - 100.5)).toBeLessThan(HOME);
    expect(me.state()).toBe('dead');
    expect(me.beaten()).toBe(false);
    expect(e.relightBlock('beacon-4')).toBe('guarded');
    expect(e.relight('beacon-4')).toBeNull();
    expect(e.gold).toBe(5000);
  });

  test('she comes within its reach: it hunts, and its taking has begun (contested); out of reach it holds', () => {
    const e = opened();
    tick(e, 2);
    const f0 = theirs(e)!;
    her(e, f0.x - (HOLDS + 6), f0.z);
    tick(e, 4);
    expect(theirs(e)!.moves).toBe('hold');
    expect(contentOf(e, wreckers)!.state()).toBe('dead');
    her(e, f0.x - (HOLDS - 1), f0.z);
    tick(e, 2);
    expect(theirs(e)!.moves).toBe('hunt');
    expect(contentOf(e, wreckers)!.woke()).toBe(true);
    expect(contentOf(e, wreckers)!.state()).toBe('contested');
    // Awake is kept through a save.
    const again = opened(JSON.parse(JSON.stringify(e.snapshot())));
    tick(again, 1);
    expect(theirs(again)!.moves).toBe('hunt');
    expect(contentOf(again, wreckers)!.state()).toBe('contested');
  });

  test('beaten: struck, the lighthouse may be bought, the gold last and whole; relit, their hoard once; it never comes back', () => {
    const e = opened();
    tick(e, 2);
    for (let i = 0; i < 6; i++) strikeFoe(kept!, `sloop-${SHIP}`);
    tick(e, 1);
    const me = contentOf(e, wreckers)!;
    expect(me.beaten()).toBe(true);
    expect(theirs(e)).toBeNull();
    expect(e.relightBlock('beacon-4')).toBeNull();
    const gifts = heard(e, 'lighthouseGift');
    const earned = heard(e, 'earned');
    expect(e.relight('beacon-4')).not.toBeNull();
    expect(me.state()).toBe('lit');
    expect(e.gold).toBe(5000 - GOLD + CHAIN.hoard);
    expect(gifts).toEqual([{ id: 'beacon-4', name: 'wreckers-rock' }]);
    expect(earned.filter((p) => p.gold === CHAIN.hoard)).toHaveLength(1);
    // Loaded again, even with the sloop's bag lost: beaten, lit, no ship laid, nothing given twice.
    const snap = JSON.parse(JSON.stringify(e.snapshot())) as { content: Record<string, unknown> };
    expect(snap.content['wreckers-rock']).toEqual({ beaten: true });
    delete snap.content.sloop;
    const back = opened(snap as unknown as Record<string, unknown>);
    const g2 = heard(back, 'lighthouseGift');
    tick(back, 4);
    expect(contentOf(back, wreckers)!.beaten()).toBe(true);
    expect(contentOf(back, wreckers)!.state()).toBe('lit');
    expect(theirs(back)).toBeNull();
    expect(back.relight('beacon-4')).toBeNull();
    expect(g2).toEqual([]);
  });

  test('beaten and loaded again before it is relit: still beaten without the sloop, never laid again', () => {
    const snap = opened({ content: { gun: { fitted: true }, 'wreckers-rock': { beaten: true } } });
    tick(snap, 4);
    expect(theirs(snap)).toBeNull();
    expect(contentOf(snap, sloop)!.ships[SHIP]).toBeUndefined();
    expect(snap.relightBlock('beacon-4')).toBeNull();
  });

  test('an old save loads: no bag, a broken one: dead, untouched, their ship laid; lit before this: no ship at all', () => {
    for (const bag of [undefined, null, 'junk', 7, [], { beaten: 'yes' }]) {
      const e = opened({ content: { gun: { fitted: true }, 'wreckers-rock': bag, sloop: bag } });
      tick(e, 2);
      expect(contentOf(e, wreckers)!.state()).toBe('dead');
      expect(contentOf(e, wreckers)!.beaten()).toBe(false);
      expect(theirs(e)?.moves).toBe('hold');
    }
    const lit = opened({ relit: [...LIT, { id: 'beacon-4', x: 160, z: 100 }] });
    tick(lit, 2);
    expect(contentOf(lit, wreckers)!.state()).toBe('lit');
    expect(theirs(lit)).toBeNull();
  });

  test('drawn: the false light on the shore beside the landing, the wrecks in the water under it, the huts on the rock behind', () => {
    // A 9 x 9 rock, the landing to the west (toward the fire).
    const land = (x: number, z: number): boolean => x >= 156 && x < 165 && z >= 96 && z < 105;
    const foot = { x: 160.5, z: 100.5 }, front = -Math.PI / 2;
    const { light, wrecks, huts } = layOut(land, foot, front, { x: 170.5, z: 100.5 });
    expect(light).not.toBeNull();
    expect(land(Math.floor(light!.x), Math.floor(light!.z))).toBe(true);
    expect(Math.hypot(light!.x - foot.x, light!.z - foot.z)).toBeLessThanOrEqual(5);
    // Not in the landing's lane (west of the tower, within 1.6 of its line).
    expect(light!.x < foot.x && Math.abs(light!.z - foot.z) < 1.6).toBe(false);
    expect(wrecks).toHaveLength(2);
    for (const w of wrecks) {
      expect(land(Math.floor(w.x), Math.floor(w.z))).toBe(false);
      expect(Math.hypot(w.x - light!.x, w.z - light!.z)).toBeLessThanOrEqual(4.5);
      expect(Math.hypot(w.x - 170.5, w.z - 100.5)).toBeGreaterThan(5);
    }
    expect(huts.length).toBeGreaterThanOrEqual(2);
    expect(huts.length).toBeLessThanOrEqual(3);
    for (const h of huts) {
      expect(land(Math.floor(h.x), Math.floor(h.z))).toBe(true);
      expect(h.x).toBeGreaterThan(foot.x - 1);
    }
    // No rock at all: nothing drawn but what has room.
    expect(layOut(() => false, foot, front, null)).toEqual({ light: null, wrecks: [], huts: [] });
  });

  test("its card (07b): while their ship floats it says it is guarded and offers no price; beaten, the price is back", () => {
    addLines(lines.byLang);
    const e = opened();
    tick(e, 2);
    expect(guardedWords(e, 'beacon-4')).toBe('Their ship guards it');
    // Another lighthouse, and an unknown id: no guard words.
    expect(guardedWords(e, 'beacon-3')).toBeNull();
    expect(guardedWords(e, 'nowhere')).toBeNull();
    expect(guardedWords(null, 'beacon-4')).toBeNull();
    for (let i = 0; i < 6; i++) strikeFoe(kept!, `sloop-${SHIP}`);
    tick(e, 2);
    expect(contentOf(e, wreckers)!.beaten()).toBe(true);
    expect(guardedWords(e, 'beacon-4')).toBeNull();
  });

  test('its lines', () => {
    expect(lines.byLang.en['wreckers-rock.gift']).toBe(`Their hoard: ${CHAIN.hoard.toLocaleString('en')} gold`);
    expect(lines.byLang.en['wreckers-rock.guarded']).toBe('Their ship guards it');
  });

  test.runIf(FULL)('its scenes open as the shell opens them (seed 7): far off it with her gun, their ship holding in the lee out of reach; won: struck, lying off it, the relight ready', () => {
    for (const sc of [scene, wonScene]) {
      const r = readyScene(sc.from, 7, 1_700_000_000_000, [], sc);
      const { plan, terrain, state } = r.boot;
      const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), 1_700_000_000_000, CONTENT);
      e.setFire(plan.landing.fire.x, plan.landing.fire.z);
      e.setFinds(plan.finds);
      e.setLighthouses(plan.lighthouses ?? []);
      const me = contentOf(e, wreckers)!;
      const at = me.place!;
      expect(at.n).toBe(4);
      expect(contentOf(e, gun)!.fitted).toBe(true);
      expect(e.gold).toBe(SCENE_GOLD);
      const lying = state.voyage as { x: number; z: number; heading: number };
      expect(hullFits(solidOf(EMPIRE_SIZE, terrain.height, []).solid, lying.x, lying.z, lying.heading)).toBe(true);
      expect(r.look).toMatchObject({ on: 'boat' });
      const ship = contentOf(e, sloop)!.ships[SHIP]!;
      expect(ship).toBeTruthy();
      expect(Math.hypot(ship.x - (at.x + 0.5), ship.z - (at.z + 0.5))).toBeLessThan(LEE_FAR + 1);
      expect(Math.hypot(lying.x - ship.home.x, lying.z - ship.home.z)).toBeLessThan(ship.home.r + 4);
      if (sc === scene) {
        expect(Math.abs(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5)) - FAR)).toBeLessThanOrEqual(6.01);
        expect(Math.hypot(lying.x - ship.x, lying.z - ship.z)).toBeGreaterThan(HOLDS);
        expect(ship.struck).toBe(false);
        expect(e.relightBlock(at.id)).toBe('guarded');
      } else {
        expect(Math.hypot(lying.x - (at.x + 0.5), lying.z - (at.z + 0.5))).toBeLessThanOrEqual(OFF);
        expect(ship.struck).toBe(true);
        expect(me.beaten()).toBe(true);
        expect(e.relightBlock(at.id)).toBeNull();
        expect(me.state()).toBe('dead');
      }
    }
  });
});
