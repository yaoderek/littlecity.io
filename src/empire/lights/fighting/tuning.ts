// Little Empire tuning: the Fighting (raids, cannon, battles, squads, Mend, powers) numbers. Re-exported whole by ../tuning.ts.

import { ofBoats } from '../sea/boats';

/**
 * Raids (design 11.1, 11.2). The first sets out 10 minutes of play after the first deal (the contract said
 * 90 s; at 90 s chapter 4 was over in under five minutes, before a second call or a friend to warn; at 10
 * minutes three calls come first, the town turns friendly and warns, and the cannon can be afforded), then about one in 30
 * minutes of play (Fighting 34; was 12) after the last one ended; only in a game touched in the last 120 s of play. Fighting 03a: the
 * bell rings 60 s before the first keel touches; a friendly town's warning comes 30 s before the bell (90 s out). One raider per 8 people (2–12), a longship per four
 * (1–3); the first is 3 raiders in one ship. Raiders at the treasury take 10% of it, 150 at most; the first 40
 * at most. A raid never reported over is closed, nothing lost, after 3 minutes of play (03a; was 5). Platform 05: at most 50 and
 * the first at most 15 (were 150 and 40), the same share of Home 03's gold: under a minute of chapter 4's 1.30 g/s.
 *
 * Fighting 34 (Derek, 2026-12-24: "a real threat. between 20-30% of your gold"): a raid or attack that gets through takes
 * `theft` of the gold she holds (`theftOf`, ./raids.ts), with no cap; the first raid ever is gentle still. One clock for every
 * kind of attack, `every` seconds of play (`spread` either way), none in the first `sailing` seconds after she first sails, and
 * it stands still while she is idle. `stealShare` and `stealMax` are a boarding's at sea now (the duel's `stolenFrom`).
 */
export const RAID = {
  afterFirstDeal: 600,
  every: 1800,
  spread: 300,
  sailing: 1200,
  touchedWithin: 120,
  /** Shares of her gold: a town of fewer than `town` buildings, a larger one, a siege. */
  theft: { small: 0.2, share: 0.25, siege: 0.3, town: 16 },
  warnedLead: 90,
  unwarnedLead: 60,
  peoplePerRaider: 8,
  raidersMin: 2,
  raidersMax: 12,
  shipsMax: 3,
  firstRaiders: 3,
  stealShare: 0.1,
  stealMax: 50,
  firstStealMax: 15,
  staleAfter: 180,
  // ── The raid as a plan (Fighting 03a, ./raid-plan.ts): seconds after the bell, columns from the beach ──
  /** Raiders go for her buildings (and her gold) within this many columns of the beach, no farther. */
  reach: 14,
  /** The bell's line names her building nearest the beach within this many columns. */
  shoreName: 12,
  /** A raider walks this many columns a second, over `detour` times the straight way. */
  walk: 1.5,
  detour: 1.3,
  /** A torch is at the eaves this long before the building catches. */
  torch: 6,
  /** The horn, this long after the first keel touches: every raider ashore turns for his ship. */
  horn: 45,
  /** A longship is ashore this long at most; she pushes off `pushOff` after her last raider is aboard. */
  ashoreMost: 60,
  pushOff: 3,
  /** Each longship after the first touches this much later (three: bell to end never over 125 s). */
  shipGap: 2,
  /** The first raid burns at most this many blocks' worth of squares (a first raid lost outright: 2 blocks). */
  firstBurnBlocks: 2,
  /** When the last hold lifts (away, at a helm, in a fight), the next raid is at least this far off. */
  afterHold: 30,
  /** A raid under way when she left is called off; it comes again this long after she is back, at the soonest. */
  afterCalledOff: 120,
  /** (Fighting 42) Her fleet home again, the next is at least this far off; one due within `told` seconds is told of, once. */
  rest: 180,
  /** (Platform 37) How fast the clock goes while she is away. */
  awayPace: 1 / 3,
  /** (Platform 37) Home again after a stay that had one: the next is at least this far off. */
  again: 600,
  told: 300,
} as const;

/**
 * The town's own defence (Fighting 04a, 04a2; ./defence.ts): seconds after the bell, columns. A Cannon reaches 22.5
 * columns over her own roofs and by itself fires at the gun's own pace, a ball every `reload` (the one number, in
 * her hand or not), each falling anywhere in a ring where it hits `hits` of the time; three hits sink a longship,
 * and a hit on either man of a pair sends the pair home. In her hand a tight shot (ring `tight` or less) always
 * hits. `hits` is the one number the sizing test tunes (defence.test.ts, 300 seeds a size): at 0.5 (one in two) a
 * Cannon for each longship lost only 1% to 21% of what no defence loses; at 0.2 it loses 36% to 64% by size (one
 * ship of 4 raiders burns most, 9 raiders in three ships least), one Cannon against three longships 76% to
 * 87%, and her hand on one Cannon, a tight shot every reload, under a tenth of that.
 * (Fighting 32) Reaching a quarter further it fires for some four seconds more as she comes in: `hits` 0.18 from 0.2
 * keeps what is lost where it was (48% over all sizes; 49% before).
 * A castle's troop or a squad at home within `forms` columns of the beach forms up at the bell, marches at the
 * first keel's touch at `march` columns a second, and drives back the party it reaches first (within `meet`
 * columns of one of its men). A longship comes in at `shipIn` columns a second over her last stretch.
 */
export const DEFENCE = {
  reach: 22.5,
  flight: 1,
  reload: 3.6,
  hits: 0.18,
  tight: 0.5,
  sinks: 3,
  forms: 20,
  march: 1.5,
  meet: 2,
  shipIn: 1.2,
  /** The rules look at the raid this often (seconds): the times they answer are on this step. */
  step: 0.1,
} as const;

/** Mend (design 11.2): one block per three damaged squares, or gold at 80% of those blocks' price. */
export const MEND = { squaresPerBlock: 3, goldShare: 0.8 } as const;

/**
 * Powers (design 11.5), one use each, all on the tray from chapter 4 (1.30 g/s, Platform 05). Lightning 60 gold:
 * under a minute, buyable in the 25 s before a first raid lands. The bomb 200 (was 400): 2.6 minutes, a real
 * purchase. The Big One 1,000 (was 5,000): 13 minutes, the dearest a first offer may be; chapter 6's town makes it
 * in under four. Each bought makes the next 15% dearer.
 */
export const POWER = { lightning: 100, bomb: 500, 'big-one': 4000, growth: 1.15 } as const;

/**
 * Stage 5a, chapter 6: warships, bridges, the nations.
 * A cog carries one gun; a galleon six a side. The player at the helm aims the flagship's guns: they count twice.
 */
export const SHIP_WAR = {
  guns: { skiff: 0, cog: 1, galleon: 12, pathfinder: 2, frigate: 8, ironclad: 16, ...ofBoats((b) => b.guns) },
  helm: 2,
  /**
   * (Sea 22) Her guns reload this much sooner than the rest (a share of the reload): the frigate's crews are drilled
   * for it. With her faster turn it is what makes her beat a galleon one on one (src/life/lights/fighting/foes/warship/warship.test.ts).
   */
  quick: { frigate: 0.6 } as Partial<Record<'skiff' | 'cog' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad', number>>,
  /** (Sea 40) Columns her guns reach further than any other ship's: the ironclad's long rifles. */
  // (Fighting 44) The Firecracker's rockets go further than any ball.
  further: { ironclad: 6, firecracker: 8 } as Partial<Record<string, number>>,
} as const;

/** (Fighting 51, Derek: "ironclad should have three reticles, cuz it has three guns") Great guns a side, each laid on its own circle: the ironclad's three ports. Every other ship's guns share one. */
export const mountsOf = (kind: string): number => (kind === 'ironclad' ? 3 : 1);

/** (Sea 22) A ship with two guns or more carries them half a side, each side loaded on its own (a broadside). */
export function broadside(kind: string): boolean {
  return (SHIP_WAR.guns[kind as keyof typeof SHIP_WAR.guns] ?? 0) >= 2;
}

/** (Sea 22) Her reload, seconds: the gun's own, shortened on a quick ship. */
export function reloadOf(kind: string, seconds: number): number {
  return seconds * quickOf(kind);
}

/** (Sea 40) Columns her kind's guns reach further than the long gun (0: no further). */
export function furtherOf(kind: string): number {
  return SHIP_WAR.further[kind] ?? 0;
}

/** (Sea 22) Her share of a reload (1: as any ship; the frigate's less). */
export function quickOf(kind: string): number {
  return SHIP_WAR.quick[kind as keyof typeof SHIP_WAR.quick] ?? 1;
}

/**
 * The nations' forts (design 11.2): the Red Sails fall to "a few cogs with cannon and two squads" once a beaten
 * assault has weakened them: five longships and twenty soldiers at full strength, four and sixteen weakened
 * (three cogs and the helm's double gun beat four; two squads beat sixteen). So the player beats an assault off,
 * then strikes within its thirty minutes. A galleon (twelve guns, three squads) takes them at full strength. The Iron Fleet and
 * the Grey Court come in Stage 5b; their numbers are placeholders. Fort ships lost in a sea fight are rebuilt,
 * one every 10 minutes of play.
 */
export const FORTS = {
  'red-sails': { ships: 5, garrison: 20, tier: 1 },
  'iron-fleet': { ships: 8, garrison: 32, tier: 2 },
  'grey-court': { ships: 14, garrison: 56, tier: 3 },
} as const;

export const FORT_REBUILD = 600;

/** A beaten fort's beacon relit: a great light of reach 60 (its part of the world clears). */
export const FORT_REACH = 60;

/**
 * Assaults (design 11.2): the first 25 minutes of play after the nation notices the player (they gather a fleet:
 * it gives the player time to train squads and lay down cogs), then at most one in
 * 20 minutes, only while the game is played (touched in the last 120 s). 3–5 longships, more the stronger the
 * town's own defence (a cannon counts 1, a squad at home 2; a ship more for every 3), four raiders a ship, so
 * the town's guns and squads save about half of it and the player's hands the rest. Sails show 60 s out (from
 * their waters). A beaten assault weakens the fort for 30 minutes (a ship and 4 of its garrison fewer). An
 * unreported assault is closed after 5 minutes, nothing lost. What it carries off is a raid's (RAID).
 */
export const ASSAULT = {
  first: 1500,
  every: 1200,
  lead: 60,
  shipsMin: 3,
  shipsMax: 5,
  defencePerShip: 3,
  raidersPerShip: 4,
  weakenFor: 1800,
  weakenShips: 1,
  weakenGarrison: 4,
  minGarrison: 8,
  staleAfter: 300,
} as const;
