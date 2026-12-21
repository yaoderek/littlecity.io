// The map's scenes (World 16) open as the shell opens them, and what they hand the map is only what she has found:
// map-fresh home and what is round it; map-found Haverstock, the Red Sails' fort and the World Tree too; the helm off
// Haverstock with its banner and name on the chart.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { marksOfMask } from '@/render/mapmarks';
import { placeFound } from '@/render/maplabels';
import fresh from './map-fresh.scene';
import found from './map-found.scene';
import helm from './map-found-helm.scene';
import { chartMarks } from './chart';

beforeAll(async () => {
  await loadContentRules();
});

const NOW = 1_700_000_000_000;

/** The mask the shell hands the map, from a scene's boot: the field, home's fire, the towns, the forts (all of them). */
function maskOf(r: ReturnType<typeof readyScene>): Parameters<typeof marksOfMask>[0] {
  const { plan, seen } = r.boot;
  return {
    size: EMPIRE_SIZE,
    bytes: seen,
    lights: [{ id: 'fire', x: plan.landing.fire.x, z: plan.landing.fire.z, great: true }],
    goal: plan.capital,
    towns: (plan.towns ?? []).map((t) => ({ id: t.id, x: t.x, z: t.z, name: t.name, met: false })),
    forts: (plan.nations ?? []).map((n) => ({ id: n.id, x: n.x, z: n.z, name: 'The Red Sails’ fort', beaten: false })),
    sails: (plan.nations ?? []).map((n) => ({ x: n.waters.x, z: n.waters.z, heading: 0 })),
  };
}
const seenOf = (r: ReturnType<typeof readyScene>) => (x: number, z: number): boolean => r.boot.seen[Math.floor(z) * EMPIRE_SIZE + Math.floor(x)]! > 0;

describe('the map’s scenes (World 16)', () => {
  test('map-fresh: the map open over home; nothing far is marked, no Red Sails’ place found', () => {
    const r = readyScene(fresh.from, 7, NOW, [], fresh);
    expect(r.look.zoom).toBeLessThan(0.3);
    const marks = marksOfMask(maskOf(r));
    expect(marks.map((m) => m.art)).toEqual(['home']);
    const redSails = (r.boot.plan.places ?? []).filter((p) => p.region === 'red-sails-waters');
    expect(redSails.length).toBeGreaterThan(0);
    expect(redSails.filter((p) => placeFound(p, seenOf(r)))).toEqual([]);
  }, 120_000);

  test('map-found: Haverstock, the Red Sails’ fort and the World Tree found, each with its name; the goal not', () => {
    const r = readyScene(found.from, 7, NOW, [], found);
    const marks = marksOfMask(maskOf(r));
    expect(marks.find((m) => m.art === 'town')).toMatchObject({ name: 'Haverstock' });
    expect(marks.find((m) => m.art === 'fort')).toMatchObject({ id: 'fort:red-sails' });
    expect(marks.some((m) => m.id === 'goal')).toBe(false);
    const empire = r.boot.state.empire as { found?: string[] } | undefined;
    expect(JSON.stringify(empire)).toContain('wonder-world-tree');
    expect(r.look.zoom).toBeLessThan(0.3);
  }, 120_000);

  test('map-found-helm: at her helm off Haverstock, its banner and name on the chart', () => {
    const r = readyScene(helm.from, 7, NOW, [], helm);
    expect(r.look).toMatchObject({ on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
    const v = r.boot.state.voyage as { x: number; z: number };
    const onChart = chartMarks(marksOfMask(maskOf(r)), [], v.x, v.z);
    expect(onChart.find((m) => m.art === 'town')).toMatchObject({ name: 'Haverstock' });
  }, 120_000);
});
