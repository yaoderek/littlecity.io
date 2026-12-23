// Platform 33: a district's plan cut in pieces for the way from the worker is the same plan put together again.
import { afterEach, expect, test } from 'vitest';
import { setMapSize, SIZE_X } from '@/core/grid';
import { generateOneWorld } from '@/townmaker/oneworld';
import { districtJob, runDistrict, type DistrictResult } from './district-work';
import { cutResult, ResultInPieces } from './district-pieces';
import { createDistrictResolver, setDressFocus } from './districts';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

/** Everything of a value in its own order (a Map's too, which toEqual does not look at). */
const inOrder = (v: unknown): unknown => {
  if (v instanceof Map) return ['map', ...[...v].map(([k, x]) => [k, inOrder(x)])];
  if (v instanceof Set) return ['set', ...v];
  if (Array.isArray(v)) return v.map(inOrder);
  if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inOrder(x)]));
  return v;
};

test('every district’s shape and dressing, cut and put together, are what was cut', () => {
  setMapSize(512);
  const ow = generateOneWorld(3, 512);
  setDressFocus(null);
  const r = createDistrictResolver(ow.terrain);
  const shape = r.update(ow.world);
  const seen = new Set<number>();
  let most = 0;
  for (const s of shape.structures.values()) {
    const d = r.districtOf!(s.id)!;
    if (seen.has(d.no)) continue;
    seen.add(d.no);
    for (const dress of [false, true]) {
      const was = runDistrict(districtJob(seen.size, dress, SIZE_X, d, {}));
      const { head, pieces } = cutResult(was);
      expect(head).toEqual({ id: seen.size, hash: was.hash, pieces: pieces.length });
      most = Math.max(most, pieces.length);
      const got = new ResultInPieces(structuredClone(head));
      for (const p of pieces) {
        expect(got.whole).toBe(false);
        got.add(structuredClone(p));
      }
      expect(got.whole).toBe(true);
      const now = got.result(), plain = ({ facts, ...x }: DistrictResult) => ({ ...x, facts: Object.fromEntries(facts) });
      expect(inOrder(plain(now))).toEqual(inOrder(plain(was)));
      // The page's own two are made of the very features and sockets, as the engine's are.
      if (now.shape) for (const f of now.shape.features) expect(now.shape.featuresByStructure.get(f.structure)).toContain(f);
    }
  }
  expect(seen.size).toBeGreaterThan(5);
  // (Some are large enough to travel in several.)
  expect(most).toBeGreaterThan(3);
}, 120_000);
