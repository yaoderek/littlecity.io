// Empire's interface, "The lights went out" (design 4, 7, 13; CONTRACTS Stage 1). Owner: Interface.
//
// ../interface.ts makes one of these only when it is given an Empire (`host.lights`); every Empire path of
// the interface hangs off it, so with none Free build is exactly as it was. What it puts on the screen is
// what the design allows and no more: the count at the top right (./count.ts), the two small cards it opens
// (./cards.ts), the Blocks count and the special pieces' prices on the tray (./tray.ts). The player's hand
// goes through the Empire (./gate.ts); a click is first the town's (./town.ts).

import { isWhole } from '@/core/whole';
import type { Game } from '@/app/game';
import { track } from '@/app/analytics';
import { createMilestones } from './milestones';
// Voyage (Stage 2, marked): the finds' pills and names placed through the helm's eye while it draws.
import { seenOnScreen } from '@/life/lights/sea/eye';
import type { LifeStage } from '@/life/api';
import { t } from '@/i18n';
import type { Tray } from '../tray';
import type { Empire } from './api';
import { plotPaysOf } from './recipes';
import { createAwayTag, createGoldCard, type Card } from './cards';
import filmLines from '@/life/lights/films/films.lines';
import { filmsSeen, playAgain } from '@/life/lights/films/films.show';
import { pencilEntry } from '@/life/lights/shore/pencil.system';
import { createCount, type Count } from './count';
import { keptSquare, lightsGame, litColumn, type LightsRefusal } from './gate';
import { createDiscoveryNames, type DiscoveryNames } from './names';
import { NAME_FOR } from '@/life/lights/discovery.system';
import { createFindsUi, type FindsSource, type FindsUi } from './finds';
import { flyTargets, townGather, townTakes, townTap, type Ray } from './town';
import type { Vec3 } from '@/core/mat4';
import type { CameraPose } from '@/render/api';
import { flatStart, mapEnter } from '@/render/sea/plan';
import { createLightsTray, type LightsTray } from './tray';
import { noBlocksText, outOfBlocks, shortText } from './short';
import { createFirePill, type FirePill } from './fire';
import { createFirelight, type Firelight } from './firelight';
import { createPencilPicture } from './pencil';
import { createTakeBack, wentBetween, type Standing, type TakeBack } from './take-back';
import { createKeysTag, noRoom, turnEdits, turnsStanding, turnWord, type KeysTag } from './turn';
import { AXE_CURSOR, createFelling, isAxeCursor, type Picker } from './fell';
import { LIGHTHOUSE_REACH, SMALL_REACH, type Light } from '@/empire/light';
import { setClaimLook } from '@/render/claim';
import { KINDS, type Kind } from '@/core/kinds';
import type { FireEmpire } from '@/life/lights/shore/fire';
import { chapterPlayable, goldText, POWER_OF_TOOL } from './words';
import { aboardOn } from '@/life/lights/settlers.system';
import { mendQuote } from '@/life/lights/raid/defence.system';
import { createTownsUi, metTownNear, type TownsSource, type TownsUi } from './towns';
import { createRaidUi, type RaidUi } from './raid';
import { createRaidToolsUi, type RaidToolsUi } from './raid-tools';
import { createFleetLessonUi, type FleetLessonUi } from './fleet-lesson';
import toolLines from '@/life/lights/fighting/tools/tools.lines';
import { createRaidMark, type RaidMark } from './raid-mark';
import { createFightMark, type FightMark } from './fight-mark';
import { awayOf } from '@/life/lights/fighting/mate/away';
import seaLines from '@/life/lights/sea/sea.lines';
import phoneLines from './phone/phone.lines';
import { raidPlaceOf } from '@/life/lights/raid/kept';
import { edgeOf } from '@/life/lights/sea/fight-view';
import { leaveJob } from '@/life/lights/view';
import { lookAt } from '@/life/lights/sea/chart/goals';
import { seaOf } from '@/life/lights/sea/show';
import { createMendCursor } from './mend';
import { createGivesBack, createShownBlocks, type Cards } from './blocks-shown';
import { blockCardsNow, goldComing, onBlockCards, onCoinsLanded, onStarsLanded } from '@/life/lights/gold.system';
import { MAP_MARK_EVENT } from '../nav';
import { drawerOf, isMischiefTool, type ItemId } from '../pieces';
import { addTapTargets, hitSphere, tapTargetAt, type TapTarget } from '@/life/lights/taps';
import { createGuide, type Guide, type GuideSource } from './guide';
// Home 42: the Missions (./missions), and a Discovery as Free build's unlock moment (../unlock.ts).
import { createMissions, type Missions } from './missions/missions';
import type { OpenStop } from './guide/todo';
import './logbook.css';
import { momentOf } from '@/life/lights/sound/hooks';
// Look 04: the town on a phone (./phone/phone.ts).
import { THUMB } from './phone/look';
import { createPhone, type Phone } from './phone/phone';
// Slice 04b: the Almanac back, on the right above the Missions (./almanac.ts).
import { createAlmanac, piecesOf, type Almanac } from './almanac';
import { seasonNow } from './season';
// Slice 04c: the block kinds come to the bar with the Almanac's buildings.
import { contentOf } from '@/empire/lights/shared/content';
import blockKinds, { WITH } from '@/life/lights/home/block-kinds/block-kinds.rules';
import { createNewBlocks } from './new-block';
import { createMarketUi, type MarketUi } from './works/market-ui';
import { standardAt } from '@/life/lights/home/charter/charter.show';
import type { Harbourside } from '@/empire/lights/home/great-sites';
import { greatInHand } from '@/life/lights/home/great/great.show';
import { harboursideOf } from '@/life/lights/home/great/harbourside';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { REALM_ID, realmStep } from './guide/realm-todo';
import { NEXT_ID } from './guide/todo';
import { createCharterUi, type CharterUi } from './works/charter-ui';
import { createGreatUi, type GreatUi } from './works/great-ui';
import { createRunwayUi, type RunwayUi } from './runway/runway-ui';
import { createAttackAlert, type AttackAlert } from './works/attack-alert';
import { landingOf } from '@/life/lights/empire';
import { automendRow, createMendingUi, type MendingUi } from './works/mending-ui';
import { safeRow, safetyNow, safeText } from './works/safe-row';
import { createRouteAlert, type RouteAlert } from './works/route-alert';
import { createHarbourMission, HARBOUR_ROW, type HarbourMission } from './harbour-mission';
import { createGunOffers, type GunOffers } from './works/gun-offer';
import { createTellsUi, type TellsUi } from './works/tells-ui';
import { createRoadsUi, type RoadsUi } from './works/roads-ui';
import { STEP } from '@/empire/lights/home/tuning';
import blockworksLines from './works/blockworks.lines';
import { createWorksUi, type WorksUi } from './works/works-ui';
import logbookLines from './logbook.lines';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import moodLines from '@/life/lights/towns/mood/mood.lines';
import { createUnlockNotes, type UnlockNotes } from '../unlock';
import { celebrate } from '@/life/feedback/celebrate';
import { FEEDBACK } from '@/style/animation';
import type { GuideEntry } from '@/guide/entries';
import type { TownView } from '@/render/api';
import { el } from '../dom';
import { rightTapAt } from './dock';
import { blockIcon } from './block-icon';
import { COIN } from './count';
import { discoveryName } from './names';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import { createPlaces, paint, type PlaceId } from '@/life/lights/frame/places';
import frameLines from '@/life/lights/frame/frame.lines';
import { canvasBox, holds, shows, stillBox } from '@/life/lights/boxes';
import { bumpHelm, helmTarget } from '@/life/lights/frame/helm-column';
import { myTurn } from '@/life/standing';

/** A met survivor town answers a click within this many columns of its middle (its clearing is 12). */
const TOWN_TAP = 8;
import type { Ray as ViewRay } from '@/render/api';
import { CELL_H, columnIndex, inColumnBounds, keyX, keyY, keyZ, NO_CELL, type CellKey } from '@/core/grid';
import { pickCell } from '../pick';
import { isGun } from '@/core/guns';
import { yardsToBuild, onGround, ontoYard } from './onto-yard';
import { CLICKS_TOWN } from './guide/half-hour';
import type { Edit } from '@/core/world';

export interface LightsHost {
  /** The Empire being played. */
  readonly empire: Empire;
  /** A new empire, opened for the first time: a House in hand, the goal said (design 4, chapter 1). */
  readonly opening: boolean;
  /** Chapter 3's finds (./finds.ts): the world's list, the mist, the boat. Absent: none drawn. */
  readonly finds?: FindsSource;
  /** Round A (Shore): the landing's fire was built up: its new great light, for the shell's light field. */
  fireFed?(light: Light): void;
  /** Mend 13: the last chapter this build can play (chapter 3 also whenever `finds` is given). Default 2. */
  readonly chaptersReady?: number;
  /** (Platform 33) Has the Empire look at the town as it is now, if it has yet to since the last edit (./gate.ts). */
  looked?(): void;
  /** (Platform 33) It has yet to look at the town since the last edit (it does in the next frames): not once `looked` has had it look. */
  owing?(): boolean;
  /** Stage 3: the world's survivor towns (./towns.ts): the trader's card, a town's card. Absent: none shown. */
  readonly towns?: TownsSource;
  /** The guide (./guide): what the save keeps of it, the fire and the wreck. Absent: no guide. */
  readonly guide?: GuideSource;
}

/** The goal line peeks out under the count this long when the goal moves on, ms (the card never opens by itself). */
const PEEK_MS = 6000;
/** (Home 09) A Discovery's stars are drawn about this many px across whatever the zoom (Free build's STAR_PX). */
const STAR_PX = 24;
/**
 * (Slice 01b) One thing on screen: what asks for her attention, first to last. The first group that wants the
 * screen shows; the ones after it wait (hidden, their own time running on), so a card never stacks on a card.
 * A line answering her own press (a toast) comes first, then a find or a Discovery told once, the passing line
 * under the count, the guide's note, and last the goal line peeking out under the count.
 */
export const ONE_THING: readonly { wants: string; hide: string }[] = [
  { wants: '.lc-toast', hide: '.lc-toasts' },
  { wants: '.lc-unlock', hide: '.lc-unlock' },
  { wants: '[data-ui="count-line"]', hide: '[data-ui="count-line"]' },
  { wants: '[data-ui="tutor-note"].lc-tutor-in', hide: '[data-ui="tutor"]' },
  { wants: '[data-ui="goal-line"]', hide: '[data-ui="goal-line"]' },
];
/**
 * (Platform 33) A class each of them bears: the browser keeps its own lists of these, up to date and free to ask (all ten
 * selectors, looked for through the whole page every frame, were a fifth of a millisecond). A new line of ONE_THING
 * adds its class here (one-thing.test.ts).
 */
export const ONE_THING_CLASSES: readonly string[] = ['lc-toast', 'lc-toasts', 'lc-unlock', 'lc-lights-line', 'lc-tutor-note', 'lc-tutor', 'lc-lights-goal'];
/**
 * (Slice 04d) Derek, 2026-12-16: "your default size is a batch of four [squares] for the field": Garden, which grows
 * wheat by a Mill, is picked up two by two (four squares); scrolling sizes it as before.
 */
const START_LENGTH: Partial<Record<ItemId, number>> = { garden: 2, plaza: 2 };
/** Frames between looks at the cards open. */
const CARDS_EVERY = 20;
/** Below this zoom (or once the flat map starts to take over) the view is a map: the tray and the extras step back. */
const MAP_ZOOM = 0.5;
/**
 * (Home 17) Zoomed out below this (the town is seen at about 2 to 2.7; the map comes in near 0.5) the Almanac's button
 * steps back; it comes again in above ALMANAC_BACK (a band, so a resting wheel never flutters it).
 */
const ALMANAC_AWAY = 1.35;
const ALMANAC_BACK = 1.55;

export interface LightsUi {
  /** (Home 36) The square the piece in hand is held over (null: none), and whether it lies in the dark. */
  claiming?(p: { cell: CellKey; dark: boolean; item: ItemId } | null): void;
  readonly count: Count;
  readonly tray: LightsTray;
  readonly gold: Card;
  /** (Home 42) The Missions. */
  readonly missions: Missions;
  /** (Slice 04b) The Almanac, back on the right. */
  readonly almanac: Almanac;
  /** (Home 42) What she has seen at sea, for the menu; null: nothing yet. */
  films(): { title: string; list: readonly { id: string; name: string }[]; play(id: string): void } | null;
  /** (Look 04) The town laid out for a finger: the folded corner, the Missions' round button, the sheets. */
  readonly phone: Phone;
  /** (Home 42) The interface's own acts behind the frame's Map and Home. */
  goes(acts: { map(): void; home(): void }): void;
  /** (Home 42) The tools beside the bar's tabs: undo and redo (and turn) in their painted pictures. */
  tools(undo: HTMLElement, redo: HTMLElement, turn: HTMLElement): HTMLElement;
  /** (Home 18) What a building will make, and a block works' card (null without a view). */
  readonly works: WorksUi | null;
  /** (Fighting 48) Her runway: F takes the plane on it up (null without a view). */
  readonly runway: RunwayUi | null;
  /** The game the player's hand edits through (the game's rules, then the Empire). */
  readonly handGame: Game;
  /** Chapter 3's finds: their names, map pins and cards (null without a view or a list). */
  readonly finds: FindsUi | null;
  /** Stage 3: the trader's card and the towns' cards (null without a view or towns). */
  readonly towns: TownsUi | null;
  /** Stage 3: the raid's lines and its mark on the map (null without a view). */
  readonly raid: RaidUi | null;
  /** The guide (./guide): the note and its pointer; Empire's menu shows it again or hides it. Null without a view. */
  readonly guide: Guide | null;
  /** Stage 3: the bubble over the moored trader was tapped (the Towns owner's `openTrader`). */
  openTrader(port?: string): void;
  /** (Sea 53) The trader's card is open. */
  trading(): string | null;
  /**
   * Stage 3: what the map draws of chapter 4 (the shell hands it to `view.setMist`): the survivor towns (met:
   * banner and name; not: smoke) and where a raid under way came from.
   */
  mapTowns(): { towns: readonly { id: string; x: number; z: number; name: string; met: boolean }[]; raid: { x: number; z: number } | null };
  /**
   * Stage 3: the pointer over the town (canvas pixels), or gone (null): Mend's price at the cursor. (Slice 04f) A ripe
   * bubble under it is gathered. (Home 17) A tree she may fell under it wears the axe (`pick`: what a click there would
   * pick, trees and all).
   */
  hover(x: number | null, y?: number, pick?: Picker): void;
  /**
   * (Home 17) A left-click with nothing in hand (or Auto) at canvas pixels (x, y): a tree she may fell there is chopped
   * down with the axe (its Block comes), and true is returned. False: the click goes on as before.
   */
  chop?(x: number, y: number, pick: Picker, beside?: boolean): boolean;
  /**
   * (Sea 29) A right-click (or the eraser's click) on the town at canvas pixels (x, y): on a ship of hers it opens her
   * card, and true is returned, so nothing is erased. (Home 17: trees are chopped by a left-click now, not felled here.)
   */
  fell?(cell: CellKey | null, x: number, y: number): boolean;
  /**
   * (Slice 04f) The pale square the guide draws for the piece in hand under canvas pixels (x, y), as it is seen drawn:
   * the cell a click there lays the piece in (whatever stands in front of the square), or null.
   */
  placeAt?(x: number, y: number): CellKey | null;
  /** (Home 30) A piece (or a tool) is in hand: a click on the town is its, no building's card opens. */
  pieceHeld?(): boolean;
  /** (Home 30) The guide's step its note asks for now, or null. */
  calls?(): string | null;
  /** (Home 34) Her new ship waits to be added to her fleet: no other line about her. */
  joining?(): boolean;
  /** (Sea 28) The shipyard card's "Show me": the guide's note and hand on the Dock gone from its slip, the view brought to it. */
  showYard?(): boolean;
  /** (Home 18) The ship's card on its Trade tab (the shell's: the card is made there). */
  openTrade?: (ship: number) => boolean;
  /** (Home 41) The ship menu on its Shop, at this item. */
  openShop?: (item: string) => boolean;
  /** (Home 33) The shipyard's card (the shell's), on the yard of this key. */
  openYard?: (key: string) => boolean;
  /** (Home 31) The ship menu (ship, shop, fleet, trade), the shell's: whether she has a ship, and opened on its last tab or put away. */
  shipMenu?: { ready(): boolean; toggle(): void; close(): void; readonly asked?: boolean };
  /** (Sea 28) A click at (x, y) on a pale square of the shipyard's part, the piece in hand: every cell of the part to lay (../guide). */
  partRun?(x: number, y: number): CellKey[] | null;
  /**
   * (Home 06b5) No piece's preview is drawn at canvas pixels (x, y): a tap there is the fire's, not a piece laid.
   * (Home 06b7) Nor under a bubble or a hand (a tap there gathers), nor after a tap the town took until the
   * pointer moves on.
   */
  noPreview(x: number, y: number): boolean;
  /** (Home 18) The Blocks for all of these edits are there; if not, the next `showRefusal` says so. */
  canLay(edits: readonly Edit[]): boolean;
  /** (Home 19) A square nothing is laid on (./gate.ts `keptSquare`): a works laid whole keeps clear of it. */
  kept?(cell: CellKey): boolean;
  /** (Home 30) Her harbour's water, for a building set down on it. */
  harbour?(): Harbourside | null;
  /** An undo, a redo or an erase is done in `act`: the Blocks it gives back are on the bar's count at once. */
  givingBack<T>(act: () => T): T;
  /** (Home 40) Her building drawn at canvas pixels (x, y), nearer than `limit` (world units from the eye): every cell that goes when she takes it back. */
  standing?(x: number, y: number, limit?: number): Standing | null;
  /** (Home 40) The edits that turn a building of hers that stands (null: no room), whether it is one that turns, and the words for it. */
  turning?(s: Pick<Standing, 'kind' | 'cell'>): Edit[] | null;
  turns?(kind: Standing['kind']): boolean;
  readonly words?: { turn: string; noRoom: string };
  /** (Home 40) The keys by the pointer (null: none). */
  keys?: KeysTag['show'];
  /** (Home 40) This block is one she placed. */
  hers?(b: { seq: number }): boolean;
  /** (Slice 04d) A piece's size when first picked up, if not 1: Garden lays four squares (two by two), a field's patch. */
  startLength?(item: ItemId): number | null;
  attach(tray: Tray, root: HTMLElement, canvas: HTMLCanvasElement): void;
  /** If the last refused edit was the Empire's, shows it and returns true. */
  showRefusal(x: number, y: number): boolean;
  /** (Home 43) Nothing goes there, and no rule had a word for it: one plain line. */
  cannot(x: number, y: number): void;
  /** A click on the town, first offered to the town's own taps (a ripe bubble): true if taken. */
  tap(stage: LifeStage, ray: Ray): boolean;
  /** Closes the cards and the tag; true if any was open. */
  /** Every card and pop-up closes; true if one was open. `press`: a press on the town (the Almanac stays open). */
  closeAll(o?: { press?: boolean }): boolean;
  /** The town changed. */
  changed(): void;
  /** Once a frame. */
  frame(): void;
  /** True while the interface puts the hand down by itself, or (Slice 04f) the guide's note is up: it does not say "Nothing in hand" then. */
  readonly quietHand: boolean;
  debug(): ReturnType<Count['debug']> & ReturnType<LightsTray['debug']> & { card: string | null; fire: { x: number; z: number } | null };
  dispose(): void;
}

/** What the raid's marker keeps off (Fighting 26b): the bar, the cards and buttons round the screen, the guide's note. */
const RAID_MARK_CLEAR = '.lc-card, .lc-btn, .lc-tray, .lc-tutor-note, .lc-lights-side, [data-ui="helm-missions"], .lc-helm-column, [data-ui="foe-bar"], [data-ui="own-bar"], [data-ui="chart"]';

/** (Home 06b7) A pointer this many canvas pixels from where the town took a tap has moved on: its preview shows again. */
const HUSH_PX = 3;

export function createLightsUi(o: {
  host: LightsHost;
  game: Game;
  /** A short line by the pointer (the interface's refusal words). */
  say(line: string, x: number, y: number): void;
  /** The town on screen: where a discovery's name is written (./names.ts). */
  view?: { readonly stage: LifeStage; worldToScreen(p: Vec3): readonly [number, number]; screenToRay?(x: number, y: number): { origin: Vec3; dir: Vec3 }; getCamera?(): CameraPose; setCamera?(pose: Partial<CameraPose>): void; getEyeCamera?(): unknown; readonly canvas?: HTMLCanvasElement };
  /** Stage 3: the building's cell under canvas pixels (x, y), or null: Mend's price at the cursor. */
  cellAt?(x: number, y: number): number | null;
}): LightsUi {
  const empire = (): Empire => o.host.empire;
  let tray: Tray | null = null;
  let root: HTMLElement | null = null;
  // (Platform 13) The canvas, for the hand over what a click would act on (`hover`).
  let canvasEl: HTMLCanvasElement | null = null;
  let refusal: LightsRefusal | null = null;
  /** (Home 06b7) Where the pointer last rested (canvas pixels), and where it rested at a tap the town took (no preview there). */
  let pointer: { x: number; y: number } | null = null;
  let hush: { x: number; y: number } | null = null;
  const offs: (() => void)[] = [];
  const view = o.view;
  // (Home 06b5) A Shop that bakes is named the Bakery, the word the guide's note and card use (06b3 saw "Shop").
  const bakeryIn = (x0: number, z0: number, x1: number, z1: number): boolean =>
    empire()
      .producers()
      .some((p) => {
        if (p.kind !== 'bakery') return false;
        const anchor = Number(p.key.slice(p.key.indexOf('@') + 1));
        const ax = Number.isFinite(anchor) ? keyX(anchor as CellKey) + 0.5 : keyX(p.at) + 0.5, az = Number.isFinite(anchor) ? keyZ(anchor as CellKey) + 0.5 : keyZ(p.at) + 0.5;
        return ax >= x0 && ax <= x1 && az >= z0 && az <= z1;
      });
  const builtName = (entry: string, x0: number, z0: number, x1: number, z1: number): string | null => (entry === 'shop' && bakeryIn(x0, z0, x1, z1) ? t('Bakery') : null);
  /** (Home 06b5) The finds an unlock note has told, and when (performance.now()): their ground name is not written too. */
  const toldAt = new Map<string, number>();
  const names: DiscoveryNames | null = view
    ? createDiscoveryNames(
        view.stage,
        (p) => view.worldToScreen(p),
        (l) => builtName(l.entry, l.x - l.rx, l.z - l.rz, l.x + l.rx, l.z + l.rz),
        (l) => performance.now() - (toldAt.get(l.entry) ?? -Infinity) < NAME_FOR * 1000,
      )
    : null;

  const finds: FindsUi | null = view && o.host.finds ? createFindsUi({ stage: view.stage, empire, source: o.host.finds, worldToScreen: (p) => seenOnScreen(view as never, p as [number, number, number]), say: o.say }) : null;

  // Round A (Shore): the landing's fire, tapped: one small pill on it (./fire.ts).
  const fire: FirePill | null = view
    ? createFirePill({
        stage: view.stage,
        empire: () => empire() as unknown as FireEmpire,
        worldToScreen: (p) => view.worldToScreen(p),
        fed: (light) => o.host.fireFed?.(light),
        short: (x, y, price) => {
          count.bump(false);
          o.say(shortText(empire(), price), x, y);
          track('empire_refused', { why: 'fire' });
        },
        track,
        // (Home 06b5) While the guide's note asks for the fire, the tap on it builds it up.
        asked: () => guide?.asking() === 'fire',
      })
    : null;

  // Round A (Shore): pencil on the ground's little picture (./pencil.ts).
  const pencil = view ? createPencilPicture(view.stage, (p) => view.worldToScreen(p), (p) => empire().pencil?.(p), (entry) => plotPaysOf(empire(), entry)) : null;
  // (Home 17) A tree under the pointer wears the axe; a left-click with nothing in hand chops it down (./fell.ts).
  const felling = view ? createFelling(view.stage, (p) => view.worldToScreen(p), view.screenToRay ? (x, y) => view.screenToRay!(x, y) : undefined) : null;
  // Home 05: firelight laid on the page (./firelight.ts), made once the canvas is known.
  let firelight: Firelight | null = null;

  // Stage 3: the survivor towns' cards (./towns.ts), the raid's lines (./raid.ts), Mend's price (./mend.ts).
  const towns: TownsUi | null =
    view && o.host.towns
      ? createTownsUi({
          empire,
          source: o.host.towns,
          // (Through the helm's eye while it draws: her card and a town's open at the helm too.)
          worldToScreen: (p) => seenOnScreen(view as never, p as [number, number, number]),
          say: o.say,
          short: () => count.bump(false),
          track,
        })
      : null;
  let attack: AttackAlert | null = null;
  const raid: RaidUi | null = createRaidUi({ empire, towns: () => o.host.towns?.list ?? [], place: () => (view ? (raidPlaceOf(view.stage)?.off ?? null) : null), line: (text) => count.line(text) });
  // (Fighting 26b) A raid out of the view: the red marker at the screen's edge; a click takes the view there.
  const raidMark: RaidMark | null = view
    ? createRaidMark(
        () => {
          const at = raidPlaceOf(view.stage)?.at ?? attack?.at();
          const cam = guideCamera?.pose();
          if (!at || !cam) return;
          leaveJob();
          guideCamera!.turn({ yaw: cam.yaw, pitch: cam.pitch, target: [at.x, 1, at.z] });
        },
        () => [...(root?.querySelectorAll<HTMLElement>(RAID_MARK_CLEAR) ?? [])].filter(shows).map((n) => n.getBoundingClientRect()),
      )
    : null;
  // (Fighting 32) Her fleet's fight while she is not at a helm: a click takes the view there, the next her helm.
  const fightMark: FightMark | null = view
    ? createFightMark({
        there: phoneLines.line('phone.there'),
        helm: seaLines.line('sea.take-helm'),
        go: () => {
          const a = awayOf(view.stage);
          if (!a) return;
          leaveJob();
          glide(a.x, a.z, Math.max(2.2, getCam?.().zoom ?? 2.2));
        },
        take: () => awayOf(view.stage)?.take(),
        said: () => [...(root?.querySelectorAll<HTMLElement>('.lc-tutor-say') ?? [])].some((n) => !n.hidden && n.textContent === seaLines.line('sea.take-helm')),
        cards: () => [...(root?.querySelectorAll<HTMLElement>(RAID_MARK_CLEAR) ?? [])].filter(shows).map((n) => n.getBoundingClientRect()),
      })
    : null;
  const fightFrame = (map: boolean): void => {
    if (!fightMark || !view) return;
    const a = view.getEyeCamera?.() ? null : awayOf(view.stage);
    const w = view.canvas?.clientWidth ?? window.innerWidth, h = view.canvas?.clientHeight ?? window.innerHeight;
    if (!a) return fightMark.frame(null, [], w, h, map);
    const [x, y] = view.worldToScreen([a.x, 1, a.z]);
    // (`top`: over her mastheads.)
    fightMark.frame({ x, y, top: view.worldToScreen([a.x, 6.5, a.z])[1] }, a.ships, w, h, map, a.words);
  };
  const raidFrame = (map: boolean): void => {
    if (!raidMark || !view) return;
    const place = map ? null : (raidPlaceOf(view.stage)?.at ?? attack?.at() ?? null);
    const w = view.canvas?.clientWidth ?? window.innerWidth, h = view.canvas?.clientHeight ?? window.innerHeight;
    if (!place) return raidMark.frame(null, w, h);
    const p: [number, number, number] = [place.x, 1, place.z];
    const eye = (view.getEyeCamera?.() ?? null) as Parameters<typeof edgeOf>[0] | null;
    // (Behind a helm's eye there is no place on the screen: the way to it, from the eye.)
    const e = eye ? edgeOf(eye, p, w, h) : null;
    const [x, y] = eye ? (e ? [w / 2 + Math.cos((e.turn * Math.PI) / 180) * 1e4, h / 2 + Math.sin((e.turn * Math.PI) / 180) * 1e4] : [w / 2, h / 2]) : view.worldToScreen(p);
    raidMark.frame({ x, y }, w, h);
  };
  // A town's mark (or its smoke) tapped on the map: its card, or its line.
  const onMark = (ev: Event): void => {
    const id = (ev as CustomEvent<{ id?: string }>).detail?.id;
    // (Lighthouses 10) A find's or a light's mark opens its own card (./finds.ts): not closed again here.
    if (!id || !towns || o.host.finds?.list.some((f) => f.id === id)) return;
    only(almanac);
    almanac.close();
    towns.markTapped(id);
  };
  window.addEventListener(MAP_MARK_EVENT, onMark);
  offs.push(() => window.removeEventListener(MAP_MARK_EVENT, onMark));
  // At the helm (or from the town's view), a click on the trader herself or on a met town opens its card: the
  // town's tap targets are what a click at the helm reaches (src/life/lights/sea/start.ts helmClick).
  if (view && towns && o.host.towns) {
    const src = o.host.towns;
    offs.push(
      addTapTargets(view.stage, () => {
        const out: TapTarget[] = [];
        const top = empire().traderHere() ? (src.traderTop?.() ?? null) : null;
        if (top) {
          // Her mast and her hull (a sphere at each).
          const hull = { x: top.x, y: top.y - 2.2, z: top.z };
          out.push({ hit: (o2, d) => hitSphere(o2, d, top, 1.6) ?? hitSphere(o2, d, hull, 1.8), act: () => api.openTrader(), card: true });
        }
        const states = empire().towns();
        for (const tw of src.list) {
          if (!states.find((s) => s.id === tw.id)?.met) continue;
          const c = { x: tw.x + 0.5, y: 2, z: tw.z + 0.5 };
          out.push({ hit: (o2, d) => hitSphere(o2, d, c, TOWN_TAP), act: () => void (towns.openTown(tw.id) && (only(almanac), almanac.close())), card: true });
        }
        return out;
      }),
    );
  }
  const mend = view && o.cellAt ? createMendCursor((x, y) => {
    const cell = o.cellAt!(x, y);
    return cell === null ? null : mendQuote(view.stage, cell);
  }) : null;
  let framed = 0;
  // (Slice 01b) One thing on screen (ONE_THING): the first group that wants the screen shows, the rest wait.
  const oneThing = (): void => {
    if (!root) return;
    const all: HTMLElement[] = [];
    for (const c of ONE_THING_CLASSES) for (const n of root.getElementsByClassName(c)) all.push(n as HTMLElement);
    let taken = false;
    for (const g of ONE_THING) {
      let wants = false;
      for (const n of all) if (!wants && n.matches(g.wants) && shows(n)) wants = true;
      for (const n of all) if (n.classList.contains('lc-waits') !== taken && n.matches(g.hide)) n.classList.toggle('lc-waits', taken);
      if (wants) taken = true;
    }
  };
  /** Each power's held count last frame: one spent to none puts the tool down (the hand is empty). */
  const heldWas = new Map<string, number>();

  // (Fighting 30: Automend is bought and switched there.)
  const gold = createGoldCard(empire, () => {
    // (Fighting 34) How safe it is, first.
    const rows = [safeRow(empire()), automendRow(empire(), { short: () => count.bump(false), track })].filter((r) => r !== null);
    return rows.length ? el('div', {}, rows) : null;
  });
  const playable = (n: number): boolean => chapterPlayable(n, { finds: !!o.host.finds, ...(o.host.chaptersReady !== undefined ? { ready: o.host.chaptersReady } : {}) });
  // (Sea 16c) The guide's one camera hook: the view's turn and tilt, and a smooth turn to look at a place (as Escape
  // glides home), let go the moment the player moves the view herself.
  const TURN_SECONDS = 1.2;
  let turning: { from: CameraPose; to: CameraPose; t: number; at: number; set: CameraPose | null } | null = null;
  const getCam = view?.getCamera?.bind(view), setCam = view?.setCamera?.bind(view);
  const guideCamera: Parameters<typeof createGuide>[0]['camera'] =
    getCam && setCam
      ? {
          pose: () => getCam(),
          turn: (to) => {
            const from = getCam();
            // (The shorter way round.)
            const yaw = from.yaw + ((((to.yaw - from.yaw + 180) % 360) + 360) % 360) - 180;
            turning = { from, to: { ...from, yaw, pitch: to.pitch, target: [to.target[0], to.target[1], to.target[2]] }, t: 0, at: performance.now(), set: null };
          },
        }
      : undefined;
  /** (Home 18) The view glides to a place, as near as `zoom`; a view turned meanwhile is the player's. */
  const glide = (x: number, z: number, zoom: number): void => {
    const from = getCam?.();
    if (from) turning = { from, to: { ...from, zoom, target: [x, 1, z] }, t: 0, at: performance.now(), set: null };
  };
  const stepTurn = (): void => {
    if (!turning || !getCam || !setCam) return;
    const now = getCam();
    if (turning.set && (Math.abs(now.yaw - turning.set.yaw) > 0.5 || Math.abs(now.pitch - turning.set.pitch) > 0.5)) {
      turning = null;
      return;
    }
    const at = performance.now();
    turning.t = Math.min(1, turning.t + Math.min(0.1, (at - turning.at) / 1000) / TURN_SECONDS);
    turning.at = at;
    const { from, to } = turning, k = turning.t * turning.t * (3 - 2 * turning.t);
    const mix = (a: number, b: number): number => a + (b - a) * k;
    setCam({ ...(from.zoom !== to.zoom ? { zoom: mix(from.zoom, to.zoom) } : {}), yaw: mix(from.yaw, to.yaw), pitch: mix(from.pitch, to.pitch), target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])] });
    turning.set = getCam();
    if (turning.t >= 1) turning = null;
  };
  const guide: Guide | null =
    view && o.host.guide
      ? createGuide({
          empire,
          source: o.host.guide,
          game: o.game,
          stage: view.stage,
          worldToScreen: (p) => seenOnScreen(view as never, p as [number, number, number]),
          tray: () => (tray ? { el: tray.el, inHand: tray.state.idle ? null : tray.state.item } : null),
          asksOpen: () => almanac.isOpen,
          traderTop: () => (empire().traderHere() ? (o.host.towns?.traderTop?.() ?? null) : null),
          openLog: () => openLog(),
          tuckTo: () => missions.rowOf(''),
          camera: guideCamera,
        })
      : null;
  /** (Home 18) Her first charter, trade route or great work tapped in the Missions: the view goes there, its card opens. */
  const realmGo = (id: string): boolean => {
    const go = view && id.startsWith(REALM_ID) ? realmStep(empire(), view.stage) : null;
    // (Fighting 37) The lasting answer to a raid: a Cannon in her hand.
    if (id === `show-${HARBOUR_ROW}`) return harbour?.begin() ?? false;
    // (Home 34) The small fight that teaches her fleet begins.
    if (id === 'show-fleet-lesson') return fleetLesson?.begin() ?? false;
    if (!view || go?.id !== id) return false;
    if (go.act === 'charter') {
      const c = standardAt(view.stage, go.town!);
      if (c === null) return false;
      glide(keyX(c) + 0.5, keyZ(c) + 0.5, 3.2);
      return charter?.openTown(go.town!) ?? false;
    }
    // (Home 30: like everything she builds, from the bar: its tab opens, the piece in hand.)
    if (go.act === 'great' || go.act === 'earner') {
      tray?.select(go.work!);
      return tray?.state.item === go.work;
    }
    const ship = fleetOf(view.stage).find((s) => s.id === go.ship);
    if (ship) glide(ship.x, ship.z, 2.8);
    return api.openTrade?.(go.ship!) ?? false;
  };
  /** (Home 33) The next ship's line tapped: the view goes to her shipyard, its card opens. */
  const nextGo = (id: string): boolean => {
    const y = id.startsWith(NEXT_ID) ? (empire().yards().find((x) => x.slip > 0) ?? empire().yards()[0]) : undefined;
    if (!y) return false;
    glide(keyX(y.at) + 0.5, keyZ(y.at) + 0.5, 2.8);
    return api.openYard?.(y.key) ?? false;
  };
  /** (Home 41) Columns from her fire within which a mission's place is in her town. */
  const AT_HOME = 34;
  /** (Sea 47) A mission that is somewhere, clicked: the view goes there. */
  const toGoal = (s: OpenStop): void => {
    const boat = view && seaOf(view.stage)?.voyage?.boat;
    if (!view || !boat || !s.at) return;
    const g = { x: s.at.x + 0.5, z: s.at.z + 0.5 };
    if (phone.on) phone.close();
    // (Home 41) In her own town the view goes to the place itself, never to the map (under attack she looked at a chart of it).
    const fire = landingOf(view.stage)?.fire;
    if (fire && Math.hypot(g.x - fire.x, g.z - fire.z) < AT_HOME) {
      if (!(s.id === 'show-town-attack' && attack?.see())) glide(g.x, g.z, 2.4);
      return;
    }
    // (Home 41) Far enough back that her boat is on it too: a mark alone in the mist does not say where it is. (The map is
    // seen straight down: 48 columns from top to bottom at zoom 1.)
    const wide = innerWidth / Math.max(1, innerHeight), room = 1.5;
    const zoom = Math.min(mapEnter(wide) * 0.8, 48 / (Math.abs(g.z - boat.z) * room + 40), (48 * wide) / (Math.abs(g.x - boat.x) * room + 40));
    glide((g.x + boat.x) / 2, (g.z + boat.z) / 2, zoom);
  };
  /** (Home 41) "Buy a fishing net", "Buy a mortar": her click opens the Shop. */
  const shopGo = (id: string): boolean => {
    const [, item] = /^show-shop-(.+)$/.exec(id) ?? [];
    if (!item || !api.openShop?.(item)) return false;
    if (phone.on) phone.close();
    return true;
  };
  // (Home 42) The Missions, in the column on the right from the first roof, and at the helm in the helm's.
  const side = el('div', { class: 'lc-lights-side', attrs: { 'data-ui': 'lights-side' } });
  const missions: Missions = createMissions({
    empire,
    stage: view?.stage ?? null,
    home: () => (view && landingOf(view.stage)?.fire) ?? null,
    town: side,
    touch: () => phone.on,
    stops: () => guide?.open() ?? null,
    isDone: (id) => guide?.isDone(id) ?? false,
    act: (s, picked) => {
      // (Home 41) One mission at a time: another's note and hand go as this one begins.
      guide?.letGo();
      if (!s) return;
      // (At the helm the pin is on the water already; asked again, the map opens there.)
      if (view && seaOf(view.stage)?.voyage?.helm) return void (s.at && !picked && lookAt(s.at.x + 0.5, s.at.z + 0.5));
      if (realmGo(s.id) || nextGo(s.id) || shopGo(s.id)) return;
      guide?.show(s.steps, s.id);
      toGoal(s);
    },
    finished: () => void (view && momentOf(view.stage, 'mission')),
    shown: () => empire().chapter > 1 || empire().homes > 0,
    season: () => seasonNow(empire().played),
  });
  const phone: Phone = createPhone({ missions });
  const openLog = (): void => {
    if (phone.on) only(almanac);
    missions.open(true);
  };
  // (Slice 04b) The Almanac: its button from the step that asks for it (or once anything is found).
  const place = (id: PlaceId, name: Parameters<typeof frameLines.line>[0], tip: string, key: string | undefined, ui: string, act: () => void) => ({ id, name: frameLines.line(name), tip, ...(key ? { key } : {}), ui, act });
  const places = createPlaces(
    [
      place('book', 'frame.book', frameLines.line('frame.book-tip'), undefined, 'almanac-open', () => almanac.toggle()),
      place('ship', 'frame.fleet', chartLines.line('chart.ships'), 'B', 'ship-menu', () => api.shipMenu?.toggle()),
      place('map', 'frame.map', chartLines.line('chart.open'), 'M', 'town-map', () => goes?.map()),
      place('home', 'frame.home', t('Home island'), 'H', 'nav-home', () => goes?.home()),
    ],
    { touch: phone.on },
  );
  /** What the map's and home's pictures do: the interface's own acts (../interface.ts). */
  let goes: { map(): void; home(): void } | null = null;
  const almanac: Almanac = createAlmanac(empire, {
    button: places.button('book')!,
    pencil: (entry) => {
      // (Look 04) On a phone the sheet lies over the ground it pencils on: it goes.
      if (phone.on) almanac.close();
      return view ? pencilEntry(view.stage, entry) : false;
    },
    due: () => empire().chapter >= 3 || (guide?.almanacDue() ?? true),
    opened: () => {
      only(almanac);
      guide?.saw('almanac');
    },
    // (Slice 04c) The kinds the buildings it shows are made of come to the bar, each told as it comes.
    tries: (entries) => {
      const kinds = contentOf(empire(), blockKinds);
      if (!kinds) return;
      const want: string[] = [];
      for (const entry of entries) {
        for (const p of piecesOf(entry)) want.push(p.kind);
        want.push(...(WITH[entry] ?? []));
      }
      const fresh = kinds.unlock(want);
      if (fresh.length) {
        dirty = true;
        newBlocks.show(fresh);
      }
    },
  });
  const newBlocks = createNewBlocks({ root: () => root, tray: () => tray?.el ?? null });
  // (Fighting 37) Her first raid gives her the tools and shows them.
  const raidTools: RaidToolsUi | null = view
    ? createRaidToolsUi({
        empire,
        stage: view.stage,
        root: () => root,
        tray: () => (tray ? { el: tray.el, item: tray.state.idle ? null : tray.state.item } : null),
        screen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { ray: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        show: (kinds, say) => newBlocks.show(kinds, say),
        telling: () => newBlocks.telling(),
        look: (x, z) => {
          const cam = guideCamera?.pose();
          if (cam) guideCamera!.turn({ yaw: cam.yaw, pitch: cam.pitch, target: [x, 1, z] });
        },
      })
    : null;
  // (Fighting 40) "Guard your harbour", after it: a Cannon, its first step up, the raid it meets, a Mortar.
  const harbour: HarbourMission | null = view
    ? createHarbourMission({
        empire,
        stage: view.stage,
        town: () => ({ world: o.game.world, height: o.game.shape.terrain.height }),
        home: () => o.host.guide?.fire ?? null,
        can: (e) => o.game.can(e).ok,
        seen: (c) => {
          const top = (dx: number, dz: number): boolean => {
            const [x, y] = seenOnScreen(view as never, [keyX(c) + dx, keyY(c) * CELL_H + 0.02, keyZ(c) + dz]), ray = view.screenToRay?.(x, y);
            return !!ray && pickCell(ray, o.game.world, o.game.shape.terrain)?.target === c;
          };
          return top(0.5, 0.5) && top(0.2, 0.2) && top(0.8, 0.8);
        },
        teaching: () => raidTools?.teaching ?? false,
        tray: () => (tray ? { select: (id) => tray!.select(id), inHand: tray.state.idle ? null : tray.state.item } : null),
        screen: (p) => seenOnScreen(view as never, p),
        look: (x, z) => glide(x, z, 2.6),
        pointed: () => gunPointed,
      })
    : null;
  // (Home 34) Her first ship in the water, and the small fight that teaches her fleet.
  const fleetLesson: FleetLessonUi | null = view
    ? createFleetLessonUi({
        empire,
        stage: view.stage,
        root: () => root,
        screen: (p) => seenOnScreen(view as never, p),
        look: (x, z) => glide(x, z, 3),
      })
    : null;
  // (Home 42) The column on the right: the count, the places and the Missions; the same at the helm (src/life/lights/frame).
  side.prepend(places.el);
  // (Home 09) A Discovery is an unlock: Free build's own moment (its words and their motion, a burst of
  // stars), with what it paid under the name. The coins for its gold go to the count by itself
  // (src/life/lights/discovery.system.ts, `pourGold`); a tap on the words opens the Almanac.
  const unlocks: UnlockNotes | null = view ? createUnlockNotes(view as unknown as TownView, () => (only(almanac), almanac.open())) : null;
  const unlocked = (d: { entry: string; at: CellKey; gold: number; blocks: number }): void => {
    if (!view || !unlocks) return;
    toldAt.set(d.entry, performance.now());
    const at: Vec3 = [keyX(d.at) + 0.5, (keyY(d.at) + 1) * CELL_H, keyZ(d.at) + 0.5];
    const [ax, ay] = view.worldToScreen(at);
    const [bx, by] = view.worldToScreen([at[0] + 1, at[1], at[2]]);
    const [cx, cy] = view.worldToScreen([at[0], at[1], at[2] + 1]);
    const perUnit = Math.max(1, (Math.hypot(bx - ax, by - ay) + Math.hypot(cx - ax, cy - ay)) / 2);
    celebrate(view.stage, { at, size: 1, scale: STAR_PX / (perUnit * FEEDBACK.unlockStarSize) });
    // The rules may not have the baker yet when the find is told: the guide asking for the bakery says it is one.
    const baking = d.entry === 'shop' && guide?.asking() === 'chain-bakery' ? t('Bakery') : null;
    unlocks.show({ id: d.entry, name: baking ?? builtName(d.entry, keyX(d.at) - 1.5, keyZ(d.at) - 1.5, keyX(d.at) + 2.5, keyZ(d.at) + 2.5) ?? discoveryName(d.entry) } as unknown as GuideEntry, at);
    const node = unlocks.el.lastElementChild;
    if (!node) return;
    const pay: HTMLElement[] = [];
    if (d.blocks > 0) pay.push(el('span', { attrs: { 'data-pay': 'blocks' } }, [el('span', { html: blockIcon('lc-logbook-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: logbookLines.line('logbook.pay-blocks', { n: d.blocks }) })]));
    // (Before the town knows gold a Discovery pays Blocks only: the rules give it no gold.)
    if (d.gold > 0) pay.push(el('span', { attrs: { 'data-pay': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: logbookLines.line('logbook.pay-gold', { gold: goldText(d.gold) }) })]));
    if (pay.length) node.append(el('span', { class: 'lc-unlock-pay', attrs: { 'data-ui': 'unlock-pay' } }, pay));
  };
  let cardWas: string | null = null;
  const only = (c: Card | Almanac): void => {
    // (Slice 04c) The Almanac stays open beside another card (the gold's): it is put away only by its button, Esc,
    // or a card that takes its place (a town's, the trader's: their callers close it).
    if (c !== gold) gold.close();
    finds?.close();
    towns?.close();
    fire?.close();
    works?.close();
    market?.close();
    great?.close();
    runway?.close();
    charter?.close();
    phone.close();
    lightsTray.close();
    tray?.closePopups();
  };
  /** (Home 30) What the guide wanted when it was last looked at. */
  let calledFor: string | null = null;
  /** (Home 36) Where the piece in hand is held, and the light's border and a building's reach shown for it (src/render/claim.ts). */
  let held: { cell: CellKey; dark: boolean; item: ItemId } | null = null;
  let nearFor = '', nearDark = false;
  /** The dark begins within three columns of this square. */
  const byTheDark = (c: CellKey): boolean => {
    const k = `${c}|${o.game.world.blocks.size}`;
    if (k === nearFor) return nearDark;
    nearFor = k;
    const h = o.game.shape.terrain.height;
    const lit = (x: number, z: number): boolean => !inColumnBounds(x, z) || h[columnIndex(x, z)] === 0 || litColumn(o.game, x, z, h[columnIndex(x, z)]!);
    return (nearDark = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].some(([dx, dz]) => !lit(keyX(c) + dx!, keyZ(c) + dz!)));
  };
  const showClaim = (map: boolean): void => {
    const p = map || !pieceHeld() ? null : held;
    const kind = p && p.item in KINDS ? KINDS[p.item as Kind] : null;
    setClaimLook({
      edge: map ? 0 : p?.dark || guide?.asking() === 'claim' ? 1 : p && byTheDark(p.cell) ? 0.6 : 0,
      // (A column's own middle, and half of it more: the light is counted from middle to middle.)
      reach: p && !p.dark && kind?.building ? { x: keyX(p.cell) + 0.5, z: keyZ(p.cell) + 0.5, r: (p.item === 'lighthouse' ? LIGHTHOUSE_REACH : SMALL_REACH) + 0.4 } : null,
    });
  };
  /** (Home 41) How many yards of hers stood last frame (-1: not looked yet). */
  let yardsWere = -1;
  /** The piece in hand goes back on the bar, seen to go (Home 41). */
  const putBack = (): void => {
    if (!tray || !pieceHeld()) return;
    const back = tray.el.querySelector<HTMLElement>(`.lc-item[data-item="${tray.state.item}"]`);
    tray.setIdle(true);
    back?.classList.add('lc-put-back');
    back?.addEventListener('animationend', () => back.classList.remove('lc-put-back'), { once: true });
  };
  /** (Slice 04f) A piece (or a tool) is in hand: a click places it, it never opens a building's card. Auto is "nothing". */
  const pieceHeld = (): boolean => !!tray && !tray.state.idle && tray.state.item !== 'auto';
  /** (Home 17) The axe is on: nothing in hand (or Auto), the town in view (not the map), no town's card open. */
  /** (Home 41: with no Block left for the piece in hand a tree is still hers to chop: the note asks for it.) */
  const axeOn = (): boolean => !!felling && (!pieceHeld() || outOfBlocks(empire(), tray!.state.item)) && !isMap() && (towns?.open ?? null) === null;
  /** (Platform 13) Would a click at this point of the canvas act on something of the town's (nothing done now)? */
  const pointerTakes = (x: number, y: number): boolean => {
    // (Held as a click is: anything but a mischief tool lets the town's taps take the click first, ../interface.ts
    // `use`; the tray's Auto is held from the start, so "nothing held" would never show the hand.)
    if (!view || !tray || !(tray.state.idle || !isMischiefTool(tray.state.item)) || gold.isOpen || (towns?.open ?? null) !== null) return false;
    const r = view.screenToRay?.(x, y);
    if (!r) return false;
    if (tapTargetAt(view.stage, r, pieceHeld())) return true;
    // (A met survivor town, found as a tap finds it: where the ray meets the ground's first level.)
    const list = o.host.towns?.list;
    const dy = r.dir[1];
    if (!list || !(dy < -1e-3)) return false;
    const k = (CELL_H - r.origin[1]) / dy;
    return k > 0 && metTownNear(list, empire().towns(), r.origin[0] + r.dir[0] * k, r.origin[2] + r.dir[2] * k) !== null;
  };
  // (Home 18) What a building will make by the pointer and over the bar; a standing works' card (./works/works-ui.ts).
  const works: WorksUi | null = view
    ? createWorksUi({
        empire,
        looked: () => o.host.looked?.(),
        shape: () => o.game.shape,
        stage: view.stage,
        worldToScreen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { screenToRay: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        only: () => {
          only(almanac);
          if (phone.on) almanac.close();
        },
        shortGold: () => count.bump(false),
        shortBlocks: () => lightsTray.shake(),
        track,
        over: (cells) => roads?.over(cells),
      })
    : null;
  // (Home 18) The market post: its card (./works/market-ui.ts).
  const market: MarketUi | null = view
    ? createMarketUi({
        empire,
        stage: view.stage,
        worldToScreen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { screenToRay: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        only: () => {
          only(almanac);
          if (phone.on) almanac.close();
        },
        shortGold: () => count.bump(false),
        shortBlocks: () => lightsTray.shake(),
        swapped: () => {
          shownBlocks.catchUp(empire().blocks);
          dirty = true;
        },
        track,
      })
    : null;
  // (Home 18) The great works: what stands on her harbour's water, its card (./works/great-ui.ts).
  // (Home 31) The pointer at rest on a building of hers: its name and what it makes.
  // (Home 39) Roads bring customers: what they join glows, and "+5%" lifts off as a house is joined (./works/roads-ui.ts).
  const roads: RoadsUi | null = view ? createRoadsUi({ empire, stage: view.stage, worldToScreen: (p) => view.worldToScreen(p), step: STEP, grew: (first) => count.grew(first) }) : null;
  // (Fighting 40) A gun's tag has its upgrade on it, and pointing at one shows its reach.
  /** The building of hers the pointer is on (its tag is up). */
  let gunPointed: CellKey | null = null;
  const milestones = createMilestones(empire);
  const guns: GunOffers | null = view ? createGunOffers({ empire, stage: view.stage, game: o.game, short: (price) => (count.bump(false), pointer && o.say(shortText(empire(), price), pointer.x, pointer.y)), track }) : null;
  const tells: TellsUi | null = view?.screenToRay ? createTellsUi({ offer: (c) => guns?.offer(c) ?? null, pointed: (c) => ((gunPointed = c), guns?.pointed(c)), empire, plans: () => o.game, worldToScreen: (p) => view.worldToScreen(p), screenToRay: (x, y) => view.screenToRay!(x, y) }) : null;
  const noOtherTag = (): boolean => document.querySelector('.lc-yard-tag:not([hidden]):not(.lc-tells), .lc-ship-glow-on:not(.lc-asks)') === null;
  const great: GreatUi | null = view
    ? createGreatUi({
        empire,
        stage: view.stage,
        worldToScreen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { screenToRay: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        only: () => {
          only(almanac);
          if (phone.on) almanac.close();
        },
      })
    : null;
  // (Fighting 48) Her runway: its card builds her planes and takes one up (./runway/runway-ui.ts).
  const runway: RunwayUi | null = view
    ? createRunwayUi({
        empire,
        stage: view.stage,
        world: () => o.game.world,
        worldToScreen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { screenToRay: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        only: () => {
          only(almanac);
          if (phone.on) almanac.close();
        },
        shortGold: () => count.bump(false),
        track,
      })
    : null;
  // (Home 18) A settlement's charter: the tag over its undyed standard, its card (./works/charter-ui.ts).
  const charter: CharterUi | null = view
    ? createCharterUi({
        empire,
        stage: view.stage,
        worldToScreen: (p) => view.worldToScreen(p),
        ...(view.screenToRay ? { screenToRay: (x: number, y: number) => view.screenToRay!(x, y) } : {}),
        only: () => {
          only(almanac);
          if (phone.on) almanac.close();
        },
        shortGold: () => count.bump(false),
        track,
      })
    : null;
  // (Home 18) Word of a raider on her routes (./works/route-alert.ts).
  const alert: RouteAlert | null = view?.setCamera ? createRouteAlert({ empire, look: (x, z) => glide(x, z, 3) }) : null;
  // (Fighting 30) Word of an attack on her town, and what it broke, to be mended.
  attack = view ? createAttackAlert({ empire, stage: view.stage, look: (x, z) => glide(x, z, 1.4), screen: (p) => seenOnScreen(view as never, p) }) : null;
  const mending: MendingUi | null = view
    ? createMendingUi({ empire, stage: view.stage, worldToScreen: (p) => view.worldToScreen(p), say: (text) => count.line(text), shortGold: () => count.bump(false), paid: () => (shownBlocks.catchUp(empire().blocks), (dirty = true)), track })
    : null;
  if (mending) offs.push(() => mending.dispose());
  /** (Fighting 30) No attack sets out while she reads a card (looked at now and then). */
  let cardsIn = 0, reading = false;
  const holdCards = (): void => {
    if (!root || ++cardsIn < CARDS_EVERY) return;
    cardsIn = 0;
    let open = false;
    for (const c of root.getElementsByClassName('lc-lights-card')) open ||= shows(c as HTMLElement);
    if (open === reading) return;
    reading = open;
    empire().holdRaids('card', open);
  };
  const toggle = (c: Card): void => {
    if (c.isOpen) return void c.close();
    only(c);
    c.open();
  };
  const count = createCount(empire, { openGold: () => toggle(gold), openAsks: () => openLog(), playable, ...(view ? { aboard: () => aboardOn(view.stage), coming: () => goldComing(view.stage) } : {}), blocks: () => (view ? shownBlocks.shown : empire().blocks) });
  // (Home 06c) "While you were away": a paper tag under the count, in its column.
  const awayTag = createAwayTag();
  count.el.append(awayTag.el);
  // The Blocks tile rises as the cards land (Derek): ./blocks-shown.ts, told by the town's flights.
  const shownBlocks = createShownBlocks(empire().blocks, performance.now());
  // (Platform 33) What an undo, a redo or an erase gives back is on it at once: no card flies for that.
  const givesBack = createGivesBack(shownBlocks, {
    count: () => empire().blocks,
    looked: () => o.host.looked?.(),
    owing: () => o.host.owing?.() ?? false,
    rose: (n) => {
      dirty = true;
      takeBack?.blocks(n, cameFrom);
      cameFrom = [];
    },
  });
  // (Home 40) What she takes back flies to the bar (./take-back.ts).
  const takeBack: TakeBack | null = view ? createTakeBack({ stage: view.stage, hers: (w) => empire().pieces?.(w) ?? [], worldToScreen: (p) => view.worldToScreen(p), root: () => root, tray: () => tray?.el ?? null }) : null;
  const keysTag = createKeysTag();
  /** Where the Blocks on their way back stood. */
  let cameFrom: readonly CellKey[] = [];
  // (Fighting 34) Over the gold itself: how safe it is, in one line.
  count.el.querySelector('[data-ui="gold-open"]')?.addEventListener('pointerenter', (ev) => {
    const now = safetyNow(empire());
    if (now) (ev.currentTarget as HTMLElement).title = safeText(now);
  });
  const cardsNow = (): Cards => (view ? blockCardsNow(view.stage) : { flying: 0, expected: 0 });
  // (Home 40) The gold bumps as its coins land: at the first, a few times a second while they stream, and at the last.
  let bumped = 0;
  if (view)
    offs.push(
      onCoinsLanded(view.stage, (_, last) => {
        const now = performance.now();
        if (!last && now - bumped < 160) return;
        bumped = now;
        count.bump(true);
        bumpHelm('gold');
      }),
      onBlockCards(view.stage, (p) => {
        if (shownBlocks.landed(p.landed, empire().blocks, performance.now(), p)) {
          lightsTray.bump();
          bumpHelm('blocks');
          dirty = true;
        }
      }),
    );
  const lightsTray = createLightsTray(empire, {
    shownBlocks: () => (view ? shownBlocks.shown : empire().blocks),
    bought: (n, cost) => {
      shownBlocks.catchUp(empire().blocks);
      track('empire_bought', { stock: 'blocks', n, coins: cost });
    },
    boughtPower: (power, cost) => (heldWas.set(power, empire().powers().find((p) => p.power === power)?.held ?? 1), track('empire_bought', { stock: power, n: 1, coins: cost })),
    short: (x, y, price) => {
      count.bump(false);
      const c = view?.canvas?.getBoundingClientRect();
      o.say(price !== undefined ? toolLines.line('raid-tools.none', { gold: goldText(price) }) : t('Not enough gold'), x - (c?.left ?? 0), y - (c?.top ?? 0));
      track('empire_refused', { why: 'power' });
    },
    shortBlocks: (x, y, price) => {
      count.bump(false);
      const c = view?.canvas?.getBoundingClientRect();
      o.say(shortText(empire(), price), x - (c?.left ?? 0), y - (c?.top ?? 0));
      track('empire_refused', { why: 'blocks' });
    },
    opened: () => {
      gold.close();
      tray?.closePopups();
    },
  });
  const handGame = lightsGame(o.game, empire, (r) => (refusal = r), () => o.host.guide?.fire ?? null, () => o.host.looked?.());

  // ── what the Empire says ───────────────────────────────────────────────
  let dirty = true;
  offs.push(
    empire().on('changed', () => (dirty = true)),
    // (Blocks won bump the tile as their cards land; without a town on screen, at once.)
    empire().on('blocks', (b) => {
      dirty = true;
      if (b.n > 0 && !view) lightsTray.bump();
    }),
    empire().on('discovered', unlocked),
    empire().on('traded', () => count.bump(true)),
    empire().on('away', (a) => {
      // (Home 06c) On the shared paper tag, which tills earned, by name; not one bare sum.
      if (a.gold > 0) {
        awayTag.show(a.by, empire().producers());
      }
    }),
  );

  // When the goal moves on (a part of it met, a new chapter), its line peeks out under the count for a few
  // seconds; The town asks never opens by itself over the town.
  let goalWas = '';
  const goalKey = (): string => `${empire().chapter}|${empire().goal.done}`;
  let refreshIn = 0;
  /** The view is a map (far out, or the flat chart): the tray, the hands and the extras step back. */
  let mapped = false;
  /** (Home 17) The Almanac's button stepped back (zoomed out). */
  let almanacAway = false;
  const isMap = (): boolean => {
    const cam = view?.getCamera?.();
    // (Lighthouses 10) At a helm taken from the map ("Sail there", "Travel here") the eye is hers, whatever the zoom behind it.
    if (!cam || view?.getEyeCamera?.()) return false;
    const r = view?.canvas && canvasBox(view.canvas);
    const aspect = r && r.height > 0 ? r.width / r.height : window.innerWidth / Math.max(1, window.innerHeight);
    return cam.zoom < Math.max(MAP_ZOOM, flatStart(aspect));
  };

  /** (Home 20) The buildings on the bar when it was last looked at. */
  let hadBuildings: ReadonlySet<string> | null = null;
  /** The tray is as wide as the fullest drawer shows now (a chapter's specials widen Buildings). */
  const fitTray = (): void => {
    tray?.el.style.setProperty('--lc-slots', String(lightsTray.slots()));
    hadBuildings ??= new Set(lightsTray.buildings());
  };
  /** A new building arrived: its button is scrolled to if out of sight (a phone), or, on another tab, its tab bumps. */
  const showSpecials = (): void => {
    const now = lightsTray.buildings(), had = hadBuildings;
    hadBuildings = new Set(now);
    const came = had ? now.filter((id) => !had.has(id)) : [];
    if (!tray || !came.length) return;
    const button = tray.el.querySelector<HTMLElement>(`.lc-item[data-item="${came[0]}"]`);
    if (button) return void button.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    const tab = tray.el.querySelector<HTMLElement>(`[role="tab"][data-drawer="${drawerOf(came[0]!, true)}"]`);
    if (!tab) return;
    tab.classList.remove('lc-bump');
    void tab.offsetWidth;
    tab.classList.add('lc-bump');
  };

  const api: LightsUi = {
    count,
    tray: lightsTray,
    gold,
    missions,
    almanac,
    films: () => {
      const list = view ? filmsSeen(view.stage) : [];
      return view && list.length ? { title: filmLines.line('films.almanac'), list, play: (id) => playAgain(view.stage, id) } : null;
    },
    phone,
    goes: (acts) => void (goes = acts),
    tools(undo, redo, turn) {
      for (const [b, name] of [[undo, 'undo'], [redo, 'redo']] as const) b.querySelector('.lc-btn-icon')!.innerHTML = paint(name);
      return el('div', { class: 'lc-card lc-tray-tools', attrs: { 'data-ui': 'tray-tools' } }, [turn, undo, redo]);
    },
    works,
    runway,
    handGame,
    finds,
    towns,
    raid,
    guide,
    openTrader(port) {
      if (!towns) return;
      if (towns.open === 'trader') return void towns.close();
      only(almanac);
      almanac.close();
      towns.openTrader(port);
    },
    trading: () => (towns?.open === 'trader' ? towns.port : null),
    mapTowns() {
      const states = empire().towns();
      // (World 16) Every town goes to the map with whether it is met: the map marks one only once met or its island
      // explored (src/render/mapmarks.ts `marksOfMask`). Smoke told of over the mist is no finding of it.
      // (Neighbours 10) One she has fired on says so by its name.
      const cross = (tw: { id: string; name: string }): string => {
        const g = neighboursOf(empire()).grudge(tw.id);
        return g ? moodLines.line(`mood.${g}`, { town: tw.name }) : tw.name;
      };
      const list = (o.host.towns?.list ?? []).map((tw) => ({ id: tw.id, x: tw.x, z: tw.z, name: cross(tw), met: !!states.find((s) => s.id === tw.id)?.met }));
      return { towns: list, raid: attack?.thief() ?? raid?.from() ?? null };
    },
    hover(x, y, pick) {
      mend?.at(x, y);
      works?.at(x, y);
      market?.at(x, y);
      great?.at(x, y);
      runway?.at(x, y);
      charter?.at(x, y);
      raidTools?.hover(x, y);
      tells?.at(x, y);
      // (Fighting 40) A gun in her hand: its reach from the square under the pointer.
      const gun = x !== null && y !== undefined && pieceHeld() && !isMap() && isGun(tray?.state.item) ? tray!.state.item : null;
      const gunRay = gun ? (view?.screenToRay?.(x!, y!) ?? null) : null;
      guns?.held(gun, gunRay ? (pickCell(gunRay, o.game.world, o.game.shape.terrain)?.target ?? null) : null);
      // (Kept through the hover's end: a press ends the hover before the tap is taken.)
      if (x !== null && y !== undefined) pointer = { x, y };
      // (Platform 13) The hand over what a click would act on: a thing drawn over the town (a bubble, a hand, the
      // visitor) or a met town; nothing held in the tray and no card open.
      // (Only its own hand: the interface's grab while a view is dragged is left alone.)
      // (Slice 04f) Derek, 2026-12-16: "Make collecting the bubbles … a hover instead of a click." (A tap still gathers.)
      if (x !== null && y !== undefined && view?.screenToRay && !isMap()) {
        const r = view.screenToRay(x, y);
        if (r && townGather(view.stage, r)) hush = pointer;
      }
      // (Home 17) Over a tree of hers the pointer is an axe (the only axe shown while hovering).
      const axe = x !== null && y !== undefined && axeOn() ? (felling?.hover(x, y, pick ?? null) ?? null) : felling?.hover(null, 0, null);
      if (!canvasEl) return;
      const now = canvasEl.style.cursor;
      if (now !== '' && now !== 'pointer' && !isAxeCursor(now)) return;
      const want = axe != null ? AXE_CURSOR : x !== null && y !== undefined && (pointerTakes(x, y) || (!pieceHeld() && !isMap() && (!!works?.over(x, y) || !!market?.over(x, y) || !!great?.over(x, y) || !!runway?.over(x, y) || !!charter?.over(x, y) || !!tells?.offers()))) ? 'pointer' : '';
      if (now !== want) canvasEl.style.cursor = want;
    },
    kept: (c) => keptSquare(o.host.guide?.fire ?? null, keyX(c), keyZ(c)),
    harbour: () => (view && !isMap() ? harboursideOf(view.stage, o.game.shape) : null),
    canLay(edits) {
      o.host.looked?.();
      const r = empire().allows(edits);
      if (r.ok && r.edits.length === edits.length) {
        // (Nothing hangs over what was just laid until the pointer moves on.)
        hush = pointer;
        return true;
      }
      // (Home 19) A Brickworks or a Factory is bought as it is laid (gate.ts), if its price is there.
      if (!r.ok && r.why === 'special') {
        const piece = edits.flatMap((e) => (e.type === 'placeBlock' && isWhole(e.kind) ? [e.kind] : []))[0] ?? null;
        const offer = empire().specials().find((s) => s.piece === piece);
        if (offer && empire().gold >= offer.price) {
          hush = pointer;
          return true;
        }
        refusal = { why: 'special', piece };
        return false;
      }
      refusal = !r.ok && r.why === 'gold' ? { why: 'gold', price: empire().bridgePrice?.(edits) ?? 0 } : { why: 'blocks' };
      return false;
    },
    startLength: (item) => START_LENGTH[item] ?? null,
    noPreview(x, y) {
      // (Home 06b7) After a tap the town took (a bubble gathered, the fire paid), nothing hangs under the pointer
      // until it moves: the town's change would otherwise draw the piece where the bubble was.
      if (hush && Math.hypot(x - hush.x, y - hush.y) <= HUSH_PX) return true;
      hush = null;
      const r = o.view?.screenToRay?.(x, y);
      if (!r) return false;
      if (guide?.overFire(r.origin, r.dir, x, y)) return true;
      // (Home 17) A tree wearing the axe: a click chops it, no piece is laid there.
      if (felling?.over != null && axeOn()) return true;
      return townTakes(o.view!.stage, r, pieceHeld());
    },
    attach(t0, r, canvas) {
      tray = t0;
      root = r;
      canvasEl = canvas;
      r.classList.add('lc-lights');
      r.append(count.el, gold.el, almanac.el);
      // (Slice 04b) On the right, in the count's column under it: the Almanac's button, then the Missions.
      const goalLine = count.el.querySelector<HTMLElement>('[data-ui="goal-line"]');
      if (goalLine) goalLine.insertAdjacentElement('afterend', side);
      else count.el.append(side);
      if (unlocks) r.append(unlocks.el);
      r.append(newBlocks.el);
      if (takeBack) r.append(takeBack.el);
      r.append(keysTag.el);
      if (names) r.append(names.el);
      if (finds) r.append(finds.el);
      if (raidTools) r.append(raidTools.el);
      if (harbour) r.append(harbour.el);
      if (fleetLesson) r.append(fleetLesson.el);
      if (raidMark) r.append(raidMark.el);
      if (fightMark) r.append(fightMark.el);
      if (towns) r.append(towns.el);
      if (mend) r.append(mend.el);
      if (works) r.append(works.el);
      if (market) r.append(market.el);
      if (tells) r.prepend(tells.el);
      if (roads) r.prepend(roads.el);
      if (great) r.append(great.el);
      if (runway) r.append(runway.el);
      if (charter) r.append(charter.el);
      if (alert) r.append(alert.el);
      if (attack) r.append(attack.tag, attack.el);
      if (mending) r.append(mending.el, mending.bar);
      if (fire) r.append(fire.el);
      if (felling) r.append(felling.el);
      if (pencil) r.append(pencil.el);
      if (view && !firelight) firelight = createFirelight(view.stage, canvas, (p) => view.worldToScreen(p));
      if (guide) r.append(guide.el);
      phone.attach(r);
      lightsTray.attach(t0.el);
      works?.attach(t0.el);
      fitTray();
      t0.refresh();
      // (Slice 04c) Nothing in hand that is not on the bar (Auto, held from the start, waits for the Almanac).
      if (!t0.state.idle && lightsTray.shows && !lightsTray.shows(t0.state.item)) t0.setIdle(true);
      lightsTray.paint();
      goalWas = goalKey();
      // Back in an empire past its opening: the goal is said once as it opens.
      if (empire().chapter > 1) count.peek(PEEK_MS);
      // The opening (design 4, chapter 1): a House in hand, the goal where the count will be.
      if (o.host.opening) t0.select('house');
      const onCanvas = (p: readonly [number, number]): [number, number] => {
        const c = canvasBox(canvas);
        return [p[0] - c.left, p[1] - c.top];
      };
      let almanacButton: HTMLElement | null = null;
      flyTargets(
        () => onCanvas(count.coinTarget()),
        () => {
          const helm = helmTarget('blocks');
          if (helm) return onCanvas(helm);
          const r = stillBox(lightsTray.count);
          return onCanvas([r.left + r.width / 2, r.top + r.height / 2]);
        },
        () => {
          // (Asked every frame, coin or no coin: ../../life/page.ts.)
          if (!almanacButton?.isConnected || almanacButton.hidden) almanacButton = r.querySelector<HTMLElement>('[data-ui="almanac-open"]:not([hidden])');
          const q = almanacButton?.getBoundingClientRect();
          return q && q.width > 0 ? onCanvas([q.left + q.width / 2, q.top + q.height / 2]) : null;
        },
      );
      // The Almanac's button bumps as a discovery's stars land on it.
      if (view)
        offs.push(
          onStarsLanded(view.stage, () => {
            const b = r.querySelector<HTMLElement>('[data-ui="almanac-open"]');
            if (!b) return;
            b.classList.remove('lc-bump');
            void b.offsetWidth;
            b.classList.add('lc-bump');
          }),
        );
      count.show();
    },
    cannot: (x, y) => o.say(blockworksLines.line('blockworks.no-here'), x, y),
    showRefusal(x, y) {
      const r = refusal;
      refusal = null;
      if (!r) return false;
      if (r.why === 'blocks') {
        // The ghost already said no; the count shakes, and its tag opens to buy more.
        lightsTray.shake();
        o.say(noBlocksText(lightsTray.count.classList.contains('lc-priced')), x, y);
      } else {
        const piece = r.why === 'gold' ? 'dock' : r.piece;
        lightsTray.shakePrice(piece);
        count.bump(false);
        o.say(shortText(empire(), r.why === 'gold' ? r.price : (empire().specials().find((s) => s.piece === piece)?.price ?? 0)), x, y);
      }
      track('empire_refused', { why: r.why });
      return true;
    },
    tap(stage, ray) {
      // (Home 41) A click on the town puts the ship menu away, as it does every card (one on a ship opens hers after).
      api.shipMenu?.close();
      // (Slice 04f) With a piece in hand a building's card is not opened: the click places the piece.
      if (townTap(stage, ray, pieceHeld())) {
        hush = pointer;
        return true;
      }
      const r = ray as ViewRay;
      // (Home 31) A finger has no hover: its tap on a building of hers says what it is and makes.
      // (Fighting 40) With a mouse, a click on a gun whose upgrade is up buys it.
      if (holds('(pointer: coarse)') && !pieceHeld()) tells?.tap(r);
      else if (!pieceHeld() && tells?.click(r)) return true;
      // Stage 3: a tap on a met survivor town opens its card. (Home 43) Not with a piece in hand: a town of hers is built on as home is,
      // and every click within 12 squares of its middle went to the card, nothing laid and nothing said.
      if (!towns || pieceHeld()) return false;
      const dy = r.dir[1];
      if (!(dy < -1e-3)) return false;
      const k = (CELL_H - r.origin[1]) / dy;
      if (!(k > 0)) return false;
      if (!towns.tapAt(r.origin[0] + r.dir[0] * k, r.origin[2] + r.dir[2] * k)) return false;
      only(almanac);
      almanac.close();
      return true;
    },
    placeAt(x, y) {
      if (!guide || !tray || tray.state.idle || !view?.screenToRay) return null;
      const r = view.screenToRay(x, y);
      if (!r) return null;
      const item = tray.state.item, marked = guide.markedAt(r.origin, r.dir, item);
      if (marked !== null || (item !== 'dock' && item !== 'house')) return marked;
      // (Home 30) On her shipyard's own pieces: built onto it, where it joins (./onto-yard.ts).
      const terrain = o.game.shape.terrain;
      const lay = (x: number, z: number): CellKey | null => {
        if (!inColumnBounds(x, z)) return null;
        const cell = onGround(item, x, z, terrain.height[columnIndex(x, z)]!);
        return cell !== null && o.game.can({ type: 'placeBlock', cell, kind: item, color: 'auto', from: null }).ok ? cell : null;
      };
      return ontoYard(yardsToBuild(empire().yards()), item, r.origin, r.dir, pickCell(r, o.game.world, terrain)?.target ?? NO_CELL, lay);
    },
    pieceHeld,
    claiming: (p) => void (held = p),
    calls: () => guide?.calling() ?? null,
    joining: () => fleetLesson?.joining ?? false,
    showYard() {
      return guide?.showYard() ?? false;
    },
    partRun(x, y) {
      if (!guide || !tray || tray.state.idle || !view?.screenToRay) return null;
      const r = view.screenToRay(x, y);
      return r ? guide.partRun(r.origin, r.dir, tray.state.item) : null;
    },
    givingBack(act) {
      const was = o.game.world, e = empire();
      return givesBack.doing(() => {
        const done = act(), now = o.game.world;
        if (now !== was && takeBack && e.hers) {
          const went = wentBetween(was, now, (b) => e.hers!(b), () => e.pieces?.(was) ?? []);
          takeBack.specials(went.specials);
          cameFrom = went.blocks;
        }
        return done;
      });
    },
    standing(x, y, limit) {
      if (!takeBack || !view?.screenToRay || isMap()) return null;
      return takeBack.under(o.game.world, view.screenToRay(x, y), limit);
    },
    turning: (s) => turnEdits(s, { game: o.game, kept: (c) => api.kept!(c), harbour: (shape) => (view ? harboursideOf(view.stage, shape) : null) }),
    turns: turnsStanding,
    words: { turn: turnWord(), noRoom: noRoom() },
    keys(at, does) {
      // (Home 41) Not over what stands behind an open card: "R turn, take back" lay under the shipyard's, about her yard.
      keysTag.show(does?.back && keysTag.el.parentElement?.querySelector('.lc-lights-card:not([hidden])') ? null : at, does);
    },
    hers: (b) => empire().hers?.(b) ?? false,
    chop(x, y, pick, beside) {
      if (!felling || !axeOn() || !felling.chop(x, y, pick, beside ? THUMB : 0)) return false;
      hush = { x, y };
      // The pointer's axe has gone to chop: the pointer is a plain pointer again (the press's end puts it back).
      return true;
    },
    fell() {
      // (Sea 29) A right click on a ship of hers (glowing under the pointer) opens her card, and erases nothing.
      return !isMap() && rightTapAt();
    },
    closeAll(o2) {
      const a = gold.close();
      // (Slice 04c) A press on the town leaves the Almanac open (it is the reference she builds from); Esc and the
      // rest put it away.
      // (Look 04) On a phone it is a sheet over the town: a press on the town puts it away as any other.
      const b = o2?.press && !phone.on ? false : almanac.close();
      const c = finds?.close() ?? false;
      const f = fire?.close() ?? false;
      const w = towns?.close() ?? false;
      const k = [works?.close(), market?.close(), great?.close(), runway?.close(), charter?.close()].some(Boolean);
      const y = awayTag.close();
      const p = phone.close();
      return lightsTray.close() || k || p || a || b || c || f || w || y;
    },
    changed() {
      dirty = true;
    },
    frame() {
      stepTurn();
      count.show();
      names?.frame();
      unlocks?.frame();
      const key = goalKey();
      if (key !== goalWas) {
        goalWas = key;
        count.peek(PEEK_MS);
      }
      const map = isMap();
      if (map !== mapped) {
        mapped = map;
        count.mapped(map);
        root?.classList.toggle('lc-lights-map', map);
        if (map) {
          lightsTray.close();
          fire?.close();
        }
      }
      fire?.frame();
      felling?.frame(axeOn());
      // (Home 17) Zoomed out, the Almanac's button steps back (an open sheet stays open, with its button).
      const zoom = view?.getCamera?.()?.zoom;
      if (zoom !== undefined) {
        // (Look 04: an upright phone opens zoomed out past that already; there only the map puts it away.)
        const far = phone.on ? 0 : 1;
        if (!almanacAway && (map || zoom < ALMANAC_AWAY * far)) almanacAway = true;
        else if (almanacAway && !map && zoom > ALMANAC_BACK * far) almanacAway = false;
      }
      almanac.away(almanacAway);
      const here: PlaceId[] = almanac.here ? ['book'] : [];
      if (api.shipMenu?.ready()) here.push('ship');
      if (goes) here.push('map', 'home');
      places.show(here, map ? 'map' : almanac.isOpen ? 'book' : api.shipMenu?.asked ? 'ship' : null);
      towns?.frame(map);
      works?.frame({ map, free: !pieceHeld() });
      market?.frame({ map, free: !pieceHeld() });
      if (view) greatInHand(view.stage, tray && !tray.state.idle && !map ? tray.state.item : null);
      great?.frame({ map, free: !pieceHeld() });
      runway?.frame({ map, free: !pieceHeld() });
      charter?.frame({ map, free: !pieceHeld() });
      tells?.frame({ free: !map && !pieceHeld() && !reading && !almanac.isOpen && !gold.isOpen && !view?.getEyeCamera?.(), clear: noOtherTag });
      roads?.frame({ map, item: pieceHeld() ? tray!.state.item : null, pointed: tells?.told() ?? null });
      attack?.frame();
      mending?.frame({ map });
      alert?.frame({ hidden: attack?.at() != null });
      holdCards();
      // Stage 3: Mend's price by the pointer while Mend is in hand (not on the map).
      mend?.frame(!map && !!tray && !tray.state.idle && tray.state.item === 'mend');
      // Stage 3: the last of a power spent: the tool is put down (its price shows on the tray again).
      for (const p of empire().powers()) {
        const was = heldWas.get(p.power);
        heldWas.set(p.power, p.held);
        const item = (Object.keys(POWER_OF_TOOL) as ItemId[]).find((k) => POWER_OF_TOOL[k] === p.power);
        // (Fighting 37) One more, not bought: a raid beaten, a treasure. It flies to the bar.
        if (was !== undefined && p.held > was && item && !raidTools?.teaching) newBlocks.show([item], (name) => toolLines.line('raid-tools.more', { name }));
        if (was === undefined || was <= 0 || p.held > 0 || !tray || tray.state.idle) continue;
        if (tray.state.item !== item) continue;
        tray.setIdle(true);
        if (pointer && !raidTools?.teaching) o.say(toolLines.line('raid-tools.none', { gold: goldText(p.price) }), pointer.x, pointer.y);
      }
      pencil?.frame(map);
      firelight?.frame(map);
      guide?.frame(map);
      showClaim(map);
      phone.frame(map);
      // (Home 30) As the note comes to ask for a click on something of the town's (a tree, her boat, the yard), the piece just
      // laid goes back on the bar: with it in hand the click was one more House or Dock laid there.
      const calls = guide?.calling() ?? null;
      if (calls !== calledFor) {
        calledFor = calls;
        if (calls !== null && CLICKS_TOWN.has(calls)) putBack();
      }
      // (Home 41) Her first yard stands: what comes next is a click on it. With the Dock still in hand that click laid one more.
      const yards = empire().yards().length;
      if (yards > 0 && yardsWere === 0 && tray?.state.item === 'dock') putBack();
      yardsWere = yards;
      // (Slice 04e) The bread chain asks for a field: the Garden comes to the bar as any new block kind does, told as it comes.
      // (Home 30) And the Plaza, as the guide offers a shop.
      const wants = guide?.calling() === 'bread-field' ? 'garden' : guide?.calling() === 'earn-shop' ? 'plaza' : guide?.sells() ? 'path' : null;
      if (wants) {
        const fresh = contentOf(empire(), blockKinds)?.unlock([wants]) ?? [];
        if (fresh.length) {
          dirty = true;
          newBlocks.show(fresh);
        }
      }
      // (Home 06b) From the first sale on the goal card says the guide's one next thing.
      const card = guide?.card() ?? null;
      if (card !== cardWas) {
        cardWas = card;
        const g = count.el.querySelector<HTMLElement>('[data-ui="goal-line"]');
        if (g && card) g.dataset.guide = card;
        else if (g) delete g.dataset.guide;
      }
      // The goal pill steps aside while a card is open under the count (the card says its line).
      count.el.classList.toggle('lc-lights-carded', gold.isOpen);
      finds?.frame(map);
      raidTools?.frame(map);
      harbour?.frame(map);
      fleetLesson?.frame(map);
      raidFrame(map);
      fightFrame(map);
      if (lightsTray.specialsChanged()) {
        fitTray();
        tray?.refresh();
        showSpecials();
      }
      givesBack.frame();
      if (shownBlocks.update(empire().blocks, performance.now(), cardsNow())) dirty = true;
      if (dirty) {
        dirty = false;
        lightsTray.paint();
      }
      if (myTurn(++framed)) oneThing();
      // The open card follows the Empire a few times a second.
      if (++refreshIn >= 15) {
        refreshIn = 0;
        milestones.look();
        gold.refresh();
        missions.refresh();
        almanac.refresh();
        // (Slice 04b) A card open over the column on the right (the gold's, a dock's, a town's…): the column steps aside.
        // (Home 42: the places stay, but for a card that lies on them.)
        const cards = [...(root?.querySelectorAll<HTMLElement>('.lc-lights-card:not([hidden])') ?? [])].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
        const under = (n: HTMLElement): boolean => {
          if (!cards.length) return false;
          const q = n.getBoundingClientRect();
          return q.height > 0 && cards.some((r) => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top);
        };
        for (const n of [missions.el, places.el]) n.classList.toggle('lc-lights-side-away', under(n));
      }
    },
    get quietHand() {
      // (Home 41) Never said here: it came up as she only looked into another tab, and the bar shows what is in hand.
      return true;
    },
    debug: () => ({ ...count.debug(), ...lightsTray.debug(), card: gold.isOpen ? 'gold' : almanac.isOpen ? 'almanac' : null, fire: o.host.guide?.fire ?? null }),
    dispose() {
      setClaimLook({ edge: 0, reach: null });
      for (const off of offs) off();
      flyTargets(null, null);
      names?.dispose();
      finds?.dispose();
      towns?.dispose();
      raid?.dispose();
      raidTools?.dispose();
      harbour?.dispose();
      fleetLesson?.dispose();
      mend?.el.remove();
      works?.dispose();
      market?.dispose();
      great?.dispose();
      runway?.dispose();
      charter?.dispose();
      tells?.dispose();
      roads?.dispose();
      fire?.dispose();
      pencil?.dispose();
      felling?.dispose();
      firelight?.dispose();
      firelight = null;
      guide?.dispose();
      lightsTray.close();
      root?.classList.remove('lc-lights', 'lc-lights-map');
      for (const n of [count.el, gold.el, lightsTray.side, lightsTray.tag]) n.remove();
      missions.dispose();
      almanac.dispose();
      phone.dispose();
      newBlocks.dispose();
      takeBack?.dispose();
      side.remove();
      unlocks?.el.remove();
    },
  };
  return api;
}
