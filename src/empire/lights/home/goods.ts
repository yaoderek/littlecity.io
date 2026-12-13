// What goods are for (Home 03): goods eaten at home, and the wishes of the homes that lack them. Owner: Home. Pure.
//
// A good reaches a home when a seller holding it (a Stall, Shop, Inn or Bakery a load of it reaches) stands
// within EATEN.seller steps of the home's door on foot, or the good's own source (staffed) within EATEN.source.
// A home's happiness is a roof's EATEN.roof, EATEN.perGood for each different good reaching it (at most
// EATEN.goods), and EATEN.green for a green, fountain or plaza within EATEN.greenReach steps. Steps are walked
// on the town's walking graph; without one (between an edit and its dressing), steps along the grid stand in.

import { type CellKey, keyX, keyZ } from '@/core/grid';
import type { Good, ProducerKind, Wish } from '../../lights-api';
import { MADE_FROM, MAKES } from './chains';
import type { Found } from './gold';
import type { Home, Walks } from './staff';
import { EATEN } from './tuning';

/** The sellers. */
export const SELLING = new Set<ProducerKind>(['stall', 'shop', 'inn', 'bakery']);

/** Every good, in the order a home wishes (grain and flour among them, though no home eats them). */
const ALL_GOODS: readonly Good[] = ['apples', 'fish', 'loaves', 'grain', 'flour', 'wool', 'herbs', 'honey'];

/** The building that makes each good. */
export const MAKER: Readonly<Record<Good, ProducerKind>> = {
  apples: 'orchard',
  fish: 'pier',
  loaves: 'bakery',
  grain: 'wheat-field',
  flour: 'windmill',
  wool: 'paddock',
  herbs: 'herb-garden',
  honey: 'hives',
};

/**
 * (Home 06e) The goods that are only ever an ingredient: every building its maker sends it to either sells
 * nothing or makes another good out of it (grain goes to the Windmill, flour to the bakery, which bakes it into
 * loaves). These are grain and flour. A home never eats them, never wishes for them, and they never count among a
 * home's goods (for its happiness, or for the Flag).
 */
export const INGREDIENTS: ReadonlySet<Good> = new Set(
  ALL_GOODS.filter((g) => (MAKES[MAKER[g]]?.to ?? []).every((t) => !SELLING.has(t) || MADE_FROM[MAKES[t]?.good as Good] === g)),
);

/** (Home 06e) The finished goods: those a home eats and may wish for, in the order it wishes. */
export const WISH_GOODS: readonly Good[] = ALL_GOODS.filter((g) => !INGREDIENTS.has(g));

/** The almanac's entry for a maker, where it has one (the windmill is a special piece, the bakery and hives are not entries). */
const ENTRY: Partial<Record<ProducerKind, string>> = { orchard: 'orchard', pier: 'pier', 'wheat-field': 'wheat-field', paddock: 'paddock', 'herb-garden': 'herb-garden' };

/** A home and what reaches it. */
export interface HomeGoods {
  id: number;
  door: CellKey;
  goods: Set<Good>;
  green: boolean;
  happy: number;
}

/** A column's key for the green. */
export const col = (x: number, z: number): string => `${x},${z}`;

export interface EatenIn {
  homes: readonly Home[];
  found: readonly Found[];
  staffed: ReadonlySet<string>;
  /** Seller key → the goods a load of reaches it. */
  stocked: ReadonlyMap<string, ReadonlySet<Good>>;
  walks: Walks;
  /** Columns of trees, fountains, gardens and plazas. */
  green: ReadonlySet<string>;
}

/** A home's happiness from what reaches it. */
export function happyOf(goods: number, green: boolean): number {
  return EATEN.roof + EATEN.perGood * Math.min(EATEN.goods, goods) + (green ? EATEN.green : 0);
}

/** The good a staffed producer makes for a home (ship goods are not eaten). */
function madeBy(p: Found): Good | null {
  const g = MAKES[p.kind]?.good;
  return g && g !== 'ship' ? g : null;
}

let seenAt = new Int32Array(0);
let depth = new Int32Array(0);
let queue = new Int32Array(0);
let stamp = 0;

/** What reaches each home, and its happiness. */
export function eaten(i: EatenIn): HomeGoods[] {
  const nav = i.walks.nav;
  const out: HomeGoods[] = [];
  const reach = Math.max(EATEN.seller, EATEN.source, EATEN.greenReach);
  const take = (h: HomeGoods, p: Found, d: number) => {
    if (SELLING.has(p.kind) && d <= EATEN.seller) for (const g of i.stocked.get(p.key) ?? []) if (!INGREDIENTS.has(g)) h.goods.add(g);
    const g = madeBy(p);
    if (g && !INGREDIENTS.has(g) && d <= EATEN.source && i.staffed.has(p.key)) h.goods.add(g);
  };
  const greenNear = (x: number, z: number) => i.green.has(col(x, z)) || i.green.has(col(x + 1, z)) || i.green.has(col(x - 1, z)) || i.green.has(col(x, z + 1)) || i.green.has(col(x, z - 1));
  for (const home of i.homes) {
    const h: HomeGoods = { id: home.id, door: home.door, goods: new Set(), green: false, happy: 0 };
    const start = i.walks.door.get(home.id);
    if (!nav || start === undefined) {
      // Steps along the grid.
      const x = keyX(home.door), z = keyZ(home.door);
      for (const p of i.found) {
        let d = Infinity;
        for (const c of p.cells.length > 0 ? p.cells : [p.at]) d = Math.min(d, Math.abs(keyX(c) - x) + Math.abs(keyZ(c) - z));
        take(h, p, d);
      }
      for (const c of i.green) {
        const [gx, gz] = c.split(',').map(Number) as [number, number];
        if (Math.abs(gx - x) + Math.abs(gz - z) <= EATEN.greenReach) {
          h.green = true;
          break;
        }
      }
    } else {
      const n = nav.nodes.length;
      if (seenAt.length < n) {
        seenAt = new Int32Array(n);
        depth = new Int32Array(n);
        queue = new Int32Array(n);
        stamp = 0;
      }
      stamp++;
      let head = 0;
      let tail = 0;
      seenAt[start] = stamp;
      depth[start] = 0;
      queue[tail++] = start;
      while (head < tail) {
        const node = queue[head++]!;
        const d = depth[node]!;
        for (const p of i.walks.at.get(node) ?? []) take(h, p, d);
        if (!h.green && d <= EATEN.greenReach) {
          const nd = nav.nodes[node]!;
          if (nd.surface === 'plaza' || nd.surface === 'garden' || greenNear(keyX(nd.cell), keyZ(nd.cell))) h.green = true;
        }
        if (d + 1 > reach) continue;
        for (let k = nav.linkStart[node]!; k < nav.linkStart[node + 1]!; k++) {
          const l = nav.links[nav.linkOf[k]!]!;
          const o = l.a === node ? l.b : l.a;
          if (seenAt[o] === stamp) continue;
          seenAt[o] = stamp;
          depth[o] = d + 1;
          queue[tail++] = o;
        }
      }
    }
    h.happy = happyOf(h.goods.size, h.green);
    out.push(h);
  }
  return out;
}

/**
 * The wishes: at most `n`, worst home first (least happy, then fewest goods), each a home and the one good it
 * lacks. A good made somewhere (its maker stands) but not reaching the home is "far", with the nearest seller
 * that could hold it; otherwise it is "unmade", with the building that makes it, the first the player is
 * offered (any maker, when none is). A home with EATEN.goods goods wishes for nothing.
 */
export function wishesOf(homes: readonly HomeGoods[], found: readonly Found[], offered: (kind: ProducerKind) => boolean, n: number): Wish[] {
  const out: Wish[] = [];
  const worst = homes.filter((h) => h.goods.size < EATEN.goods).sort((a, b) => a.happy - b.happy || a.goods.size - b.goods.size || a.id - b.id);
  for (const h of worst.slice(0, n)) {
    const lacking = WISH_GOODS.filter((g) => !h.goods.has(g));
    const far = lacking.find((g) => found.some((p) => p.kind === MAKER[g]));
    if (far) {
      const takers = MAKES[MAKER[far]]?.to ?? [];
      let seller: Found | null = null;
      let bd = Infinity;
      for (const p of found) {
        if (!SELLING.has(p.kind) || !takers.includes(p.kind)) continue;
        const d = Math.abs(keyX(p.at) - keyX(h.door)) + Math.abs(keyZ(p.at) - keyZ(h.door));
        if (d < bd) {
          bd = d;
          seller = p;
        }
      }
      out.push({ home: h.id, at: h.door, good: far, why: 'far', seller: seller ? { key: seller.key, kind: seller.kind, at: seller.at } : null, build: null, entry: null });
      continue;
    }
    const good = lacking.find((g) => offered(MAKER[g])) ?? lacking[0]!;
    const build = MAKER[good];
    out.push({ home: h.id, at: h.door, good, why: 'unmade', seller: null, build, entry: ENTRY[build] ?? null });
  }
  return out;
}
