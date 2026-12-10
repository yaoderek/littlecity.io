import { describe, expect, test } from 'vitest';
import { HIT_PX, layMarks, markAt, marksOfMask, MERGE, type MapMark } from './mapmarks';

const id = (x: number, z: number): [number, number] => [x, z];

describe('the map\'s marks', () => {
  test('what the mask asks for: home, a light not on a find, each find with its name, the goal; never the boat\'s lamp', () => {
    const m = marksOfMask({
      lights: [
        { id: 'fire', x: 20, z: 30, great: true },
        { id: 'lh@1', x: 50, z: 50, great: true },
        { id: 'beacon', x: 80, z: 80, great: true },
        { id: 'boat', x: 10, z: 10, great: true },
        { id: 'house@2', x: 22, z: 31 },
      ],
      marks: [
        { id: 'beacon', x: 80, z: 80, kind: 'beacon-lit', name: 'A beacon, burning again' },
        { id: 'wreck-1', x: 60, z: 20, kind: 'wreck', name: 'A wreck', done: true },
      ],
      goal: { x: 200, z: 200 },
    });
    expect(m.map((k) => `${k.id}:${k.art}`)).toEqual(['home:home', 'lh@1:light', 'beacon:beacon-lit', 'wreck-1:wreck', 'goal:goal']);
    expect(m.find((k) => k.id === 'wreck-1')).toMatchObject({ name: 'A wreck', faint: true });
    expect(m[0]).toMatchObject({ x: 20.5, z: 30.5 });
  });

  test('finds closer than MERGE pixels are one mark with a count and no name; home and the boat never merge', () => {
    const marks: MapMark[] = [
      { id: 'a', x: 100, z: 100, art: 'wreck', name: 'A wreck' },
      { id: 'b', x: 100 + MERGE * 0.5, z: 100, art: 'ruin', name: 'Old ruins' },
      { id: 'c', x: 300, z: 100, art: 'timber', name: 'Good timber' },
      { id: 'home', x: 101, z: 101, art: 'home' },
      { id: 'boat', x: 102, z: 100, art: 'boat', heading: 90 },
    ];
    const laid = layMarks(marks, id, 1440, 900);
    const merged = laid.find((l) => l.ids.includes('a'))!;
    expect(merged.count).toBe(2);
    expect(merged.ids).toEqual(['a', 'b']);
    expect(merged.name).toBeUndefined();
    expect(laid.find((l) => l.id === 'c')!.name).toBe('Good timber');
    expect(laid.filter((l) => l.art === 'home' || l.art === 'boat')).toHaveLength(2);
    // The boat drawn last, on top.
    expect(laid[laid.length - 1]!.art).toBe('boat');
  });

  test('off the screen is not laid', () => {
    expect(layMarks([{ id: 'a', x: -500, z: 10, art: 'wreck' }], id, 1440, 900)).toHaveLength(0);
  });

  test('a tap within HIT_PX of a find opens it (a 40-pixel target); home, the boat and the goal are not tapped', () => {
    const laid = layMarks(
      [
        { id: 'w', x: 200, z: 200, art: 'wreck' },
        { id: 'home', x: 400, z: 400, art: 'home' },
        { id: 'boat', x: 600, z: 600, art: 'boat' },
      ],
      id,
      1440,
      900,
    );
    expect(markAt(laid, 200 + HIT_PX - 1, 200)).toBe('w');
    expect(markAt(laid, 200, 200 - 8)).toBe('w');
    expect(markAt(laid, 200 + HIT_PX + 12, 200)).toBeNull();
    expect(markAt(laid, 400, 400)).toBeNull();
    expect(markAt(laid, 600, 600)).toBeNull();
    expect(HIT_PX * 2).toBeGreaterThanOrEqual(28);
  });
});
