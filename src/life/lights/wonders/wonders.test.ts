// The chart's wonders (World 03): each built whole for its slot, its light a lantern at the top of a lighthouse,
// within the sky, and standing as built (nothing grows a post to the sea it was not built with).
import { describe, expect, test } from 'vitest';
import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { placedInfo } from '@/core/kinds';
import { slotOf } from '@/world/big/chart';
import type { Wonder } from '@/world/big/wonders';
import { makeBabel } from './babel';
import { channelOf, makeColossus } from './colossus';
import { islesBridges, islesFalls, makeFloatingIsles } from './floating-isles';
import { makeGreatLighthouse } from './great-lighthouse';
import { makeIronCity } from './iron-city';
import { gateOf, makeSeaWall } from './sea-wall';
import { harbourOf, makeStarFortress } from './star-fortress';
import { WGUN } from '../fighting/wonder-guns/wonder-guns.rules';
import { onOwnMap } from './kit';
import { makeSkyVillage } from './sky-village';
import { makeUpsideDown } from './upside-down';

/**
 * The solid pieces (not arches, not docks) that stand on nothing and hang from nothing that stands: the game
 * would draw a post under each, down to the sea or the ground (src/resolve/supports.ts S3). A step of a stair
 * (a block with stairs on it) may: a winding stair stands on its posts.
 */
export function posts(w: Wonder): { x: number; y: number; z: number; kind: string }[] {
  return onOwnMap(w.across, () => {
    const blocks = new Map<CellKey, string>(w.blocks.map(([c, b]) => [c, b.kind]));
    const ground = (x: number, z: number): number => (x < 0 || z < 0 || x >= w.across || z >= w.across ? 0 : w.height[x + z * w.across]!);
    const solidAt = (x: number, y: number, z: number): boolean => {
      const k = blocks.get(key(x, y, z));
      return k !== undefined && placedInfo(k as never).solid;
    };
    const grounded = (x: number, y: number, z: number): boolean => y <= ground(x, z) || solidAt(x, y - 1, z) || (blocks.get(key(x, y, z)) === 'windmill' && blocks.get(key(x, y - 1, z)) === 'windmill');
    const out: { x: number; y: number; z: number; kind: string }[] = [];
    for (const [c, kind] of blocks) {
      if (kind === 'arch' || kind === 'dock' || !placedInfo(kind as never).solid) continue;
      const x = keyX(c), y = keyY(c), z = keyZ(c);
      if (grounded(x, y, z) || blocks.get(key(x, y + 1, z)) === 'stairs') continue;
      if ([[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dz]) => solidAt(x + dx!, y, z + dz!) && grounded(x + dx!, y, z + dz!))) continue;
      out.push({ x, y, z, kind });
    }
    return out;
  });
}

const kindAt = (w: Wonder, x: number, y: number, z: number): string | undefined =>
  onOwnMap(w.across, () => w.blocks.find(([c]) => c === key(x, y, z))?.[1].kind);

describe.each([
  ['upside-down', makeUpsideDown],
  ['sky-village', makeSkyVillage],
  ['colossus', makeColossus],
  ['babel', makeBabel],
  ['floating-isles', makeFloatingIsles],
  ['great-lighthouse', makeGreatLighthouse],
  ['sea-wall', makeSeaWall],
  ['star-fortress', makeStarFortress],
  ['iron-city', makeIronCity],
] as const)('%s', (id, make) => {
  const w = make();
  test('is built for its slot, its light at its top, under the sky', () => {
    expect(w.across).toBe(slotOf(id)!.across);
    expect(kindAt(w, w.light.x, w.light.y, w.light.z)).toBe('lighthouse');
    expect(w.top).toBeLessThan(64);
    expect(w.top).toBeGreaterThanOrEqual(w.light.y);
    expect(w.top - w.light.y).toBeLessThanOrEqual(2);
    console.log(`${id}: ${w.blocks.length} blocks, top ${w.top}, light at level ${w.light.y}`);
  });
  test('stands as built: no post the game would draw under a piece', () => {
    expect(posts(w)).toEqual([]);
  });
});

describe('the Colossus', () => {
  const w = makeColossus();
  test('its channel is open water from the sea into the harbour, nothing in it as high as twice her masts (its legs lean in over it higher up)', () => {
    const { x0, x1, z0, z1 } = channelOf();
    // Her hull is three and a bit long and a column and a quarter wide: the channel is ten times as wide.
    expect(x1 - x0 + 1).toBeGreaterThanOrEqual(12);
    const low = onOwnMap(w.across, () => w.blocks.filter(([c]) => keyX(c) >= x0 && keyX(c) <= x1 && keyZ(c) >= z0 && keyZ(c) <= z1 && keyY(c) < 12));
    expect(low).toEqual([]);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) expect(w.height[x + z * w.across]).toBe(0);
  });
  test('stands astride the channel: its robe vaulted over it from leg to leg, and the light in the raised hand beyond it (World 05)', () => {
    const { x0, x1, z0, z1 } = channelOf();
    const mid = Math.round((x0 + x1) / 2);
    // Over the channel's middle, somewhere above her masts, the robe closes from one leg to the other.
    const over = onOwnMap(w.across, () => w.blocks.filter(([c]) => keyX(c) === mid && keyZ(c) >= z0 && keyZ(c) <= z1 && keyY(c) >= 12 && keyY(c) <= 31));
    expect(over.length).toBeGreaterThan(0);
    expect(w.light.x).toBeGreaterThan(x1);
    expect(w.light.y).toBeGreaterThan(55);
  });
});

describe('the Babel Spire', () => {
  const w = makeBabel();
  test('its light is the top of the far sea but the Great Lighthouse, and six gallery ledges on three tiers are flat and free (World 04)', () => {
    expect(w.light.y).toBeGreaterThanOrEqual(60);
    const ledges = w.ledges ?? [];
    expect(ledges.length).toBe(6);
    expect(new Set(ledges.map((l) => l.y)).size).toBeGreaterThanOrEqual(3);
    onOwnMap(w.across, () => {
      const at = new Map(w.blocks.map(([c, b]) => [c, b.kind]));
      for (const l of ledges) {
        // A deck under it, nothing on it.
        expect(at.get(key(l.x, l.y - 1, l.z))).toBe('arch');
        expect(at.has(key(l.x, l.y, l.z))).toBe(false);
      }
    });
  });
});

describe('the Floating Isles', () => {
  const w = makeFloatingIsles();
  test('every waterfall leaves a brook at the edge of a green, and every rope bridge joins the edges of two greens (World 04)', () => {
    onOwnMap(w.across, () => {
      const at = new Map(w.blocks.map(([c, b]) => [c, b.kind]));
      const falls = islesFalls();
      expect(falls.length).toBeGreaterThanOrEqual(5);
      for (const f of falls) {
        expect(at.get(key(f.x, f.y, f.z))).toBe('fountain');
        expect(at.get(key(f.x, f.y - 1, f.z))).toBe('marble');
        // Nothing of the isle beyond the lip on the side it falls.
        expect(at.has(key(f.x + f.dx, f.y - 1, f.z + f.dz))).toBe(false);
      }
      for (const { a, b } of islesBridges()) {
        expect(at.get(key(a.x, a.y - 1, a.z))).toBe('marble');
        expect(at.get(key(b.x, b.y - 1, b.z))).toBe('marble');
        expect(a.y).not.toBe(b.y);
      }
    });
  });
});

describe('the Great Lighthouse', () => {
  test('its light is the top of the sky, above the light of every other wonder (World 04)', () => {
    const w = makeGreatLighthouse();
    expect(w.light.y).toBe(63);
    for (const other of [makeBabel(), makeColossus(), makeFloatingIsles(), makeSkyVillage(), makeUpsideDown()]) expect(other.light.y).toBeLessThan(w.light.y);
  });
});

/** Its cannons (own-map cells) and whether each is within `reach` columns of open water. */
function cannons(w: Wonder): { x: number; y: number; z: number }[] {
  return onOwnMap(w.across, () => w.blocks.filter(([, b]) => b.kind === 'cannon').map(([c]) => ({ x: keyX(c), y: keyY(c), z: keyZ(c) })));
}
const nearWater = (w: Wonder, x: number, z: number, reach: number): boolean => {
  for (let dz = -reach; dz <= reach; dz++)
    for (let dx = -reach; dx <= reach; dx++) {
      const px = x + dx, pz = z + dz;
      if (Math.hypot(dx, dz) > reach) continue;
      if (px < 0 || pz < 0 || px >= w.across || pz >= w.across || w.height[px + pz * w.across] === 0) return true;
    }
  return false;
};

describe('the Sea Wall (World 05)', () => {
  const w = makeSeaWall();
  test('its gate is a passage of open water barred only by a boom at the water; over it nothing under OVERHEAD but the boom', () => {
    const g = gateOf();
    expect(g.z1 - g.z0 + 1).toBeGreaterThanOrEqual(4);
    for (let z = g.z0; z <= g.z1; z++) for (let x = g.x0 - 6; x <= g.x1 + 6; x++) expect(w.height[x + z * w.across]).toBe(0);
    const low = onOwnMap(w.across, () => w.blocks.filter(([c]) => keyX(c) >= g.x0 - 6 && keyX(c) <= g.x1 + 6 && keyZ(c) >= g.z0 && keyZ(c) <= g.z1 && keyY(c) < 12));
    expect(low.map(([c, b]) => [keyX(c), keyY(c), b.kind])).toEqual(Array.from({ length: g.z1 - g.z0 + 1 }, () => [g.boom, 0, 'arch']));
  });
  test('six to eight guns, every one within her gun\'s reach of open water', () => {
    const guns = cannons(w);
    expect(guns.length).toBeGreaterThanOrEqual(6);
    expect(guns.length).toBeLessThanOrEqual(8);
    for (const c of guns) expect(nearWater(w, c.x, c.z, 10)).toBe(true);
  });
});

describe('the Star Fortress (World 05)', () => {
  const w = makeStarFortress();
  test('a dozen guns or more, every one within her gun\'s reach of open water', () => {
    const guns = cannons(w);
    expect(guns.length).toBeGreaterThanOrEqual(12);
    for (const c of guns) expect(nearWater(w, c.x, c.z, 10)).toBe(true);
  });
  test('a harbour inside: the basin and the channel out to the sea are open water, nothing over the channel under OVERHEAD', () => {
    const { basin, channel } = harbourOf();
    for (let z = basin[1]; z <= basin[3]; z++) for (let x = basin[0]; x <= basin[2]; x++) expect(w.height[x + z * w.across]).toBe(0);
    for (let z = basin[3] + 1; z < w.across; z++) for (let x = channel[0]; x <= channel[1]; x++) expect(w.height[x + z * w.across]).toBe(0);
    const low = onOwnMap(w.across, () => w.blocks.filter(([c]) => keyX(c) >= channel[0] && keyX(c) <= channel[1] && keyZ(c) > basin[3] && keyY(c) < 12));
    expect(low).toEqual([]);
  });
});

describe('guns on Babel and the Floating Isles (World 05)', () => {
  test("a gun on every one of Babel's gallery ledges: a cannon on a short stone tower standing on the ledge, under WGUN.levels", () => {
    const w = makeBabel();
    const guns = cannons(w);
    expect(guns.length).toBe(w.ledges!.length);
    onOwnMap(w.across, () => {
      const at = new Map(w.blocks.map(([c, b]) => [c, b.kind]));
      for (const g of guns) {
        expect(at.get(key(g.x, g.y - 1, g.z))).toBe('tower');
        expect(g.y).toBeLessThan(WGUN.levels);
      }
    });
  });
  test('a gun on every isle\'s rim (two on the highest), each a cannon on a short stone tower, under WGUN.levels', () => {
    const w = makeFloatingIsles();
    const guns = cannons(w);
    expect(guns.length).toBe(7);
    onOwnMap(w.across, () => {
      const at = new Map(w.blocks.map(([c, b]) => [c, b.kind]));
      for (const g of guns) {
        expect(at.get(key(g.x, g.y - 1, g.z))).toBe('tower');
        expect(g.y).toBeLessThan(WGUN.levels);
      }
    });
  });
});
