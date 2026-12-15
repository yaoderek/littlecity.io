// The Red Fort's three prepared scenes (order Lighthouses 08), opened as the shell opens them on seed 7, and the
// fight fought through by the rules: her galleon and three cogs firing at one longship after another, then the
// squads landed and the gate stormed (the clicks a player gives, as the fleet's and the ground's calls).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import longship from '../../fighting/foes/longship/longship.rules';
import fleet from '../../fighting/fleet/fleet.rules';
import ground from '../../fighting/squads/ground.rules';
import redFort, { BAND, NATION, SHIPS } from './red-fort.rules';
import harbour from './red-fort.scene';
import landing from './red-fort-landing.scene';
import won from './red-fort-won.scene';

const NOW = 1_700_000_000_000;
beforeAll(async () => {
  await loadContentRules();
});

let sea: Stage | null = null;
function open(scene: typeof harbour): { e: Empire; plan: Stage['g']['plan'] } {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const { plan } = r.boot;
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
  const height = (sea ??= new Stage(7)).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses ?? []);
  e.setNations((plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z })));
  return { e, plan: plan as Stage['g']['plan'] };
}
let clock = 0;
const tick = (e: Empire, n = 1): void => {
  for (let i = 0; i < n; i++) {
    clock += 0.25;
    e.tick(NOW + clock * 1000, clock);
  }
};

describe("the Red Fort's scenes", () => {
  test('red-fort: her galleon and three cogs off the harbour, picked, squads aboard; five longships at their berths', { timeout: 120_000 }, () => {
    const { e } = open(harbour);
    tick(e, 2);
    const me = contentOf(e, redFort)!;
    expect(me.site()).not.toBeNull();
    const site = me.site()!;
    const mine = contentOf(e, fleet)!.ships().filter((s) => s.kind !== 'first');
    expect(mine.map((s) => s.kind).sort()).toEqual(['cog', 'cog', 'cog', 'galleon']);
    expect(mine.every((s) => s.picked)).toBe(true);
    expect(mine.reduce((a, s) => a + s.squads, 0)).toBe(3);
    for (const s of mine) expect(Math.hypot(s.x - site.home.x, s.z - site.home.z)).toBeGreaterThan(site.home.r - 3);
    const band = contentOf(e, longship)!.bands[BAND]!;
    expect(band.ships).toHaveLength(SHIPS);
    expect(me.open()).toBe(false);
  });

  test('red-fort-landing: their five sunk, the harbour open; her ships off the landing beach', { timeout: 120_000 }, () => {
    const { e, plan } = open(landing);
    tick(e, 2);
    const me = contentOf(e, redFort)!;
    expect(me.open()).toBe(true);
    expect(me.untold()).toBe(true);
    expect(contentOf(e, longship)!.afloat(BAND)).toBe(0);
    const land = plan.nations!.find((n) => n.id === NATION)!.landing;
    const mine = contentOf(e, fleet)!.ships().filter((s) => s.kind !== 'first');
    for (const s of mine) expect(Math.hypot(s.x - land.x, s.z - land.z)).toBeLessThan(20);
  });

  test('red-fort-won: the Red Sails beaten, number 6 lit, nothing laid', { timeout: 120_000 }, () => {
    const { e } = open(won);
    tick(e, 2);
    expect(contentOf(e, redFort)!.beaten()).toBe(true);
    expect(e.lighthouses().find((l) => l.n === 6)?.state).toBe('lit');
    expect(e.nations().find((n) => n.id === NATION)?.beaten).toBe(true);
    expect(contentOf(e, longship)!.afloat(BAND)).toBe(0);
  });

  test('fought through by the rules: the longships sunk, the squads landed, the gate stormed, the fort won', { timeout: 200_000 }, () => {
    const { e, plan } = open(harbour);
    const nation = plan.nations!.find((n) => n.id === NATION)!;
    const f = contentOf(e, fleet)!;
    const me = contentOf(e, redFort)!;
    const theirs = () => e.foes().filter((x) => x.id.startsWith(`longship-${BAND}-`) && x.afloat);
    const count = () => f.ships().filter((s) => s.kind !== 'first').length;
    const before = count();
    let t = 0;
    // The sea fight: fire at the nearest afloat longship, again each time one goes down.
    while (theirs().length > 0 && t < 600) {
      const mine = f.ships().filter((s) => s.kind !== 'first');
      const c = mine.reduce((a, s) => ({ x: a.x + s.x / mine.length, z: a.z + s.z / mine.length }), { x: 0, z: 0 });
      const near = theirs().sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]!;
      if (f.order(mine[0]!.ship)?.kind !== 'fire' || (f.order(mine[0]!.ship) as { foe?: string }).foe !== near.id) {
        f.drop();
        for (const s of mine) f.add(s.ship);
        f.fireAt(near.id);
      }
      tick(e, 4);
      t += 1;
      if (count() === 0) break;
    }
    const seaTime = t;
    const lostAtSea = before - count();
    console.log(`sea fight: ${seaTime} s, their ${SHIPS - theirs().length} of ${SHIPS} sunk, hers lost ${lostAtSea} of ${before}`);
    expect(theirs()).toHaveLength(0);
    tick(e, 2);
    expect(me.open()).toBe(true);
    // The landing: sail to the beach, land.
    const land = { x: nation.landing.x + 0.5, z: nation.landing.z + 0.5 };
    const all = (): void => {
      f.drop();
      for (const s of f.ships()) if (s.kind !== 'first' && s.squads > 0) f.add(s.ship);
    };
    all();
    f.sailTo(land.x, land.z);
    let landed = 0;
    for (let k = 0; k < 240 && landed === 0; k++) {
      tick(e, 4);
      if (k % 5 === 0) {
        all();
        landed = f.landAt(nation.beach.x + 0.5, nation.beach.z + 0.5);
      }
    }
    expect(landed).toBeGreaterThan(0);
    // Ashore: march them on the gate and storm it.
    const g = contentOf(e, ground)!;
    let stormed = 0;
    for (let k = 0; k < 600 && !me.beaten(); k++) {
      if (k % 8 === 0) {
        const troops = g.troops();
        g.drop();
        for (const q of troops) g.add(q.squad);
        g.storm('red-fort');
      }
      tick(e, 4);
      stormed++;
    }
    const left = g.troops();
    console.log(`ashore: ${stormed} s to win; hers left ${left.length} squads (${left.map((q) => `${q.kind} ${q.men}`).join(', ')})`);
    expect(me.beaten()).toBe(true);
    expect(e.lighthouses().find((l) => l.n === 6)?.state).toBe('lit');
  });
});
