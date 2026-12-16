// (Slice 04) The first half hour, guided: from the first roof to a fleet at sea, one plain thing at a time, each
// said on the note and shown where (Derek, 2026-12-15: "you should really hold your hand"):
//
//   stall        Build a stall (on the bar from the start; two Blocks, the town has no gold yet)
//   stall-empty  It has nothing to sell: an orchard's plot is pencilled on the ground, the Tree is pointed at
//   boat-mend    Mend your boat: the hammer over her on the sand, its price; short, the gold count is ringed
//   dock         Build a dock for your boat: the Dock pointed at, three pale squares in the water off the shore
//   dock-click   Click your dock (the dock card is Slice 05's; the click is the step)
//   yard-part    Build a shipyard: its four parts one at a time, each part's squares pale on the ground
//   yard-ship    Click the shipyard and build a ship
//   fleet-helm   Take the helm: your fleet follows you
//   sail-out     Sail to the nearest thing in the mist worth it (a wreck, a dead lighthouse)
//
// Read from the facts alone (./steps.ts `Facts`), like every step; no clock. Owner: Slice.

import halfLines from './half-hour.lines';
import type { Facts, Step, Target } from './steps';
import type { YardPart } from './yard-plan';

const item = (id: string): { ui: string } => ({ ui: `.lc-item[data-item="${id}"]` });
const BUILD: { ui: string } = { ui: '.lc-drawer-tab[data-drawer="build"], [role="tab"][data-drawer="build"]' };
const NATURE: { ui: string } = { ui: '.lc-drawer-tab[data-drawer="nature"], [role="tab"][data-drawer="nature"]' };
const GOLD: Target = { ui: '[data-ui="gold-open"]' };
const BLOCKS: readonly Target[] = [{ ui: '[data-ui="buy-blocks-1"]' }, { ui: '[data-ui="blocks-open"]' }];

/** The piece each yard part is built of. */
export const PART_PIECE: Readonly<Record<YardPart, 'dock' | 'house'>> = { slip: 'dock', quay: 'dock', shed: 'house', loft: 'house' };

const stallUp = (f: Facts): boolean => !!f.stall && f.stall.built > 0;
const selling = (f: Facts): boolean => !!f.stall && f.stall.earning > 0;
const pier = (f: Facts): boolean => f.boat.pier === true;
/** Her dock has been clicked (this sitting), or the step was taught before. */
const clicked = (f: Facts): boolean => f.seen.has('dock') || f.taught.has('dock-click');
/** The shipyard is what she is asked for now: her boat mended at her dock, the dock clicked, no yard yet. */
const yardAsked = (f: Facts): boolean => f.chapter >= 3 && f.boat.repaired && pier(f) && clicked(f) && f.yards === 0;

export const HALF_HOUR: readonly Step[] = [
  {
    id: 'stall',
    chapter: 2,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 2 && !!f.stall && f.stall.built === 0,
    done: stallUp,
    text: (f) => halfLines.line(f.inHand === 'stall' ? 'half.stall-put' : 'half.stall'),
    point: (f) => (f.inHand === 'stall' ? [{ world: 'beside' }] : [item('stall'), BUILD]),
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
    text: (f) => halfLines.line(f.inHand === 'tree' && f.plot === 'orchard' ? 'half.plant' : 'half.empty'),
    // (The plot's next square pale on the ground and pointed at; the Tree, or the Nature drawer's tab, ringed till in hand.)
    point: () => [{ world: 'plot' }],
    look: (f) => (f.inHand === 'tree' ? null : { ui: `${item('tree').ui}, ${NATURE.ui}` }),
  },
  {
    id: 'boat-mend',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && !f.boat.repaired && !f.atHelm,
    done: (f) => f.boat.repaired,
    text: (f) => (f.gold >= f.boat.cost ? halfLines.line('half.mend', { gold: f.boat.cost }) : halfLines.line('half.mend-short', { gold: f.boat.cost, short: Math.ceil(f.boat.cost - f.gold) })),
    point: (f) => (f.gold >= f.boat.cost ? [{ over: '[data-ui="sea-repair"]' }, { world: 'wreck' }] : [{ over: '[data-ui="sea-repair"]' }, GOLD]),
  },
  {
    // Asked again if her dock is taken up: never taught for good.
    id: 'dock',
    chapter: 3,
    kind: 'do',
    goal: true,
    again: true,
    when: (f) => f.chapter >= 3 && f.boat.repaired && !pier(f) && !f.atHelm,
    text: (f) =>
      f.inHand !== 'dock' ? halfLines.line('half.dock') : f.blocks < 1 ? halfLines.line('half.blocks', { n: 1 }) : f.gold < (f.dockGold ?? 0) ? halfLines.line('half.dock-gold', { gold: f.dockGold ?? 0 }) : halfLines.line('half.dock-put'),
    // (The pale squares on the water at once, the Dock ringed on the bar till it is in hand.)
    point: (f) => (f.inHand === 'dock' && f.blocks < 1 ? BLOCKS : f.inHand === 'dock' && f.gold < (f.dockGold ?? 0) ? [GOLD] : [{ world: 'pier' }]),
    look: (f) => (f.inHand === 'dock' ? null : { ui: `${item('dock').ui}, ${BUILD.ui}` }),
  },
  {
    id: 'dock-click',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.chapter >= 3 && f.boat.repaired && pier(f) && !f.atHelm && f.yards === 0,
    done: (f) => f.seen.has('dock'),
    text: () => halfLines.line('half.dock-click'),
    point: () => [{ world: 'dock' }],
  },
  {
    // The shipyard's four parts in turn: the part's squares pale on the ground, its piece on the bar pointed at;
    // Blocks or gold short, where to get them. Asked each time (a part taken up is asked again).
    id: 'yard-part',
    chapter: 3,
    kind: 'do',
    goal: true,
    again: true,
    when: (f) => yardAsked(f) && !f.atHelm && !!f.yard?.part,
    text: (f) => {
      const y = f.yard!;
      const piece = PART_PIECE[y.part!];
      if (f.inHand === piece && y.short > 0) return halfLines.line('half.blocks', { n: y.short });
      if (f.inHand === piece && piece === 'dock' && f.gold < (f.dockGold ?? 0)) return halfLines.line('half.dock-gold', { gold: f.dockGold ?? 0 });
      return halfLines.line(`half.${y.part!}`);
    },
    point: (f) => {
      const y = f.yard!;
      const piece = PART_PIECE[y.part!];
      if (f.inHand === piece && y.short > 0) return BLOCKS;
      if (f.inHand === piece && piece === 'dock' && f.gold < (f.dockGold ?? 0)) return [GOLD];
      return [{ world: 'part' }];
    },
    // (The part's squares pale on the ground at once, its piece ringed on the bar till it is in hand.)
    look: (f) => (!f.yard?.part || f.inHand === PART_PIECE[f.yard.part] ? null : { ui: `${item(PART_PIECE[f.yard.part]).ui}, ${BUILD.ui}` }),
  },
  {
    id: 'yard-ship',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.yards > 0 && f.ships === 0 && !f.atHelm,
    done: (f) => f.ships > 0,
    text: () => halfLines.line('half.ship'),
    point: () => [{ world: 'yard' }],
  },
  {
    // Her new ship launched: the helm, and the fleet follows. (At a helm nothing is said: Platform 07.)
    id: 'fleet-helm',
    chapter: 3,
    kind: 'do',
    goal: true,
    when: (f) => f.ships > 0 && f.boat.repaired && !f.atHelm && !f.seen.has('helm'),
    done: (f) => f.seen.has('helm'),
    text: () => halfLines.line('half.helm'),
    point: () => [{ over: '[data-ui="sea-helm"]' }, { over: '[data-ui="pier-helm"]' }],
  },
  {
    // Out at sea: the nearest thing worth sailing to. Said ashore; the logbook keeps it.
    id: 'sail-out',
    chapter: 3,
    kind: 'standing',
    goal: true,
    when: (f) => f.ships > 0 && (f.seen.has('helm') || f.taught.has('fleet-helm')) && !!f.sailTo,
    done: (f) => f.seen.has('relit') || f.chapter > 3,
    text: (f) => halfLines.line(f.sailTo === 'wreck' ? 'half.sail-wreck' : f.sailTo === 'beacon' ? 'half.sail-beacon' : 'half.sail-find'),
  },
];

/** The goal line of chapters 1 to 3 (src/ui/lights/words.ts `goalWords`). */
export function halfGoal(chapter: number): string {
  return halfLines.line(chapter <= 1 ? 'half.goal-1' : chapter === 2 ? 'half.goal-2' : 'half.goal-3');
}
