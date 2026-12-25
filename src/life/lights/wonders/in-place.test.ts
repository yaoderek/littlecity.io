// Platform 14: a wonder built with its edits written in place (kit.ts `onOwnMap`) is the wonder it always was.
// Each recipe's whole output (land, every piece with its kind, colour, turn, number, style and ruin, floors,
// edges, light, top and ledges) hashed, against prints taken on the trunk before (every edit a copy of the
// world). And each built in a few hundred milliseconds, not seconds.
import { expect, test } from 'vitest';
import type { Wonder } from '@/world/big/wonders';
import { makeBabel } from './babel';
import { makeCathedral } from './cathedral';
import { makeColossus } from './colossus';
import { makeFloatingIsles } from './floating-isles';
import { makeGreatLighthouse } from './great-lighthouse';
import { makeSeaWall } from './sea-wall';
import { makeSkyVillage } from './sky-village';
import { makeStarFortress } from './star-fortress';
import { makeUpsideDown } from './upside-down';
import { makeWorldTree } from './world-tree';

const fnv = (h: number, a: ArrayLike<number>): number => {
  for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i]!, 0x01000193) >>> 0;
  return h;
};
const text = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

export function printOf(w: Wonder): string {
  let h = fnv(0x811c9dc5, w.height);
  h = fnv(h, w.material);
  for (const [c, b] of w.blocks) h = fnv(h, [c, b.color, b.rot, b.seq, b.style ?? 0, b.ruin ?? 0, ...text(b.kind)]);
  for (const [c, f] of w.floors) h = fnv(h, [c, ...text(f)]);
  for (const [e, k] of w.edges) h = fnv(h, [e, ...text(k)]);
  h = fnv(h, [w.light.x, w.light.y, w.light.z, w.top, w.across]);
  for (const l of w.ledges ?? []) h = fnv(h, [l.x, l.y, l.z]);
  return `${w.blocks.length}/${w.floors.length}/${w.edges.length} ${h.toString(16)}`;
}

const MAKERS: Record<string, () => Wonder> = {
  'world-tree': makeWorldTree,
  cathedral: makeCathedral,
  'upside-down': makeUpsideDown,
  'sky-village': makeSkyVillage,
  colossus: makeColossus,
  babel: makeBabel,
  'floating-isles': makeFloatingIsles,
  'great-lighthouse': makeGreatLighthouse,
  'sea-wall': makeSeaWall,
  'star-fortress': makeStarFortress,
};

/** Printed on lights/main at 071d9b0a, every edit a copy of the world. */
const BEFORE: Record<string, string> = {
  'world-tree': '4940/1232/0 b980a1f4',
  // (Fighting 25: its apse opened, version 2; the director's word, 2026-12-22.)
  cathedral: '1858/0/0 ff19d4f6',
  'upside-down': '6346/624/0 a2888bdd',
  'sky-village': '2749/0/0 c1974a7e',
  // (World 18: the giant is sculpted, its recipe builds only its bones, version 2.)
  colossus: '1181/0/0 79516fbf',
  babel: '8878/880/0 9d3b4fde',
  'floating-isles': '3001/300/0 c9ce8566',
  'great-lighthouse': '1646/797/0 bc97bd49',
  'sea-wall': '3118/155/0 7aaf6a51',
  'star-fortress': '4969/504/0 5f7c6afb',
};

test('every wonder is built as it was, and quickly', () => {
  const got: Record<string, string> = {};
  let slowest = 0;
  for (const [id, make] of Object.entries(MAKERS)) {
    const t = performance.now();
    got[id] = printOf(make());
    slowest = Math.max(slowest, performance.now() - t);
  }
  expect(got).toEqual(BEFORE);
  expect(slowest).toBeLessThan(400);
}, 120_000);
