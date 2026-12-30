// The last ring's shield (Fighting 52, act 3): what bursts on it and what does not, the generator only through a gate, and the light
// only once the last stand is over; and a middling captain with the best fleet gets there, not quickly.
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { foesOf, strikeFoe, type FoeClaim } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import { headingOf } from '@/empire/voyage/sailing';
import { GENERATOR, MID, OUTPOSTS, placeOf, spotOf, turnTo } from '../../wonders/great-lighthouse.plan';
import { WALLED } from '../../wonders/walled-city/plan';
import { domeParts, meetsDome, raiseDome } from '../blast/shield';
import { gateFoe, holdersOf, INNER_GATES } from './gate';
import { lastBox } from './last-guns';
import lastBattle, { BATTLE, WARDS, type LastBag } from './last-battle.rules';
import { lastSea } from './last-battle.sea';
import { gunsOfWorks } from './late-fleet';

const was = SIZE_X, SHIELD = 'last-shield-generator', WEST = INNER_GATES.find((g) => g.id === 'inner-west')!;
beforeAll(() => setMapSize(1024));
afterAll(() => setMapSize(was));
afterEach(() => raiseDome(null));

const BEST = ['ironclad', 'ironclad', 'ironclad', 'galleon', 'galleon', 'frigate', 'frigate'] as const, UP = { hull: 3, guns: 3, sails: 3 };
const begun = (more: readonly string[] = []): LastBag => lastBattle.read({ broken: ['gate-home', ...gunsOfWorks(['citadel-195', 'citadel-255']), ...OUTPOSTS.map((o) => o.id), ...more], waves: 3 });

// (World 25: the ring's battle sleeps while the walled city stands in its place.)
describe.skipIf(WALLED)('the last shield', () => {
  test('what is thrown at it from outside bursts on it; what is under it is out of a blast’s reach, and from under it nothing is stopped', () => {
    raiseDome({ x: MID.x, z: MID.z, ...GENERATOR.dome });
    const out = placeOf({ bearing: 75, r: 75 }), gen = placeOf(GENERATOR), inside = placeOf({ bearing: 120, r: 34 });
    expect(domeParts({ ...out, y: 1 }, { ...gen, y: 5 })).toBe(true);
    expect(domeParts({ ...inside, y: 1 }, { ...gen, y: 5 })).toBe(false);
    const line = (a: { x: number; z: number }, b: { x: number; z: number }) => (u: number) => [a.x + (b.x - a.x) * u, 3 + 30 * u * (1 - u), a.z + (b.z - a.z) * u] as const;
    const hit = meetsDome(line(out, gen))!;
    expect(spotOf(hit.x, hit.z).r).toBeCloseTo(GENERATOR.dome.r, -1);
    expect(meetsDome(line(inside, gen))).toBeNull();
  });

  test('the generator is hers to hit once a gate of the inner ring is down; it breaks the shield, and the light waits for the last stand', () => {
    const s = lastSea(['ironclad'], begun(), placeOf({ bearing: 165, r: 60 }));
    s.run(1);
    expect(s.b.act).toBe(3);
    expect(s.b.shield).toBe(true);
    expect(foesOf(s.c).some((f) => f.id === SHIELD)).toBe(false);
    s.b.down([...gunsOfWorks(holdersOf(WEST)), WEST.id]);
    s.run(0.2);
    for (let i = 0; i < BATTLE.generator; i++) strikeFoe(s.c, SHIELD);
    expect(s.b.shield).toBe(false);
    expect(s.b.act).toBe(4);
    s.b.down(gunsOfWorks(INNER_GATES.flatMap(holdersOf)));
    expect(s.e.relightBlock(GREAT.id)).toBe('held');
    const t = lastSea(['ironclad'], { ...begun([WEST.id, GENERATOR.id, ...gunsOfWorks(INNER_GATES.flatMap(holdersOf))]), wards: WARDS.length }, placeOf({ bearing: 165, r: 60 }));
    t.run(1);
    expect(t.b.won).toBe(true);
    expect(t.e.relightBlock(GREAT.id)).toBeNull();
  });

  test('a middling captain with the best fleet breaks the ring and holds the last stand in seven to sixteen minutes', () => {
    const said: string[] = [];
    let bag = begun(), time = 0, sorties = 0, won = false, after = '';
    while (sorties < 6 && !won) {
      sorties++;
      const at = placeOf({ bearing: 190, r: 72 }), to = placeOf({ bearing: 165, r: 72 });
      const s = lastSea(BEST, bag, at, UP, headingOf(to.x - at.x, to.z - at.z));
      s.run(3.2);
      s.gone(s.b.again().guns);
      const way = (b: number, r: number): FoeClaim => ({ ...placeOf({ bearing: b, r }), id: 'way', hits: 1, taken: 0 }) as unknown as FoeClaim;
      const captain = (all: readonly FoeClaim[]): FoeClaim | undefined => {
        const her = spotOf(s.boat.x, s.boat.z), off = turnTo(WEST.bearing, her.bearing);
        const ship = all.find((f) => f.afloat && f.id.startsWith('warships-') && Math.hypot(f.x - s.boat.x, f.z - s.boat.z) < 26);
        if (her.r > 40 && ship) return ship;
        const guns = INNER_GATES.flatMap(holdersOf), gun = all.find((f) => !f.waits && guns.some((q) => f.id.startsWith(`wgun-${lastBox(q)}-`)));
        if (her.r > 40 && her.r < 50 && Math.abs(off) > 5) return way(her.bearing, 70);
        if (s.b.act === 3) {
          if (!s.b.broken(WEST.id)) return all.find((f) => !f.waits && holdersOf(WEST).some((q) => f.id.startsWith(`wgun-${lastBox(q)}-`))) ?? all.find((f) => f.id === gateFoe(WEST) && !f.waits) ?? (Math.abs(off) > 4 ? way(her.bearing - Math.sign(off) * (Math.abs(off) + 9), 60) : way(WEST.bearing, 38));
          if (her.r > 38 && (Math.abs(off) > 3 || her.r > 58)) return way(WEST.bearing, 54);
// (She stands eleven columns off what she is after: a point so far past the gateway.)
          if (her.r > 37) return way(WEST.bearing, 22);
          const by = turnTo(her.bearing, GENERATOR.bearing);
          return Math.abs(by) < 38 ? all.find((f) => f.id === SHIELD) : way(her.bearing + Math.sign(by) * 32, 34.5);
        }
        if (her.r < 40) return Math.abs(off) > 5 ? way(her.bearing - Math.sign(off) * Math.min(32, Math.abs(off) + 6), 34.5) : way(WEST.bearing, 62);
        const left = guns.filter((q) => gunsOfWorks([q]).some((g) => !s.b.broken(g)))[0];
        return gun ?? ship ?? way(her.bearing + Math.sign(left ? turnTo(her.bearing, left.startsWith('inner-east') ? 345 : 165) : 1) * 14, 66);
      };
      s.player((all) => {
        const f = captain(all);
        after = f ? `${f.id} ${Math.hypot(f.x - s.boat.x, f.z - s.boat.z).toFixed(0)} off` : 'nothing';
        return f;
      });
      s.run(500, s.falls, () => {
        s.unwedge();
        if (process.env.LC_SAY && Math.round(s.now() * 20) % 400 === 0) { const h = spotOf(s.boat.x, s.boat.z); said.push(`ring ${Math.round(s.now() - 5000)} act ${s.b.act} at ${h.bearing | 0} ${h.r.toFixed(0)} lost ${s.lost.size} gen ${s.b.post('generator').taken} guns ${s.wg.standing().filter((g) => g.wonder.includes('inner')).map((g) => g.wonder.slice(-6)).join()} gate ${s.b.gates().slice(3).map((g) => (g.down ? 'down' : g.open ? g.taken : '-')).join()} after ${after}`); }
        if (s.lost.has(s.craft.ship)) s.next();
        won = s.b.won;
        return won || s.lost.size === BEST.length;
      });
      time += s.now() - 5000;
      bag = lastBattle.read(JSON.parse(JSON.stringify((s.e.snapshot() as unknown as { content: Record<string, unknown> }).content['last-battle'])));
      if (process.env.LC_SAY) console.log(said.join('\n'));
      if (process.env.LC_SAY) console.log('ring', sorties, Math.round(s.now() - 5000), 'act', bag.act, 'wards', bag.wards, bag.hurt, 'lost', s.lost.size, spotOf(s.boat.x, s.boat.z));
    }
    expect(won).toBe(true);
    expect(time / 60).toBeGreaterThan(7);
    expect(time / 60).toBeLessThan(16);
  }, 300_000);
});
