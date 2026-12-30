// The drowned field (Fighting 52, act 2): each outpost's end takes away what it did, and a middling
// captain with the best fleet gets through it, not quickly and not without loss.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { foesOf, strikeFoe, type FoeClaim } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import { headingOf } from '@/empire/voyage/sailing';
import { OUTPOSTS, placeOf, RUINS, spotOf, turnTo } from '../../wonders/great-lighthouse.plan';
import { WALLED } from '../../wonders/walled-city/plan';
import { lastBox } from './last-guns';
import lastBattle, { type LastBag } from './last-battle.rules';
import { lastSea } from './last-battle.sea';
import { FIELD, fieldFoe, lightTo, MIRRORS } from './last-field';
import { gunsOfWorks } from './late-fleet';

const was = SIZE_X;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));

const BEST = ['ironclad', 'ironclad', 'ironclad', 'galleon', 'galleon', 'frigate', 'frigate'] as const, UP = { hull: 3, guns: 3, sails: 3 };
const begun = (broken: readonly string[] = []): LastBag => lastBattle.read({ broken: ['gate-home', ...gunsOfWorks(['citadel-195', 'citadel-255']), ...broken] });

// (World 25: the ring's battle sleeps while the walled city stands in its place.)
describe.skipIf(WALLED)('the drowned field', () => {
  test('the light stops at a tall ruin and at both rings', () => {
    const m = placeOf(MIRRORS[0]!), r = RUINS.find((q) => q.id === 'ruin-262-76')!, p = placeOf(r), a = (Math.atan2(p.z - m.z, p.x - m.x) * 180) / Math.PI;
    expect(lightTo(m, a)).toBeCloseTo(Math.hypot(p.x - m.x, p.z - m.z) - r.rad, 1);
    for (let b = 0; b < 360; b += 7) {
      const d = lightTo(m, b), q = spotOf(m.x + Math.cos((b * Math.PI) / 180) * d, m.z + Math.sin((b * Math.PI) / 180) * d);
      expect(q.r).toBeGreaterThan(46);
      expect(q.r).toBeLessThan(88.1);
    }
  });

  test('a mirror broken is dark, the foundry broken launches no more, the prison’s ships are hers, and the tenth wakes the inner ring', () => {
    const s = lastSea(['ironclad'], begun(), placeOf({ bearing: 279, r: 80 }));
    s.run(4);
    expect(s.b.act).toBe(2);
    expect(s.b.field.sky().length).toBe(3);
    expect(s.b.field.beam?.mirror.id).toBe('mirror-1');
    const foe = fieldFoe(MIRRORS[0]!);
    for (let i = 0; i < FIELD.mirror; i++) strikeFoe(s.c, foe);
    expect(s.b.broken('mirror-1')).toBe(true);
    s.run(1);
    expect(s.b.field.beam?.phase).toBe('rests');
    expect(foesOf(s.c).some((f) => f.id === foe)).toBe(false);
    s.b.down([...gunsOfWorks(['prison-1'])]);
    s.run(1);
    expect(s.b.broken('prison-1')).toBe(true);
    expect(s.b.field.freed.length).toBe(3);
    expect(s.b.posts()).toEqual({ n: 2, of: 10 });
    s.b.down(OUTPOSTS.slice(1).map((o) => o.id));
    expect(s.e.relightBlock(GREAT.id)).toBe('held');
    s.b.down([OUTPOSTS[0]!.id]);
    expect(s.b.act).toBe(3);
    expect(s.b.field.sky()).toEqual([]);
    // (The inner ring is between her and the light yet: ./last-shield.test.ts.)
    expect(s.e.relightBlock(GREAT.id)).toBe('held');
  });

  test('a middling captain with the best fleet breaks all ten in seven to eighteen minutes', () => {
    let bag = begun(), time = 0, sorties = 0;
    while (sorties < 6 && bag.act < 3) {
      sorties++;
      // (In the lane inside the gate toward home, her fleet astern along it.)
      const mid = placeOf({ bearing: 220, r: 79 }), a = (310 * Math.PI) / 180, at = { x: mid.x + Math.cos(a) * 21, z: mid.z + Math.sin(a) * 21 };
      const s = lastSea(BEST, bag, at, UP, headingOf(Math.cos(a), Math.sin(a)));
      s.run(3.2);
      s.gone(s.b.again().guns);
      s.player((all) => {
        const her = spotOf(s.boat.x, s.boat.z);
        const near = all.find((f) => f.afloat && !f.passes && !f.waits && (f.armed || f.id.startsWith('warships-')) && !f.id.startsWith('wgun-') && Math.hypot(f.x - s.boat.x, f.z - s.boat.z) < 20);
        // (The nearest; what sends out warships rather sooner.)
        const way = (o: (typeof OUTPOSTS)[number]): number => Math.abs(turnTo(her.bearing, o.bearing)) - (o.kind === 'foundry' ? 70 : 0);
        const left = OUTPOSTS.filter((o) => !s.b.broken(o.id)).sort((a, b) => way(a) - way(b))[0];
        if (!left) return undefined;
        const of = all.find((f) => f.id === fieldFoe(left) || f.id.startsWith(`wgun-${lastBox(left.id)}-`)), d = Math.hypot(placeOf(left).x - s.boat.x, placeOf(left).z - s.boat.z);
        if (near) return near;
        if (of && d < 26) return of;
        const by = turnTo(her.bearing, left.bearing);
        return { ...placeOf({ bearing: her.bearing + Math.sign(by) * Math.min(Math.abs(by), 14), r: 83.5 }), id: 'way', hits: 1, taken: 0 } as unknown as FoeClaim;
      });
      s.run(700, s.falls, () => {
        s.unwedge();
        if (s.lost.has(s.craft.ship)) s.next();
        return s.b.act === 3 || s.lost.size === BEST.length;
      });
      time += s.now() - 5000;
      bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as unknown as { content: Record<string, unknown> }).content['last-battle'])));
      if (process.env.LC_SAY) console.log('field', sorties, Math.round(s.now() - 5000), bag.broken.length, 'lost', s.lost.size);
    }
    expect(bag.act).toBe(3);
    expect(time / 60).toBeGreaterThan(7);
    expect(time / 60).toBeLessThan(18);
  }, 300_000);
});
