// The ship's gun (Fighting, order 02a): reach and bearing, the ring drawing tight and opening on a hard turn, the
// balls' falls, reload, no gun, the first boat's gun hers from the start; the act offered on a foe at the helm.
import { beforeAll, describe, expect, it } from 'vitest';
import { Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { FOE_HULL } from '@/empire/lights/fighting/foes';
import type { Lying } from '@/empire/lights/fighting/pier';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import { addLines } from '@/i18n';
import type { ActWorld } from './act';
import gunAct, { FOE_LONG } from './gun.act';
import lines from './gun.lines';
import { SLOOP, SLOOP_BEAM, SLOOP_LONG } from '@/life/lights/fighting/foes/sloop/sloop.rules';
import gun, { flightOf, GUN, GUNS, landing, own, type GunHer } from './gun.rules';
import { FALL_Y } from '../../fighting/blast/arc';

addLines(lines.byLang);

const HER = { x: 100, z: 100 };
type Craft = GunHer['craft'];
const FIRST: Craft = { kind: 'first', ship: null };

/** A point `d` columns from her at `deg` off her bow (heading 0: her bow to −z), on her starboard side. */
const off = (deg: number, d: number, heading = 0): { x: number; z: number } => {
  const a = ((heading + deg) * Math.PI) / 180;
  return { x: HER.x - Math.sin(a) * d, z: HER.z - Math.cos(a) * d };
};

/** An empire with the gun and one target foe, her boat mended; `run` ticks with her at the helm. */
function sea(o: { craft?: Craft; seed?: number; saved?: Record<string, unknown> } = {}) {
  const seed = o.seed ?? 3;
  const target = { x: 0, z: 0, heading: 0 as number | null, taken: 0, r: undefined as number | undefined, hits: 99, long: undefined as number | undefined, beam: undefined as number | undefined };
  const struck: string[] = [];
  const foe = defineRules({
    name: 'target',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimFoes('target', () => [{ id: 'target-1', x: target.x, z: target.z, r: target.r, long: target.long, beam: target.beam, hits: target.hits, taken: target.taken, afloat: true, heading: target.heading }], (id) => {
        struck.push(id);
        target.taken++;
      });
      return {};
    },
  });
  const base = createEmpire(seed, null, 0, [gun, foe]).snapshot() as Record<string, unknown>;
  const content = { gun: { fitted: true, shots: 0 } };
  const e = createEmpire(seed, { ...base, chapter: 3, boatRepaired: true, gold: 1000, content, ...o.saved }, 0, [gun, foe]);
  const g = contentOf(e, gun)!;
  const her = { ...HER, heading: 0, craft: o.craft ?? FIRST };
  let play = 0;
  e.tick(0, 0);
  /** Seconds of play, ten ticks a second, her told where she is before each (and `each` called first). */
  const run = (seconds: number, each?: () => void): void => {
    for (let i = 0; i < Math.round(seconds * 10); i++) {
      each?.();
      g.her(her);
      play = Math.round((play + 0.1) * 10) / 10;
      e.tick(play * 1000, play);
    }
    g.her(her);
  };
  const put = (p: { x: number; z: number }): void => void Object.assign(target, p);
  g.her(her);
  return { e, g, her, target, struck, run, put };
}

/** Her own berth, as the game lays it (seed 7's world): never a number held here, for Sea moves it. */
let berth = { x: NaN, z: NaN };
/** She lies at her berth, or `off` columns east of it; at the helm; under way. */
const lies = (off = 0, o: Partial<Lying> = {}): Lying => ({ x: berth.x + off, z: berth.z, helm: false, berth, ...o });

describe("the ship's gun", () => {
  beforeAll(() => {
    berth = homePier(new Stage(7), 7);
  }, 60_000);

  it('reaches 19 columns from her (15 till Fighting 32), and bears more than 35° off her bow and off her stern', () => {
    const s = sea();
    s.put(off(90, 19));
    expect(s.g.state('target-1')).toBe('fire');
    s.put(off(90, 19.1));
    expect(s.g.state('target-1')).toBe('far');
    for (const [deg, want] of [[36, 'fire'], [34, 'side'], [144, 'fire'], [146, 'side'], [-90, 'fire'], [0, 'side'], [180, 'side']] as const) {
      s.put(off(deg, 8));
      expect(s.g.state('target-1'), `${deg}°`).toBe(want);
    }
    // (Her heading turns the bearing with her.)
    s.her.heading = 90;
    s.put(off(0, 8, 90));
    s.g.her(s.her);
    expect(s.g.state('target-1')).toBe('side');
    s.put(off(90, 8, 90));
    expect(s.g.state('target-1')).toBe('fire');
  });

  it('the ring is 3 wide as the gun first bears, 1.75 after a second, 0.5 after two; a hard turn takes a second back', () => {
    const s = sea();
    s.put(off(90, 8));
    expect(s.g.ring('target-1')).toBeCloseTo(3, 5);
    s.run(1);
    expect(s.g.ring('target-1')).toBeCloseTo(1.75, 5);
    s.run(1);
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
    s.run(3);
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
    // She turns 30° (the foe still off her side): a second of laying is lost, then it draws tight again.
    s.her.heading = 30;
    s.run(1.1);
    expect(s.g.ring('target-1')).toBeGreaterThan(1.5);
    expect(s.g.ring('target-1')).toBeLessThan(2.1);
    s.run(1.5);
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
    // The foe turns hard: the same.
    s.target.heading = 40;
    s.run(1.1);
    expect(s.g.ring('target-1')).toBeGreaterThan(1.5);
    // A slow turn (10° a second) costs nothing.
    s.run(2);
    for (let i = 0; i < 20; i++) {
      s.her.heading += 1;
      s.run(0.1);
    }
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
  });

  it('losing the bearing or the reach, or leaving the helm, opens the ring wide again', () => {
    const s = sea();
    s.put(off(90, 8));
    s.run(2);
    expect(s.g.ring('target-1')).toBeCloseTo(0.5, 5);
    s.put(off(10, 8));
    s.run(0.1);
    expect(s.g.ring('target-1')).toBe(GUN.wide);
    s.put(off(90, 8));
    s.run(2);
    s.put(off(90, 20));
    s.run(0.1);
    expect(s.g.ring('target-1')).toBe(GUN.wide);
    s.put(off(90, 8));
    s.run(2);
    // (No word from the helm for a while: she has left it.)
    s.e.tick(9000, 9);
    expect(s.g.ring('target-1')).toBe(GUN.wide);
    expect(s.g.state('target-1')).toBe('far');
  });

  it('a ball is 0.9 s in the air; a hit tells the foe\'s owner, a miss is a splash; both are kept for the drawing', () => {
    const s = sea();
    s.put(off(90, 8));
    s.run(2);
    expect(s.g.fire('target-1')).toBe(true);
    expect(s.g.balls).toHaveLength(1);
    const b = s.g.balls[0]!;
    expect(b.lands - b.fired).toBeCloseTo(GUN.flight, 5);
    expect(Math.hypot(b.x - s.target.x, b.z - s.target.z)).toBeLessThanOrEqual(GUN.tight + 1e-9);
    s.run(0.8);
    expect(s.struck).toEqual([]);
    s.run(0.2);
    expect(s.struck).toEqual(['target-1']);
    expect(s.g.balls).toHaveLength(0);
    expect(s.g.falls).toEqual([{ foe: 'target-1', x: b.x, z: b.z, at: b.lands, hit: true }]);
    // A foe moved off before the ball came down: a splash where it fell.
    s.run(GUN.reload + 0.1);
    expect(s.g.fire('target-1')).toBe(true);
    s.put(off(70, 8));
    s.run(1);
    expect(s.struck).toHaveLength(1);
    expect(s.g.falls.at(-1)!.hit).toBe(false);
    // (Falls are kept a few seconds, then forgotten.)
    s.run(GUN.kept + 1);
    expect(s.g.falls).toHaveLength(0);
  });

  it('aims where a moving foe will be when the ball comes down', () => {
    const s = sea();
    s.put(off(90, 8));
    s.run(2);
    // Sailing across her bow-to-stern line at 1.5 columns a second: tight still hits.
    for (let i = 0; i < 10; i++) {
      s.target.z += 0.15;
      s.run(0.1);
    }
    expect(s.g.fire('target-1')).toBe(true);
    for (let i = 0; i < 10; i++) {
      s.target.z += 0.15;
      s.run(0.1);
    }
    expect(s.struck).toEqual(['target-1']);
  });

  it('over 400 balls: tight always hits a hull of 0.9; at `own` one in two; wide about one in eleven', () => {
    const rate = (r: number, seed: number): number => {
      let hits = 0;
      for (let shot = 0; shot < 400; shot++) {
        const { dx, dz } = landing(seed, shot, 0, r);
        if (Math.hypot(dx, dz) <= FOE_HULL) hits++;
      }
      return hits / 400;
    };
    expect(own).toBeCloseTo(1.27, 2);
    for (const seed of [1, 7, 42]) {
      expect(rate(GUN.tight, seed)).toBe(1);
      expect(rate(own, seed)).toBeGreaterThanOrEqual(0.45);
      expect(rate(own, seed)).toBeLessThanOrEqual(0.55);
      expect(rate(GUN.wide, seed)).toBeGreaterThan(0.05);
      expect(rate(GUN.wide, seed)).toBeLessThan(0.14);
    }
    // The same seed and moves give the same falls.
    const fall = (seed: number) => {
      const s = sea({ seed });
      s.put(off(90, 8));
      s.run(0.5);
      s.g.fire('target-1');
      return { ...s.g.balls[0]! };
    };
    expect(fall(5)).toEqual(fall(5));
    expect(fall(5)).not.toEqual(fall(6));
  });

  it('through the rules, tight: every ball of a galleon\'s broadside hits', () => {
    const s = sea({ craft: { kind: 'galleon', ship: 4 } });
    s.put(off(90, 8));
    s.run(2);
    expect(s.g.guns()).toBe(6);
    for (let i = 0; i < 10; i++) {
      expect(s.g.fire('target-1')).toBe(true);
      expect(s.g.balls).toHaveLength(6);
      s.run(GUN.reload + 0.1);
    }
    expect(s.struck).toHaveLength(60);
  });

  it('reloads in 3.6 s; a galleon\'s two sides load each their own', () => {
    const s = sea();
    s.put(off(90, 8));
    s.run(1);
    expect(s.g.fire('target-1')).toBe(true);
    expect(s.g.state('target-1')).toBe('loading');
    expect(s.g.fire('target-1')).toBe(false);
    s.run(3.5);
    expect(s.g.state('target-1')).toBe('loading');
    s.run(0.1);
    expect(s.g.state('target-1')).toBe('fire');
    const g = sea({ craft: { kind: 'galleon', ship: 4 } });
    g.put(off(90, 8));
    g.run(1);
    expect(g.g.fire('target-1')).toBe(true);
    g.put(off(-90, 8));
    expect(g.g.state('target-1')).toBe('fire');
    expect(g.g.fire('target-1')).toBe(true);
    expect(g.g.state('target-1')).toBe('loading');
  });

  it('no gun, no shot: the dinghy, a skiff', () => {
    for (const o of [{ craft: { kind: 'dinghy', ship: null } as Craft }, { craft: { kind: 'skiff', ship: 2 } as Craft }]) {
      const s = sea(o);
      s.put(off(90, 8));
      s.run(2);
      expect(s.g.state('target-1')).toBe('none');
      expect(s.g.fire('target-1')).toBe(false);
      expect(s.g.balls).toHaveLength(0);
    }
    expect(sea({ craft: { kind: 'cog', ship: 1 } }).g.guns()).toBe(1);
  });

  it('(Home 32) the first boat has her gun from the start, free: a new game, a save whose boat had none, one from before the gun', () => {
    for (const content of [{}, { gun: { fitted: false, shots: 3 } }, { gun: { fitted: true, shots: 3 } }]) {
      const s = sea({ saved: { content } });
      expect(s.g.fitted).toBe(true);
      expect(s.g.guns(FIRST)).toBe(1);
      expect(s.e.gold).toBe(1000);
      // Aimed, laid, fired and reloaded as any other.
      s.put(off(90, 8));
      s.run(2);
      expect(s.g.fire('target-1')).toBe(true);
      expect(s.g.state('target-1')).toBe('loading');
      s.run(1);
      expect(s.struck).toEqual(['target-1']);
      // Nothing to buy: fitting her first gun takes no gold.
      expect(s.g.unfit(lies())).toBe('fitted');
      expect(s.g.fit(lies())).toBe(false);
      expect(s.e.gold).toBe(1000);
      const back = createEmpire(3, JSON.parse(JSON.stringify(s.e.snapshot())), 0, [gun]);
      expect(contentOf(back, gun)!.fitted).toBe(true);
    }
  });

  it('another weapon is fitted only where the shipwrights are: lying still within a boat\'s length of her own pier, never farther, at the helm or under way', () => {
    expect(Number.isFinite(berth.x) && Number.isFinite(berth.z)).toBe(true);
    for (const [where, l, why] of [
      ['three columns and a little off', lies(3.2), 'away'],
      ['five columns off', lies(5), 'away'],
      ['at the helm at her berth', lies(0, { helm: true }), 'helm'],
      ['coming in to it', lies(0, { moving: true }), 'away'],
      ['nobody said where', undefined, 'away'],
      ['a broken word', { x: NaN, z: 1, helm: false, berth } as Lying, 'away'],
    ] as const) {
      const s = sea();
      expect(s.g.unfitGun('swivel', l), where).toBe(why);
      expect(s.g.fitGun('swivel', l), where).toBe(false);
      expect(s.e.gold, where).toBe(1000);
    }
    expect(sea().g.fitGun('swivel', lies(0.3))).toBe(true);
    // (05g) Moored 1.1 columns short of her berth, as the game leaves her after Leave: the shipwrights still reach her.
    expect(sea().g.fitGun('swivel', lies(1.1))).toBe(true);
    // (Not before she is mended, nor without the gold.)
    expect(sea({ saved: { gold: 119 } }).g.unfitGun('swivel', lies())).toBe('gold');
    expect(sea({ saved: { boatRepaired: false } }).g.unfitGun('swivel', lies())).toBe('unmended');
  });

  it('a broken or missing bag never throws', () => {
    expect(gun.read(undefined)).toEqual({ fitted: true, shots: 0 });
    expect(gun.read({ fitted: 'yes', shots: -3 })).toEqual({ fitted: true, shots: 0 });
    expect(gun.read({ fitted: true, shots: 4.6 })).toEqual({ fitted: true, shots: 4 });
    for (const bag of [null, 'gun', 7, [], { shots: Infinity }]) {
      const base = createEmpire(1, null, 0, [gun]).snapshot() as Record<string, unknown>;
      expect(() => createEmpire(1, { ...base, content: { gun: bag } }, 0, [gun]).tick(0, 0)).not.toThrow();
    }
  });

  it('the act: a foe in reach wears the ring at the gun\'s size, with "Fire", then "Loading"; "Turn her side"; "No gun"', () => {
    const s = sea();
    s.put(off(90, 8));
    const w = {
      empire: s.e,
      voyage: { boat: { x: HER.x, z: HER.z, heading: 0, speed: 0, throttle: 0 }, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null, craft: FIRST },
      finds: [],
      status: () => ({ found: false, done: false }),
      mist: () => 2,
      town: () => false,
      tell: () => {},
    } as unknown as ActWorld;
    const [t] = gunAct.targets(w);
    // (Order 10: its length as the ring and the view take it, the way it lies, and whether it fires at her.)
    expect(t).toEqual({ id: 'target-1', x: s.target.x, z: s.target.z, reach: 19, r: 3, foe: true, long: 0.9 * FOE_LONG, heading: 0, firing: false });
    expect(gunAct.word(w, t!)).toBe('Fire');
    expect(gunAct.can(w, t!)).toBe(true);
    expect(gunAct.do(w, t!)).toBe(true);
    expect(gunAct.word(w, t!)).toBe('Loading');
    expect(gunAct.can(w, t!)).toBe(false);
    s.put(off(5, 8));
    expect(gunAct.word(w, gunAct.targets(w)[0]!)).toBe('Turn her side');
    const bare = sea({ craft: { kind: 'skiff', ship: 2 } });
    bare.put(off(90, 8));
    const wb = { ...w, empire: bare.e, voyage: { ...w.voyage, craft: { kind: 'skiff', ship: 2 } } } as unknown as ActWorld;
    expect(gunAct.word(wb, gunAct.targets(wb)[0]!)).toBe('No gun');
    expect(gunAct.do(wb, gunAct.targets(wb)[0]!)).toBe(false);
  });

  describe('her hand (order 10a): a point, not a foe', () => {
    /** Her hand's reload of the long gun. */
    const HAND = GUNS.find((g) => g.name === 'long-gun')!.handReload!;

    it('holds the point inside her longest reach from her middle, all round her: dead ahead and astern too', () => {
      const s = sea();
      for (const deg of [0, 90, 180, 250]) {
        const p = off(deg, 7);
        const a = s.g.aim(p)!;
        expect(a, `${deg}`).toMatchObject({ gun: 'long-gun', r: 1.0, loaded: 0 });
        expect(a.x).toBeCloseTo(p.x, 9);
        expect(a.z).toBeCloseTo(p.z, 9);
      }
      // Beyond reach: held at 19 columns on the same line.
      const far = s.g.aim(off(30, 40))!, at = off(30, 19);
      expect(far.x).toBeCloseTo(at.x, 9);
      expect(far.z).toBeCloseTo(at.z, 9);
      // Not at a helm: no aim.
      const left = sea();
      left.run(0);
      left.e.tick(5000, 5);
      expect(left.g.aim(off(90, 5))).toBeNull();
    });

    it('lays a point up what stands in her way, at any height (Fighting 35); held back to her reach, on the water (2026-12-15)', () => {
      const s = sea();
      const wall = s.g.aim({ ...off(90, 9), y: FALL_Y + 1.2 })!;
      expect(wall.y).toBeCloseTo(FALL_Y + 1.2, 9);
      expect(s.g.aim({ ...off(90, 9), y: 40 })!.y).toBeCloseTo(40, 9);
      expect(s.g.aim({ ...off(90, 40), y: FALL_Y + 1.2 })!.y).toBeUndefined();
      expect(s.g.aim(off(90, 9))!.y).toBeUndefined();
    });

    it('fires at the point: in the air longer the farther it goes; what the circle touches is hit, no dice; then loading', () => {
      const s = sea();
      Object.assign(s.target, { ...off(0, 6), r: 0.9, heading: null });
      // Touching: the circle's edge (1.0) reaches its hull (0.9) 1.8 columns off its middle.
      expect(s.g.fireAt(off(0, 6 - 1.85))).toBe(true);
      expect(s.g.balls[0]!.lands - s.g.balls[0]!.fired).toBeCloseTo(flightOf(4.15), 9);
      expect(s.g.aim(off(0, 6))!.loaded).toBeCloseTo(HAND, 6);
      expect(HAND).toBe(7);
      expect(s.g.fireAt(off(0, 6))).toBe(false);
      s.run(flightOf(4.15) + 0.1);
      expect(s.struck).toEqual(['target-1']);
      expect(s.g.falls.at(-1)).toMatchObject({ foe: 'target-1', hit: true });
      s.run(HAND);
      expect(s.g.aim(off(0, 6))!.loaded).toBe(0);
      // Just clear of it: a splash.
      expect(s.g.fireAt(off(0, 6 - 1.95))).toBe(true);
      s.run(2);
      expect(s.struck).toEqual(['target-1']);
      expect(s.g.falls.at(-1)).toMatchObject({ foe: '', hit: false });
      expect(flightOf(12)).toBeGreaterThan(flightOf(4));
    });

    it('a hull with a length and a beam is hit by its rectangle: along its length, not across its beam', () => {
      const s = sea();
      Object.assign(s.target, { ...off(90, 8), heading: 0, long: 4, beam: 1.2 });
      // Its bow points to −z: 1.9 columns along its keel is on its hull; 1.9 across its beam is 1.3 clear of it.
      expect(s.g.fireAt({ x: s.target.x, z: s.target.z - 2.9 })).toBe(true);
      s.run(2);
      expect(s.struck).toHaveLength(1);
      s.run(HAND);
      expect(s.g.fireAt({ x: s.target.x + 2.0 + 0.6, z: s.target.z })).toBe(true);
      s.run(2);
      expect(s.struck).toHaveLength(1);
    });

    it("a galleon's six land spread inside the one circle, and each hits what it touches", () => {
      const s = sea({ craft: { kind: 'galleon', ship: 4 } });
      s.put(off(180, 8));
      expect(s.g.fireAt(off(180, 8))).toBe(true);
      expect(s.g.balls).toHaveLength(6);
      for (const b of s.g.balls) expect(Math.hypot(b.x - s.target.x, b.z - s.target.z)).toBeLessThanOrEqual(1.0 + 1e-9);
      s.run(2);
      expect(s.struck).toHaveLength(6);
    });

    it("the ironclad's three guns each have their own circle; a ship under the middle one is struck by all", () => {
      const s = sea({ craft: { kind: 'ironclad', ship: 4 } });
      s.put(off(90, 8));
      const each = s.g.aim(off(90, 8))!.each!;
      expect(each).toHaveLength(3);
      expect(s.g.fireAt(off(90, 8))).toBe(true);
      const circles = new Set(s.g.balls.map((b) => `${b.circle!.x.toFixed(3)},${b.circle!.z.toFixed(3)}`));
      expect([...circles].sort()).toEqual(each.map((p) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`).sort());
      s.run(2);
      expect(s.struck).toHaveLength(8);
    });

    it('one click fires every weapon that reaches, and the ship loads once, whichever side she turns', () => {
      const circle = (n: string): number => GUNS.find((g) => g.name === n)!.circle;
      expect([circle('long-gun'), circle('bow-chaser'), circle('swivel')]).toEqual([1.0, 0.8, 1.4]);
      const s = sea({ saved: { content: { gun: { fitted: true, shots: 0, fits: { first: ['swivel'] } } } } });
      expect(s.g.aim(off(90, 4))).toMatchObject({ gun: 'long-gun', r: 1.0 });
      expect(s.g.fireAt(off(90, 4))).toBe(true);
      expect(s.g.balls.map((b) => b.gun ?? 'long-gun').sort()).toEqual(['long-gun', 'swivel']);
      for (const at of [off(90, 4), off(-90, 4), off(0, 12)]) {
        expect(s.g.aim(at)).toMatchObject({ gun: 'long-gun', loaded: HAND, whole: HAND });
        expect(s.g.fireAt(at)).toBe(false);
      }
      // Out of the swivel's reach, only the long gun.
      expect(s.g.aim(off(90, 8))).toMatchObject({ gun: 'long-gun', r: 1.0 });
    });

    it('a sloop crossing at full speed 8 columns off is hit by a shot led right, and missed by one aimed where it is', () => {
      for (const lead of [true, false]) {
        const s = sea();
        // Abeam of her, 8 columns to port, sailing across her bow's line (its bow to −z) at the sloop's full speed.
        Object.assign(s.target, { ...off(90, 8), heading: 0, r: SLOOP.r, long: SLOOP_LONG, beam: SLOOP_BEAM });
        const move = (): void => void (s.target.z -= SLOOP.speed * 0.1);
        s.run(1, move);
        let p = { x: s.target.x, z: s.target.z };
        if (lead) for (let k = 0; k < 4; k++) p = { x: s.target.x, z: s.target.z - SLOOP.speed * flightOf(Math.hypot(p.x - HER.x, p.z - HER.z)) };
        expect(s.g.fireAt(p)).toBe(true);
        s.run(3, move);
        expect(s.struck, lead ? 'led' : 'where it is').toHaveLength(lead ? 1 : 0);
      }
    });

    it('no gun aboard: nothing fires', () => {
      const s = sea({ craft: { kind: 'skiff', ship: 2 } });
      expect(s.g.aim(off(90, 5))).toMatchObject({ gun: null });
      expect(s.g.fireAt(off(90, 5))).toBe(false);
    });

    it('an old bag (of before 10a: nothing new in it) loads, aims and fires; the bag gains nothing', () => {
      const s = sea({ saved: { content: { gun: { fitted: true, shots: 7, fits: { first: ['bow-chaser'] } } } } });
      s.put(off(0, 6));
      expect(s.g.fireAt(off(0, 6))).toBe(true);
      s.run(2);
      expect(s.struck).toEqual(['target-1', 'target-1']);
      const bag = (s.e.snapshot() as { content: { gun: Record<string, unknown> } }).content.gun;
      expect(Object.keys(bag).sort()).toEqual(['fits', 'fitted', 'shots']);
    });
  });
});
