// The island chains of the sea beyond the near sea, set by hand (World 09; ./geography.ts makes the land of them).
// Owner: World. Pure data.
//
// A CHAIN is a line of points (chart columns) the land follows: a drowned ridge. ./geography.ts rounds its corners,
// breaks it into islands where its strength wavers, and gives it a coast of bays and headlands and a shelf of shallow
// water. A chain may run across a block line: the lane there (WORLD-PLAN §2) cuts it, as a strait cuts a real chain.
//
// The chart's big lines, so it reads from above as one archipelago and not fifteen boxes:
//   the Green Arc     along the north: the Greenwood's north shore, on through the Crags to Babel's Reach;
//   the Spine         from the Drowned Reach south-east through the Strait and the Middle to the Grey Court;
//   the West Banks    sand bars and shoals down the west: the Stilt Shallows, the Banks, the Wreck Coast;
//   the South Coast   a long broken coast along the south: the Wreck Coast, the Colossus's harbour, the Stacks;
//   the East Rim      Babel's Reach down the Iron Anchorage to the Great's Waters.
// Each region's own character (WORLD-PLAN §4) is its chains' ground: big wooded islands, sand flats, tall crags.
//
// A region's places stand on these (../regions/*.region.ts): a chain passes behind a village, which faces the water.
// Move a chain or a place and look again (`node tools/chart-look.mjs`); ./geography.test.ts and the places' tests
// hold the rules. Changing anything here changes the outer sea: raise GEOGRAPHY_VERSION (./geography.ts).

export type Ground = 'green' | 'sand' | 'rock' | 'crag' | 'meadow';

export interface Chain {
  /** The points it runs through (chart columns). */
  pts: readonly (readonly [number, number])[];
  /** Its half-width at full strength (columns). */
  w: number;
  /** Its strength, about the share of `w` that is land either side (0.6). */
  a?: number;
  /** How much its strength wavers along it: 0 one unbroken island, 0.6 a string of islets (0.45). */
  broken?: number;
  /** How long a waver is along it (columns): about an island and its strait (60). */
  span?: number;
  /** How ragged its coast is: 1 bays and headlands, 0 smooth (1). */
  rough?: number;
  ground?: Ground;
  /** Its highest ground (its ground's own). */
  top?: number;
  /** Trees a column of grass (its ground's own). */
  trees?: number;
  /** Its shelf's width, in its own land's (1). */
  shelf?: number;
  /** A shoal: shallow water only, never land. */
  bank?: boolean;
  /** How much an open chain thins toward its two ends (0): 0.4 a fat middle with tails of islets. */
  taper?: number;
  /** Closed: its last point joins its first (an atoll's rim). */
  ring?: boolean;
}

function h(a: number, b: number): number {
  let v = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

/** A cluster of `n` islets within `r` of (x, z): each a short chain of its own, at least `apart` from the last ones. */
function islets(x: number, z: number, r: number, n: number, seed: number, o: Partial<Chain> & { apart?: number } = {}): Chain[] {
  const out: Chain[] = [], at: [number, number][] = [];
  const apart = o.apart ?? 14;
  for (let i = 0, tries = 0; out.length < n && tries < n * 30; tries++, i++) {
    const ang = h(seed, i * 3) * Math.PI * 2, d = Math.sqrt(h(seed, i * 3 + 1)) * r;
    const cx = x + Math.cos(ang) * d, cz = z + Math.sin(ang) * d;
    if (at.some(([ax, az]) => Math.hypot(ax - cx, az - cz) < apart)) continue;
    at.push([cx, cz]);
    const turn = h(seed, i * 3 + 2) * Math.PI, len = 2 + h(seed + 1, i) * 7;
    const w = (o.w ?? 5) * (0.7 + 0.6 * h(seed + 2, i));
    out.push({ a: 0.8, broken: 0.1, shelf: 1.4, ...o, w, pts: [[cx - Math.cos(turn) * len, cz - Math.sin(turn) * len], [cx + Math.cos(turn) * len, cz + Math.sin(turn) * len]] });
  }
  return out;
}

/** A ring of points round (x, z): an atoll's rim. */
function ringOf(x: number, z: number, rx: number, rz: number, n = 8, turn = 0): [number, number][] {
  return Array.from({ length: n }, (_, i): [number, number] => [x + Math.cos(turn + (i / n) * Math.PI * 2) * rx, z + Math.sin(turn + (i / n) * Math.PI * 2) * rz]);
}

export const CHAINS: readonly Chain[] = [
  // --- The Greenwood (1,0): big wooded islands round the World Tree (412, 96). -------------------------------------------
  // Greenhaven's island: a bay open to the south, the town at its head.
  { pts: [[272, 58], [286, 36], [322, 28], [352, 38], [364, 58]], w: 17, a: 0.72, broken: 0.15, ground: 'green' },
  // The north shore east of it: the fallen watch on its seaward side.
  { pts: [[396, 32], [436, 31], [468, 38]], w: 13, a: 0.68, broken: 0.25, ground: 'green' },
  // The Tree's own country: a crescent of hills east and south of its island.
  { pts: [[472, 64], [486, 98], [478, 136], [452, 158], [424, 162]], w: 17, a: 0.7, broken: 0.22, ground: 'green', top: 6 },
  // The island of the green stones.
  { pts: [[312, 96], [330, 102], [350, 112]], w: 10, a: 0.7, broken: 0.15, ground: 'green' },
  // Mill island, down the west: the trading post on its east shore, the charcoal burner at its south end.
  { pts: [[278, 158], [283, 188], [280, 212], [287, 228]], w: 12, a: 0.72, broken: 0.2, ground: 'green' },
  // The sawmill's island.
  { pts: [[316, 212], [340, 211], [366, 220]], w: 11, a: 0.7, broken: 0.18, ground: 'green' },
  // Alder Cove's island, the south-east.
  { pts: [[444, 184], [470, 190], [488, 206], [492, 232]], w: 13, a: 0.7, broken: 0.2, ground: 'green' },
  // The shoals the reef, the barge and Mossback lie on.
  { pts: [[334, 168], [356, 180], [384, 186]], w: 22, bank: true },
  { pts: [[378, 236], [424, 204], [450, 188]], w: 16, bank: true },
  ...islets(470, 20, 1, 1, 11, { ground: 'green', w: 5 }),

  // ======================================================================================================================
  // The big lines (each runs through several regions; the lanes cut straits in them).
  // ======================================================================================================================

  // --- The Green Arc: on east from the Greenwood's north shore, over the Crags, and down the east into the Anchorage. --
  // The Hanging Crags (2,0): tall rock, the Upside-Down City (652, 150) in the bay south of it.
  { pts: [[524, 50], [566, 34], [612, 40], [660, 58], [704, 60], [748, 84]], w: 14, a: 0.62, broken: 0.5, span: 64, ground: 'crag', taper: 0.15 },
  // Its spur, down the Crags' west side: a wall of stacks.
  { pts: [[548, 96], [562, 136], [556, 178], [574, 216], [600, 236]], w: 9, a: 0.42, broken: 0.65, span: 34, ground: 'crag', top: 10 },
  // One tall island alone in the south-east of the Crags.
  { pts: [[706, 176], [726, 200], [722, 226]], w: 14, a: 0.72, broken: 0.2, ground: 'crag', taper: 0.3 },
  // Babel's Reach (3,0): the arc turns south-east; the Spire (904, 128) stands in the open water east of it.
  { pts: [[786, 96], [806, 140], [836, 182], [876, 214], [906, 238]], w: 14, a: 0.6, broken: 0.5, span: 58, ground: 'rock', top: 5, taper: 0.2 },
  // The far north-east corner: a hook of stepped isles.
  { pts: [[872, 34], [930, 30], [980, 52], [996, 104], [986, 150]], w: 10, a: 0.5, broken: 0.6, span: 44, ground: 'rock', top: 5 },
  ...islets(820, 44, 26, 3, 85, { ground: 'rock', w: 4.5 }),
  ...islets(972, 210, 22, 3, 86, { ground: 'rock', w: 4.5 }),
  // The Iron Anchorage (3,1): the arc's end, one great hooked island, its harbour open to the south-west.
  { pts: [[834, 300], [886, 286], [940, 302], [978, 344], [984, 400]], w: 16, a: 0.72, broken: 0.22, span: 90, ground: 'rock', top: 5, taper: 0.2 },
  { pts: [[972, 440], [944, 474], [900, 488]], w: 12, a: 0.62, broken: 0.4, span: 50, ground: 'rock', top: 4, taper: 0.3 },
  { pts: [[880, 360], [920, 392], [900, 430]], w: 22, bank: true },
  ...islets(828, 400, 30, 4, 81, { ground: 'rock', w: 4.5 }),

  // --- The Spine: from the Drowned Reach south-east through the Strait and the Grey Court to the Great's Waters. ------
  // The Drowned Reach (1,1): the Cathedral (392, 372) in a drowned bay open to the north-east, broken land west and
  // south of it.
  { pts: [[282, 296], [296, 340], [292, 392], [314, 440], [356, 474], [412, 488], [462, 480]], w: 14, a: 0.55, broken: 0.6, span: 58, ground: 'green', taper: 0.15 },
  { pts: [[330, 290], [380, 280], [430, 292]], w: 8, a: 0.4, broken: 0.6, span: 30, ground: 'green' },
  { pts: [[466, 330], [488, 372], [478, 420]], w: 9, a: 0.45, broken: 0.6, span: 36, ground: 'rock' },
  { pts: [[340, 340], [370, 420], [440, 440], [450, 360]], w: 26, bank: true },
  // The Strait (2,1): two long islands, the Sea Wall (628, 424) across the narrows between them.
  { pts: [[530, 300], [570, 336], [628, 368], [676, 356], [720, 322], [750, 286]], w: 17, a: 0.66, broken: 0.5, span: 62, ground: 'green', top: 6, taper: 0.25 },
  { pts: [[526, 486], [580, 478], [628, 472], [676, 482], [716, 496]], w: 14, a: 0.7, broken: 0.4, span: 70, ground: 'green', top: 6, taper: 0.3 },
  ...islets(566, 412, 18, 2, 41, { ground: 'crag', w: 4 }),
  ...islets(724, 420, 26, 4, 42, { ground: 'crag', w: 4 }),
  // The Grey Court (3,2): the Spine's big castle rock, and its tail of isles south-east.
  { pts: [[790, 540], [826, 566], [856, 600]], w: 9, a: 0.5, broken: 0.55, span: 36, ground: 'crag', top: 5 },
  { pts: [[876, 622], [906, 646], [912, 684]], w: 24, a: 0.85, broken: 0.1, ground: 'crag', top: 8, taper: 0.25 },
  { pts: [[938, 712], [966, 736], [990, 742]], w: 8, a: 0.5, broken: 0.5, span: 30, ground: 'crag', top: 5 },
  ...islets(960, 580, 30, 4, 92, { ground: 'crag', w: 4.5 }),
  ...islets(820, 700, 30, 4, 93, { ground: 'crag', w: 4.5 }),
  // The Great's Waters (3,3): bare skerries, the Spine's last, leading in to the Great Lighthouse (896, 896).
  { pts: [[962, 792], [990, 836], [996, 890], [984, 940]], w: 8, a: 0.42, broken: 0.6, span: 40, ground: 'crag', top: 5, trees: 0 },
  { pts: [[790, 812], [822, 796], [860, 800]], w: 7, a: 0.42, broken: 0.6, span: 30, ground: 'crag', top: 5, trees: 0 },

  // --- The West Banks: sand bars and shoals down the west. ---------------------------------------------------------------
  // The Stilt Shallows (0,1): the Sky Village (104, 404) on a wide shoal, a hook of sand bars west and south of it.
  { pts: [[60, 372], [100, 400], [150, 420], [170, 380]], w: 46, bank: true },
  { pts: [[44, 292], [26, 340], [30, 400], [50, 452], [96, 486], [150, 490]], w: 9, a: 0.52, broken: 0.55, span: 54, ground: 'sand', shelf: 1.8, taper: 0.1 },
  { pts: [[176, 296], [212, 318], [228, 356]], w: 8, a: 0.55, broken: 0.4, ground: 'sand', shelf: 1.8, taper: 0.3 },
  { pts: [[204, 440], [224, 470], [216, 492]], w: 7, a: 0.5, broken: 0.5, ground: 'sand', shelf: 1.8 },
  ...islets(110, 310, 26, 3, 21, { ground: 'sand', w: 4 }),
  // The Banks (0,2): flat sand banks lying south-east, shoal behind shoal, one green isle.
  { pts: [[30, 548], [84, 584], [130, 636], [150, 700]], w: 22, bank: true },
  { pts: [[130, 538], [196, 566], [240, 620]], w: 18, bank: true },
  { pts: [[40, 690], [110, 738], [200, 744]], w: 16, bank: true },
  { pts: [[40, 554], [80, 580], [112, 618]], w: 8, a: 0.55, broken: 0.45, ground: 'sand', shelf: 1.6, taper: 0.2 },
  { pts: [[176, 578], [204, 596], [218, 626]], w: 13, a: 0.7, broken: 0.2, ground: 'meadow', taper: 0.3 },
  { pts: [[124, 668], [150, 700], [196, 716]], w: 8, a: 0.55, broken: 0.45, ground: 'sand', shelf: 1.6 },
  { pts: [[36, 660], [50, 700], [84, 730]], w: 7, a: 0.5, broken: 0.5, ground: 'sand', shelf: 1.6 },

  // --- The South Coast: one long broken coast along the south, from the Wreck Coast to the Stacks. -------------------
  // The Wreck Coast (0,3): black rock, reefs off it.
  { pts: [[22, 930], [60, 952], [112, 942]], w: 17, a: 0.7, broken: 0.3, ground: 'rock', top: 5, taper: 0.25 },
  { pts: [[150, 958], [190, 964], [240, 946]], w: 15, a: 0.7, broken: 0.3, ground: 'rock', top: 5, taper: 0.25 },
  { pts: [[60, 800], [100, 830], [150, 846], [196, 880]], w: 9, a: 0.45, broken: 0.65, span: 40, ground: 'rock' },
  { pts: [[30, 850], [90, 880], [150, 890]], w: 16, bank: true },
  ...islets(200, 810, 30, 4, 61, { ground: 'rock', w: 3.5 }),
  // The Colossus Harbour (1,3): the Colossus (388, 904) over the strait between two long islands of the coast.
  { pts: [[272, 950], [296, 924], [326, 904], [344, 900]], w: 16, a: 0.74, broken: 0.15, ground: 'meadow', top: 4 },
  { pts: [[432, 900], [454, 906], [482, 926], [498, 958]], w: 16, a: 0.74, broken: 0.15, ground: 'meadow', top: 4 },
  { pts: [[330, 980], [388, 966], [450, 984]], w: 13, bank: true },
  { pts: [[300, 800], [336, 822], [350, 850]], w: 9, a: 0.52, broken: 0.5, span: 40, ground: 'meadow' },
  ...islets(458, 824, 26, 3, 71, { ground: 'meadow', w: 5 }),
  // The Stacks (2,3): the coast breaks up into sea stacks, north-east toward the Great's Waters.
  { pts: [[528, 968], [580, 946], [630, 906], [680, 884], [726, 846], [750, 808]], w: 11, a: 0.34, broken: 0.75, span: 30, ground: 'crag', top: 9 },
  ...islets(580, 838, 38, 7, 101, { ground: 'crag', w: 3.2, top: 10, apart: 12 }),
  ...islets(700, 950, 40, 8, 102, { ground: 'crag', w: 3.2, top: 10, apart: 12 }),
  { pts: [[800, 960], [850, 986], [920, 992]], w: 8, a: 0.42, broken: 0.6, span: 36, ground: 'crag', top: 5, trees: 0 },

  // --- The Red Sails' Waters (1,2): low red-rock islets round the Star Fortress (360, 660). -------------------------
  // Red Harbour's shoulders.
  { pts: [[430, 560], [440, 540], [468, 534], [490, 544], [496, 566]], w: 10, a: 0.7, broken: 0.15, ground: 'rock', top: 3 },
  // The Red Gate's rock.
  { pts: [[340, 534], [360, 531], [382, 535]], w: 8, a: 0.7, broken: 0.15, ground: 'rock', top: 3 },
  // The west ridge: Rust Cove and Cinder Point on its lee shore.
  { pts: [[280, 572], [283, 610], [281, 650], [290, 684]], w: 10, a: 0.68, broken: 0.3, span: 70, ground: 'rock', top: 4 },
  // Tallow Rock's.
  { pts: [[422, 678], [444, 680], [466, 668]], w: 9, a: 0.7, broken: 0.15, ground: 'rock', top: 3 },
  // The watches' rocks.
  { pts: [[476, 624], [486, 640], [489, 656]], w: 7, a: 0.75, broken: 0.1, ground: 'rock', top: 3 },
  { pts: [[388, 570], [402, 572], [416, 580]], w: 6, a: 0.75, broken: 0.1, ground: 'rock', top: 3 },
  // The south shore: the raiders' bay and the exile's hut.
  { pts: [[280, 724], [300, 727], [332, 734], [364, 733]], w: 9, a: 0.62, broken: 0.35, span: 50, ground: 'rock', top: 3 },
  { pts: [[400, 740], [450, 744], [494, 736]], w: 16, bank: true },

  // --- The Middle (2,2): atolls and small round isles round the Floating Isles (650, 630). --------------------------
  { pts: ringOf(580, 576, 27, 22, 8, 0.3), w: 7, a: 0.5, broken: 0.55, span: 40, ground: 'sand', ring: true, shelf: 1.5, trees: 0.2 },
  { pts: [[572, 570], [590, 582]], w: 22, bank: true },
  // A crescent atoll, open to the north-west.
  { pts: [[730, 680], [736, 716], [712, 740], [676, 738]], w: 8, a: 0.6, broken: 0.4, span: 44, ground: 'sand', shelf: 1.5, trees: 0.2 },
  { pts: [[700, 700], [712, 712]], w: 22, bank: true },
  { pts: [[538, 668], [566, 706], [606, 730]], w: 8, a: 0.5, broken: 0.6, span: 30, ground: 'meadow' },
  ...islets(722, 566, 28, 4, 52, { ground: 'meadow', w: 6 }),
];
