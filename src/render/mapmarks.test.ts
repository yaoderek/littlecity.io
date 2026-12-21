import { describe, expect, test } from 'vitest';
import { HIT_PX, labelAsks, layMarks, markAt, markBox, marksOfMask, MERGE, type MapMark } from './mapmarks';
import { placeLabels, RANK } from './maplabels';

const id = (x: number, z: number): [number, number] => [x, z];
/** A mask's bytes: `size` a side, explored (1) in the discs given. */
function explored(size: number, discs: readonly [number, number, number][] = []): { size: number; bytes: Uint8Array } {
  const bytes = new Uint8Array(size * size);
  for (const [x, z, r] of discs) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dz * dz <= r * r && x + dx >= 0 && z + dz >= 0 && x + dx < size && z + dz < size) bytes[(z + dz) * size + x + dx] = 1;
  return { size, bytes };
}

describe('the map\'s marks', () => {
  test('what the mask asks for: home, a light not on a find, each find with its name, the goal once explored; never the boat\'s lamp', () => {
    const m = marksOfMask({
      ...explored(256, [[200, 200, 3]]),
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

  test('Stage 3: a met town is its banner with its name, tapped as town:<id>; one not met but explored too, tapped as smoke:<id>; a survivor town\'s own light is no lamp of the player\'s; the raid a longship', () => {
    const marks = marksOfMask({
      ...explored(256, [[120, 46, 3], [10, 10, 2]]),
      lights: [{ x: 20, z: 32, great: true, id: 'fire' }, { x: 90, z: 90, great: true, id: 'town:town-1' }],
      towns: [
        { id: 'town-1', x: 90, z: 90, name: 'Calder', met: true },
        { id: 'town-2', x: 120, z: 40, name: 'Ashby', met: false },
      ],
      raid: { x: 10, z: 10 },
    });
    expect(marks.map((m) => [m.id, m.art, m.name ?? null])).toEqual([
      ['home', 'home', null],
      ['town:town-1', 'town', 'Calder'],
      ['smoke:town-2', 'town', 'Ashby'],
      ['raiders', 'raiders', null],
    ]);
    // Tapped, and never merged with a find beside it; the raiders' mark is not tapped.
    const laid = layMarks([...marks, { id: 'w', x: 92, z: 90, art: 'wreck' }], id, 1440, 900);
    expect(markAt(laid, 90.5, 90.5)).toBe('town:town-1');
    expect(markAt(laid, 120.5, 40.5)).toBe('smoke:town-2');
    expect(markAt(laid, 10.5, 10.5)).toBeNull();
    expect(laid.find((m) => m.id === 'w')?.count).toBe(1);
  });

  test('World 16: nothing undiscovered is marked: a town, a fort, a raid, a sail, the goal, a smudge out in the mist are not', () => {
    const far = {
      lights: [{ x: 20, z: 32, great: true, id: 'fire' }],
      towns: [{ id: 'town-1', x: 90, z: 90, name: 'Haverstock', met: false }],
      forts: [{ id: 'red-sails', x: 150, z: 150, name: 'The Red Sails’ fort', beaten: false }],
      sails: [{ x: 160, z: 120, heading: 90 }],
      raid: { x: 60, z: 200 },
      smudges: [{ id: 'red-sails', x: 150, z: 160 }],
      goal: { x: 240, z: 240 },
    };
    // A fresh game: home and what is round it.
    expect(marksOfMask({ ...explored(256, [[20, 32, 14]]), ...far }).map((m) => m.id)).toEqual(['home']);
    // No bytes at all: nothing but home and her lights.
    expect(marksOfMask(far).map((m) => m.id)).toEqual(['home']);
    // Sailed to Haverstock: its banner and name; the edge of its island is enough.
    const atTown = marksOfMask({ ...explored(256, [[20, 32, 14], [99, 90, 2]]), ...far });
    expect(atTown.map((m) => [m.id, m.name ?? null])).toEqual([['home', null], ['smoke:town-1', 'Haverstock']]);
    // The Red Sails seen: their fort and the sail where she has explored; still no smudge (heard of is not found).
    const atFort = marksOfMask({ ...explored(256, [[150, 150, 3], [160, 120, 1]]), ...far });
    expect(atFort.map((m) => m.id)).toEqual(['home', 'fort:red-sails', 'sails:0']);
    expect(atFort.some((m) => m.art === 'smudge')).toBe(false);
    // A fort taken is hers: marked wherever it is.
    expect(marksOfMask({ ...far, forts: [{ ...far.forts[0]!, beaten: true }] }).map((m) => m.art)).toContain('fort-taken');
    // Every kind the mask can ask for, each out in the mist: only home.
    expect(marksOfMask({ ...explored(256), ...far }).map((m) => m.art)).toEqual(['home']);
  });

  test('World 16: names are laid beside their marks, never over another name or a mark; the less important hides first', () => {
    const marks: MapMark[] = [
      { id: 'home', x: 400, z: 400, art: 'home', name: 'Home' },
      { id: 'town:a', x: 420, z: 400, art: 'town', name: 'Haverstock' },
      { id: 'wreck', x: 440, z: 400, art: 'wreck', name: 'A wreck' },
      { id: 'lone', x: 900, z: 400, art: 'wreck', name: 'Another wreck' },
    ];
    const laid = layMarks(marks, id, 1440, 900);
    const width = (name: string): number => name.length * 7;
    const { asks, boxes } = labelAsks(laid, width);
    expect(boxes).toHaveLength(4);
    expect(asks.find((a) => a.id === 'mark:home')!.rank).toBe(RANK.home);
    expect(asks.find((a) => a.id === 'mark:town:a')!.rank).toBe(RANK.town);
    const placed = placeLabels(asks, boxes, { w: 1440, h: 900 });
    // The lone wreck's name stands right of it.
    expect(placed.get('mark:lone')).toBe(0);
    // Every name laid covers no mark and no other name laid.
    const at = [...placed].map(([k, i]) => asks.find((a) => a.id === k)!.at[i]!);
    for (const b of at) for (const m of boxes) expect(b.x < m.x + m.w && m.x < b.x + b.w && b.y < m.y + m.h && m.y < b.y + b.h).toBe(false);
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const a = at[i]!, b = at[j]!;
      expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    }
    // Home, a town and a wreck in a row 20 pixels apart: home's name and the town's stand (moved off the marks).
    expect(placed.has('mark:home')).toBe(true);
    expect(placed.has('mark:town:a')).toBe(true);
    // A wash has no box.
    expect(markBox({ art: 'smudge', x: 0, y: 0 })).toBeNull();
  });
});
