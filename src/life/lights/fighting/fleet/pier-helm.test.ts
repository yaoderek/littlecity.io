// (Lighthouses 08c) "Take the helm" over each ship of hers at her pier: which ships wear one, and each stood clear of
// every hull on the screen and of the others. (The click is the helm job's `askHelm`: src/empire/jobs/helm.test.ts.)
import { describe, expect, test } from 'vitest';
import type { FleetShipView } from './fleet.rules';
import { PIER_HELM, pierHelmShips, pointedAt, standTags, type Rect } from './pier-helm';

const ship = (ship: number | 'first', o: Partial<FleetShipView> = {}): FleetShipView => ({
  ship, key: ship === 'first' ? 'first' : `cog-${ship}`, kind: ship === 'first' ? 'first' : 'cog', x: 0, z: 0, heading: 0,
  out: false, order: null, following: false, helm: false, guns: 0, ...o,
});
const meets = (a: Rect, b: Rect): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

describe('her ships at her pier', () => {
  test('one tag a ship lying at her pier with its helm free; none out, none at the helm, never the first boat; none while she is at a helm', () => {
    const all = [ship('first'), ship(1), ship(2, { out: true }), ship(3, { helm: true }), ship(4, { kind: 'galleon', key: 'galleon-4' })];
    expect(pierHelmShips(all, false).map((s) => s.ship)).toEqual([1, 4]);
    expect(pierHelmShips(all, true)).toEqual([]);
    expect(pierHelmShips(Array.from({ length: 10 }, (_, i) => ship(i + 1)), false)).toHaveLength(PIER_HELM.cap);
  });

  test('each tag clear of every hull and of the others, lifted off the ships lying side by side', () => {
    // Three cogs side by side at a jetty: their hulls 60 px wide, 20 px apart; anchors over each.
    const hulls: Rect[] = [0, 1, 2].map((i) => ({ x0: 100 + i * 80, y0: 300, x1: 160 + i * 80, y1: 330 }));
    const anchors = [0, 1, 2].map((i) => ({ x: 130 + i * 80, y: 320 }));
    const tags = standTags(anchors, 110, 26, hulls);
    expect(tags.every((r) => r !== null)).toBe(true);
    for (const r of tags) for (const q of hulls) expect(meets(r!, q)).toBe(false);
    for (let a = 0; a < tags.length; a++) for (let b = a + 1; b < tags.length; b++) expect(meets(tags[a]!, tags[b]!)).toBe(false);
  });
});

describe('(Sea 22b) the tag over the ship under the pointer', () => {
  test('the area holding the pointer; the nearest middle where two overlap; none off every ship or with no pointer', () => {
    const a = { x0: 0, y0: 0, x1: 100, y1: 100 }, b = { x0: 80, y0: 0, x1: 180, y1: 100 };
    expect(pointedAt({ x: 20, y: 50 }, [a, b])).toBe(0);
    expect(pointedAt({ x: 95, y: 50 }, [a, b])).toBe(1);
    expect(pointedAt({ x: 300, y: 50 }, [a, b])).toBe(-1);
    expect(pointedAt(null, [a, b])).toBe(-1);
  });
});
