// Fighting 06c (order 11: following her): in `fleet-fort`, she at the helm where the scene opens, firing at one
// longship after another (as she would play it), no two hulls of either side ever overlap over 30 s of play: her
// ships, the longships, each against each.
import { beforeAll, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { tellHer } from '@/empire/lights/fighting/foes';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { hullGap, hullOf, type HullBox } from '@/empire/voyage/sailing';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import longship, { LONGSHIP_BEAM, LONGSHIP_LONG } from '../foes/longship/longship.rules';
import fleet from './fleet.rules';
import fort from './fleet-fort.scene';

const NOW = 1_700_000_000_000;
const DT = 0.1;

beforeAll(async () => {
  await loadContentRules();
});

test('fleet-fort: no two hulls overlap over 30 s of the fight', { timeout: 200_000 }, () => {
  const r = readyScene(fort.from, 7, NOW, [], fort);
  // (Her place is told to the rules as the gun's act tells it: through the context, kept by a probe.)
  let ctx: Ctx | null = null;
  const probe = defineRules<Record<string, never>, null>({ name: 'probe', read: () => ({}), install: ({ ctx: c }) => ((ctx = c), { api: null }) });
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW, [...foundRules(), probe]);
  const height = new Stage(7).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  const f = contentOf(e, fleet)!, l = contentOf(e, longship)!;
  const p0 = (e.snapshot() as { played?: number }).played ?? 0;
  const at = r.boot.state.voyage as { x: number; z: number; heading: number };
  const her = { x: at.x, z: at.z, heading: at.heading, craft: { kind: 'first' as const, ship: null } };

  let target = -1, least = Infinity, worst = '', fired = 0;
  for (let i = 1; i <= 30 / DT; i++) {
    const mine = f.ships().filter((s) => s.out);
    const band = l.bands.fort!.ships.map((s, k) => ({ s, k })).filter((x) => !x.s.sunk);
    if (!band.length) break;
    if (target < 0 || l.bands.fort!.ships[target]!.sunk) {
      const cx = mine.reduce((a, s) => a + s.x, 0) / mine.length, cz = mine.reduce((a, s) => a + s.z, 0) / mine.length;
      target = band.reduce((a, b) => (Math.hypot(a.s.x - cx, a.s.z - cz) <= Math.hypot(b.s.x - cx, b.s.z - cz) ? a : b)).k;
      fired++;
    }
    f.mark(`longship-fort-${target}`);
    tellHer(ctx!, her);
    const play = Math.round(i * DT * 1000) / 1000;
    e.tick(NOW + play * 1000, p0 + play);
    const boxes: { id: string; b: HullBox }[] = [
      ...f.ships().filter((s) => s.out).map((s) => {
        const [long, beam] = hullOf(s.kind as CraftKind);
        return { id: s.key, b: { x: s.x, z: s.z, heading: s.heading, long, beam } };
      }),
      ...l.bands.fort!.ships.flatMap((s, k) => (s.sunk ? [] : [{ id: `longship-${k}`, b: { x: s.x, z: s.z, heading: s.heading, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM } }])),
    ];
    for (let a = 0; a < boxes.length; a++)
      for (let b = a + 1; b < boxes.length; b++) {
        const g = hullGap(boxes[a]!.b, boxes[b]!.b);
        if (g < least) [least, worst] = [g, `${boxes[a]!.id} and ${boxes[b]!.id} at ${play}s`];
      }
  }
  console.log(`fleet-fort: least water between two hulls ${least.toFixed(2)} (${worst}); ${fired} marked`);
  expect(fired).toBeGreaterThan(0);
  expect(least, worst).toBeGreaterThan(0);
});
