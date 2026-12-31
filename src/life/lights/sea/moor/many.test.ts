// (Sea 47) Many ships at one pier: six of mixed sizes at Haverstock and at home. Every one finds a place; none lies in
// another, in land or in the planks; none already lying moves; and each can sail away again with the others lying there.
import '@/life/lights/towns/grow';
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { deepestIn, HULL, type Afloat } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import castOff from '../acts/cast-off.act';
import type { ActWorld } from '../acts/act';
import { PORT } from './port';
import { berthNow, bringIn, giveShips, haverstock, homePierBuilt, SIX, voyageOf } from './moor-kit';

beforeAll(async () => {
  await loadContentRules();
});

const WIND = { dirX: 1, dirZ: 0, strength: 0.8 };

// (Haverstock's front looks north in the world of 4 and west in 9's: the two ways it is laid, and the ships lie otherwise in each.)
describe('six ships at one pier (Sea 47)', () => {
  for (const [where, seed, turn] of [['Haverstock', 4, 0], ['Haverstock', 9, 3], ['home', 7], ['home', 12]] as const)
    test(`${where}, seed ${seed}`, () => {
      readyScene('fleet', seed, 1_700_000_000_000, [], defineScene({
        id: 'many', name: '', sees: '', from: 'fleet',
        make(kit: SceneKit) {
          const pier = where === 'home' ? homePierBuilt(kit.st, seed) : null, b = pier && berthNow(kit.st, seed), t = haverstock(kit.st)!;
          const at = pier ?? { x: t.berth.x + 0.5, z: t.berth.z + 0.5 };
          const first: Afloat[] = b ? [{ what: 'first', x: b.x, z: b.z, heading: b.heading, long: HULL[0], beam: HULL[1] }] : [];
          const ids = giveShips(kit.st, SIX), { lying, left } = bringIn(kit, ids, at.x, at.z, first);
          expect(!!pier).toBe(where === 'home');
          if (!pier) expect(t.laid?.[0]?.turn, 'the way the town is laid: take another seed that has it').toBe(turn);
          if (b) expect(Math.hypot(at.x - b.x, at.z - b.z), 'the pier at home, not a town\'s').toBeLessThan(25);
          expect(left).toEqual([]);
          // (While she may moor, E is never "Join fleet" on a ship lying there: she sailed off, and her place was taken.)
          const w = (dock: unknown): ActWorld => ({ empire: kit.st.e, dock: () => dock }) as unknown as ActWorld;
          expect(castOff.targets(w({ x: at.x, z: at.z }))).toEqual([]);
          expect(castOff.targets(w(null)).length).toBeGreaterThanOrEqual(5);
          lying.forEach((h, i) => {
            const v = voyageOf(kit, ids[0]!, h, () => []);
            expect(depthIn(v.solid, h), h.what).toBeLessThanOrEqual(SOLID_TOL + 1e-6);
            expect(deepestIn(h, lying.filter((_q, k) => k !== i)), h.what).toBeLessThanOrEqual(0);
          });
          // (The fleet's own keeping apart leaves them where they were tied: a ship alongside another was eased off along the pier.)
          for (let k = 0; k < 40; k++) kit.st.tick(0.25);
          for (const id of ids) {
            const me = lying.find((h) => h.what === `ship:${id}`)!, now = contentOf(kit.st.e, fleet)!.where(id)!;
            expect(Math.hypot(now.x - me.x, now.z - me.z), `${me.what} stays`).toBeLessThan(1e-6);
          }
          for (const id of ids) {
            const me = lying.find((h) => h.what === `ship:${id}`)!, rest = lying.filter((h) => h !== me);
            let far = 0;
            for (const turn of [8, 3, 1.5]) for (const throttle of [1, -1]) for (const steer of [0, 1, -1]) {
              if (far > 5) break;
              const v = voyageOf(kit, id, me, () => rest);
              v.takeHelm(id);
              for (let t = 0; t < 20; t += 1 / 30) {
                [v.throttle, v.steer] = [throttle, t < turn ? steer : 0];
                v.step(1 / 30, WIND);
                far = Math.max(far, Math.hypot(v.boat.x - me.x, v.boat.z - me.z));
              }
            }
            expect(far, `${me.what} gets away`).toBeGreaterThan(5);
          }
          return kit.look;
        },
      }));
    }, 60_000);
});

// (Derek, 2026-12-30: "e to moor in the middle of the strait, not even at the port") The strait sailed through on a grid.
test('round Haverstock she is offered its one port and nothing else', () => {
  readyScene('fleet', 7, 1_700_000_000_000, [], defineScene({
    id: 'strait', name: '', sees: '', from: 'fleet',
    make(kit: SceneKit) {
      const t = haverstock(kit.st)!, [id] = giveShips(kit.st, ['cog']);
      let port = 0;
      const off = new Set<string>();
      for (let x = t.x - 50; x <= t.x + 50; x += 4) for (let z = t.z - 50; z <= t.z + 50; z += 4) {
        const v = voyageOf(kit, id!, { x, z, heading: 0 }, () => []);
        v.takeHelm(id!);
        if (Math.hypot(v.boat.x - x, v.boat.z - z) > 0.1) continue;
        const d = v.dock();
        if (!d) continue;
        if (Math.hypot(d.x - t.berth.x, d.z - t.berth.z) < PORT + 3) port++;
        else off.add(`${Math.round(d.x - t.x)},${Math.round(d.z - t.z)}`);
      }
      expect([...off]).toEqual([]);
      expect(port).toBeGreaterThan(3);
      return kit.look;
    },
  }));
}, 60_000);
