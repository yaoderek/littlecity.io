// The helm's small chart (Sea 26): turned with the view, her boat pointing her way, the painting slid under the rim,
// the marks near enough drawn once each; its scene opens as the shell opens it.
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { boatTurn, chartMarks, CHART, heldInRim, layChartNames, onChart, pictureTransform, PX_A_COLUMN } from './chart';
import { RANK } from '@/render/maplabels';
import scene, { CHART_SCENE } from './helm-chart.scene';
import { FULL } from '../../../../../tests/helpers/tier';

beforeAll(async () => {
  await loadContentRules();
});

const close = (a: [number, number], b: [number, number]): void => {
  expect(a[0]).toBeCloseTo(b[0], 6);
  expect(a[1]).toBeCloseTo(b[1], 6);
};

describe('the helm’s small chart (Sea 26)', () => {
  test('what lies along the view’s way is up, whichever way the view looks; east is right when it looks north', () => {
    for (const yaw of [0, 37, 90, 180, 251, 359]) {
      const [dx, dz] = directionOf(yaw);
      close(onChart(dx * 10, dz * 10, yaw, 1), [0, -10]);
      // To port of the view (the heading grows to the left): left on the chart.
      const [lx, lz] = directionOf(yaw + 90);
      close(onChart(lx * 10, lz * 10, yaw, 1), [-10, 0]);
    }
    close(onChart(10, 0, 0, 1), [10, 0]);
    close(onChart(0, 10, 0, 1), [0, 10]);
  });

  test('her boat points her way: straight up when the view looks her way, to the left when she heads to port of it', () => {
    expect(boatTurn(120, 120)).toBe(0);
    expect(boatTurn(120 + 90, 120)).toBe(-90);
    expect(Math.abs(boatTurn(300, 120))).toBe(180);
    // The boat's turn agrees with where her bow's point lands on the chart.
    for (const [h, yaw] of [[10, 300], [200, 15], [90, 90]] as const) {
      const [dx, dz] = directionOf(h);
      const [sx, sy] = onChart(dx, dz, yaw, 1);
      const a = (boatTurn(h, yaw) * Math.PI) / 180;
      close([sx, sy], [Math.sin(a), -Math.cos(a)]);
    }
  });

  test('(Home 30) the next lighthouse is held on the rim the way it lies while it is further than the chart reaches', () => {
    expect(heldInRim(90, 80, 84, 12)).toEqual({ x: 90, y: 80, on: true });
    const p = heldInRim(84 + 300, 84 - 400, 84, 12);
    expect(p.on).toBe(false);
    close([p.x, p.y], [84 + 72 * 0.6, 84 - 72 * 0.8]);
  });

  test('the painting is slid so where she is now stands in the middle, then turned', () => {
    expect(pictureTransform(100, 100, 100, 100, 0)).toBe('rotate(0.00deg) translate(0.00px, 0.00px)');
    const k = PX_A_COLUMN;
    // She went 2 columns east and 1 north since it was painted: it slides 2 columns west and 1 south.
    expect(pictureTransform(100, 100, 102, 99, 45)).toBe(`rotate(45.00deg) translate(${(-2 * k).toFixed(2)}px, ${k.toFixed(2)}px)`);
    expect(PX_A_COLUMN).toBeCloseTo(CHART.size / 2 / CHART.reach, 9);
  });

  test('marks: the map’s own kinds near her, and each light once (a dead one dark, a lit one lit)', () => {
    const map = [
      { id: 'home', x: 110, z: 100, art: 'home' as const },
      { id: 'w', x: 105, z: 100, art: 'wreck' as const },
      { id: 'far', x: 100 + CHART.reach + 5, z: 100, art: 'town' as const },
      { id: 'b1', x: 90.5, z: 90.5, art: 'beacon-lit' as const },
    ];
    const got = chartMarks(map, [{ x: 90, z: 90, lit: true }, { x: 120, z: 80, lit: false }, { x: 300, z: 300, lit: true }], 100, 100);
    expect(got.map((m) => m.art)).toEqual(['home', 'beacon-lit', 'beacon']);
  });

  test('World 16: found places’ names on the chart: beside their marks, wholly inside the rim, none over another or a mark; the least hides first', () => {
    const S = CHART.size;
    const w = (name: string): number => name.length * 6;
    const mark = (x: number, y: number): { x: number; y: number; w: number; h: number } => ({ x: x - 6, y: y - 6, w: 12, h: 12 });
    const names = [
      { id: 'home', name: 'Home', box: mark(84, 60), rank: RANK.home },
      { id: 'town', name: 'Haverstock', box: mark(84, 74), rank: RANK.town },
      { id: 'wreck', name: 'A wreck', box: mark(84, 67), rank: RANK.find },
      // By the rim's right edge: no room right of it, so its name goes left.
      { id: 'edge', name: 'Ember Watch', box: mark(156, 104), rank: RANK.place },
    ];
    const marks = names.map((n) => n.box);
    const got = layChartNames(names, marks, S, w);
    const by = new Map(got.map((l) => [l.name, l.at]));
    expect(by.has('Home')).toBe(true);
    expect(by.has('Haverstock')).toBe(true);
    expect(by.get('Ember Watch')!.x + by.get('Ember Watch')!.w).toBeLessThan(150);
    const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const l of got) {
      for (const m of marks) expect(overlap(l.at, m)).toBe(false);
      for (const o of got) if (o !== l) expect(overlap(l.at, o.at)).toBe(false);
      for (const [x, y] of [[l.at.x, l.at.y], [l.at.x + l.at.w, l.at.y + l.at.h]] as const) expect(Math.hypot(x - S / 2, y - S / 2)).toBeLessThanOrEqual(S / 2);
    }
    // A name that fits nowhere inside the rim is not written.
    expect(layChartNames([{ id: 'out', name: 'A name far too long for the little chart', box: mark(150, 120), rank: 0 }], [], S, w)).toEqual([]);
  });

  test('World 16: the chart keeps the names of the map’s marks', () => {
    const got = chartMarks([{ id: 'town:t', x: 101, z: 100, art: 'town', name: 'Haverstock' }], [], 100, 100);
    expect(got[0]).toMatchObject({ id: 'town:t', name: 'Haverstock', art: 'town' });
  });

  test.runIf(FULL)('its scene opens as the shell opens it: at her frigate’s helm off home, her galleon and cog astern, a Red Sails pair ahead', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    expect(r.look).toMatchObject({ on: 'boat' });
    let took = 0;
    r.up?.({ sea: { takeHelm: () => (took++, true), boat: () => null } });
    expect(took).toBe(1);
    const saved = JSON.parse(JSON.stringify(r.boot.state.empire)) as { ships: { kind: string }[]; content: Record<string, { brigs?: Record<string, unknown> }> };
    expect(saved.ships.map((s) => s.kind)).toEqual(['frigate', 'galleon', 'cog']);
    expect(Object.keys(saved.content['red-pair']?.brigs ?? {}).length).toBeGreaterThanOrEqual(2);
    expect(CHART_SCENE.pair).toBeLessThan(CHART.reach);
  }, 240_000);
});
