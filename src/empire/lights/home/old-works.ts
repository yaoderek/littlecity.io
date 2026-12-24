// An empire saved before Home 30 (its market post and great works were the rules' own, bought at a tag, and drawn): what stood
// is set down as the pieces they are now, on the same water; what was half paid for is finished as a gift. One that has no
// room (built over since) waits on the build bar, held, to be set down where she likes. Nothing is lost. Owner: Home. Pure.

import { key, keyX, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells, type HarbourKind } from '@/core/whole';
import type { World } from '@/core/world';
import { readSite } from './great-sites';
import { REALM_BAG } from './realm';
import { WORKS_BAG } from './works';

const WAS = { dock: 'drydock', market: 'greatmarket', fort: 'seafort' } as const;
type Bag = Record<string, unknown>;
const obj = (v: unknown): Bag | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Bag) : null);

/** `ground(x, z)`: the land's height there, 0 the sea. `postAt`: the square the post stood on, as it was found then. */
export function setDownOldWorks(world: World, saved: unknown, ground: (x: number, z: number) => number, postAt: (w: World) => CellKey | null): { world: World; empire: unknown } {
  const s = obj(saved), content = obj(s?.content);
  const realm = obj(content?.[REALM_BAG]), works = obj(content?.[WORKS_BAG]);
  if (!s || !content || (!realm?.great && works?.post === undefined)) return { world, empire: saved };
  const owned: Bag = { ...obj(s.owned) }, bought: Bag = { ...obj(s.bought) }, specials: Bag = { ...obj(bought.specials) };
  const blocks = new Map(world.blocks);
  let seq = world.nextSeq;
  const free = (c: CellKey, water: boolean): boolean => !blocks.has(c) && !world.floors.has(c) && (ground(keyX(c), keyZ(c)) === 0) === water;
  const give = (kind: HarbourKind, first: CellKey | null, rot: Dir4): void => {
    for (const of of [owned, specials]) of[kind] = (typeof of[kind] === 'number' ? (of[kind] as number) : 0) + 1;
    const cells = first === null ? null : wholeCells(kind, first, rot);
    if (cells?.every((c) => free(c, kind !== 'marketpost'))) cells.forEach((c, color) => blocks.set(c, { kind, color, rot, seq: seq++ }));
  };
  const great = obj(realm?.great), sites = obj(realm?.sites);
  for (const [was, kind] of Object.entries(WAS)) {
    if (!(typeof great?.[was] === 'number' && (great[was] as number) > 0)) continue;
    const at = readSite(kind, sites?.[was]);
    give(kind, at?.first ?? null, at?.rot ?? 2);
  }
  if (works?.post === true) {
    // (Its counter to the south if there is room for its scales, on the level.)
    const at = postAt({ ...world, blocks });
    const y = at === null ? 0 : ground(keyX(at), keyZ(at));
    const rot = at === null ? undefined : ([2, 1, 3, 0] as const).find((r) => wholeCells('marketpost', at, r)?.every((c) => free(c, false) && ground(keyX(c), keyZ(c)) === y));
    give('marketpost', rot === undefined ? null : key(keyX(at!), y, keyZ(at!)), rot ?? 0);
  }
  const { great: _g, sites: _s, ...realmLeft } = realm ?? {}, { post: _p, ...worksLeft } = works ?? {};
  return {
    world: seq === world.nextSeq ? world : { ...world, blocks, nextSeq: seq },
    empire: { ...s, owned, bought: { ...bought, specials }, content: { ...content, ...(realm ? { [REALM_BAG]: realmLeft } : {}), ...(works ? { [WORKS_BAG]: worksLeft } : {}) } },
  };
}
