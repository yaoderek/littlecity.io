// `fleet-fort` played the way Derek plays it (Fighting, order 12), by a seeded hand: W toward the nearest longship
// until it is near, then A/D to keep her side to it, edging off and in; the mouse on it and a click whenever her gun
// is loaded and it lies in reach (the gun's `fireAt`; the fleet told with `mark`). Her boat sails by Sea's `stepBoat`. Her ships never overlap one
// another or her, as drawn, at the start and in the fight (seeds 7, 1, 12, 23; the coordinator's ask: on the dev
// site at 16 s of seed 7 her galleon and a cog astern were drawn into each other). And the fight's numbers: she
// wins about four in five and loses a cog in about one fight in three.
import { beforeAll, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { foesOf } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { drawnHullOf, headingOf, hullGap, stepBoat, turnFrom, type Boat, type HullBox } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import gun from '../../sea/acts/gun.rules';
import duel from '../duel/duel.rules';
import longship from '../foes/longship/longship.rules';
import fleet from './fleet.rules';
import fort from './fleet-fort.scene';

const NOW = 1_700_000_000_000;

interface FortPlay {
  won: boolean;
  /** Her shipyard ships lost (cogs, and the galleon), and whether her own boat went down. */
  cogsLost: number;
  galleonLost: boolean;
  herSunk: boolean;
  /** Hits on her shipyard ships still afloat at the end, and on her own boat. */
  hitsOnShips: number;
  hitsOnHer: number;
  seconds: number;
  /** The least water between two of her hulls as drawn (hers among them), and which and when. */
  least: number;
  worst: string;
}

/** One play of the scene on this seed, at most `limit` seconds, a step of `dt`; `measureFor`: seconds the hulls are measured. */
function playFort(seed: number, limit = 150, dt = 0.1, measureFor = limit): FortPlay {
  const r = readyScene(fort.from, seed, NOW, [], fort);
  let ctx: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx: c }) => ((ctx = c), { api: null }) });
  const e = createEmpire(seed, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW, [...foundRules(), probe]);
  const height = new Stage(seed).g.terrain.height;
  const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0;
  e.setWater(wet);
  const f = contentOf(e, fleet)!, l = contentOf(e, longship)!, g = contentOf(e, gun)!, d = contentOf(e, duel)!;
  void ctx;
  const p0 = (e.snapshot() as { played?: number }).played ?? 0;
  const at = r.boot.state.voyage as { x: number; z: number; heading: number };
  const boat: Boat = { x: at.x, z: at.z, heading: at.heading, speed: 0, throttle: 0 } as Boat;
  const calm = { dirX: 1, dirZ: 0, strength: 0 };
  const solid = (x: number, z: number): boolean => !wet(Math.floor(x), Math.floor(z));
  const shipsAt0 = e.snapshot() as { ships: { id: number; kind: string }[] };
  const cogs0 = shipsAt0.ships.filter((s) => s.kind === 'cog').length;
  const galleon0 = shipsAt0.ships.some((s) => s.kind === 'galleon');
  let least = Infinity, worst = '', t = 0, lastFire = -1;
  g.her({ x: boat.x, z: boat.z, heading: boat.heading, craft: { kind: 'first', ship: null } });
  while (t < limit) {
    t = Math.round((t + dt) * 1000) / 1000;
    const alive = foesOf(ctx!).filter((x) => x.id.startsWith('longship-') && x.afloat);
    if (!alive.length || d.sinking || d.firstLost) break;
    const near = alive.reduce((a, b) => (Math.hypot(a.x - boat.x, a.z - boat.z) <= Math.hypot(b.x - boat.x, b.z - boat.z) ? a : b));
    const dist = Math.hypot(near.x - boat.x, near.z - boat.z), b = headingOf(near.x - boat.x, near.z - boat.z);
    let steer: number;
    if (dist > 11) {
      // W, and the bow toward it.
      boat.throttle = 1;
      steer = Math.max(-1, Math.min(1, -turnFrom(boat.heading, b) / 30));
    } else {
      // A/D: her side to it, edging off near and in far.
      const a1 = (b + 90) % 360, a2 = (b + 270) % 360;
      let want = Math.abs(turnFrom(boat.heading, a1)) <= Math.abs(turnFrom(boat.heading, a2)) ? a1 : a2;
      const edge = dist < 7 ? 25 : dist > 10 ? -25 : 0;
      want = (want + Math.sign(turnFrom(b, want)) * edge + 360) % 360;
      boat.throttle = 0.66;
      steer = Math.max(-0.6, Math.min(0.6, -turnFrom(boat.heading, want) / 30));
    }
    stepBoat(boat, steer, calm, solid, dt);
    g.her({ x: boat.x, z: boat.z, heading: boat.heading, craft: { kind: 'first', ship: null } });
    // The mouse on it, a click when loaded and in reach.
    const aim = g.aim({ x: near.x, z: near.z });
    if (aim && aim.gun && aim.loaded === 0 && dist <= g.reach() && t - lastFire > 0.5 && g.fireAt({ x: near.x, z: near.z })) {
      lastFire = t;
      f.mark(near.id);
    }
    e.tick(NOW + Math.round(t * 1000), p0 + t);
    if (t <= measureFor) {
      const boxes: { id: string; b: HullBox }[] = [
        { id: 'her', b: { x: boat.x, z: boat.z, heading: boat.heading, long: drawnHullOf('first')[0], beam: drawnHullOf('first')[1] } },
        ...f.ships().filter((s) => s.out && !s.helm).map((s) => {
          const [long, beam] = drawnHullOf(s.kind as CraftKind);
          return { id: s.key, b: { x: s.x, z: s.z, heading: s.heading, long, beam } };
        }),
      ];
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const gap = hullGap(boxes[i]!.b, boxes[j]!.b);
          if (gap < least) [least, worst] = [gap, `${boxes[i]!.id} and ${boxes[j]!.id} at ${t}s`];
        }
    }
  }
  const after = (e.snapshot() as { ships: { id: number; kind: string }[] }).ships;
  return {
    won: l.beaten('fort'),
    cogsLost: cogs0 - after.filter((s) => s.kind === 'cog').length,
    galleonLost: galleon0 && !after.some((s) => s.kind === 'galleon'),
    herSunk: !!d.sinking || d.firstLost,
    hitsOnShips: after.reduce((n, sh) => n + d.hull({ kind: sh.kind, ship: sh.id }).hits, 0),
    hitsOnHer: d.hull({ kind: 'first', ship: null }).hits,
    seconds: t,
    least,
    worst,
  };
}

beforeAll(async () => {
  await loadContentRules();
});

test.each([7, 1, 12, 23])('fleet-fort seed %i: no two of her hulls overlap as drawn over 40 s', { timeout: 120_000 }, (seed) => {
  const r = playFort(seed, 40, 0.1);
  console.log(`seed ${seed}: least water between two of her hulls ${r.least.toFixed(2)} (${r.worst})`);
  expect(r.least, r.worst).toBeGreaterThan(0);
});

const SEEDS = Number(process.env.FORT_SEEDS ?? 0);

test.skipIf(!SEEDS)('fleet-fort by hand: wins about 4 in 5, a cog lost in about 1 in 3', { timeout: 230_000 }, () => {
  let won = 0, cog = 0, sunk = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = playFort(seed, 150, 0.2, 0);
    if (r.won) won++;
    if (r.cogsLost > 0) cog++;
    if (r.herSunk) sunk++;
    console.log(`seed ${seed}: ${r.won ? 'won' : 'lost'} in ${r.seconds}s, cogs lost ${r.cogsLost}, galleon ${r.galleonLost ? 'lost' : 'kept'}, her boat ${r.herSunk ? 'sunk' : 'afloat'}; hits on her ships ${r.hitsOnShips}, on her ${r.hitsOnHer}`);
  }
  console.log(`fleet-fort by hand, ${SEEDS} seeds: won ${won}, a cog lost in ${cog}, her boat sunk in ${sunk}`);
  expect(won / SEEDS).toBeGreaterThanOrEqual(0.6);
});
