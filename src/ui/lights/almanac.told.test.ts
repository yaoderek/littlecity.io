// Every Discovery is told (Home 05c): each recipe the first town can be offered (no special piece, before
// gold) has its drawing and its Blocks on the sheet, and when it is found the town tells it: a pencil line
// right round it, its own name on the ground, and as many Blocks flying to the count as the sheet said.
import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import { suggest } from '@/empire/lights/home/discover';
import discovery, { discoveryOn, labelsOn } from '@/life/lights/discovery.system';
import { useEmpire } from '@/life/lights/empire';
import gold, { goldOn } from '@/life/lights/gold.system';
import firstLines from '@/life/lights/home/first-shape/first-shape.lines';
import { SHAPE_ENTRY } from '@/life/lights/home/first-shape/first-shape.rules';
import { recipePieces } from '@/life/lights/shore/pencil';
import { fakeEmpire } from '@/life/lights/testing/fake';
import { createSignals } from '@/life/signals';
import { recordingStage } from '@/life/testing/stage';
import { type almanacPages, drawingUrl, paysOf } from './almanac';
import { discoveryName } from './names';

const sheet = (suggestions: string[]) =>
  ({ suggestions: () => suggestions.map((entry) => ({ entry })), snapshot: () => ({ discovered: [] }), knows: () => false, teach: () => {} }) as unknown as Parameters<typeof almanacPages>[0];

/** Every recipe the first town can be offered: nothing found, no special piece on the tray. */
const OFFERED = suggest(new Set(), 12, () => false, Infinity);
const ALL = [SHAPE_ENTRY.beside, SHAPE_ENTRY.top, ...OFFERED];

function tell(entry: string, blocks: number) {
  const rec = recordingStage();
  const signals = createSignals(1);
  const ctx = { stage: rec.stage, signals, seed: 1 };
  const g = gold.create(ctx);
  const st = discovery.create(ctx);
  const e = fakeEmpire();
  useEmpire(rec.stage, e);
  const step = (seconds: number): void => {
    for (let i = 0; i < Math.round(seconds * 20); i++) {
      const dt = signals.advance(1 / 20);
      discovery.update(st, dt, signals, ctx);
      gold.update(g, dt, signals, ctx);
    }
  };
  step(0.1);
  e.emit('discovered', { entry, at: key(10, 1, 10), gold: 0, blocks });
  step(1.6);
  return { strokes: discoveryOn(rec.stage)!.strokes, names: labelsOn(rec.stage).map((l) => l.entry), flown: goldOn(rec.stage)!.launched };
}

describe('every Discovery of the first town is told', () => {
  test('there are recipes to offer, the Lookout cottage among them like any other', () => {
    expect(OFFERED.length).toBeGreaterThan(3);
    expect(OFFERED).toContain('lookout-cottage');
  });

  test.each(ALL)('%s: its drawing and Blocks on the sheet, then the line, its name and its Blocks flying', (entry) => {
    const first = entry === SHAPE_ENTRY.beside || entry === SHAPE_ENTRY.top;
    // On the sheet: the game's own drawing, how to make it, and what it brings (a number, always).
    expect(drawingUrl(entry)).toMatch(/guide\/.+\.webp$/);
    if (!first) expect(recipePieces(entry).length).toBeGreaterThan(0);
    const pays = paysOf(sheet([entry]), entry, first ? [] : ['beside', 'top'], first ? 0 : 2);
    expect(pays).toBeGreaterThanOrEqual(2);
    // Its own name, never the entry's id.
    const name = first ? String((firstLines.byLang.en as Record<string, unknown>)[entry] ?? entry) : discoveryName(entry);
    expect(name.length).toBeGreaterThan(0);
    expect(name).not.toBe(entry);
    // Found: the pencil line right round it, its name on the ground, its Blocks flying to the count.
    const told = tell(entry, pays);
    expect(told.strokes).toBe(4);
    expect(told.names).toEqual([entry]);
    expect(told.flown).toBe(pays);
  });
});
