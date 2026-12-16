// The hulk (order 02a): a burnt longship laid 55 to 70 columns from home on open water (Sea 25), drifting a column a
// minute; three hits from the gun sink her; another after 600 s of play; her bag saves and loads; her scene opens
// with her in reach and the gun offered on her. Her timber (order 02c): it floats where she sank, its 4 blocks paid
// once when her ship comes within a column and a half, or it sinks unpaid after 120 s; saved mid-way; an old save
// already paid pays nothing twice.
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
import hulk, { HULK, HULK_BEAM, HULK_LONG } from './hulk.rules';
import scene, { GUN_SCENE } from './hulk.scene';

addLines(lines.byLang);
addLines(gunLines.byLang);

const SEA = 200;
const HOME = { x: 100, z: 100 };
const NOW = 1_700_000_000_000;

function sea(saved: Record<string, unknown> = {}, from = 0) {
  const base = createEmpire(1, null, 0, [gun, hulk]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, content: { gun: { fitted: true } }, ...saved }, 0, [gun, hulk]);
  e.setFire(HOME.x, HOME.z);
  // Open sea, one island east of home.
  e.setWater((x, z) => x >= 0 && z >= 0 && x < SEA && z < SEA && !(x >= 150 && x < 160 && z >= 90 && z < 110));
  const g = contentOf(e, gun)!, h = contentOf(e, hulk)!;
  const her = { x: HOME.x, z: HOME.z, heading: 0, craft: { kind: 'first' as const, ship: null } };
  let play = from;
  e.tick(play * 1000, play);
  const run = (seconds: number, at = true): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      if (at) g.her(her);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
    if (at) g.her(her);
  };
  const blocks = (): number => (e.snapshot() as { blocksIn: number }).blocksIn;
  return { e, g, h, her, run, blocks, now: () => play };
}

/** Three hits from her gun at a hulk in reach: she sinks. */
function sinkHer(s: ReturnType<typeof sea>): void {
  const id = s.h.id!;
  s.run(2.5);
  for (let i = 0; i < 3; i++) {
    expect(s.g.state(id)).toBe('fire');
    expect(s.g.fire(id)).toBe(true);
    s.run(GUN.reload + 0.1);
  }
}

describe('the hulk', () => {
  beforeAll(async () => {
    await loadContentRules();
  });

  test('none until the boat is at the helm; then one 55 to 70 columns from home on open water (Sea 25: out of sight of home), a foe of 3 hits that never fires', () => {
    const s = sea();
    s.run(5, false);
    expect(s.h.at).toBeNull();
    s.run(0.2);
    const at = s.h.at!;
    expect(at).not.toBeNull();
    const d = Math.hypot(at.x - HOME.x, at.z - HOME.z);
    expect(d).toBeGreaterThanOrEqual(HULK.out[0]![0] - 1);
    expect(d).toBeLessThanOrEqual(HULK.out[0]![1] + 1);
    expect(s.e.foes()).toEqual([{ id: s.h.id, owner: 'hulk', x: at.x, z: at.z, r: 0.9, hits: 3, taken: 0, afloat: true, heading: s.h.heading, long: HULK_LONG, beam: HULK_BEAM }]);
    // (None while the boat is a wreck.)
    const w = sea({ boatRepaired: false });
    w.run(2);
    expect(w.h.at).toBeNull();
  });

  test('drifts a column a minute, and is turned along land, never onto it (Sea 19d: held for good before)', () => {
    const s = sea();
    s.h.lay(120.5, 100.5);
    const from = { ...s.h.at! };
    s.run(60, false);
    expect(Math.hypot(s.h.at!.x - from.x, s.h.at!.z - from.z)).toBeCloseTo(1, 1);
    // Drifting toward the island east of home: she comes up to it, then drifts on along it, still a column a minute.
    const t = sea({ content: { gun: { fitted: true }, hulk: { at: { x: 146.5, z: 100.5 }, way: 0, heading: 0, n: 1 } } });
    t.run(300, false);
    expect(t.h.at!.x).toBeGreaterThan(147.5);
    expect(t.h.at!.x).toBeLessThan(150);
    expect(Math.abs(t.h.at!.z - 100.5)).toBeGreaterThan(2);
  });

  test('three hits from the gun sink her and pay nothing: her timber floats; alongside it, 4 blocks, once; another after 600 s of play', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z);
    const id = s.h.id!;
    const before = s.blocks();
    sinkHer(s);
    expect(s.h.at).toBeNull();
    expect(s.h.sunk).toBe(1);
    expect(s.h.last).toMatchObject({ blocks: HULK.blocks });
    expect(s.blocks()).toBe(before);
    // (Where she went down: she drifted a little while the gun was laid.)
    const tb = s.h.timber!;
    expect(tb).toEqual({ x: s.h.last!.x, z: s.h.last!.z, at: s.h.last!.at, blocks: HULK.blocks });
    expect(Math.hypot(tb.x - HOME.x - 8, tb.z - HOME.z)).toBeLessThan(0.5);
    expect(s.e.foes()).toEqual([]);
    expect(lines.line('hulk.sunk')).toBe('Sunk. Her timber floats.');
    // Her ship sails up: at a column and a half and a little more, nothing; within it, the blocks, and it is gone.
    s.her.z = tb.z;
    s.her.x = tb.x - HULK.aboard - 0.05;
    s.run(1);
    expect(s.h.timber).not.toBeNull();
    expect(s.blocks()).toBe(before);
    s.her.x = tb.x - HULK.aboard + 0.05;
    s.run(0.2);
    expect(s.h.timber).toBeNull();
    expect(s.h.took).toMatchObject({ blocks: HULK.blocks });
    expect(s.blocks()).toBe(before + HULK.blocks);
    expect(lines.line('hulk.aboard', { n: s.h.took!.blocks })).toBe('Her timber aboard: 4 Blocks');
    // (Lying there on, or another strike, gives nothing more.)
    s.run(5);
    expect(s.blocks()).toBe(before + HULK.blocks);
    Object.assign(s.her, HOME);
    s.run(HULK.again - 10);
    expect(s.h.at).toBeNull();
    s.run(11);
    expect(s.h.at).not.toBeNull();
    expect(s.h.id).not.toBe(id);
    expect(s.blocks()).toBe(before + HULK.blocks);
  });

  test('her timber left alone sinks after 120 s and pays nothing; off the helm alongside it, nothing is taken', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z);
    const before = s.blocks();
    sinkHer(s);
    const sank = s.h.last!.at;
    // Lying beside it with nobody at the helm takes nothing.
    const tb = s.h.timber!;
    Object.assign(s.her, { x: tb.x, z: tb.z });
    s.run(HULK.floats - (s.now() - sank) - 0.5, false);
    expect(s.h.timber).not.toBeNull();
    s.run(1, false);
    expect(s.h.timber).toBeNull();
    expect(s.h.lost).toMatchObject({ x: tb.x, z: tb.z, blocks: HULK.blocks });
    expect(s.h.took).toBeNull();
    s.run(2);
    expect(s.blocks()).toBe(before);
  });

  test('her timber saved mid-way is still there, and taken after the load; an old save already paid pays nothing twice', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z);
    const before = s.blocks();
    sinkHer(s);
    s.run(30);
    const saved = JSON.parse(JSON.stringify(s.e.snapshot())) as Record<string, unknown>;
    const back = sea(saved, s.now());
    expect(back.h.timber).toEqual(s.h.timber);
    back.run(10);
    expect(back.h.timber).not.toBeNull();
    Object.assign(back.her, { x: back.h.timber!.x, z: back.h.timber!.z });
    back.run(0.2);
    expect(back.h.timber).toBeNull();
    expect(back.blocks()).toBe(before + HULK.blocks);
    // An old save (02a): sunk and paid at the sinking, no timber in its bag. Loaded, sailed over: nothing more.
    const old = sea({ blocksIn: before + HULK.blocks, content: { gun: { fitted: true }, hulk: { at: null, n: 1, sunk: 1, next: 900, last: { x: HOME.x + 8, z: HOME.z, at: 300, blocks: 4 } } } }, 310);
    expect(old.h.timber).toBeNull();
    expect(old.h.last).toMatchObject({ blocks: 4 });
    old.her.x = HOME.x + 8;
    old.run(5);
    expect(old.blocks()).toBe(before + HULK.blocks);
  });

  test('saved and read back; a broken or missing bag never throws', () => {
    const s = sea();
    s.h.lay(HOME.x + 8, HOME.z, 40);
    const back = createEmpire(1, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [gun, hulk]);
    const h = contentOf(back, hulk)!;
    expect(h.at).toEqual(s.h.at);
    expect(h.id).toBe(s.h.id);
    expect(h.heading).toBe(40);
    expect(hulk.read(undefined)).toEqual({ at: null, heading: 0, way: 0, taken: 0, n: 0, sunk: 0, next: 0, last: null, timber: null, took: null, lost: null });
    expect(hulk.read({ at: { x: 'a' }, taken: 9, n: -2, last: 'x', timber: { x: 1 }, took: 'y', lost: 3 })).toMatchObject({ at: null, taken: 2, n: 0, last: null, timber: null, took: null, lost: null });
    expect(hulk.read({ timber: { x: 3, z: 4, at: 'a', blocks: -2 } }).timber).toEqual({ x: 3, z: 4, at: 0, blocks: 0 });
    for (const bag of [null, 'hulk', 7, [], { at: { x: Infinity, z: 1 } }, { timber: { x: 1, z: 2, at: NaN } }, { timber: 'wood' }]) {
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
    expect(e.kit).toEqual({ oil: true });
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
