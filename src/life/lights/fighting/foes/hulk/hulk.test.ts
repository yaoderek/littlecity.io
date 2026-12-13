// The hulk (order 02a): a burnt longship laid 10 to 20 columns from the boat on open water, drifting a column a
// minute; three hits from the gun sink her for 4 blocks, once; another after 600 s of play; her bag saves and
// loads; her scene opens with her in reach and the gun offered on her.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { strikeFoe } from '@/empire/lights/fighting/foes';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { addLines } from '@/i18n';
import { allActs, inReach, type ActWorld } from '@/life/lights/sea/acts';
import gunLines from '@/life/lights/sea/acts/gun.lines';
import gun, { GUN } from '@/life/lights/sea/acts/gun.rules';
import lines from './hulk.lines';
import hulk, { HULK } from './hulk.rules';
import scene, { GUN_SCENE } from './hulk.scene';

addLines(lines.byLang);
addLines(gunLines.byLang);

const SEA = 200;
const HOME = { x: 100, z: 100 };
const NOW = 1_700_000_000_000;

function sea(saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [gun, hulk]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, content: { gun: { fitted: true } }, ...saved }, 0, [gun, hulk]);
  e.setFire(HOME.x, HOME.z);
  // Open sea, one island east of home.
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(x >= 150 && x < 160 && z >= 90 && z < 110));
  const g = contentOf(e, gun)!, h = contentOf(e, hulk)!;
  const her = { x: HOME.x, z: HOME.z, heading: 0, craft: { kind: 'first' as const, ship: null } };
  let play = 0;
  e.tick(0, 0);
  const run = (seconds: number, at = true): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      if (at) g.her(her);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
    if (at) g.her(her);
  };
  const blocks = (): number => (e.snapshot() as { blocksIn: number }).blocksIn;
  return { e, g, h, her, run, blocks };
}

describe('the hulk', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('none until the boat is at the helm; then one 10 to 20 columns from her on open water, a foe of 3 hits that never fires', () => {
    const s = sea();
    s.run(5, false);
    expect(s.h.at).toBeNull();
    s.run(0.2);
    const at = s.h.at!;
    expect(at).not.toBeNull();
    const d = Math.hypot(at.x - HOME.x, at.z - HOME.z);
    expect(d).toBeGreaterThanOrEqual(HULK.near - 1);
    expect(d).toBeLessThanOrEqual(HULK.far + 1);
    expect(s.e.foes()).toEqual([{ id: s.h.id, owner: 'hulk', x: at.x, z: at.z, r: 0.9, hits: 3, taken: 0, afloat: true, heading: s.h.heading }]);
    // (None while the boat is a wreck.)
    const w = sea({ boatRepaired: false });
    w.run(2);
    expect(w.h.at).toBeNull();
  });

  test('drifts a column a minute, and is held off land', () => {
    const s = sea();
    s.h.lay(120.5, 100.5);
    const from = { ...s.h.at! };
    s.run(60, false);
    expect(Math.hypot(s.h.at!.x - from.x, s.h.at!.z - from.z)).toBeCloseTo(1, 1);
    // Drifting toward the island east of home: she stops short of it.
    const t = sea({ content: { gun: { fitted: true }, hulk: { at: { x: 146.5, z: 100.5 }, way: 0, heading: 0, n: 1 } } });
    t.run(300, false);
    expect(t.h.at!.x).toBeGreaterThan(147.5);
    expect(t.h.at!.x).toBeLessThan(149);
    expect(t.h.at!.z).toBeCloseTo(100.5, 5);
  });

  test('three hits from the gun sink her: 4 blocks of her timber, given once; another after 600 s of play', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z);
    const id = s.h.id!;
    const before = s.blocks();
    s.run(2.5);
    for (let i = 0; i < 3; i++) {
      expect(s.g.state(id)).toBe('fire');
      expect(s.g.fire(id)).toBe(true);
      s.run(GUN.reload + 0.1);
    }
    expect(s.h.at).toBeNull();
    expect(s.h.sunk).toBe(1);
    expect(s.h.last).toMatchObject({ blocks: HULK.blocks });
    expect(s.blocks()).toBe(before + HULK.blocks);
    expect(s.e.foes()).toEqual([]);
    // (A ball still to come down on her, or another strike, gives nothing more.)
    expect(s.blocks()).toBe(before + HULK.blocks);
    s.run(HULK.again - 10);
    expect(s.h.at).toBeNull();
    s.run(11);
    expect(s.h.at).not.toBeNull();
    expect(s.h.id).not.toBe(id);
    expect(s.blocks()).toBe(before + HULK.blocks);
  });

  test('saved and read back; a broken or missing bag never throws', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z, 40);
    const back = createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [gun, hulk]);
    const h = contentOf(back, hulk)!;
    expect(h.at).toEqual(s.h.at);
    expect(h.id).toBe(s.h.id);
    expect(h.heading).toBe(40);
    expect(hulk.read(undefined)).toEqual({ at: null, heading: 0, way: 0, taken: 0, n: 0, sunk: 0, next: 0, last: null });
    expect(hulk.read({ at: { x: 'a' }, taken: 9, n: -2, last: 'x' })).toMatchObject({ at: null, taken: 2, n: 0, last: null });
    for (const bag of [null, 'hulk', 7, [], { at: { x: Infinity, z: 1 } }]) {
      const base = createEmpire(1, null, 0, [hulk]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { hulk: bag } }, 0, [gun, hulk]).tick(0, 0)).not.toThrow();
    }
  });

  test('a strike for a hulk gone is nothing', () => {
    let ctx: Ctx | null = null;
    const spy = { ...hulk, install: (kit: Parameters<typeof hulk.install>[0]) => ((ctx = kit.ctx), hulk.install(kit)) } as typeof hulk;
    const e = createEmpire(1, null, 0, [spy]);
    expect(strikeFoe(ctx!, 'hulk-1')).toBe(false);
    expect(e.foes()).toEqual([]);
  });

  test("its scene opens as the shell opens it: the fitted boat, her gun aboard, the hulk 9 columns off her beam, the gun offered on it", () => {
    const r = readyScene(scene.from, 7, NOW, [], scene);
    const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(lying).toBeTruthy();
    expect(r.up).toBeUndefined();
    const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
    const g = contentOf(e, gun)!, h = contentOf(e, hulk)!;
    expect(g.fitted).toBe(true);
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    const at = h.at!;
    expect(Math.hypot(at.x - lying.x, at.z - lying.z)).toBeCloseTo(GUN_SCENE.beam, 5);
    const w = {
      empire: e,
      voyage: { boat: { ...lying, speed: 0, throttle: 0 }, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null, craft: { kind: 'first', ship: null } },
      finds: [],
      status: () => ({ found: false, done: false }),
      mist: () => 2,
      town: () => false,
      tell: () => {},
    } as unknown as ActWorld;
    const offer = inReach(allActs(), w).find((o) => o.target.id === h.id)!;
    expect(offer.act.name).toBe('gun');
    expect(offer.target.foe).toBe(true);
    expect(offer.target.r).toBe(GUN.wide);
    expect(offer.act.word(w, offer.target)).toBe('Fire');
    expect(offer.act.can(w, offer.target)).toBe(true);
  });
});
