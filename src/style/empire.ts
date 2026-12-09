// Little Empire as it is seen in the living town (design sections 6.2–6.6, 8.2): purses, sacks,
// hands-wanted signs, the gift ship, request bubbles, the raid's gold, the tax collector. Seconds of
// life time, cells, world units. Colours of the empire's own things are here too (the parts read them
// inside their builders, never at module load).

import { defineStyle } from '@/core/style';

export const EMPIRE_LOOK = defineStyle(
  'empire',
  {
    // ── purses (6.2) ──
    /** A purse below this many coins is not drawn. */
    purseMin: 5,
    /** Drawn this much bigger close in (zoom 6 and more) and from the whole-island view (it must read there). */
    near: 1,
    far: 3,
    /**
     * The marker over a purse worth collecting (a gold coin above head height, drawn like the request
     * bubbles so it reads from the whole island): its scale close in and from afar, how high over the
     * purse (world units), the smallest purse that gets one (a full one always does), and the seconds
     * a glint takes to go round every marker in the town.
     */
    markNear: 0.6,
    markFar: 3.4,
    markUp: 1.35,
    markMin: 20,
    markRound: 3.2,
    /** A full sack hops once every this many seconds (and glints between). */
    hopEvery: 2.6,
    glintEvery: 1.3,
    /** How high a full sack hops (world units at scale 1). */
    hop: 0.16,
    /** A sale's jingle: seconds of the shake, coins that pop out of the pouch and fall back. */
    jingle: 0.55,
    jingleCoins: 3,
    /** Tapping a purse collects every purse within this many squares of it. */
    reach: 6,
    /** How close (world units at scale 1) a tap's ray must pass to a purse, a sack, a resident. */
    tapRadius: 0.42,
    /** The burst: coins per purse (desktop, phone, the rough levels), seconds a coin flies to the count. */
    burstCoins: 7,
    burstCoinsPhone: 4,
    burstCoinsLow: 2,
    burstFlight: 0.9,
    /** Purses drawn at once at most (desktop, phone, rough levels); the fullest first. */
    cap: 40,
    capPhone: 24,
    capLow: 12,
    // ── hands wanted ──
    /** Hands-wanted signs at once at most. */
    signCap: 12,
    signCapPhone: 6,
    signCapLow: 3,
    // ── the gift ship (6.4) ──
    /** The festival on the square before the ship comes: seconds. */
    festival: 30,
    /** The cog under way and the rowing boat (cells a second). */
    cogSail: 1.8,
    rowBoat: 1.6,
    /** How far out a rank's gift ship starts (cells along its way in): close offshore, in sight, already under way. */
    giftRun: 16,
    /** Seconds a crate takes to open (the lid jumps, a puff, the picture rises), and how long the picture shows. */
    crateOpen: 0.7,
    pictureShow: 2.4,
    /** Crates a gift ship lands at most (one crate holds one stock; more pieces than this share). */
    crates: 8,
    // ── requests (6.3) ──
    /** Request bubbles drawn bigger than talk bubbles, so they read as the town's asks. */
    askNear: 1.6,
    askFar: 4.2,
    /** A done request: seconds of the cheer before the reward flies out, and of the flight. */
    cheer: 1.6,
    rewardFlight: 1.1,
    // ── raids (6.6) ──
    /** A sack lying dropped: seconds between its glints. */
    sackGlint: 1.1,
    /** A sunk ship's sacks: cells a second they drift, and seconds before they wash ashore at the latest. */
    drift: 0.35,
    washIn: 40,
    /** The repelled cheer on the shore: seconds, and people in it at most. */
    cheerShore: 8,
    cheerCrowd: 10,
    // ── the tax collector (6.2) ──
    /** Seconds the tax collector waits at each earner while he takes its purse. */
    taxWait: 2.2,
    /** He calls at an earner only when its purse holds this much. */
    taxMin: 10,
    // ── colours ──
    gold: '#f2c23a',
    goldDark: '#c48a1a',
    purse: '#b5793e',
    purseDark: '#7e4f26',
    sack: '#e6d2a0',
    cord: '#7a4b2a',
    signBoard: '#e9d2a2',
    hand: '#ecbd96',
    crate: '#c98b4a',
    crateBand: '#7d5330',
    banner: '#e56b58',
  },
  {
    purseMin: [0, 50, 1],
    near: [0.5, 3, 0.05],
    far: [0.5, 6, 0.05],
    hopEvery: [0.5, 8, 0.1],
    glintEvery: [0.3, 5, 0.1],
    hop: [0, 0.5, 0.01],
    reach: [1, 12, 1],
    tapRadius: [0.1, 1.5, 0.02],
    burstCoins: [0, 20, 1],
    burstCoinsPhone: [0, 20, 1],
    burstCoinsLow: [0, 10, 1],
    burstFlight: [0.2, 2, 0.05],
    cap: [0, 120, 1],
    capPhone: [0, 120, 1],
    capLow: [0, 60, 1],
    askNear: [0.5, 4, 0.05],
    askFar: [0.5, 8, 0.05],
  },
);
