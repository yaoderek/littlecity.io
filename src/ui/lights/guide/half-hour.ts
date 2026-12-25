// (Slice 04) The first half hour, guided: from the first roof to a fleet at sea, one plain thing at a time, each
// said on the note and shown where (Derek, 2026-12-15: "you should really hold your hand"):
//
// (Slice 04b) In Derek's order, 2026-12-15: "you start off, place the house down, then place another house down, then
// it tells you … check the almanac … then … your first mission is to mend the boat … 'To earn gold, place down a
// market stall somewhere' … 'the stall has nothing to sell. Build an orchard'":
//
//   house-2      Place another house (the first is the roof step's, ./steps.ts)
//   almanac      Check the Almanac: each new building pays gold and Blocks (its button on the right, pulsing)
//   missions     These are your missions: the first, mend your boat (its line in the Missions ringed)
//   stall        Not enough gold: place a market stall anywhere (the Stall ringed; no house needed near it)
//   stall-empty  It has nothing to sell: build an orchard (its plot pencilled by the stall, the Tree pointed at)
//   bread-field  (Slice 04e) While the mend's gold comes in: bake bread for your stall. A field (four Garden squares for
//   bread-mill   one Block), a Windmill beside it, a bakery (a House right beside the Windmill), each part's squares
//   bread-bakery pale on the ground where the chain fits by her stall (./bread-plan.ts), its piece pointed at
//   bread-sold   Her stall sells bread: a loaf pays more than an apple (read once)
//   boat-mend    Mend your boat: the hammer over her on the sand, its price; short, the gold count is ringed
//   set-sail     (Home 32) The mended boat is her ship: take the helm, sail (Derek, 2026-12-24: "out and about sailing"
//                within five minutes, one purchase before the sea). No dock, shipyard, tree or Almanac page is asked for first
//   bring-home   (Home 32) Out there: the nearest wreck or dead lighthouse, till she has brought something back
//   more         Home again: build what the Almanac shows (Blocks, gold, new buildings), or explore
//   fell         Short of the Blocks a dock and a shipyard take: hover a tree and click it to chop it down
//   dock         Build a dock for your boat: the Dock pointed at, three pale squares in the water off the shore
//   yard-part    (Sea 24) Build a shipyard: four Docks, two by two, out from the shore, their squares pale on the water
//   yard-ship    Click the shipyard and build a ship
//   fleet-helm   Her first ship launched: click her and take the helm (Home 30: hers, whoever has steered the first boat)
//   yard-grow    (Sea 24) Grow your shipyard: a small house behind its slip (the cog, upgrades to level 2), its
//                squares pale on the ground; the tiers after it are the yard card's to tell
//   sail-out     Sail to the nearest thing in the mist worth it (a wreck, a dead lighthouse)
//
// Read from the facts alone (./steps.ts `Facts`), like every step; no clock. Owner: Slice.

import { SHIPS } from '@/empire/lights/sea/tuning';
import { rateNumber } from '../words';
import { EARNER_PIECE, type Earner } from './earner-plan';
import earnLines from './earn.lines';
import halfLines from './half-hour.lines';
import yardLines from '../yard.lines';
import sailLines from './setsail.lines';
import fellLines from '../fell.lines';
import orchardLines from './orchard.lines';
import start from './start.lines';
import bread from '@/life/lights/home/bread/bread.lines';
import type { BreadPart } from './bread-plan';
import type { Facts, Step, Target } from './steps';
import type { YardPart } from './yard-plan';
import { item } from './item';

const GOLD: Target = { ui: '[data-ui="gold-open"]' };
const BLOCKS: readonly Target[] = [{ ui: '[data-ui="buy-blocks-1"]' }, { ui: '[data-ui="blocks-open"]' }];

/** The piece each yard part is built of. */
export const PART_PIECE: Readonly<Record<YardPart, 'dock' | 'house'>> = { slip: 'dock', shed: 'house', long: 'dock', quay: 'dock', loft: 'house', works: 'house' };

const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
const ALMANAC: Target = { ui: '[data-ui="almanac-open"]' };
/** (Slice 04b) The second house is up: two of hers, or the first shape found (a second Block set beside or on top). */
export const twoHouses = (f: Facts): boolean => (f.houses ?? 0) >= 2 || f.shapes > 0 || f.chapter >= 3;
/** (Slice 04b) The Almanac has been looked in (this sitting, or the step taught before). */
const almanacSeen = (f: Facts): boolean => f.seen.has('almanac') || f.taught.has('almanac');
/** (Slice 04b) The mend has been asked for: its mission (or the hammer over her) clicked, or the step taught before. */
const mendAsked = (f: Facts): boolean => f.seen.has('mend') || f.taught.has('missions');
/** (Slice 04b) Before the stall: the mend asked, gold short, nothing earning yet. */
const beforeStall = (f: Facts): boolean => !f.boat.repaired && f.gold < f.boat.cost && !stallUp(f) && f.chapter <= 2;
const selling = (f: Facts): boolean => !!f.stall && f.stall.earning > 0;
/** (Slice 04c) She has had a tree felled: this sitting, or the step taught before. */
export const felled = (f: Facts): boolean => f.seen.has('felled') || f.taught.has('fell');
const pier = (f: Facts): boolean => f.boat.pier === true;
/**
 * (Slice 04f) She has had her dock: it stands, or the step was done before (taught), or she has a yard.
 * Derek, 2026-12-16: "a player built a dock, then deleted the old dock and the boat, and the tutorial says build another
 * dock in the same spot". A dock taken up never asks for it again. (Home 32) It is asked for after her first sail: her
 * mended boat lies afloat off the landing and is hers to steer with no dock at all.
 */
export const docked = (f: Facts): boolean => pier(f) || f.taught.has('dock') || f.yards > 0;
/** (Slice 04d) She has set sail and explored: sailed out some way or found something (this sitting), or the step was taught before. */
export const sailed = (f: Facts): boolean => f.seen.has('sailed') || f.taught.has('set-sail');
/** (Home 32) She has come back with something: a wreck's chest, a find, a light lit (this sitting, or an earlier one). */
export const broughtBack = (f: Facts): boolean => f.seen.has('brought') || f.seen.has('relit') || f.taught.has('bring-home') || f.taught.has('yard-part') || f.yards > 0;
/** (Home 32) What is built next is asked for: she has sailed out and brought something back (or nothing lies out there). */
export const homeAgain = (f: Facts): boolean => f.boat.repaired && sailed(f) && (broughtBack(f) || f.sailTo === null);
/** The shipyard is what she is asked for now: home again, her dock had, no yard yet. */
const yardAsked = (f: Facts): boolean => f.chapter >= 3 && homeAgain(f) && docked(f) && f.yards === 0;
/** (Home 32) The Blocks a dock and the first shipyard take (three Docks, then four). */
const NEXT_BLOCKS = 7;
/**
 * (Slice 04e) The bread chain is asked for: after the orchard sells, in the wait for the mend's gold (like the felling).
 * Never once the mend is paid for or due (Derek: bread is a second earner, never a gate): the ship's steps lead then,
 * and the Missions keep the line (a tap on it says the part wanted).
 */
const breadAsked = (f: Facts, part: BreadPart): boolean =>
  f.orchards > 0 && (selling(f) || f.chapter >= 3) && !f.boat.repaired && f.gold < f.boat.cost && !f.atHelm && f.bread?.part === part;
/** (Slice 04e) This part of the bread chain stands (and every one before it). */
export const breadPast = (f: Facts, part: BreadPart): boolean => {
  const now = f.bread?.part;
  if (!f.bread) return false;
  return now === null || ['field', 'mill', 'bakery'].indexOf(now!) > ['field', 'mill', 'bakery'].indexOf(part);
};
/** (Slice 04e) One part's step: its note till the piece is in hand, then where it goes (or the Blocks it is short). */
function breadStep(id: string, part: BreadPart, piece: 'garden' | 'windmill' | 'house', ask: 'bread.field' | 'bread.mill' | 'bread.bakery', put: 'bread.field-put' | 'bread.mill-put' | 'bread.bakery-put'): Step {
  return {
    id,
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => breadAsked(f, part),
    done: (f) => breadPast(f, part),
    text: (f) => (f.inHand !== piece ? bread.line(ask) : (f.bread?.short ?? 0) > 0 ? halfLines.line('half.blocks', { n: f.bread!.short }) : bread.line(put)),
    // (The part's squares pale on the ground at once; its piece, or its drawer's tab, ringed with the hand till in hand.)
    point: (f) => (f.inHand === piece && (f.bread?.short ?? 0) > 0 ? BLOCKS : [{ world: 'bread' }]),
    look: (f) => (f.inHand === piece ? null : item(piece)),
  };
}

/** (Home 30) She waits for gold with nothing else to build: the boat's mend, once bread sells; then the first ship's, her yard standing. */
export const waitsForGold = (f: Facts): boolean =>
  (!f.boat.repaired && f.gold < f.boat.cost && f.orchards > 0 && !!f.bread && f.bread.part === null) || (f.yards > 0 && f.ships === 0 && f.gold < SHIPS.skiff.price);
/** (Home 30) She has it already (a shop; a second of the others). */
export const earnerUp = (f: Facts, kind: Earner): boolean => (kind === 'shop' ? (f.shops ?? 0) >= 1 : kind === 'stall' ? (f.stall?.built ?? 0) >= 2 : (f.bakeries ?? 0) >= 2);
/** (Home 30) One thing that earns more, offered in a wait: what it adds is said till it stands. */
function earnStep(kind: Earner): Step {
  const piece = EARNER_PIECE[kind];
  return {
    id: `earn-${kind}`,
    chapter: 3,
    kind: 'do',
    goal: true,
    again: true,
    when: (f) => waitsForGold(f) && !f.atHelm && f.earn?.kind === kind,
    done: (f) => earnerUp(f, kind),
    text: (f) => (f.inHand !== piece ? earnLines.line(`earn.${kind}`, { n: rateNumber(f.earn?.gain ?? 0) }) : (f.earn?.short ?? 0) > 0 ? halfLines.line('half.blocks', { n: f.earn!.short }) : earnLines.line(`earn.${kind}-put`, { n: rateNumber(f.earn?.gain ?? 0) })),
    // (The stall goes anywhere: no squares.)
    point: (f) => (f.inHand === piece && (f.earn?.short ?? 0) > 0 ? BLOCKS : kind === 'stall' ? (f.inHand === piece ? [] : [item(piece)]) : [{ world: 'earn' }]),
    look: (f) => (f.inHand === piece ? null : item(piece)),
  };
}

/** (Sea 24) Her shipyard has grown past its first tier (its next part is no longer the small house). */
export const yardGrown = (f: Facts): boolean => f.yards > 0 && !!f.yard && f.yard.part !== 'shed' && (f.yard.tier ?? 2) >= 2;
/** (Sea 28) Her shipyard is as big as it grows. */
export const yardTop = (f: Facts): boolean => f.yards > 0 && !!f.yard && f.yard.part === null;

/** (Sea 28) What each part's step asks, in words: the slip's missing Dock, or the part grown onto the yard. */
const YARD_ASK = { slip: 'yard.mend', shed: 'yard.grow-house', long: 'yard.grow-dock', quay: 'yard.grow-dock', loft: 'yard.grow-house', works: 'yard.grow-house' } as const;
/** (Sea 40) The Iron City is hers and her yard is whole but for its iron works: that is asked for. */
export const worksAsked = (f: Facts): boolean => f.yards > 0 && f.yard?.part === 'works';
/** (Sea 40) Her yard has its iron works and she has no ironclad yet: she is to build one. */
export const ironcladAsked = (f: Facts): boolean => (f.yard?.tier ?? 0) >= 6 && f.ironclad !== true;
/**
 * (Sea 28) A yard step's note: its ask till the piece is in hand; in hand, the Blocks it is short, else that one click
 * on a pale square lays the whole part; nowhere beside the yard for it, that plainly.
 */
function yardSaid(f: Facts, ask: Parameters<typeof yardLines.line>[0]): string {
  const y = f.yard;
  if (!y?.part) return yardLines.line(ask);
  if (y.cramped) return yardLines.line('yard.cramped');
  if (f.inHand !== PART_PIECE[y.part]) return yardLines.line(ask);
  return y.short > 0 ? halfLines.line('half.blocks', { n: y.short }) : yardLines.line('yard.put');
}
/** (Sea 28) Where a yard step points: its part's pale squares (the yard itself when none fit), or the Blocks short. */
function yardPoint(f: Facts): readonly Target[] {
  const y = f.yard;
  if (!y?.part) return [];
  if (y.cramped) return [{ world: 'yard' }];
  if (f.inHand === PART_PIECE[y.part] && y.short > 0) return BLOCKS;
  return [{ world: 'part' }];
}
/** (Sea 28) The piece a yard step wants, ringed on the bar till it is in hand. */
function yardLook(f: Facts): { ui: string } | null {
  const part = f.yard?.part;
  return !part || f.yard?.cramped || f.inHand === PART_PIECE[part] ? null : item(PART_PIECE[part]);
}

/** (Home 30) The steps that ask for a click on something of the town's: done with nothing in hand (../index.ts puts the piece away). */
export const CLICKS_TOWN: ReadonlySet<string> = new Set(['fell', 'set-sail', 'bring-home', 'yard-ship', 'fleet-helm', 'yard-ironclad']);

/** (Home 30) She has had the helm of a ship from her yard: this sitting, or the step taught before (an older save's: any helm). */
const shipHelmed = (f: Facts): boolean => f.seen.has('ship-helm') || f.taught.has('fleet-helm');

/** What lies out there, in words: the wreck, the dead lighthouse, or something. */
const sailWords = (f: Facts): string => halfLines.line(f.sailTo === 'wreck' ? 'half.sail-wreck' : f.sailTo === 'beacon' ? 'half.sail-beacon' : 'half.sail-find');

export const HALF_HOUR: readonly Step[] = [
  {
    id: 'house-2',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 2 && !twoHouses(f),
    done: twoHouses,
    text: (f) => start.line(f.inHand === 'house' ? 'start.house-2' : 'start.house-2-pick'),
    // (Both squares: beside the first, and its top.)
    point: (f) => (f.inHand === 'house' ? [{ world: 'second' }] : [item('house')]),
  },
  {
    id: 'almanac',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter === 2 && twoHouses(f) && !almanacSeen(f),
    done: almanacSeen,
    text: () => start.line('start.almanac'),
    point: () => [ALMANAC],
  },
  {
    // "These are some of your missions": the first, the mend, ringed in the Missions on the right. A click on it (or
    // on the hammer over her) with too little gold is the next step's.
    id: 'missions',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => almanacSeen(f) && beforeStall(f) && !mendAsked(f),
    done: (f) => mendAsked(f) || f.boat.repaired || stallUp(f),
    text: () => start.line('start.missions'),
    point: () => [{ ui: '[data-ui="missions"] [data-todo="mend"]' }, { ui: '[data-ui="missions"]' }, { ui: '[data-ui="missions-open"]' }],
  },
  {
    // "To earn gold, place down a market stall somewhere. It doesn't have to be next to the house." Anywhere.
    id: 'stall',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 2 && !!f.stall && f.stall.built === 0 && mendAsked(f) && !f.boat.repaired,
    done: stallUp,
    text: (f) => start.line(f.inHand === 'stall' ? 'start.stall-put' : 'start.stall'),
    point: (f) => (f.inHand === 'stall' ? [] : [item('stall')]),
  },
  {
    // An orchard: its plot pencilled on the ground beside her houses (./index.ts pencils it as this note comes up),
    // the Tree pointed at, then each square of the plot in turn. Passes when the stall sells.
    id: 'stall-empty',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => stallUp(f) && !selling(f) && f.orchards === 0,
    done: (f) => selling(f) || f.orchards > 0,
    // (Slice 04f) Derek, 2026-12-16: "the fact that you need to place the trees one square apart for it to count as an
    // orchard" was not said, and the Tree was not shown once the Nature tab was open. Said now; and every tree's square is
    // pale on the plot (./index.ts), the next one marked, and the hand goes from the tab to the Tree once it shows.
    text: (f) => orchardLines.line(f.inHand === 'tree' && f.plot === 'orchard' ? 'orchard.plant' : 'orchard.how'),
    // (The plot's next square pale on the ground and pointed at; the Tree, or the Nature drawer's tab, ringed till in hand.)
    point: () => [{ world: 'plot' }],
    look: (f) => (f.inHand === 'tree' ? null : item('tree')),
  },
  // (Slice 04e) Derek, 2026-12-16: "Add the windmill and farm mechanics … the same progression mechanics as the early game
  // everywhere", one plain step at a time: the field, the Windmill, the bakery; then, once, that bread sells.
  breadStep('bread-field', 'field', 'garden', 'bread.field', 'bread.field-put'),
  breadStep('bread-mill', 'mill', 'windmill', 'bread.mill', 'bread.mill-put'),
  breadStep('bread-bakery', 'bakery', 'house', 'bread.bakery', 'bread.bakery-put'),
  {
    id: 'bread-sold',
    chapter: 3,
    kind: 'read',
    when: (f) => !!f.bread?.sold && !f.atHelm,
    text: () => bread.line('bread.sold'),
  },
  // (Home 30) The director, 2026-12-24: the two long waits for gold each have something to build that shortens them.
  earnStep('shop'),
  earnStep('stall'),
  {
    id: 'boat-mend',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => (f.chapter >= 3 || (mendAsked(f) && stallUp(f) && f.gold >= f.boat.cost)) && !f.boat.repaired && !f.atHelm,
    done: (f) => f.boat.repaired,
    text: (f) => (f.gold >= f.boat.cost ? halfLines.line('half.mend', { gold: f.boat.cost }) : halfLines.line('half.mend-short', { gold: f.boat.cost, short: Math.ceil(f.boat.cost - f.gold) })),
    point: (f) => (f.gold >= f.boat.cost ? [{ over: '[data-ui="sea-repair"]' }, { world: 'wreck' }] : [{ over: '[data-ui="sea-repair"]' }, GOLD]),
  },
  {
    // (Slice 04d) Derek, 2026-12-16: "Set sail and get exploring!" (Home 32, Derek, 2026-12-24: "repairing the boat should
    // be good enough, buying ships can be later") The moment she is mended: her boat pointed at (Sea 27: a click on her
    // takes the helm). At the helm nothing is said (Platform 07); the Missions keep the line till she has sailed out some
    // way or found something.
    id: 'set-sail',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.boat.repaired && !f.atHelm && f.yards === 0 && !sailed(f),
    done: sailed,
    text: () => sailLines.line('setsail.note'),
    // (Sea 46) The hand taps on her hull from the moment she floats, "Take the helm" over it: no note to read.
    hand: () => sailLines.line('setsail.helm'),
    point: () => [{ world: 'boat' }],
  },
  {
    // (Home 32) Out, but home with nothing yet: the nearest thing worth sailing to, her boat pointed at. Then the dock and
    // the shipyard are asked for.
    id: 'bring-home',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.boat.repaired && sailed(f) && !broughtBack(f) && !!f.sailTo && !f.atHelm,
    done: broughtBack,
    text: sailWords,
    point: () => [{ world: 'boat' }],
  },
  {
    // (Slice 04c) Derek, 2026-12-15: "After building the orchard, the next note should be: build the [buildings] in
    // the Almanac to get more Blocks and gold and unlock the next set of buildings to build. Or explore and find
    // out." (Home 32) Once she is home from her first sail: before it nothing leads away from the sea. Read, or passed by
    // opening the Almanac.
    id: 'more',
    // (Chapter 2's: an empire opened later without the guide's memory has it taught already.)
    chapter: 2,
    kind: 'read',
    when: (f) => homeAgain(f) && f.yards === 0 && !f.yardGone && !f.atHelm && !f.seen.has('almanac-more'),
    done: (f) => f.seen.has('almanac-more'),
    text: () => start.line('start.more'),
    point: () => [ALMANAC],
  },
  {
    // (Slice 04c) "Add felling a tree to missions". (Home 32) Once she is home from her first sail and short of the Blocks
    // her dock and shipyard take. The nearest tree she may fell is pointed at. Done the moment one is felled.
    id: 'fell',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => homeAgain(f) && f.yards === 0 && !f.yardGone && f.blocks < NEXT_BLOCKS && !felled(f) && !f.atHelm,
    done: felled,
    // (Home 17) Derek, 2026-12-18: "Trees should show an axe icon when you hover over them; if you click them it chops
    // down the tree with the axe icon cutting it down." A left-click with nothing in hand (or Auto) chops it down. The
    // hand on the nearest tree she may fell.
    text: () => fellLines.line('fell.hint'),
    point: () => [{ world: 'tree' }],
  },
  {
    // (Slice 04f) Done for good once her dock stands: a dock taken up is never asked for again (`docked`).
    id: 'dock',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && homeAgain(f) && !docked(f) && !f.atHelm,
    done: (f) => f.boat.repaired && pier(f),
    text: (f) =>
      f.inHand !== 'dock' ? halfLines.line('half.dock') : f.blocks < 1 ? halfLines.line('half.blocks', { n: 1 }) : halfLines.line('half.dock-put'),
    // (The pale squares on the water at once, the Dock ringed on the bar till it is in hand.) (Slice 04b) The Dock's
    // gold is its price on the bar, like any priced piece: no note of its own.
    point: (f) => (f.inHand === 'dock' && f.blocks < 1 ? BLOCKS : [{ world: 'pier' }]),
    look: (f) => (f.inHand === 'dock' ? null : item('dock')),
  },
  {
    // (Sea 28) A shipyard of hers taken up (every Dock of its slip): said once, plainly.
    id: 'yard-gone',
    chapter: 3,
    kind: 'read',
    again: true,
    when: (f) => f.yardGone === true && !f.atHelm,
    text: () => yardLines.line('yard.gone'),
  },
  {
    // (Sea 24) The first shipyard: four Docks out from the shore, their squares pale on the water, the Dock on the bar
    // pointed at; Blocks short, where to get them. Asked each time (a Dock taken up is asked again). (Sea 28) Only while
    // no yard of hers stands: never again once one does, whatever is built beside it.
    id: 'yard-part',
    chapter: 3,
    kind: 'do',
    goal: true,
    again: true,
    when: (f) => yardAsked(f) && !f.atHelm && !!f.yard?.part,
    text: (f) => yardSaid(f, 'yard.slip'),
    point: yardPoint,
    // (The part's squares pale on the ground at once, its piece ringed on the bar till it is in hand.)
    look: yardLook,
  },
  {
    // (Sea 28) Her yard's next part while it is under way (some of it laid; Home 30: of itself only till the yard has grown
    // once, for after that any shape does and the yard says so), or its slip missing a Dock: this yard's
    // squares, never a new yard's. Also what a tap on Missions' "Grow your shipyard", or the yard card's "Show me", says
    // and points at for any tier (./todo.ts, ../shipyard.ts).
    id: 'yard-next',
    chapter: 3,
    kind: 'do',
    again: true,
    when: (f) => f.yards > 0 && !f.atHelm && !!f.yard?.part && (f.yard.part === 'slip' || (f.yard.begun === true && (f.yard.tier ?? 1) < 2)),
    text: (f) => yardSaid(f, f.yard?.part ? YARD_ASK[f.yard.part] : 'yard.grow'),
    point: yardPoint,
    look: yardLook,
  },
  earnStep('bakery'),
  {
    id: 'yard-ship',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.yards > 0 && f.ships === 0 && !f.atHelm && (f.yard?.tier ?? 1) > 0,
    done: (f) => f.ships > 0,
    // (Home 30: two minutes of "build a ship" with none she could pay for: what the least of them costs, and how much is still to come.)
    text: (f) => (f.gold >= SHIPS.skiff.price ? halfLines.line('half.ship') : halfLines.line('half.ship-short', { gold: SHIPS.skiff.price, short: Math.ceil(SHIPS.skiff.price - f.gold) })),
    point: () => [{ world: 'yard' }],
  },
  {
    // Her new ship launched: the helm, and the fleet follows. (At a helm nothing is said: Platform 07.)
    id: 'fleet-helm',
    chapter: 3,
    kind: 'do',
    goal: true,
    // (Sea 34) Once she is afloat: while her ship was still on the slip this pointed at the first boat.
    when: (f) => (f.afloat ?? f.ships) > 0 && f.boat.repaired && !f.atHelm && !shipHelmed(f),
    // (A second ship, or a yard grown without it: she is past it.)
    done: (f) => shipHelmed(f) || f.ships > 1 || (f.ships > 0 && yardGrown(f)),
    text: () => halfLines.line('half.helm'),
    point: () => [{ world: 'ship' }],
  },
  {
    // (Sea 24) Derek, 2026-12-16: "if you build [an upgrade to your shipyard] then you have access to more". Once her
    // ship is out and her helm taken: the small house behind the slip, its squares pale on the ground (the rules'
    // `Yard.grow`), the House pointed at. Done the moment the yard is past its first tier, by any route. (Sea 28) The
    // tiers after it: Missions keep "Grow your shipyard" and a tap on it, or the yard card's "Show me", shows them.
    id: 'yard-grow',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.yards > 0 && f.ships > 0 && shipHelmed(f) && f.yard?.part === 'shed' && !f.atHelm,
    done: yardGrown,
    text: (f) => yardSaid(f, 'yard.grow-house'),
    point: yardPoint,
    look: yardLook,
  },
  {
    // (Sea 40) The Iron City is hers: an iron works beside the yard, its squares pale on the ground.
    id: 'yard-iron-works',
    // (Late in the story: never counted as taught by an empire opened at chapter 4 or later.)
    chapter: 9,
    kind: 'do',
    goal: true,
    when: (f) => worksAsked(f) && !f.atHelm,
    done: (f) => (f.yard?.tier ?? 0) >= 6,
    text: (f) => yardSaid(f, 'yard.grow-works'),
    point: yardPoint,
    look: yardLook,
  },
  {
    // (Sea 40) And in it, the ironclad: the yard pointed at (its card has her price in gold and Blocks).
    id: 'yard-ironclad',
    chapter: 9,
    kind: 'do',
    goal: true,
    when: (f) => ironcladAsked(f) && !f.atHelm,
    done: (f) => f.ironclad === true,
    text: () => yardLines.line('yard.build-ironclad'),
    point: () => [{ world: 'yard' }],
  },
  {
    // Out at sea: the nearest thing worth sailing to. Said ashore; the logbook keeps it.
    id: 'sail-out',
    chapter: 3,
    kind: 'standing',
    goal: true,
    when: (f) => f.ships > 0 && shipHelmed(f) && !!f.sailTo,
    done: (f) => f.seen.has('relit') || f.chapter > 3,
    text: sailWords,
  },
];

/** The goal line of chapters 1 to 3 (src/ui/lights/words.ts `goalWords`). */
export function halfGoal(chapter: number): string {
  return halfLines.line(chapter <= 1 ? 'half.goal-1' : chapter === 2 ? 'half.goal-2' : 'half.goal-3');
}
