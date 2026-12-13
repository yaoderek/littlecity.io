// The wreckers' sloop (order 05a): placed by name on the open water nearest its home (waiting till the water is
// known), an armed foe the duel runs; beaten it strikes, taken it is hers; saved and loaded; its two scenes.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { HELM } from '@/empire/voyage/sailing';
import { addLines } from '@/i18n';
import duel from '@/life/lights/fighting/duel/duel.rules';
import gun, { GUN } from '@/life/lights/sea/acts/gun.rules';
import lines from './sloop.lines';
import sloop, { beaten, placeSloop, SLOOP, SLOOP_BEAM, SLOOP_LONG, taken } from './sloop.rules';
import duelScene, { DUEL_SCENE } from './duel.scene';
import hulk from '../hulk/hulk.rules';
import { Stage } from '@/app/lights-ready';
import { homeBerth } from '@/life/lights/sea/scenes';
import { FIND_REACH } from '@/world/big/finds';
import { LAND_REACH } from '@/empire/voyage/voyage';
import lostScene from './duel-lost.scene';

addLines(lines.byLang);

const SEA = 200;
const NOW = 1_700_000_000_000;

/** A content that hands out its context, as Lighthouse 4's will place `wreckers`. */
function asker(): { rules: ReturnType<typeof defineRules>; ctx: () => Ctx } {
  let kept: Ctx | null = null;
  const rules = defineRules({
    name: 'asker',
    read: () => ({}),
    install({ ctx }) {
      kept = ctx;
      return {};
    },
  });
  return { rules, ctx: () => kept! };
}

function sea(saved: Record<string, unknown> = {}, water = true) {
  const a = asker();
  const content = [duel, gun, sloop, a.rules];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold: 400, content: { gun: { fitted: true } }, ...saved }, 0, content);
  // Open sea; an island where its home is asked for.
  const land = (x: number, z: number): boolean => x >= 95 && x < 105 && z >= 95 && z < 105;
  e.setFire(20, 20);
  if (water) e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !land(x, z));
  return { e, ctx: a.ctx, sl: contentOf(e, sloop)!, d: contentOf(e, duel)!, g: contentOf(e, gun)!, land };
}

describe("the wreckers' sloop", () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('placed by name: waits for the water, then lies on the open water nearest its home; placed once; an armed foe of 6 hits that hunts and boards', () => {
    const s = sea({}, false);
    placeSloop(s.ctx(), 'wreckers', { x: 100, z: 100 }, 20);
    expect(s.sl.ships).toEqual({});
    expect(s.e.foes()).toEqual([]);
    s.e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !s.land(x, z));
    s.e.tick(0, 0);
    s.e.tick(100, 0.1);
    const w = s.sl.ships.wreckers!;
    expect(s.land(Math.floor(w.x), Math.floor(w.z))).toBe(false);
    expect(Math.hypot(w.x - 100, w.z - 100)).toBeLessThan(9);
    expect(w.home).toEqual({ x: 100, z: 100, r: 20 });
    placeSloop(s.ctx(), 'wreckers', { x: 10, z: 10 }, 5);
    expect(s.sl.ships.wreckers!.home.x).toBe(100);
    expect(s.e.foes()).toEqual([
      { id: 'sloop-wreckers', owner: 'sloop', x: w.x, z: w.z, r: 1.2, hits: 6, taken: 0, long: 4, beam: 1.2, afloat: true, heading: 0, armed: { reach: 10, lay: 3, wait: 8, reload: 11 }, boards: true, moves: 'hunt', home: { x: 100, z: 100, r: 20 }, speed: 1.2 * HELM.top },
    ]);
    // Her gun outranges it: at 11 columns she fires and it cannot.
    expect(SLOOP.armed.reach).toBeLessThan(11);
    expect(GUN.reach).toBeGreaterThan(11);
    expect([beaten(s.ctx(), 'wreckers'), taken(s.ctx(), 'wreckers'), beaten(s.ctx(), 'nobody')]).toEqual([false, false, false]);
    expect(lines.line('sloop.name')).toBe("The wreckers' sloop");
  });

  test('six hits and it strikes its flag: beaten, a prize, no foe; taken alongside it is hers; kept through a save', () => {
    const s = sea();
    placeSloop(s.ctx(), 'wreckers', { x: 60.5, z: 60.5 }, 20);
    for (let i = 0; i < 5; i++) strikeFoe(s.ctx(), 'sloop-wreckers');
    expect(beaten(s.ctx(), 'wreckers')).toBe(false);
    strikeFoe(s.ctx(), 'sloop-wreckers');
    expect(beaten(s.ctx(), 'wreckers')).toBe(true);
    expect(s.e.foes()).toEqual([]);
    const w = s.sl.ships.wreckers!;
    expect(s.d.prizes()).toEqual([{ id: 'sloop-wreckers', x: w.x, z: w.z, heading: w.heading, long: SLOOP_LONG, beam: SLOOP_BEAM }]);
    // (Saved beaten: still beaten, still a prize.)
    const mid = createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [duel, gun, sloop]);
    expect(contentOf(mid, sloop)!.beaten('wreckers')).toBe(true);
    expect(contentOf(mid, duel)!.prizes()).toHaveLength(1);
    // Alongside at the helm: taken.
    s.g.her({ x: w.x - 2, z: w.z, heading: 0, craft: { kind: 'first', ship: null } });
    const ships = (s.e.snapshot() as { ships: unknown[] }).ships.length;
    expect(s.d.take('sloop-wreckers')).not.toBeNull();
    expect(taken(s.ctx(), 'wreckers')).toBe(true);
    expect((s.e.snapshot() as { ships: unknown[] }).ships).toHaveLength(ships + 1);
    expect(s.d.prizes()).toEqual([]);
    const back = createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [duel, gun, sloop]);
    expect([contentOf(back, sloop)!.beaten('wreckers'), contentOf(back, sloop)!.taken('wreckers')]).toEqual([true, true]);
    expect(contentOf(back, duel)!.prizes()).toEqual([]);
  });

  test('its bag reads whatever is saved: hits short of six, nothing broken kept', () => {
    expect(sloop.read(undefined)).toEqual({ ships: {}, waiting: {} });
    for (const bag of [null, 'sloop', 7, [], { ships: { a: { x: 'x' }, b: { x: 1, z: 1, home: { x: 1, z: 1, r: 0 } } }, waiting: { c: { x: 1 } } }])
      expect(sloop.read(bag)).toEqual({ ships: {}, waiting: {} });
    expect(sloop.read({ ships: { a: { x: 1, z: 2, home: { x: 1, z: 2, r: 9 }, taken: 9, won: true } } }).ships.a).toEqual({ x: 1, z: 2, heading: 0, home: { x: 1, z: 2, r: 9 }, taken: 5, struck: false, won: false });
  });

  test('its scenes open as the shell opens them: the fitted boat, the sloop 14 columns off her bow in its home water; duel-lost with three hits on her', () => {
    for (const [scene, hits] of [[duelScene, 0], [lostScene, 3]] as const) {
      const r = readyScene(scene.from, 7, NOW, [], scene);
      const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
      expect(lying).toBeTruthy();
      const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
      expect(contentOf(e, gun)!.fitted).toBe(true);
      const w = contentOf(e, sloop)!.ships[DUEL_SCENE.id]!;
      expect(w).toBeTruthy();
      expect(Math.hypot(w.x - lying.x, w.z - lying.z)).toBeCloseTo(DUEL_SCENE.ahead, 5);
      expect(Math.hypot(lying.x - w.home.x, lying.z - w.home.z)).toBeLessThan(w.home.r);
      expect(contentOf(e, duel)!.hull()).toMatchObject({ hits, of: 4, crippled: false });
    }
  });

  test('in both scenes the hulk lies afloat 30 columns or more from home\'s berth, from her and from the sloop, so none comes by her and leaving the helm at home moors her; it stays there a minute on', () => {
    const berth = homeBerth(new Stage(7), 7);
    for (const scene of [duelScene, lostScene]) {
      const r = readyScene(scene.from, 7, NOW, [], scene);
      const lying = r.boot.state.voyage as { x: number; z: number };
      const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
      const w = contentOf(e, sloop)!.ships[DUEL_SCENE.id]!;
      const at = contentOf(e, hulk)!.at!;
      expect(at).toBeTruthy();
      for (const p of [berth, lying, w]) expect(Math.hypot(at.x - p.x, at.z - p.z)).toBeGreaterThanOrEqual(DUEL_SCENE.hulkOff);
      // Beyond home's whole reach: where she may leave the helm (LAND_REACH + 4 of the berth) plus a find's reach.
      expect(Math.hypot(at.x - berth.x, at.z - berth.z)).toBeGreaterThan(LAND_REACH + 4 + FIND_REACH);
      const p0 = (r.boot.state.empire as { played: number }).played;
      for (let i = 1; i <= 60; i++) e.tick(NOW + i * 1000, p0 + i);
      const still = contentOf(e, hulk)!.at!;
      expect(Math.hypot(still.x - at.x, still.z - at.z)).toBeLessThan(2);
    }
  });
});
