// The land of the sea beyond the near sea, set by hand as a geographer would (World 10: "a real world"; ./geography.ts
// makes the ground of it). Owner: World. Pure data.
//
// World 09 strung islands along lines; from above they read as dots. Here the land is made the way land is: each
// landmass has a SPINE, a mountain range (a line of points, each with its crest's height in levels and how far its
// ground runs out to the sea either side), and the ground falls from the crest through hills to a coastal plain and
// on under the water to a shelf and the deep. ./geography.ts wanders the lines, breaks the coasts at every scale,
// cuts river valleys that drown into inlets and fjords where they reach the sea, and lets the low ends of a range
// break up into its archipelago. A range whose crest lies under the water is a bank: shoals, cays and lagoons.
//
// (World 15) Everything here is written on the chart as DESIGNED, the near sea in its north-west corner; the chart as
// it lies has its blocks rearranged (../chart.ts ARRANGE: the near sea in block (1,1), the Drowned Reach in the corner),
// and ./geography.ts moves each block's land whole to where it lies. The block numbers below are the design's.
//
// The chart, as a geographer would describe it (north is up, home is the near sea in the north-west corner):
//   the Northern Highlands   one great mountain land across the north, cold dark water: the Hanging Crags (2,0) a
//                            horseshoe round the Upside-Down City's gulf, Babel's Reach (3,0) round the Spire's
//                            sound, and down the east as the Iron Anchorage (3,1), a hooked island, the Iron City's
//                            walled harbour (World 13) off its south end;
//   the Greenwood (1,0)      a wooded isle in a horseshoe round Haven Bay, the Tree's hills, a sound of reefs;
//   the Drowned Reach (1,1)  a ria coast: hill country whose valleys the sea has drowned, round the Cathedral;
//   the Strait (2,1)         two long mountain islands, the Sea Wall across the narrows between;
//   the Grey Court (3,2)     a high mountain island cut by fjords, a tail of isles to the south-east;
//   the West Shallows        warm turquoise water: barrier islands and a great shoal (the Stilt Shallows, 0,1), the
//                            Banks (0,2), pale sand banks with cays off a low green coast;
//   the Old Country          the south-west's mountains: the Wreck Coast (0,3), and east over a strait the Colossus
//                            Harbour (1,3), two islands with the Colossus over the strait between;
//   the Red Sails' Waters    a drowned caldera (1,2): a broken ring of red rock round the Star Fortress, like Santorini;
//   the Middle (2,2)         warm water: atolls round lagoons, one high island, the Floating Isles in the open;
//   the Stacks (2,3)         tall karst towers by the hundred, as in Ha Long Bay;
//   the Great's Waters (3,3) a skerry coast of low bare rocks leading in to the Great Lighthouse.
//
// PEAKS and PASSES are named, for lookouts and their roads later. ANCHORS are the regions' places (../regions): a
// place with a pier is on a coast, its land behind it low and its front open water; an `afloat` one in shallows.
// ./geography.test.ts checks each anchor against its region's table.
//
// (World 17) Never change anything here: every kept Empire's land comes from it (./geography.ts `Land`), and one whose
// land moved would have her town on other ground. A new land is a new `Land` and a new landing beside these.

export type Ground = 'green' | 'sand' | 'rock' | 'red' | 'crag' | 'meadow';

/** A point of a spine: [x, z, crest height (levels; under 0 a bank), half-width to the sea (columns)]. */
export type SpinePoint = readonly [number, number, number, number];

export interface Range {
  /** The range's or isle's name (English; for the director's reading, not shown). */
  name: string;
  pts: readonly SpinePoint[];
  ground: Ground;
  /** How much its valleys are cut (1): 2 a ria or fjord coast, 0 none. */
  valleys?: number;
  /** How wide its shelf of shallow water is, in its own half-widths (0.45). */
  shelf?: number;
  /** Trees a column of grass, at most (its ground's own). */
  trees?: number;
  /** Closed: its last point joins its first (an atoll's rim). */
  ring?: boolean;
  /** How much the coast-breaking noise moves it (its size's own: small things are moved less, so they keep their shape). */
  calm?: number;
}

/** A named summit (a later order's lookout) or pass (the way over a range). */
export interface Named {
  id: string;
  name: string;
  x: number;
  z: number;
  /** A karst tower's top (KARST): its height is its tower's, never raised as a range's peak is. */
  karst?: boolean;
}

/** A place's coast: its middle, its half-width, and which way its pier faces (or `afloat`: it stands in shallows). */
export interface Anchor {
  id: string;
  x: number;
  z: number;
  r: number;
  face: 'N' | 'S' | 'E' | 'W' | 'afloat';
}

function h(a: number, b: number): number {
  let v = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

/**
 * A field of `n` small isles within the box (x0, z0)–(x1, z1), gathered round `groups` centres (isles come in
 * clusters, with clear water between), each at least `apart` from the others: a short spine of its own, `top` levels
 * high and `w` columns to its sea, a few big and many small. Skerries, cays, lone isles.
 */
function scatter(
  name: string,
  box: readonly [number, number, number, number],
  n: number,
  seed: number,
  o: {
    top: [number, number];
    w: [number, number];
    ground: Ground;
    apart: number;
    groups?: number;
    len?: number;
    shelf?: number;
    trees?: number;
  },
): Range[] {
  const out: Range[] = [],
    at: [number, number][] = [];
  const [x0, z0, x1, z1] = box;
  const groups = Array.from(
    { length: o.groups ?? 5 },
    (_, g) => [x0 + (0.12 + 0.76 * h(seed + 7, g)) * (x1 - x0), z0 + (0.12 + 0.76 * h(seed + 8, g)) * (z1 - z0), 0.12 + 0.2 * h(seed + 9, g)] as const,
  );
  for (let i = 0; out.length < n && i < n * 60; i++) {
    const [gx, gz, spread] = groups[Math.floor(h(seed, i * 7) * groups.length)]!;
    // A bell round the group's centre (the sum of three draws).
    const bell = (s: number): number => (h(seed, i * 7 + s) + h(seed, i * 7 + s + 1) + h(seed, i * 7 + s + 2)) / 1.5 - 1;
    const cx = gx + bell(1) * spread * (x1 - x0),
      cz = gz + bell(4) * spread * (z1 - z0);
    if (cx < x0 || cz < z0 || cx > x1 || cz > z1 || at.some(([ax, az]) => Math.hypot(ax - cx, az - cz) < o.apart)) continue;
    at.push([cx, cz]);
    const turn = h(seed + 3, i) * Math.PI,
      len = (o.len ?? 4) * h(seed + 4, i);
    const big = h(seed + 5, i) ** 2.5;
    const top = o.top[0] + (o.top[1] - o.top[0]) * (0.4 * h(seed + 1, i) + 0.6 * big),
      w = o.w[0] + (o.w[1] - o.w[0]) * big;
    const dx = Math.cos(turn) * len,
      dz = Math.sin(turn) * len;
    out.push({
      name: `${name} ${out.length + 1}`,
      ground: o.ground,
      shelf: o.shelf ?? 0.8,
      trees: o.trees,
      valleys: 0,
      calm: 0.3,
      pts: [
        [cx - dx, cz - dz, top, w],
        [cx + dx, cz + dz, top * 0.85, w * 0.9],
      ],
    });
  }
  return out;
}

/** An atoll: a ring of low reef isles round a lagoon (the lagoon is a bank inside it). */
function atoll(name: string, x: number, z: number, rx: number, rz: number, turn: number): Range[] {
  const n = 10;
  const pts = Array.from({ length: n }, (_, i): SpinePoint => {
    const a = turn + (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * rx, z + Math.sin(a) * rz, 0.9 + 0.5 * h(Math.round(x), i), 5];
  });
  return [
    {
      name,
      ground: 'sand',
      ring: true,
      shelf: 1.6,
      trees: 0.12,
      valleys: 0,
      calm: 0.25,
      pts,
    },
    {
      name: `${name} lagoon`,
      ground: 'sand',
      valleys: 0,
      calm: 0.25,
      pts: [
        [x - rx * 0.3, z, -0.5, Math.min(rx, rz) * 0.95],
        [x + rx * 0.3, z, -0.5, Math.min(rx, rz) * 0.95],
      ],
    },
  ];
}

export const RANGES: readonly Range[] = [
  // === The Greenwood (1,0): temperate, wooded. ==========================================================================
  // Greenhaven Isle: wooded hills in a horseshoe round Haven Bay, open to the south; Greenhaven at the bay's head. Over
  // a strait to the south it runs on as the Drowned Reach's hills (one long island arc down the inner sea's west).
  { name: 'the Westwold', ground: 'green', pts: [[298, 262, 3, 14], [300, 236, 4, 16], [296, 200, 6, 22], [292, 158, 8, 24], [290, 112, 9, 24], [292, 70, 8, 22], [302, 40, 6, 18], [330, 32, 6, 16], [352, 50, 8, 20], [352, 82, 6, 16], [338, 102, 2, 10]] },
  // The north shore east of it: the fallen watch looks north off it.
  { name: 'the Watch Downs', ground: 'green', pts: [[396, 34, 3, 10], [430, 36, 5, 13], [458, 42, 3, 9]] },
  // The Tree's hills: a crescent east of the World Tree's water, Alder Head at its south end.
  { name: 'the Tree Hills', ground: 'green', pts: [[474, 62, 4, 14], [492, 100, 9, 20], [490, 142, 9, 20], [474, 172, 6, 16], [446, 184, 3, 11]] },
  { name: 'Alder Head', ground: 'green', pts: [[494, 176, 5, 12], [496, 212, 6, 13], [488, 240, 2, 8]] },
  // The sawmill's island.
  { name: 'Mill Holm', ground: 'green', pts: [[322, 204, 3, 10], [344, 207, 5, 12], [368, 212, 3, 9]] },
  // The sound's shoals: the reef, the barge and Mossback lie on them.
  { name: 'the Reef Sound', ground: 'sand', valleys: 0, pts: [[332, 168, -0.9, 22], [380, 190, -0.7, 22], [430, 200, -1.1, 16]] },
  { name: 'the Mossback Bank', ground: 'sand', valleys: 0, pts: [[372, 236, -0.8, 14], [404, 230, -1, 12]] },

  // === The Northern Highlands: one high land across the north and down the east. ========================================
  // The Hanging Crags (2,0): the massif along the north, its two arms round the Upside-Down City's gulf (open to the
  // south-west), islets trailing off both arms.
  { name: 'the Crags', ground: 'crag', valleys: 1.6, pts: [[500, 100, 3, 14], [534, 96, 6, 22], [566, 78, 12, 32], [606, 64, 16, 34], [652, 80, 14, 32], [700, 62, 16, 34], [742, 78, 10, 28], [786, 84, 3, 18]] },
  { name: 'the West Spur', ground: 'crag', valleys: 1.4, pts: [[562, 100, 11, 24], [566, 150, 9, 20], [578, 190, 5, 15], [590, 222, 1.2, 11], [604, 240, 0.6, 8]] },
  { name: 'the East Spur', ground: 'crag', valleys: 1.4, pts: [[726, 92, 12, 24], [714, 140, 10, 20], [698, 190, 7, 16], [664, 222, 2.5, 12], [628, 236, 0.8, 9]] },
  // Babel's Reach (3,0): over the Crag Sound the range runs on east; the Babel Arm bends south round the Spire's sound
  // (open to the south-east, to the ocean) and over a strait becomes the Iron Hills.
  { name: 'the Reach', ground: 'rock', valleys: 1.8, pts: [[752, 82, 3, 16], [790, 78, 8, 24], [824, 62, 12, 30], [880, 58, 15, 30], [936, 66, 13, 28], [980, 84, 5, 18], [996, 112, 1, 10]] },
  { name: 'the Babel Arm', ground: 'rock', valleys: 1.6, pts: [[812, 86, 9, 24], [826, 140, 9, 20], [840, 196, 7, 18], [852, 240, 4, 14], [856, 280, 4, 14]] },
  // The Iron Anchorage (3,1): a great island lying north-west to south-east, its harbour between it and the Anchor Arm.
  { name: 'the Iron Hills', ground: 'rock', valleys: 1.6, pts: [[852, 240, 3, 14], [856, 280, 5, 16], [880, 320, 10, 30], [928, 372, 12, 32], [954, 432, 9, 26], [944, 482, 5, 16], [934, 530, 3, 12]] },
  { name: 'the Anchor Arm', ground: 'rock', valleys: 1.2, pts: [[880, 330, 8, 20], [846, 380, 7, 18], [812, 420, 3, 12], [790, 452, 0.8, 9]] },
  { name: 'the Harbour Bank', ground: 'sand', valleys: 0, pts: [[870, 440, -1.2, 26], [910, 420, -1, 20]] },

  // === The Drowned Reach (1,1): a ria coast, hill country whose valleys the sea has drowned. ============================
  { name: 'the Drowned Hills', ground: 'green', valleys: 2.6, pts: [[298, 248, 3, 14], [292, 280, 5, 18], [300, 330, 8, 26], [304, 392, 8, 26], [318, 446, 7, 24], [366, 474, 7, 22], [424, 482, 6, 18], [476, 476, 3, 11], [520, 470, 1, 8]] },
  { name: 'the Drowned Neck', ground: 'green', valleys: 1.6, pts: [[304, 430, 5, 16], [292, 474, 4, 14], [288, 506, 3, 12], [286, 530, 3, 10]] },
  { name: 'the Bell Isles', ground: 'green', valleys: 1.4, pts: [[470, 290, 1.5, 10], [484, 334, 5, 13], [484, 382, 3, 10], [474, 420, 0.8, 8]] },
  { name: 'the Cathedral Bank', ground: 'sand', valleys: 0, pts: [[350, 330, -1.4, 34], [420, 420, -1.2, 34]] },

  // === The Strait (2,1): two long mountain islands, the Sea Wall across the narrows between. ============================
  { name: 'Northstrand', ground: 'green', valleys: 1.4, pts: [[488, 318, 2, 10], [530, 304, 4, 16], [576, 316, 9, 28], [632, 338, 11, 28], [694, 326, 10, 28], [742, 292, 6, 20], [760, 282, 1.5, 10]] },
  { name: 'the Strand Spur', ground: 'green', valleys: 1.2, pts: [[574, 320, 7, 18], [554, 360, 4, 14], [546, 392, 0.8, 9]] },
  { name: 'Southstrand', ground: 'green', valleys: 1.2, pts: [[526, 486, 1.5, 10], [572, 472, 7, 18], [626, 482, 8, 17], [676, 474, 8, 18], [724, 486, 5, 15], [752, 494, 1, 8]] },

  // === The Grey Court (3,2): a high island cut by fjords, its tail of isles south-east. ==================================
  { name: 'the Grey Court', ground: 'crag', valleys: 2.2, pts: [[940, 494, 3, 12], [930, 540, 5, 16], [900, 580, 9, 24], [878, 620, 16, 36], [910, 672, 14, 32], [948, 716, 8, 22], [982, 750, 3, 12], [992, 790, 1, 8]] },
  { name: 'the Court Wings', ground: 'crag', valleys: 1.8, pts: [[990, 578, 1, 9], [944, 598, 8, 18], [886, 626, 12, 24], [858, 704, 7, 16], [828, 736, 2, 11], [804, 750, 0.6, 8]] },

  // === The West Shallows: warm turquoise water. =========================================================================
  // The Stilt Shallows (0,1): barrier islands curving down the west, a great shoal round the Sky Village, keys east.
  { name: 'the Long Bars', ground: 'sand', valleys: 0, shelf: 2.4, calm: 0.45, pts: [[34, 284, 1.3, 6], [26, 340, 1.6, 6], [32, 410, 1.5, 6], [52, 462, 1.5, 6], [98, 488, 1.3, 5], [150, 494, 0.9, 4]] },
  { name: 'the Stilt Shoal', ground: 'sand', valleys: 0, pts: [[80, 380, -0.6, 70], [130, 420, -0.6, 70]] },
  { name: 'the Stilt Keys', ground: 'sand', valleys: 0.6, shelf: 1.6, pts: [[186, 284, 1.5, 14], [212, 320, 3.5, 20], [222, 370, 2.5, 16], [210, 410, 1, 10]] },
  { name: 'the South Keys', ground: 'sand', valleys: 0, shelf: 1.6, pts: [[196, 440, 1.5, 9], [218, 474, 1.8, 9], [214, 510, 1.2, 8], [206, 548, 1.2, 8]] },
  // The Banks (0,2): a low green coast in the west, pale banks with cays east of it, one green isle.
  { name: 'the Low Country', ground: 'meadow', valleys: 1, shelf: 1.2, pts: [[40, 540, 1, 12], [54, 590, 5, 26], [72, 650, 6, 30], [58, 712, 4, 24], [48, 760, 2, 14], [40, 800, 2, 14]] },
  { name: 'the Great Bank', ground: 'sand', valleys: 0, pts: [[150, 560, -0.5, 34], [176, 640, -0.4, 40], [150, 720, -0.6, 32]] },
  { name: 'the Cays', ground: 'sand', valleys: 0, shelf: 2, calm: 0.6, pts: [[146, 572, 0.6, 13], [172, 640, 0.9, 14], [156, 712, 0.5, 12]] },
  { name: 'Green Isle', ground: 'meadow', valleys: 0.8, pts: [[194, 580, 2, 12], [208, 612, 4, 14], [222, 642, 2, 10], [236, 668, 0.6, 7]] },

  // === The Old Country: the south-west's mountains. =====================================================================
  // The Wreck Coast (0,3): black rock, reefs off it; over a strait at its east end the Colossus Harbour.
  { name: 'the Wreck Mountains', ground: 'rock', valleys: 1.8, pts: [[42, 776, 2, 14], [36, 810, 3, 18], [70, 856, 10, 32], [118, 916, 12, 34], [176, 944, 10, 28], [226, 956, 5, 20], [262, 966, 2, 12]] },
  { name: 'the Wreck Reefs', ground: 'rock', valleys: 0, shelf: 1.4, calm: 0.6, pts: [[112, 810, 0.7, 10], [166, 838, 0.9, 11], [212, 874, 0.6, 9], [236, 900, 0.3, 7]] },
  // The Colossus Harbour (1,3): two islands, the strait between them; a shoal off the south; the meadow isles north.
  { name: 'Westharbour', ground: 'meadow', valleys: 1.2, pts: [[244, 962, 2, 12], [270, 966, 3, 16], [300, 934, 7, 22], [328, 902, 4, 14], [334, 880, 1, 8]] },
  { name: 'Eastharbour', ground: 'meadow', valleys: 1.2, pts: [[444, 878, 1.5, 10], [450, 898, 4, 14], [470, 926, 7, 20], [490, 962, 5, 18], [520, 980, 2, 10], [548, 970, 1, 8]] },
  { name: 'the Harbour Shoal', ground: 'sand', valleys: 0, pts: [[340, 990, -0.7, 22], [440, 990, -0.7, 22]] },
  { name: 'the Meadow Isles', ground: 'meadow', valleys: 0.8, pts: [[290, 790, 1, 9], [304, 806, 3, 12], [328, 832, 4, 12], [340, 858, 1.5, 9]] },

  // === The Red Sails' Waters (1,2): a drowned caldera, a broken ring of red rock round the Star Fortress. ===============
  { name: 'the North Rim', ground: 'red', valleys: 0.8, pts: [[316, 536, 3, 9], [360, 532, 4, 10], [404, 540, 4, 10], [452, 534, 5, 12], [494, 546, 3, 8]] },
  { name: 'Ember Point', ground: 'red', valleys: 0, pts: [[400, 548, 3, 7], [402, 570, 2, 5]] },
  { name: 'the West Rim', ground: 'red', valleys: 0.8, pts: [[288, 500, 2, 10], [284, 552, 5, 13], [276, 600, 6, 13], [278, 650, 6, 13], [286, 698, 4, 11]] },
  { name: 'the South Rim', ground: 'red', valleys: 0.6, pts: [[302, 720, 4, 10], [340, 724, 4, 10], [380, 720, 3, 8]] },
  { name: 'Tallow', ground: 'red', valleys: 0, pts: [[428, 668, 4, 10], [456, 664, 3, 8]] },
  { name: 'the East Rim', ground: 'red', valleys: 0.6, pts: [[490, 600, 4, 9], [492, 648, 4, 9], [486, 688, 3, 7]] },

  // === The Middle (2,2): warm water, atolls, one high island with its reef. =============================================
  ...atoll('the Ring', 574, 566, 26, 21, 0.4),
  ...atoll('the Horseshoe', 714, 712, 22, 19, 1.3),
  ...atoll('Little Ring', 556, 706, 15, 13, 2.2),
  ...atoll('the Pearl', 730, 556, 13, 12, 0.7),
  { name: 'the High Isle', ground: 'green', valleys: 1.6, shelf: 0.9, calm: 0.6, pts: [[612, 718, 7, 12], [636, 726, 9, 13]] },

  // === The Stacks (2,3): karst towers by the hundred. ===================================================================
  // (World 10b) The towers themselves are KARST below, each drawn column by column (sheer, not a hill's slope); the
  // water they stand in is this shoal: a drowned limestone plain, shallow and green.
  { name: 'the Karst Shoal', ground: 'sand', valleys: 0, calm: 0.3, pts: [[570, 826, -1.3, 46], [586, 920, -1.5, 54], [610, 970, -1.5, 44], [690, 960, -1.5, 50], [716, 900, -1.4, 50], [720, 830, -1.3, 44]] },

  // === The Great's Waters (3,3): a skerry coast of low bare rock. =======================================================
  ...scatter('the Skerries', [786, 786, 1006, 1006], 150, 131, { top: [1.4, 4], w: [3, 9], ground: 'crag', apart: 7, groups: 7, len: 7, shelf: 1.4, trees: 0 }),
  { name: 'the Outer Teeth', ground: 'crag', valleys: 0.6, pts: [[792, 800, 3, 9], [830, 790, 4, 10], [870, 798, 3, 8]] },

  // === Lone isles in the open sea between the lands. ====================================================================
  ...scatter('the Lone Isles', [530, 530, 760, 760], 6, 141, { top: [2, 5], w: [5, 8], ground: 'meadow', apart: 50, len: 6, shelf: 1.2, trees: 0.3 }),
];

/**
 * (World 10b) A karst tower of the Stacks: limestone standing sheer out of a drowned plain, as in Ha Long Bay or on
 * the Li River. Not a hill: ./geography.ts draws it column by column, its outline rounded and lobed (no two alike),
 * its sides sheer from the water to a rounded green top, a scree of fallen rock at the foot on some sides. A big one
 * (r 5 or more) is a massif of two or three such towers grown together, each lobe its own summit.
 */
export interface Karst {
  x: number;
  z: number;
  /** Its half-width at the water (columns), before its outline's lobes. */
  r: number;
  /** Its top (levels). */
  h: number;
}

/** The Stacks' block, kept clear of the lanes and the chart's edge (its towers' outlines and screes inside it). */
const STACKS: readonly [number, number, number, number] = [528, 784, 754, 1004];

/**
 * The Stacks' towers: a few set by hand (the Needle, and one under each of the region's lookouts,
 * ../towers.ts), then hundreds scattered in clusters round drowned valleys, every size from a stump to a massif,
 * tall ones narrow, with channels at least four columns wide between them (she sails among them).
 */
function karstField(seed: number, n: number): Karst[] {
  const [x0, z0, x1, z1] = STACKS;
  const out: Karst[] = [
    // The Needle: the tallest, a slim tower (../towers.ts the-needle stands on its western shoulder).
    { x: 672, z: 802, r: 4.2, h: 16 },
    // Under the lookouts (../towers.ts): each a little inland of its lookout's foot, so the foot is on its seaward side.
    { x: 652, z: 812, r: 4.6, h: 12 },
    { x: 701, z: 801, r: 4.6, h: 11 },
    { x: 737, z: 871, r: 4.8, h: 12 },
    { x: 745, z: 919, r: 4.2, h: 10 },
  ];
  for (let i = 0; out.length < n && i < n * 60; i++) {
    const cx = x0 + h(seed, i * 7 + 1) * (x1 - x0),
      cz = z0 + h(seed, i * 7 + 2) * (z1 - z0);
    // Its kind: a worn stump, a pinnacle, a tower, or a massif (few); tall ones are narrow. (The big are placed
    // first, the small then fill between them.)
    const u = i < n * 12 ? 0.48 + 0.52 * h(seed + 5, i) : h(seed + 5, i),
      v = h(seed + 6, i);
    const [r, top] =
      u < 0.16 ? [1.8 + 1.4 * v, 2 + 2.5 * h(seed + 10, i)]
      : u < 0.48 ? [1.7 + 1.1 * v, 7 + 6 * h(seed + 10, i)]
      : u < 0.9 ? [2.8 + 2.2 * v, 8 + 6 * h(seed + 10, i)]
      : [5 + 3.5 * v, 11 + 4.5 * h(seed + 10, i)];
    const m = r * 1.3 + 3;
    if (cx - m < x0 || cz - m < z0 || cx + m > x1 || cz + m > z1) continue;
    // Thick in some stretches, open water in others (a slow wave over the field): close-packed where thick, never
    // closer than a channel she can sail (lobes facing each other included).
    // The field thins out toward its edges unevenly (no box shows), and open channels wind through it.
    const ex = Math.min(cx - x0, x1 - cx, cz - z0, z1 - cz) / (28 + 22 * (0.5 + 0.5 * Math.sin(cx / 19 + cz / 41) * Math.cos(cz / 23 - cx / 53)));
    const wave = 0.5 + 0.5 * Math.sin(cx / 23 + Math.sin(cz / 31) * 2.1) * Math.sin(cz / 27 + Math.sin(cx / 37) * 1.7);
    const thick = Math.min(1, ex) * Math.min(1, Math.max(0, (wave - 0.15) / 0.6));
    if (thick < 0.04) continue;
    const gap = 3 + 1.5 * h(seed + 11, i) + 24 * (1 - thick) * (1 - thick);
    if (out.some((t) => Math.hypot(t.x - cx, t.z - cz) < (t.r + r) * 1.25 + gap)) continue;
    out.push({ x: Math.round(cx * 10) / 10, z: Math.round(cz * 10) / 10, r: Math.round(r * 10) / 10, h: Math.round(top * 10) / 10 });
  }
  return out;
}

export const KARST: readonly Karst[] = karstField(101, 320);

export const PEAKS: readonly Named[] = [
  // The Hanging Crags (2,0).
  { id: 'greycrown', name: 'Greycrown', x: 610, z: 72 },
  { id: 'hangman', name: 'the Hangman', x: 716, z: 58 },
  // Babel's Reach (3,0).
  { id: 'babel-horn', name: 'Babel Horn', x: 858, z: 51 },
  { id: 'the-thorn', name: 'the Thorn', x: 948, z: 62 },
  // The Iron Anchorage (3,1).
  { id: 'iron-head', name: 'Iron Head', x: 893, z: 334 },
  // The Strait (2,1).
  { id: 'strand-fell', name: 'Strand Fell', x: 696, z: 321 },
  // The Grey Court (3,2).
  { id: 'court-tower', name: 'the Court Tower', x: 884, z: 626 },
  { id: 'wing-peak', name: 'Wing Peak', x: 942, z: 602 },
  // The Wreck Coast (0,3).
  { id: 'wreckwatch', name: 'Wreckwatch', x: 98, z: 890 },
  // The Greenwood (1,0).
  { id: 'oakcrown', name: 'Oakcrown', x: 490, z: 94 },
  // The Stacks (2,3): the tallest tower (KARST's first; not raised as a mountain's peak is).
  { id: 'the-needle', name: 'the Needle', x: 672, z: 802, karst: true },
];

export const PASSES: readonly Named[] = [
  { id: 'crag-gap', name: 'the Crag Gap', x: 664, z: 66 },
  { id: 'reach-saddle', name: 'the Reach Saddle', x: 904, z: 56 },
  { id: 'iron-gate', name: 'the Iron Gate', x: 866, z: 298 },
  { id: 'strand-pass', name: 'the Strand Pass', x: 660, z: 332 },
  { id: 'court-pass', name: 'the Court Pass', x: 914, z: 612 },
  { id: 'wreck-neck', name: 'Wreck Neck', x: 150, z: 935 },
];

/** The regions' places (../regions), where their coasts must be: checked against the tables by ./geography.test.ts. */
export const ANCHORS: readonly Anchor[] = [
  { id: 'greenhaven', x: 304, z: 48, r: 20, face: 'S' },
  { id: 'alder-cove', x: 468, z: 214, r: 12, face: 'W' },
  { id: 'mill-landing', x: 296, z: 190, r: 11, face: 'E' },
  { id: 'charcoal', x: 288, z: 236, r: 5, face: 'S' },
  { id: 'timber-barge', x: 424, z: 200, r: 6, face: 'afloat' },
  { id: 'fern-isle', x: 488, z: 34, r: 11, face: 'afloat' },
  { id: 'mossback', x: 386, z: 232, r: 12, face: 'afloat' },
  { id: 'old-sawmill', x: 340, z: 226, r: 10, face: 'S' },
  { id: 'green-stones', x: 330, z: 112, r: 6, face: 'S' },
  { id: 'fallen-watch', x: 436, z: 20, r: 4, face: 'N' },
  { id: 'otter-reef', x: 356, z: 180, r: 16, face: 'afloat' },
  { id: 'gull-arch', x: 314, z: 150, r: 14, face: 'afloat' },
  { id: 'red-harbour', x: 460, z: 560, r: 20, face: 'S' },
  { id: 'red-gate', x: 360, z: 540, r: 10, face: 'S' },
  { id: 'cinder-point', x: 300, z: 640, r: 9, face: 'E' },
  { id: 'tallow-rock', x: 440, z: 690, r: 9, face: 'S' },
  { id: 'ember-watch', x: 400, z: 580, r: 4, face: 'S' },
  { id: 'ash-watch', x: 480, z: 640, r: 4, face: 'W' },
  { id: 'scorch-bay', x: 300, z: 740, r: 8, face: 'S' },
  { id: 'rust-cove', x: 290, z: 590, r: 12, face: 'E' },
  { id: 'burnt-galley', x: 420, z: 740, r: 6, face: 'afloat' },
  { id: 'cinnabar', x: 480, z: 740, r: 11, face: 'afloat' },
  { id: 'exiles-hut', x: 360, z: 740, r: 5, face: 'S' },
  // (World 15) The Stilt Shallows (0,1): on the keys' east shore, facing home across the lane.
  { id: 'pelican-key', x: 224, z: 318, r: 12, face: 'E' },
  { id: 'driftwood-house', x: 206, z: 398, r: 5, face: 'E' },
  { id: 'sunk-schooner', x: 232, z: 276, r: 6, face: 'afloat' },
  { id: 'gull-key', x: 230, z: 446, r: 12, face: 'afloat' },
];

/** The design as one table (what ../relay.ts folds into the outer sea's hash). */
export const DESIGN = {
  ranges: RANGES,
  karst: KARST,
  peaks: PEAKS,
  passes: PASSES,
  anchors: ANCHORS,
} as const;
export type Design = typeof DESIGN;
