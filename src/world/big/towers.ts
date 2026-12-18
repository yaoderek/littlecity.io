// The lookout towers (World 11; Derek, 2026-12-16: "small lookout towers in the mountains that you have to go
// defeat. You should always be on edge, fighting and exploring"). Owner: World. Pure data and the stamp.
//
// A lookout is a small stone watchtower of blocks held by the region's people: the Red Sails in the west and the
// south, the Grey Court in the north and the east. It stands on the seaward shoulder of a named peak or pass
// (./geography/chains.ts PEAKS, PASSES), or on a headland over a sea lane (the open water the lands keep along the
// block lines), so that most ways between the regions pass under one. Each is set by hand in TOWERS below, where
// the ground falls steeply from its foot to open water within her gun's reach: a ball laid on it from the water
// strikes the tower or the rock right under it (./towers.test.ts holds every one to that on the laid world).
//
// Its look is a recipe of the places' kind `lookout` (src/life/lights/places/lookout, handed over as every place
// recipe is: ./places.ts `setPlaceMaker`): a tall round tower with its beacon brazier on top (drawn by the life
// layer at its `light` mark) and one or two gun bastions on its seaward side, each a cannon of blocks that fights as
// a guarded wonder's guns do (src/life/lights/fighting/wonder-guns). `stampTowers` lays each on the ground where it
// stands, after the places: its pad levelled to its foot's height, its pieces lifted to stand on it, numbered on.
//
// A lookout is a place of the chart (kind `lookout`, region LOOKOUT): it is in the plan's places, so a kept
// Empire's outer sea laid anew lays a taken one without its guns, as a taken outpost (./relay.ts), and the places
// rules list it (`towersOn`, without the world). Its fight, its watch and its taking are the life layer's
// (src/life/lights/fighting/towers).

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import { placeOf, turnXZ, type PlaceMark, type WorldPlace } from './places';
import type { StampInput } from './wonders';

/** The kind of place a lookout is, and the region its places are listed under (no region of the chart). */
export const LOOKOUT = 'lookout';

/** Who holds a lookout. */
export type People = 'red-sails' | 'grey-court';
export const PEOPLES: readonly People[] = ['red-sails', 'grey-court'];

export interface TowerSite {
  id: string;
  /** Its tower's column (chart columns): the foot of the tall tower. */
  x: number;
  z: number;
  people: People;
  /** Its gun bastions (1: the near regions', a first fight; 2 beyond). */
  guns: 1 | 2;
  /** Quarter turns: which way its bastions look (0 +z, 1 -x, 2 -z, 3 +x): toward the water. */
  face: 0 | 1 | 2 | 3;
  /** The named peak or pass it watches from (./geography/chains.ts), if any. */
  watch?: string;
}

/**
 * The watch's numbers: how far a lookout sees (columns, its tower to her middle: its brazier flares, its guns turn
 * to her and it calls), and its guns' hull as a foe (columns: a ball that comes down on the tower or the rock right
 * under it strikes the gun there).
 */
export const TOWER_WATCH = { sight: 36, gunR: 1.4 } as const;

/** The recipe's variant for a site: the people's, then one gun or two. */
export const variantOf = (t: Pick<TowerSite, 'people' | 'guns'>): number => PEOPLES.indexOf(t.people) * 2 + (t.guns - 1);
/** A variant's people and guns. */
export const ofVariant = (v: number): { people: People; guns: 1 | 2 } => ({ people: PEOPLES[Math.floor(v / 2) % PEOPLES.length]!, guns: v % 2 === 0 ? 1 : 2 });

const R = 'red-sails' as const, G = 'grey-court' as const;

/** Every lookout, set by hand (see the header). */
export const TOWERS: readonly TowerSite[] = [
  // The Grey Court's watch over the Northern Highlands (2,0) and (3,0).
  { id: 'greycrown', x: 631, z: 93, people: G, guns: 2, face: 0, watch: 'greycrown' },
  { id: 'hangman', x: 743, z: 69, people: G, guns: 2, face: 3, watch: 'hangman' },
  { id: 'gulf-head', x: 745, z: 128, people: G, guns: 2, face: 3 },
  { id: 'babel-west', x: 789, z: 71, people: G, guns: 2, face: 1 },
  { id: 'babel-horn', x: 877, z: 75, people: G, guns: 2, face: 0, watch: 'babel-horn' },
  { id: 'the-thorn', x: 947, z: 68, people: G, guns: 2, face: 0, watch: 'the-thorn' },
  // The Iron Anchorage (3,1) and the Strait (2,1).
  { id: 'anchorage-north', x: 857, z: 279, people: G, guns: 2, face: 2 },
  { id: 'iron-head', x: 901, z: 344, people: G, guns: 2, face: 3, watch: 'iron-head' },
  { id: 'strait-west', x: 529, z: 304, people: G, guns: 2, face: 1 },
  { id: 'strand-pass', x: 652, z: 338, people: G, guns: 2, face: 0, watch: 'strand-pass' },
  { id: 'strand-fell', x: 694, z: 309, people: G, guns: 2, face: 1, watch: 'strand-fell' },
  { id: 'strait-east', x: 747, z: 293, people: G, guns: 2, face: 3 },
  // The Grey Court (3,2) and the Great's Waters (3,3).
  { id: 'wing-peak', x: 950, z: 589, people: G, guns: 2, face: 2, watch: 'wing-peak' },
  { id: 'court-tower', x: 917, z: 637, people: G, guns: 2, face: 0, watch: 'court-tower' },
  { id: 'court-south', x: 814, z: 744, people: G, guns: 2, face: 0 },
  { id: 'court-tail', x: 996, z: 782, people: G, guns: 2, face: 2 },
  { id: 'skerry-watch', x: 747, z: 919, people: G, guns: 2, face: 3 },
  // The Red Sails' watch: the Greenwood (1,0), the Drowned Reach (0,0), the West Shallows (0,1), (0,2): one gun.
  // (World 15: the Drowned Reach's four moved with their block from (1,1) to the corner, 256 west and 256 north.)
  { id: 'oakcrown', x: 493, z: 83, people: R, guns: 1, face: 3, watch: 'oakcrown' },
  { id: 'drowned-north', x: 211, z: 20, people: R, guns: 1, face: 2 },
  { id: 'drowned-west', x: 36, z: 70, people: R, guns: 1, face: 3 },
  { id: 'drowned-east', x: 236, z: 212, people: R, guns: 1, face: 3 },
  { id: 'drowned-south', x: 130, z: 239, people: R, guns: 1, face: 0 },
  { id: 'stilt-south', x: 87, z: 492, people: R, guns: 1, face: 0 },
  { id: 'banks-head', x: 47, z: 590, people: R, guns: 1, face: 1 },
  // Their own waters (1,2), the Old Country (0,3), (1,3), the Middle (2,2) and the Stacks (2,3): two guns.
  { id: 'cinder-head', x: 276, z: 639, people: R, guns: 2, face: 1 },
  { id: 'wreckwatch', x: 71, z: 903, people: R, guns: 2, face: 0, watch: 'wreckwatch' },
  { id: 'wreck-neck', x: 155, z: 950, people: R, guns: 2, face: 0, watch: 'wreck-neck' },
  { id: 'harbour-west', x: 280, z: 951, people: R, guns: 2, face: 1 },
  { id: 'harbour-east', x: 489, z: 952, people: R, guns: 2, face: 3 },
  { id: 'middle-west', x: 552, z: 692, people: R, guns: 2, face: 2 },
  { id: 'middle-east', x: 719, z: 685, people: R, guns: 2, face: 2 },
  { id: 'the-needle', x: 649, z: 812, people: R, guns: 2, face: 1, watch: 'the-needle' },
  { id: 'stacks-north', x: 701, z: 803, people: R, guns: 2, face: 0 },
  { id: 'stacks-east', x: 739, z: 871, people: R, guns: 2, face: 3 },
];

/** A lookout's site by its id. */
export const towerSite = (id: string): TowerSite | undefined => TOWERS.find((t) => t.id === id);

/** The recipe's ground level: its pieces stand on its own map's land of this height. */
export const RECIPE_GROUND = 1;

/** How a lookout's recipe lies on the chart: its box, and each of its own map's columns there. */
function layOf(t: TowerSite, across: number): { box: [number, number, number, number]; at(x: number, z: number): [number, number] } {
  const c = Math.floor(across / 2);
  const x0 = t.x - c, z0 = t.z - c;
  return {
    box: [x0, z0, x0 + across, z0 + across],
    at(x, z) {
      const [a, b] = turnXZ(x, z, across, t.face, false);
      return [a + x0, b + z0];
    },
  };
}

/** A lookout as a place of the chart (no cells): for the rules, which have no world. Null: no recipe handed in. */
function placeOfTower(t: TowerSite, ground: number): WorldPlace | null {
  const p = placeOf(LOOKOUT, variantOf(t));
  if (!p) return null;
  const { box, at } = layOf(t, p.across);
  const dy = ground - RECIPE_GROUND;
  const marks: PlaceMark[] = p.marks.map((m) => {
    const [x, z] = at(m.x, m.z);
    return { kind: m.kind, x, y: m.y + dy, z };
  });
  return { id: t.id, kind: LOOKOUT, variant: variantOf(t), region: LOOKOUT, x: t.x, z: t.z, box, marks, cells: [], chest: false, signature: false };
}

/**
 * Every lookout as `stampTowers` lays it, without laying it: for the rules and the map, which have the seed but not
 * the world. Their marks' heights are the recipe's own (no ground known): read the world for where they stand.
 */
export function towersOn(): WorldPlace[] {
  return TOWERS.map((t) => placeOfTower(t, RECIPE_GROUND)).filter((p): p is WorldPlace => !!p);
}

/** Every lookout onto the map (see the header), after the places: each on the ground at its column. */
export function stampTowers(o: StampInput, seed: number): { places: WorldPlace[]; nextSeq: number } {
  let seq = o.nextSeq;
  const out: WorldPlace[] = [];
  for (const t of TOWERS) {
    const p = placeOf(LOOKOUT, variantOf(t));
    const ground = o.height[t.x + t.z * o.size] ?? 0;
    if (!p || ground <= 0) continue;
    const { at } = layOf(t, p.across);
    const A = p.across;
    // Its pad levelled to its foot (a column of the recipe's land: the tower and its bastions stand on it).
    for (let z = 0; z < A; z++) {
      for (let x = 0; x < A; x++) {
        if (!p.height[x + z * A]) continue;
        const [cx, cz] = at(x, z);
        const i = cx + cz * o.size;
        o.height[i] = ground;
        o.material[i] = p.material[x + z * A]!;
      }
    }
    const dy = ground - RECIPE_GROUND;
    const cells: CellKey[] = [];
    // Its stones' shade, a little different tower to tower (seeded by its id), within the people's.
    const shade = (hash(seed, 'lookout-stone', t.id) >>> 0) % 2;
    for (const [c, b] of p.blocks) {
      const [cx, cz] = at(keyX(c), keyZ(c));
      const to = key(cx, keyY(c) + dy, cz);
      o.blocks.set(to, { ...b, color: b.kind === 'tower' ? b.color + shade : b.color, seq: seq++ });
      cells.push(to);
    }
    for (const [c, f] of p.floors) {
      const [cx, cz] = at(keyX(c), keyZ(c));
      o.floors.set(key(cx, keyY(c) + dy, cz), f);
    }
    const place = placeOfTower(t, ground)!;
    out.push({ ...place, cells });
  }
  return { places: out, nextSeq: seq };
}

/** The lookouts' design as one table (what ./relay.ts folds into the outer sea's hash). */
export const TOWERS_DESIGN = { towers: TOWERS, watch: TOWER_WATCH } as const;
