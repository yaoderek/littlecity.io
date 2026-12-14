import { describe, expect, it } from 'vitest';
import { BERTH_LENGTH, berths, boxGap, castOff, comeIn, fairway, GAP, hullBox, laneClear, pierBox, type BerthKind, type Pier } from './berths';

/** The home pier: 14 long, one wide, out to sea along +z (and turned for the other headings). */
const piers: Record<string, Pier> = {
  south: { x: 20.5, z: 10, dx: 0, dz: 1, n: 14, w: 1 },
  east: { x: 10, z: 20.5, dx: 1, dz: 0, n: 14, w: 1 },
  north: { x: 20.5, z: 40, dx: 0, dz: -1, n: 14, w: 1 },
};

/** The harbour scene: the first boat, a skiff, two cogs and a trader's cog. */
const harbour: { id: number; kind: BerthKind }[] = [
  { id: 1, kind: 'first' },
  { id: 2, kind: 'skiff' },
  { id: 3, kind: 'cog' },
  { id: 4, kind: 'cog' },
  { id: 5, kind: 'trader' },
];

const box = (l: { x: number; z: number; yaw: number; kind: BerthKind }) => hullBox(l.x, l.z, l.yaw, l.kind);

describe('berths at a pier', () => {
  it('gives each kind its length of the pier’s side: 4 for a skiff or the first boat, 6 for a cog, 10 for a galleon', () => {
    expect(BERTH_LENGTH.skiff).toBe(4);
    expect(BERTH_LENGTH.first).toBe(4);
    expect(BERTH_LENGTH.cog).toBe(6);
    expect(BERTH_LENGTH.trader).toBe(6);
    expect(BERTH_LENGTH.galleon).toBe(10);
  });

  for (const [name, p] of Object.entries(piers))
    it(`lays the harbour's five hulls apart and off the pier (pier out to the ${name})`, () => {
      const lies = berths(p, harbour);
      expect(lies).toHaveLength(5);
      for (let i = 0; i < lies.length; i++) {
        expect(boxGap(box(lies[i]!), pierBox(p))).toBeGreaterThanOrEqual(GAP - 1e-6);
        for (let j = i + 1; j < lies.length; j++) expect(boxGap(box(lies[i]!), box(lies[j]!))).toBeGreaterThanOrEqual(GAP - 1e-6);
      }
    });

  it('when no berth is free, she lies at anchor 5 columns off the pier’s end, the next 5 beyond her', () => {
    const p = piers.south!;
    const lies = berths(p, [...harbour, { id: 6, kind: 'galleon' }, { id: 7, kind: 'cog' }, { id: 8, kind: 'galleon' }]);
    const anchored = lies.filter((l) => l.at === 'anchorage');
    expect(anchored.length).toBeGreaterThanOrEqual(2);
    const [a, b] = anchored;
    // Her near end 5 off the pier's end; the next 5 beyond her far end.
    const half = (l: typeof a) => (l!.kind === 'galleon' ? 4.3 : 2.4);
    expect(a!.u - half(a)).toBeCloseTo(p.n + 5, 5);
    expect(b!.u - half(b) - (a!.u + half(a))).toBeCloseTo(5, 5);
    for (let i = 0; i < lies.length; i++) {
      expect(boxGap(box(lies[i]!), pierBox(p))).toBeGreaterThanOrEqual(GAP - 1e-6);
      for (let j = i + 1; j < lies.length; j++) expect(boxGap(box(lies[i]!), box(lies[j]!))).toBeGreaterThanOrEqual(GAP - 1e-6);
    }
  });

  it('a cog casting off keeps to her lane: no two hulls’ boxes overlap all the way out, nor does she touch the pier', () => {
    for (const p of Object.values(piers)) {
      const lies = berths(p, harbour);
      const leaving = lies.find((l) => l.id === 3)!;
      const path = castOff(p, leaving);
      for (let k = 0; k <= 1; k += 1 / 200) {
        const at = path(k);
        const me = hullBox(at.x, at.z, at.yaw, leaving.kind);
        expect(boxGap(me, pierBox(p))).toBeGreaterThan(0);
        for (const o of lies) if (o.id !== leaving.id) expect(boxGap(me, box(o))).toBeGreaterThan(0);
      }
    }
  });

  it('a ship coming in runs the same lane the other way, and the lane takes one ship at a time', () => {
    const p = piers.east!;
    const lies = berths(p, harbour);
    const coming = lies.find((l) => l.id === 4)!;
    expect(coming.at).toBe('berth');
    const path = comeIn(p, coming);
    const end = path(1);
    expect(end.x).toBeCloseTo(coming.x, 5);
    expect(end.z).toBeCloseTo(coming.z, 5);
    const f = fairway(p, coming.side as 1 | -1);
    const mid = path(0.5);
    expect(mid.across).toBeGreaterThanOrEqual(Math.min(f.from, f.to));
    expect(mid.across).toBeLessThanOrEqual(Math.max(f.from, f.to));
    // Another under way on her side: she waits; on the other side: she goes.
    expect(laneClear(coming.side as 1 | -1, 4, [{ id: 3, side: coming.side }])).toBe(false);
    expect(laneClear(coming.side as 1 | -1, 4, [{ id: 3, side: -coming.side as 1 | -1 }])).toBe(true);
    expect(laneClear(coming.side as 1 | -1, 4, [{ id: 4, side: coming.side }])).toBe(true);
  });
});

describe('berths at a short pier (Sea 06b)', () => {
  // A fresh town's jetty is three columns long, a yard's slip six: shorter than a cog's berth.
  const short: Pier = { x: 60, z: 96.5, dx: -1, dz: 0, n: 3, w: 1 };

  it('the first berth on each side runs on past the pier’s end, her bow by the shore; the rest lie at anchor beyond', () => {
    const lies = berths(short, harbour);
    expect(lies.filter((l) => l.at === 'berth').map((l) => l.kind)).toEqual(['first', 'skiff']);
    const cogs = berths(short, [{ id: 1, kind: 'cog' as const }, { id: 2, kind: 'cog' as const }, { id: 3, kind: 'galleon' as const }]);
    expect(cogs.map((l) => l.at)).toEqual(['berth', 'berth', 'anchorage']);
    expect(cogs[0]!.side).toBe(1);
    expect(cogs[1]!.side).toBe(-1);
    // Her stern end half a column off the shore end of her berth; the anchorage beyond the longest berth.
    expect(cogs[0]!.u - BERTH_LENGTH.cog / 2).toBeCloseTo(GAP, 5);
    for (const all of [lies, cogs])
      for (let i = 0; i < all.length; i++) {
        expect(boxGap(box(all[i]!), pierBox(short))).toBeGreaterThanOrEqual(GAP - 1e-6);
        for (let j = i + 1; j < all.length; j++) expect(boxGap(box(all[i]!), box(all[j]!))).toBeGreaterThanOrEqual(GAP - 1e-6);
      }
  });

  it('a place the world refuses is passed over: the other side, then the anchorage a column further out', () => {
    const lies = berths(short, [{ id: 1, kind: 'cog' as const }], (l) => l.side !== 1);
    expect(lies[0]!.side).toBe(-1);
    const out = berths(short, [{ id: 1, kind: 'cog' as const }], (l) => l.at === 'anchorage' && l.u > 13);
    expect(out[0]!.at).toBe('anchorage');
    expect(out[0]!.u).toBeGreaterThan(13);
    expect(out[0]!.u).toBeLessThan(14.5);
  });

  it('a cog casting off from a short pier keeps clear of it and of the hull berthed across from her', () => {
    const cogs = berths(short, [{ id: 1, kind: 'cog' as const }, { id: 2, kind: 'cog' as const }]);
    const path = castOff(short, cogs[0]!);
    for (let k = 0; k <= 1; k += 1 / 200) {
      const at = path(k);
      const me = hullBox(at.x, at.z, at.yaw, 'cog');
      expect(boxGap(me, pierBox(short))).toBeGreaterThan(0);
      expect(boxGap(me, box(cogs[1]!))).toBeGreaterThan(0);
    }
  });
});
