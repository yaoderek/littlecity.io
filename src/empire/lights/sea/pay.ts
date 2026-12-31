// What everything at sea pays (Home 33, Derek's numbers of 2026-12-24: docs/studio/economy/model.py). One table: every
// rule that pays her at sea reads it here, and nothing out there pays a number of its own. Pure. Owner: Home (the economy).
//
// Five STAGES, by the ships she sails with: her first boat, a cog, a frigate's fleet, a galleon's, ironclads'. An ordinary
// trip brings TRIP.gold, over TRIP.minutes. Water has a stage too, by how far it lies from her landing's fire (WATER): what
// lies there, swims there or is hidden there pays by its water; a fighting ship, a tower and a wonder by how hard they are to
// beat. Never by her own strength: a kraken that rises for a bigger fleet is richer only where the water is.
//
// A great wonder pays once, one and a half to two trips of its stage. Blocks from the sea are a help, not a living: her
// workshops make them (../home/tuning.ts WORKS).

export type Stage = 1 | 2 | 3 | 4 | 5;
/** One number for each stage's water. */
export type ByStage = readonly [number, number, number, number, number];
export interface Pay {
  readonly gold: number;
  readonly blocks: number;
}

/** An ordinary trip of each stage: minutes out and back, and the gold it brings. */
export const TRIP = {
  minutes: [4, 6, 8, 10, 12] as ByStage,
  gold: [350, 1500, 4500, 12000, 30000] as ByStage,
} as const;

/** Columns from her landing's fire where the water of stages 2 to 5 begins. */
export const WATER = [150, 260, 430, 600] as const;

/** The stage of water so many columns from her landing. */
export const waterAt = (columns: number): Stage => (1 + WATER.filter((w) => columns >= w).length) as Stage;

/** The stage of the water at (x, z) for this Empire (home water while its fire has no place yet). */
export function stageOf(s: { readonly fire: { readonly x: number | null; readonly z: number | null } }, x: number, z: number): Stage {
  return s.fire.x === null || s.fire.z === null ? 1 : waterAt(Math.hypot(x - s.fire.x, z - s.fire.z));
}

/** (Sea 45) The stage of the ships she sails with: her first boat, a cog, a frigate, a galleon, an ironclad. */
export function stageWith(ships: readonly { readonly kind: string; readonly state?: string }[]): Stage {
  const row: Record<string, Stage> = { cog: 2, pathfinder: 2, frigate: 3, galleon: 4, ironclad: 5 };
  return ships.reduce<Stage>((n, q) => (q.state === 'building' ? n : (Math.max(n, row[q.kind] ?? 1) as Stage)), 1);
}

/** A row's number for a stage. */
export const at = (row: ByStage, stage: Stage): number => row[stage - 1]!;

const share = (row: ByStage, n: number): ByStage => row.map((v) => Math.max(1, Math.round((v * n) / (v * n < 100 ? 5 : 10)) * (v * n < 100 ? 5 : 10))) as unknown as ByStage;

/** An ordinary place, found once, by its water. */
const PLACE: ByStage = [100, 220, 450, 1000, 2000];
/** A creature of the sea beaten (or helped), by its water. */
const BEAST: ByStage = [50, 130, 350, 900, 2200];

/** (Sea 49) An area of the chart discovered, once each, by how far it lies from home: whatever ship she comes in, in full. */
export const AREA: ByStage = [500, 1200, 2000, 3500, 6000];

/** (Sea 49) A thing afloat she sails through (barrels, crates, a rowboat, a trail of coins), by its water; it comes back. */
export const AFLOAT: ByStage = [20, 30, 40, 80, 150];

export const PAY = {
  // ── What lies there, once each ──
  places: {
    /** A village's gift. */
    village: { gold: PLACE, blocks: 0 },
    /** A ruin's relic. */
    relic: { gold: share(PLACE, 1.5), blocks: 0 },
    /** A ring of stones' gift. */
    stones: { gold: share(PLACE, 0.6), blocks: 0 },
    /** A fallen watchtower's stones and purse. */
    tower: { gold: share(PLACE, 0.5), blocks: 12 },
    /** A hidden chest. */
    chest: { gold: share(PLACE, 1.2), blocks: 10 },
    /** (Sea 45) What lies in a treasure map's chest beside its item: half a trip, by the ships she sails with. */
    treasure: { gold: share(TRIP.gold, 0.5), blocks: 0 },
    /** (Sea 50) A wreck gives a thing (src/life/lights/sea/wrecks), no gold. */
    wreck: { gold: [0, 0, 0, 0, 0] as ByStage, blocks: 0 },
    /** Greenhaven's welcome. */
    welcome: { gold: share(PLACE, 1.5), blocks: 0 },
  },
  /** (Sea 51) The chest on an ordinary island's shore (src/life/lights/sea/ashore), once each, by its water. */
  ashore: share(PLACE, 0.6),
  /** (Home 35) A ruin mended, by its water: what mending costs, and what lay under it (a third of an ordinary trip). */
  ruins: { cost: [5, 12, 25, 50, 80] as ByStage, gold: share(TRIP.gold, 1 / 3) },
  /** What a mended ruin gives for good: Blocks a minute (the Water Mill), gold a second (the Glasshouse, the Arena). A help beside the sea's pay, not a living. */
  given: { mill: 2, glasshouse: 0.4, arena: 2 },
  /** The finds of the near sea (all in the first water). */
  finds: {
    wreck: { gold: 0, blocks: 0 },
    timber: { gold: 0, blocks: 12 },
    fragment: { gold: 60, blocks: 0 },
  },
  /** The wreckers' hoard, on their rock. */
  wreckers: 400,

  // ── Fish: a catch from a full shoal, by its water ──
  fish: {
    cod: [30, 45, 120, 300, 700],
    mackerel: [25, 40, 100, 250, 600],
    snapper: [35, 50, 140, 350, 800],
    tuna: [40, 60, 160, 400, 950],
  } as Readonly<Record<'cod' | 'mackerel' | 'snapper' | 'tuna', ByStage>>,

  // ── What swims, by its water ──
  beasts: {
    crab: share(BEAST, 0.9),
    manta: share(BEAST, 1.2),
    turtle: share(BEAST, 1.4),
    ghost: share(BEAST, 1.6),
    /** One of a pack, and the wreck they circle. */
    shark: share(BEAST, 0.3),
    sharkStore: share(BEAST, 0.7),
    /** One jelly of a drift; one swordfish of a run. */
    jelly: share(BEAST, 0.1),
    sword: share(BEAST, 0.2),
  },
  /** A monster's hoard: gold in each piece that floats up, by its water; the first ever beaten has more pieces and more in each. */
  monsters: {
    kraken: { pieces: 3, gold: [60, 180, 500, 1300, 3000] as ByStage, blocks: 25 },
    krakenFirst: { pieces: 4, gold: [80, 240, 700, 1800, 4000] as ByStage, blocks: 30 },
    serpent: { pieces: 3, gold: [70, 200, 600, 1500, 3500] as ByStage, blocks: 25 },
    /** (Fighting 50) The Angler: what its bait promises ("a light nobody has claimed") is what it pays, beaten. */
    angler: { pieces: 4, gold: [100, 300, 800, 2100, 4800] as ByStage, blocks: 25 },
    anglerFirst: { pieces: 6, gold: [110, 330, 950, 2500, 5600] as ByStage, blocks: 30 },
    /** (Sea 55) The Sirens: out of the wrecks on their rocks. A match for the Angler, and richer the first time: three of them. */
    sirens: { pieces: 5, gold: [90, 260, 720, 1900, 4300] as ByStage, blocks: 25 },
    sirensFirst: { pieces: 8, gold: [100, 300, 850, 2200, 5000] as ByStage, blocks: 28 },
    serpentFirst: { pieces: 5, gold: [80, 240, 700, 1800, 4000] as ByStage, blocks: 28 },
  },

  // ── Fighting ships and towers, by how hard each is to beat ──
  foes: {
    /** Pieces of wreckage, and what is in each. */
    longship: { pieces: 1, gold: 60, blocks: 5 },
    sloop: { pieces: 1, gold: 260, blocks: 10 },
    brig: { pieces: 2, gold: 350, blocks: 12 },
    frigate: { pieces: 3, gold: 500, blocks: 14 },
    line: { pieces: 5, gold: 750, blocks: 20 },
    turret: { pieces: 4, gold: 1000, blocks: 22 },
    ironclad: { pieces: 5, gold: 1300, blocks: 30 },
    /** Any other. */
    other: { pieces: 1, gold: 60, blocks: 5 },
  },
  /** (Fighting 47) The enemy's squadrons of every size (src/life/lights/fighting/foes/squadrons). */
  warships: {
    dart: { pieces: 1, gold: 180, blocks: 5 },
    gunboat: { pieces: 2, gold: 300, blocks: 10 },
    firstrate: { pieces: 5, gold: 1200, blocks: 25 },
    cruiser: { pieces: 5, gold: 1500, blocks: 28 },
    battleship: { pieces: 8, gold: 2000, blocks: 40 },
  },
  /** The chest that floats up when both brigs of a pair are sunk. */
  pairChest: { gold: 900, blocks: 30 },
  /** A raider camp's stash. */
  stash: { gold: 600, blocks: 20 },
  /** Harpooners: gold for each hit it takes to sink one (they come weak or strong). */
  harpooner: 9,
  /** A merchant saved from them, by its water. */
  saved: [70, 150, 400, 1000, 2200] as ByStage,
  /** A raider on a trade route; ships that came for her town. */
  routeRaider: { gold: 250, blocks: 10 },
  attackers: { sloop: { gold: 120, blocks: 8 }, brig: { gold: 300, blocks: 10 }, great: { gold: 2000, blocks: 60 }, longship: { gold: 60, blocks: 5 } },
  /** A lookout tower's stores: one gun near home, two guns further out, the Grey Court's. */
  towers: { near: { gold: 200, blocks: 10 }, far: { gold: 900, blocks: 16 }, court: { gold: 1900, blocks: 24 } },
  /** Every third tower's pay chest: this many times the stores of the tower that fell, and its Blocks. */
  towerChest: { times: 1.5, blocks: 24 },
  /** The wreck of one gun shot down, by its water. */
  gun: { gold: [40, 70, 180, 450, 1000] as ByStage, blocks: 6 },
  /** Boarded over her harpoon's rope: this much, and one a hit it takes from her. */
  harpooned: 25,
  /** The grapnel's boarding: this much, and this much a hit the ship could take. */
  boarded: { least: 40, hit: 3 },

  /** (Sea 45) Her parrot robs a ship she hits, once: this share of what its wreck pays. */
  parrot: 0.2,

  // ── Wonders, once each ──
  wonders: {
    /** Won in a fight of their own: pieces, and what is in each. */
    cathedral: { pieces: 6, gold: 1200, blocks: 6 },
    'floating-isles': { pieces: 6, gold: 3000, blocks: 6 },
    colossus: { pieces: 6, gold: 3500, blocks: 6 },
    /** Each of the Isles' gliders shot down over water. */
    glider: 100,
    /** The Iron City's three stores and its treasury. */
    ironStores: { pieces: 3, gold: 1500, blocks: 16 },
    ironTreasury: { pieces: 8, gold: 5500, blocks: 60 },
  },
  /** Wonders held by guns alone: all their gold, shared among the guns as they fall. */
  gunWonders: { 'star-fortress': 7000, 'sea-wall': 7000, babel: 18000 } as Readonly<Record<string, number>>,

  /**
   * (Home 38) The work that is always there again (src/life/lights/sea/jobs), by its water: the price on a named raider (none
   * in the first water), and a cargo carried, each way. (Home 42) Derek, 2026-12-27, of 220 gold to the Iron City: "really
   * terrible". A cargo pays gold for each minute of its way (the ships of that water sail `speed` columns a second; `ashore`
   * minutes more to load and unload), several times what a town of that size earns, and `danger` as much past a fort that still fights. With what lies on the water (AFLOAT), swims and is fished, about what
   * comes back on a trip of each stage (docs/studio/economy/model.py AGAIN_SHARE).
   */
  jobs: {
    cargo: { minute: [130, 180, 360, 600, 1200] as ByStage, speed: [2.6, 2.2, 2.4, 1.9, 2.2] as ByStage, ashore: 1, danger: 1.25 },
    bounty: [0, 450, 850, 2000, 4100] as ByStage,
  },

  /**
   * (Home 44) A hunt (src/life/lights/sea/hunts), by her stage as it is offered, beside what the thing itself pays: about what
   * her town earns in a minute, one done in five to seven minutes at sea. A missile's own price on top.
   */
  hunts: [70, 180, 450, 1000, 2000] as ByStage,
  huntMissile: 1000,

  // ── Races (once each; a race won again pays only its entry back) ──
  races: {
    /** The one long race on the board now (Sea 44): it pays what the two short ones before it did. */
    stacks: { prize: 2400, medal: { bronze: 600, silver: 1200, gold: 2300 } },
    needle: { prize: 900, medal: { bronze: 200, silver: 400, gold: 800 } },
    rockfall: { prize: 1500, medal: { bronze: 400, silver: 800, gold: 1500 } },
    fire: { prize: 1800, medal: { bronze: 500, silver: 1000, gold: 1800 } },
    maw: { prize: 2100, medal: { bronze: 600, silver: 1200, gold: 2100 } },
    again: 40,
  },

  /** (Neighbours 10) What she pays a town she fired on to be forgiven, by its water: about half a trip. */
  sorry: [200, 700, 2200, 6000, 15000] as ByStage,

  /** The shipwrecked sailors at the harbour mouth, a minute into her first sail: gold, with the cannon they give her (Sea 46). */
  sailors: { gold: 100 },

  /** Her own ships' wreckage, to pick up again. */
  hers: {
    first: { gold: 5, blocks: 2 }, dinghy: { gold: 5, blocks: 1 }, cog: { gold: 40, blocks: 4 },
    galleon: { gold: 400, blocks: 20 }, ironclad: { gold: 2000, blocks: 60 }, other: { gold: 60, blocks: 5 },
  } as Readonly<Record<string, Pay>>,
} as const;

/** What an ordinary place pays in this water. */
export const placePay = (kind: keyof typeof PAY.places, stage: Stage): Pay => ({ gold: at(PAY.places[kind].gold, stage), blocks: PAY.places[kind].blocks });

/** A lookout tower's stores: by whose it is and its guns. */
export const towerPay = (t: { readonly people: string; readonly guns: number } | null | undefined): Pay =>
  !t || (t.guns < 2 && t.people === 'red-sails') ? PAY.towers.near : t.people === 'red-sails' ? PAY.towers.far : PAY.towers.court;
