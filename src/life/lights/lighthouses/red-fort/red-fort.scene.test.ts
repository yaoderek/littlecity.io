// The Red Fort's three prepared scenes (order Lighthouses 08), opened as the shell opens them on seed 7, and their
// longships coming out when one of her ships comes into their water. (The fight itself is played once Fighting 11
// makes the fleet follow her helm; the win by the rules is ./red-fort.test.ts.)
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import longship from '../../fighting/foes/longship/longship.rules';
import fleet from '../../fighting/fleet/fleet.rules';
import redFort, { BAND, NATION, SHIPS } from './red-fort.rules';
import harbour, { HELM_OFF } from './red-fort.scene';
import landing from './red-fort-landing.scene';
import won from './red-fort-won.scene';

const NOW = 1_700_000_000_000;
beforeAll(async () => {
  await loadContentRules();
});

let sea: Stage | null = null;
let voyage: { x: number; z: number } | null = null;
function open(scene: typeof harbour): { e: Empire; plan: Stage['g']['plan'] } {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const { plan } = r.boot;
  voyage = (r.boot.state as { voyage?: { x: number; z: number } }).voyage ?? null;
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
  test('red-fort: her galleon and three cogs off the harbour, squads aboard; five longships at their berths', { timeout: 120_000 }, () => {
    const { e } = open(harbour);
    tick(e, 2);
    const me = contentOf(e, redFort)!;
    expect(me.site()).not.toBeNull();
    const site = me.site()!;
    const mine = contentOf(e, fleet)!.ships().filter((s) => s.kind !== 'first');
    expect(mine.map((s) => s.kind).sort()).toEqual(['cog', 'cog', 'cog', 'galleon']);
    expect(mine.reduce((a, s) => a + s.squads, 0)).toBe(3);
    for (const s of mine) expect(Math.hypot(s.x - site.home.x, s.z - site.home.z)).toBeGreaterThan(site.home.r - 3);
    const band = contentOf(e, longship)!.bands[BAND]!;
    expect(band.ships).toHaveLength(SHIPS);
    expect(me.open()).toBe(false);
    // Her own boat 20 columns (or a little more) off their jetty.
    const jetty = site.berths.reduce((a, b) => ({ x: a.x + b.x / SHIPS, z: a.z + b.z / SHIPS }), { x: 0, z: 0 });
    const off = Math.hypot(voyage!.x - jetty.x, voyage!.z - jetty.z);
    expect(off).toBeGreaterThan(HELM_OFF - 1.5);
    expect(off).toBeLessThan(HELM_OFF + 9);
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

  test('red-fort: one of her ships comes into their water and the longships come out to her', { timeout: 120_000 }, () => {
    const { e, plan } = open(harbour);
    tick(e, 2);
    const site = contentOf(e, redFort)!.site()!;
    const nation = plan.nations!.find((n) => n.id === NATION)!;
    const f = contentOf(e, fleet)!;
    const first = (): { x: number; z: number }[] => e.foes().filter((x) => x.id.startsWith(`longship-${BAND}-`) && x.afloat);
    // Still at their berths while she lies off.
    tick(e, 8);
    first().forEach((x, i) => expect(Math.hypot(x.x - site.berths[i]!.x, x.z - site.berths[i]!.z)).toBeLessThan(1.5));
    // A cog laid at their mouth, inside their water: they come out.
    const cog = f.ships().find((s) => s.kind === 'cog')!;
    f.lay(cog.ship, nation.mouth.x + 0.5, nation.mouth.z + 0.5, 0);
    tick(e, 40);
    const moved = first().filter((x, i) => Math.hypot(x.x - site.berths[i]!.x, x.z - site.berths[i]!.z) > 2);
    expect(moved.length).toBeGreaterThan(0);
  });
});
