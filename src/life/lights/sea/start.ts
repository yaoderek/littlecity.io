// Chapter 3 at sea, put together for the shell (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell (src/app/main.ts, marked) calls `startSea` once the empire, its jobs and the interface are up,
// `frame(dt)` once a frame and `dispose()` with the empire. It:
//
//   - makes the boat (src/empire/voyage/voyage.ts) over the empire's rules and the light field, where she
//     was saved (`state.voyage`), and keeps her saved as she moves;
//   - gives the town's life what to draw (./show.ts, ./boat.system.ts);
//   - registers the helm (src/empire/jobs/helm.ts) with the jobs' frame;
//   - shows the bubbles (paper bubbles in ink, like the hand buttons): "Repair the boat" with its price
//     over the wreck in chapter 3; a ship's wheel over the mended boat (take the helm); "Relight" with its
//     price over her when she lies off a dead beacon. None at map zoom, while a job runs or flying;
//   - at the helm, offers the one act in reach (./acts: one ring on the water round the nearest thing in reach of
//     her, one word above it; E, Enter or a click does it, a click on another thing in reach moves the ring), and
//     writes the name of each find over it as it is first seen (out of the helm the Finds owner rings the bell
//     and writes "Found!" over it, from the rules' same `found` event);
//   - keeps the boat's lamp on the light field where she lies (`setBoat`: what she is beside shows in
//     colour; the shell leaves it out of what may be built);
//   - gives the finds' card where she lies (`boat()`) and "Sail there" (`sail(find)`: the helm, her course
//     set toward it; she steers herself until the player steers);
//   - (Sea, order 03) tells the mist's shaders of the sea (render/cloud.ts `setSeaLook`: where the water is lit,
//     how heavy the sea is) and of her lamp (render/mist.ts `setLampReach`), and at the helm draws what stands
//     above the mist (./horizon.ts): the glow of home's fire and of every lit light within far sight. (The
//     lighthouses themselves stand over it as they are: ../lighthouses/towers.show.ts, render/mist.ts.)

import { hyp } from '@/core/hyp';
import { bigShipsOf, floatsOf, tellHers } from '@/life/ships/news';
import { boatOf, hasDeck, hasTubes } from '@/empire/lights/sea/boats';
import burnRules, { BURN } from './boatyard/fireship/burn.rules';
import { mountSpecial } from './boatyard/special.tag';
import specialLines from './boatyard/special.lines';
import beltRules from './shop/belt/belt.rules';
import { mountBelt } from './shop/belt/belt.tag';
import { beltIcon } from './shop/belt/icons';
import { mountRace, racing, type RaceShell } from './race/race';
import raceRules from './race/race.rules';
import diveRules from './boatyard/submersible/dive.rules';
import { setShoals } from '@/life/lights/ships/boats/motion';
import { portOf } from './moor/port';
import { bandOf } from './life/waters';
import { findPieceYards } from '@/empire/lights/sea/yard';
import { CELL_H, key, keyX, keyZ, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import { ruinStage } from '@/world/damage';
import { gunOnRay, upHigh } from '@/life/lights/fighting/blast/aim-gun';
import { inSolid, solidTop } from '@/life/lights/fighting/blast/solid';
import type { Empire } from '@/empire/lights-api';
import type { EmpireJobs } from '@/empire/jobs';
import { helmJob, type HelmClick, type HelmJob } from '@/empire/jobs/helm';
import { FILM_LAMP, filmWater } from '../films/hold';
import { hasFilm, meetWonder } from '../films/wonders/meet';
import { seeWonder, sightOf, wonderInSight, wondersSeen } from './first-sight/first-sight';
import { actSound } from '@/life/lights/sound/doing';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { fleetHulls } from '@/life/lights/nations/show';
import { raidHulls, seaKeep } from '@/life/lights/raid/keep';
import { raidsOf } from '@/life/raid/raids';
import { joltShip } from '@/life/lights/fighting/blast/hit';
import type { Job } from '@/empire/jobs/types';
import { areasOf } from '@/world/big/areas';
import { sailedIn } from './areas/sailed';
import type { BoatStep } from '@/empire/lights/sea/steps';
import { BERTH_REACH, createVoyage, solidOf, type Voyage } from '@/empire/voyage/voyage';
import roundsRules from '../towns/rounds/rounds.rules';
import { seaWay } from '@/empire/voyage/sea-way';
import { nearestClear, seaBuilt } from '@/empire/voyage/solid';
import { deepestIn, directionOf, drawnHullOf, headingOf, HULL_GAP, hullFits, hullOf as craftHull, mastheadOf, type Afloat, type Boat, type HullBox, type SeaWind } from '@/empire/voyage/sailing';
import { CRAFT } from '@/empire/lights/sea/tuning';
import { craftKey, FOE_HULL } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import { num, t } from '@/i18n';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import type { TownView } from '@/render/api';
import type { JobInput } from '@/empire/jobs/types';
import { setSeaLook, SEA_LIGHTS } from '@/render/cloud';
import { LAMP_FULL, setLampReach } from '@/render/mist';
import shopLines from './shop/shop.lines';
import { CALLERS, ROVERS } from '@/empire/lights/fighting/hulls';
import fireworkLines from './firework/firework.lines';
import fireworkRules, { PRICE as FIREWORK_PRICE } from './firework/firework.rules';
import { burstOn } from './firework/told';
import { RAIL } from './firework/tune';
import { mouthOf, tubeOf } from './firecracker/fan';
import crackerLines from './firecracker/firecracker.lines';
import { rackPips } from './firecracker/pips';
import rackRules from './firecracker/rack.rules';
import { setEyeAway } from './missile/eye-away';
import { bombedOn } from '../sky/bombs';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import { setDeck, setFlyer } from '../sky/hook';
import { skyHud } from '../sky/hud';
import lastBattle from '../fighting/last-battle/last-battle.rules';
import { gunnersOf } from '../sky/gunners';
import { createPlaneJob } from '../sky/pilot';
import planesRules, { PLANE_LIST, PLANE_PRICE } from '../sky/planes.rules';
import { deckOn, newDeck } from '../sky/strip';
import skyLines from '../sky/sky.lines';
import missileLines from './missile/missile.lines';
import missileRules, { MISSILE } from './missile/missile.rules';
import monuments from '../wonders/mending/monuments.rules';
import { aimedAt, createPilot } from './missile/pilot';
import { missileTimer } from './missile/timer';
import './missile/missile.css';
import { isFilming } from '@/render/sea-storm';
import { mountHelmKeys } from './helm-keys';
import { flatStart } from '@/render/sea/plan';
import type { WorldPlan } from '@/world/big/empire-world';
import { HELM_PAGE, keepClear } from '@/life/lights/tag/keep-clear';
import { canvasBox, sizeOf, standing as elementOf, stillBox } from '@/life/lights/boxes';
import { FIND_REACH, type Find } from '@/world/big/finds';
import { drawnBoat, repairing, seaMarks } from './boat.system';
import { findsOf } from '../finds/finds';
import { findTop, tapBubble } from '../finds/finds.system';
import { clearWay, layRescue, type RescueRocks } from './rescue/lay';
import rescueRules from './rescue/rescue.rules';
import { heldWords, lighthouseName } from '../lighthouses/chain';
import chainLines from '../lighthouses/chain.lines';
import { lampOf } from '../lighthouses/towers.show';
import { slotOfLight } from '@/empire/lights/lighthouses/around';
import { addTapTargets, tapAt as townTap, type Ray } from '../taps';
import type { EyePose } from '@/render/api';
import { allActs, offered, ringed, type ActWorld, type Offer } from './acts';
import type { ActTarget } from './acts/act';
import { eyeRay, eyeToScreen as projectEye, seenOnScreen } from './eye';
import gun, { flightOf, type Gun } from './acts/gun.rules';
import gunLines from './acts/gun.lines';
import { cornersOf, createFightView, FIGHT, hides, secondOf, touchMargins, type Held, type Second } from './fight-view';
import { darkOn } from '../shore/firepool.system';
import { createHorizon, type Horizon, type Standing } from './horizon';
import { setWheelAct } from '@/life/lights/fighting/fleet/pier-helm';
import fleetRules, { type Fleet, type FleetShipView } from '@/life/lights/fighting/fleet/fleet.rules';
import fleetLesson from '@/life/lights/fighting/fleet-lesson/fleet-lesson.rules';
import { pickAt } from '@/life/lights/fighting/target/pick';
import { fleshOnRay } from '@/life/lights/fighting/kraken/flesh';
import krakenRules from '@/life/lights/fighting/kraken/kraken.rules';
import targetLines from '@/life/lights/fighting/target/target.lines';
import { nextShip } from '@/life/lights/fighting/command/next/next';
import nextLines from '@/life/lights/fighting/command/next/next.lines';
import { nameOf } from '@/life/lights/ships/launch-plate';
import type { ShipKind } from '@/empire/lights-api';
import wonderFights from '@/life/lights/fighting/wonder-fights/wonder-fights.rules';
import sirensRules from '@/life/lights/sea/sirens/sirens.rules';
import duelLines from '@/life/lights/fighting/duel/duel.lines';
import anglerRules, { BAIT } from '@/life/lights/fighting/angler/angler.rules';
import duel, { boxOfFoe, type Duel } from '@/life/lights/fighting/duel/duel.rules';
import townAttack from '@/life/lights/fighting/town-attack/town-attack.rules';
import { fleetOf } from '../ships/fleet.system';
import { townsLife } from '../towns/towns.system';
import deck from './met/deck/deck.rules';
import ghostShip from './met/ghost-ship/ghost-ship.rules';
import dolphins from './met/dolphins/dolphins.rules';
import { carryHer, roughPace, type SeaAtHer } from './hostile/carry';
import firstBoat from './firstboat.lines';
import { actTag, setHow, tagWords } from '../tag/tag';
import { asking } from '../ask/ask';
import { hushed, hushPassing, mountPassing, passLine, setPassing, type PassLine } from '../tag/passing';
import { mischiefOf } from '@/life/mischief/director';
import { ruinName } from '../ruins/names';
import { viewShake } from '../fighting/blast/shake';
import { inGreatFight } from '../fighting/wonder-fights/quiet.show';
import { mountMortarReticle } from './mortar/reticle';
import mortarRules, { MORTAR } from './mortar/mortar.rules';
import mortarLines from './mortar/mortar.lines';
import giftRules from '../fighting/wonder-gifts/wonder-gifts.rules';
import { DASH } from '../fighting/wonder-gifts/serpent/dash';
import giftLines from '../fighting/wonder-gifts/gifts.lines';
import { itemName } from './treasure/items.lines';
import { itemPicture } from '../fighting/wonder-gifts/pictures';
import harpooners from '../fighting/harpooners/harpooners.rules';
import herHarpoonRules from '../fighting/harpooners/her-harpoon.rules';
import shopRules from './shop/shop.rules';
import { fitted, keelShare, seeShare, turnShare } from '@/empire/lights/sea/gear';
import serpent from '../fighting/serpent/serpent.rules';
import { scaleTurn } from '../fighting/serpent/scale';
import { craftUpKey, shipKey } from '@/empire/lights/sea/upgrades';
import { groundUnder, landingFor, underMist } from './landfall';
import landfallLines from './landfall.lines';
import { useSea, type SeaShow, type WreckPose } from './show';
import { setAtHelm } from '../at-helm/at-helm';
import { setBringingIn } from './brought-in';
import { mountTurnback } from './turnback';
import { mountHelmChart } from './chart/chart';
import { chartSource } from './chart/source';
import { mountHelmColumn } from '@/life/lights/frame/helm-column';
import { homeButton } from '@/life/lights/fighting/fleet/home-acts';
import { mountHelmHome } from '@/life/lights/fighting/fleet/helm-home';
import { onLookAt, missionKey } from './chart/goals';
import { mountWorldMap } from './chart/world-map';
import { treasureKey } from './treasure/card';
import { huntNow } from './treasure/hunt';
import './sea.css';
import { createLead, HELP, helpFoe, wordsIn } from './touch/aim-help';
import { mountHelmTouch, type HelmTouch, type TouchAct } from './touch/controls';
import { touchPicture } from './touch/pictures';
import { onPage } from '@/life/page';
import { myTurn } from '@/life/standing';
import { builtColumns } from '@/world/standing';
import { piecesOf } from '@/empire/lights/shared/pieces';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function hide(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

/** Below this zoom (or once the flat map takes over) the view is a map: no bubbles. */
const MAP_ZOOM = 0.5;

export interface SeaHost {
  view: TownView;
  parent: HTMLElement;
  plan: WorldPlan;
  height: Uint8Array;
  material: Uint8Array;
  /** (Sea 43) How shallow the water is, 0 the deep to 255 (World 09); absent: not known, no shallows. */
  shelf?: Uint8Array;
  /** The record's state: the boat is kept in `state.voyage`. */
  state: Record<string, unknown>;
  empire: Empire;
  /** The light field (the Light owner's LightField). */
  field: { open?(columns: ArrayLike<number>, a: number, b: number): boolean; look(x: number, z: number, radius?: number): boolean; seen(x: number, z: number): boolean; clear?(x: number, z: number): boolean; readonly version: number };
  jobs: EmpireJobs;
  /** Where the wreck lies on the beach (the town's beach.ts), or null. */
  wreck: WreckPose | null;
  world(): World;
  /** (Platform 33) The rules have looked at that world (after a blast they do a moment later). Not given: always. */
  looked?(): boolean;
  wind(x: number, z: number): SeaWind;
  /** The boat's lamp on the light field (null: none, while she is wrecked). */
  setBoat(at: { x: number; z: number } | null): void;
  /** The boat moved: save the empire soon. */
  keep(): void;
  /** One short line to the player (the interface's toast). */
  tell(line: string): void;
  /** The interface is put away (a glide, a job). */
  hidden(): boolean;
  /** (Home 31) The ship menu (ship, shop, fleet, trade) over the sea: whether there is one, opened on its last tab or put away. */
  menu?: { ready(): boolean; toggle(): void; close(): void };
}

export interface Sea {
  readonly voyage: Voyage;
  readonly helm: HelmJob;
  frame(dt: number): void;
  /** Takes the helm (as the wheel bubble does). */
  takeHelm(): boolean;
  /** Where she lies (world columns), or null while she is wrecked: the finds' card. */
  boat(): { x: number; z: number } | null;
  /** "Sail there": the helm, her course set toward the find. */
  sail(find: Find): boolean;
  /** For tests and pictures: what stands above the mist as last drawn, far sight now, the sea's marks. */
  debug(): {
    standing: ReturnType<Horizon['drawn']>;
    sight: number;
    marks: ReturnType<typeof seaMarks>;
    /** At the helm: the act that wears the ring (its word as written), and everything in reach. */
    act: { id: string; name: string; word: string; can: boolean } | null;
    reach: string[];
    /** (Order 10) The view in a fight: what it holds, whether it is still easing, and her and each held foe as boxes on the screen. */
    /** (Fighting 10d) The mouse's look: degrees the view is turned round her from behind her (+: to her left), its tilt, and the mouse (held by the page, freed by Escape, or never held). */
    look: { yaw: number; tilt: number; mouse: 'locked' | 'freed' | 'free' };
    /** (Fighting 10b) The circle as drawn: where, its radius, the weapon, seconds to load, how far drawn round (1: loaded), held at the reach. */
    aim: { x: number; z: number; r: number; gun: string; loaded: number; part: number; atReach: boolean; ticks?: number } | null;
    /** (Fighting 10b, for pictures) The foes afloat: where each lies and its heading. */
    foes: { id: string; x: number; z: number; heading?: number | null; muzzle?: number }[];
    /** (Fighting 10b, for the fight's tally) The falls of the last seconds, hers and the foes', the foes' rings, and her hull. */
    falls: { hers: { at: number; hit: boolean }[]; theirs: { at: number; hit: boolean }[]; rings: { foe: string; x: number; z: number; r: number; in: number; closing: boolean }[]; hull: { hits: number; of: number; sunk: boolean } | null };
    fight: { held: string; easing: boolean; firing: string[]; her: [number, number, number, number] | null; foes: { id: string; box: [number, number, number, number] | null }[] };
    /** Where the world's finds lie (for pictures: she is put beside one). */
    finds: { id: string; kind: string; x: number; z: number }[];
  };
  dispose(): void;
}

/** The keys line (order 10): said once a session, till she has been this many seconds under way (faster than `way` columns a second). */
const KEYS = { fade: 0.9 } as const;
/** (Lighthouses 10) Travel between lit lights: not to one within `near` columns; an armed foe within `fight` is a fight; her ships lie `astern` apart behind her. */
const TRAVEL = { near: 14, home: 45, fight: 26, astern: 6 } as const;
/** (Look 04) A passing line at the helm on a phone has at most this many words (what a tap asked for may have more). */
const TOUCH_WORDS = 5;
/** (Look 09) The tags that may stand over the sea at the helm, the first the one that never gives way (E's own) (what of the page none may lie on: ../tag/keep-clear.ts). */
const HELM_TAGS = ['sea-act', 'sea-send-home', 'sea-special', 'sea-missile', 'sea-relight', 'sea-repair', 'sea-wonder-name'] as const;
/** What stands top right at the helm (Home 42): nothing over the water is written behind it. */
const FRAME = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? '.lc-helm-missions' : '.lc-helm-column';
/** The ring round a hull (order 10): water clear of its ends, how much of the act's own size is added, its points, how high a hull hides the water behind it (her own with her sail), and the least share of it worth drawing, on the water and on land (in bits on a hillside it is a stray line). */
const RING = { clear: 0.12, aim: 0.7, points: 64, hull: 0.75, sail: 1.7, least: 0.3, ashore: 0.8 } as const;

// (Sea 16) A small pier, drawn as the hammer is: its deck out over two piles, the water under it.

const SAIL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13"/><path d="M12 4c4 2 6 6 6 10h-6z"/><path d="M10 7c-2 2-3.5 4.5-4 7h4"/><path d="M3.5 17h17l-2.5 4H6z"/></svg>';
const HAMMER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l8.5-8.5"/><path d="M11.5 4.5l3-1.5 6 6-1.5 3-2-2-2 2-3.5-3.5 2-2z"/></svg>';
const FLAME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.2 3.4C11.4 8.8 11 6 12 3z"/><path d="M8 21h8"/></svg>';

/** A find's name as the player reads it when it comes out of the mist. */
export function findName(f: Pick<Find, 'kind' | 'id' | 'what'>): string {
  if (f.what) return ruinName(f.what, false);
  switch (f.kind) {
    case 'wreck':
      return t('A wreck');
    case 'beacon':
      return t('A dead beacon');
    case 'ruin':
      return f.id === 'hut' ? t('A ruined hut') : t('Old ruins');
    case 'shoal':
      return t('A shoal');
    case 'fragment':
      return t('A bottle with a chart in it');
    case 'timber':
      return t('Good timber');
    case 'rescue':
      return '';
  }
}

/** (Slice 06) How long after the last shot at her the fight is still on (ms). */
const FIRED_ON_MS = 8000;

export function startSea(host: SeaHost): Sea {
  let firedOn = -Infinity;
  const { view, empire, plan } = host;
  // (Sea 19) What is built on the water, at the water's level or above it (a span, its footing): solid to every craft.
  // (Platform 33) The same list while none of it changes, so a house on land lays no new sea.
  const builtNow = seaBuilt(host.height, plan.size, true);
  let seaWas: { from: readonly number[]; all: number[] } | null = null;
  const atSeaOf = (w: World): number[] => {
    const from = builtNow(w);
    if (seaWas?.from !== from) seaWas = { from, all: [...from] };
    return seaWas.all;
  };
  let world = host.world();
  // (Sea 14) Every other craft on the water as it is drawn now, each its rectangle (the duel's for a foe): what her
  // helm meets as a shore. A prize is the size it says (its foe's last size, then the duel's hull if it says none);
  // the trader's cog lies the way the towns draw it (Sea 18).
  const foeSize = new Map<string, { long?: number; beam?: number; r: number }>();
  let afloatNow: ReturnType<typeof createVoyage> | null = null;
  let race: RaceShell | null = null;
  const hullsAfloat = (): Afloat[] => {
    const out: Afloat[] = [];
    const box = (what: string, b: HullBox): void => void out.push({ what, x: b.x, z: b.z, heading: b.heading, long: b.long, beam: b.beam });
    for (const f of empire.foes()) {
      // (Fighting 19) A town's ship (her trader) is listed as its own hull below, not again as a foe.
      // (Fighting 24) Nor is what a ship sails over.
      if (!f.afloat || f.owner === 'town-ships' || f.owner === CALLERS || f.owner === ROVERS || f.passes) continue;
      // (Fighting 57) A gun up on a wall ashore is no hull: the land it stands on keeps her off, where it is.
      if (f.muzzle !== undefined && (host.height[Math.floor(f.x) + Math.floor(f.z) * Math.sqrt(host.height.length)] ?? 0) > 0) continue;
      foeSize.set(f.id, { r: f.r, ...(f.long ? { long: f.long } : {}), ...(f.beam ? { beam: f.beam } : {}) });
      box(`foe:${f.id}`, boxOfFoe(f));
    }
    for (const p of contentOf(empire, duel)?.prizes() ?? []) {
      if (out.some((o) => o.what === `foe:${p.id}`)) continue;
      box(`foe:${p.id}`, boxOfFoe({ x: p.x, z: p.z, heading: p.heading, ...(foeSize.get(p.id) ?? { r: FOE_HULL }), ...(p.long && p.beam ? { long: p.long, beam: p.beam } : {}) }));
    }
    // (Sea 55) The Sirens' rocks, while she is near them.
    const isle = contentOf(empire, sirensRules), rocks = isle?.at, she = afloatNow?.boat;
    if (isle && rocks && she && Math.hypot(rocks.x - she.x, rocks.z - she.z) < 80) out.push(...isle.hulls());
    // (Fighting 51) The rock a light nobody has claimed stands on: as solid as any.
    const rock = contentOf(empire, anglerRules)?.bait;
    if (rock) out.push({ what: 'angler-bait', x: rock.x, z: rock.z, heading: 0, long: BAIT.rock, beam: BAIT.rock });
    for (const s of fleetOf(view.stage)) {
      const [long, beam] = craftHull(s.kind);
      out.push({ what: `ship:${s.id}`, x: s.x, z: s.z, heading: (s.yaw * 180) / Math.PI - 180, long, beam });
    }
    // (Sea 37) Her first boat while she sails another ship: where she lies, or sails in the line.
    if (afloatNow?.repaired && !afloatNow.launching && afloatNow.craft.ship !== null) {
      const rec = contentOf(empire, fleetRules)?.ships().find((s) => s.ship === 'first');
      const at = rec?.out ? rec : afloatNow.first;
      if (rec && Number.isFinite(at.x)) out.push({ what: 'first', x: at.x, z: at.z, heading: at.heading, long: craftHull('first')[0], beam: craftHull('first')[1] });
    }
    const tb = townsLife(view.stage)?.boat;
    if (tb) {
      const [long, beam] = craftHull('cog');
      out.push({ what: 'trader', x: tb.x, z: tb.z, heading: tb.heading, long, beam });
    }
    // (Sea 54) The traders at her other ports.
    (contentOf(empire, roundsRules)?.rovers ?? []).forEach((r, i) => {
      const [long, beam] = craftHull('cog');
      out.push({ what: `rover:${i}`, x: r.x, z: r.z, heading: r.heading, long, beam });
    });
    // (Sea 37) The ships that call at the town's quays, those passing far out, and the barges.
    bigShipsOf(view.stage).forEach((s, i) => {
      const mid = (s.stern + s.bow) / 2;
      out.push({ what: `caller:${i}`, x: s.x + Math.sin(s.yaw) * mid, z: s.z + Math.cos(s.yaw) * mid, heading: (s.yaw * 180) / Math.PI - 180, long: s.bow - s.stern, beam: 2 * s.halfBeam });
    });
    // (Sea 37) The raiders' own boats: a raid's on its way in or out, an assault's from its harbour.
    out.push(...raidHulls(raidsOf(view.stage).list), ...fleetHulls(view.stage));
    // (Home 34) The fishing boat robbed off her harbour.
    const robbed = contentOf(empire, fleetLesson)?.robbed;
    if (robbed) out.push({ what: 'fisher', x: robbed.x, z: robbed.z, heading: robbed.heading, long: craftHull('smack')[0], beam: 1.5 });
    // (Sea 44) The racers' dock, its captains' boats, and the rocks fallen on a course.
    if (race) out.push(...race.hulls());
    return out;
  };
  /**
   * (Platform 33) Listed once by the rules' tick and once by her own frame after it (`relist`): whatever is drawn after
   * that in the same frame (her fleet, the callers, what floats) reads the same list, not one each.
   */
  let listed: Afloat[] | null = null;
  const relist = (): void => void (listed = null);
  const hullsNow = (): Afloat[] => (listed ??= hullsAfloat());
  /** (Sea 37) Every hull on the water and the small boats too: what a raider keeps off. */
  const crowd = (): Afloat[] => {
    relist();
    const out = [...(afloatNow?.afloat() ?? hullsNow())];
    for (const [id, f] of floatsOf(view.stage)) {
      const mid = (f.stern + f.bow) / 2;
      out.push({ what: `float:${id}`, x: f.x + Math.sin(f.yaw) * mid, z: f.z + Math.cos(f.yaw) * mid, heading: (f.yaw * 180) / Math.PI - 180, long: f.bow - f.stern, beam: 2 * f.halfBeam });
    }
    return out;
  };
  contentOf(empire, duel)?.hulls(crowd);
  raidsOf(view.stage).keep = seaKeep(crowd);
  // (Sea 37) And they keep off hers: small boats stand aside, callers slow, and none comes in to a berth she lies at.
  tellHers(view.stage, () =>
    (afloatNow?.afloat() ?? hullsNow())
      .filter((h) => !h.what.startsWith('caller:'))
      .map((h) => ({ x: h.x, z: h.z, yaw: (h.heading * Math.PI) / 180 + Math.PI, stern: -h.long / 2, bow: h.long / 2, halfBeam: h.beam / 2, speed: 0 })),
  );
  // (Sea 16) The wreck as it is drawn: the beach's pose, floated round to her berth once her pier stands. The
  // voyage floats the mended boat from where it is told the wreck lay: that is moved to her berth with it.
  const lies: WreckPose | null = host.wreck ? { ...host.wreck } : null;
  const laidFor: { x: number; z: number; yaw?: number } | null = host.wreck ? { x: host.wreck.x, z: host.wreck.z, yaw: host.wreck.yaw } : null;
  const voyage = createVoyage({
    // (Sea 43) Under water she passes beneath every hull.
    hulls: () => (contentOf(empire, diveRules)?.down ? [] : hullsNow()),
    yields: (what) => (contentOf(empire, fleetRules)?.yields(what) ?? false),
    // (Sea 47) One of hers lying moored has another alongside when the pier is full.
    moored: (what) => {
      const at = contentOf(empire, fleetRules)?.ships().find((s) => (s.ship === 'first' ? 'first' : `ship:${s.ship}`) === what);
      return !!at && (at.lies === 'home' || at.lies === 'moored');
    },
    port: portOf(plan.towns ?? [], () => world, host.state.empire, world.nextSeq, () => contentOf(empire, fleetRules)?.piers ?? []),
    plan,
    height: host.height,
    material: host.material,
    atSea: atSeaOf(world),
    field: host.field,
    rules: empire,
    saved: host.state.voyage ?? null,
    wreck: laidFor,
    // The spyglass widens the lane she clears as she sails, and (Lighthouses 10) so do Firstlight (her chart fills in
    // wider) and the Drowned Cathedral (she sees farther).
    sightShare: (c) => (huntNow()?.sees ?? 1) * (empire.lightPower('chart') ?? 1) * (empire.lightPower('sight') ?? 1) * seeShare(contentOf(empire, shopRules)?.bag, shipKey(c.kind === 'first' || c.ship === null ? 'first' : c.ship)) * (boatOf(c.kind)?.sees ?? 1),
    // (Sea 35) Her helm is taken where her fleet has her now (she may have sailed in a line, or been moored, since the
    // voyage last had her). Her first boat at home is where the voyage keeps her.
    lies: (c) => {
      const f = contentOf(empire, fleetRules);
      const ship = c === true ? 'first' : c;
      if (!f || (c === true && !f.ships().some((s) => s.ship === 'first' && s.out))) return null;
      return f.where(ship);
    },
    // (Fighting 27) On the Harpooners' rope, or their hooks in her, she cannot moor. (Fighting 52) Nor under the last ring's walls.
    gripped: () => (contentOf(empire, harpooners)?.holdsHer || contentOf(empire, lastBattle)?.under) ?? false,
  });
  afloatNow = voyage;
  // (Sea 35) An older save whose first boat was left lying far from home (the voyage's craft, never at her berth): her
  // fleet has her there too, unmoored, so she is drawn there whichever ship is at the helm. Never lost, never moved.
  {
    const f = contentOf(empire, fleetRules), b = voyage.first;
    if (f && voyage.repaired && voyage.craft.kind === 'first' && !f.ships().some((s) => s.ship === 'first' && s.out) && hyp(b.x - voyage.berth.x, b.z - voyage.berth.z) > BERTH_REACH) f.lay('first', b.x, b.z, b.heading);
  }
  /** (Sea 43) The water is shallow there: the pale water along a shore, or a shoal. */
  const shoal = (x: number, z: number): boolean => bandOf((host.shelf?.[Math.floor(x) + Math.floor(z) * plan.size] ?? 0) / 255) !== 'deep';
  setShoals(view.stage, shoal);
  /** (Sea 37) The helm was held on the last frame: let go, her fleet has her from the very next. */
  let wasHelm = false;
  const craftShip = (): 'first' | number | null => (voyage.craft.kind === 'dinghy' ? null : (voyage.craft.ship ?? 'first'));
  // Her masthead lamp is lit once she is mended (./boat.system.ts).
  const show: SeaShow = { voyage, wreck: lies, brailed: false, lit: empire.boat.repaired, seen: (x, z) => host.field.seen(Math.floor(x), Math.floor(z)) };
  if (plan.lightPlaces) show.lightPlaces = plan.lightPlaces;
  if (plan.isles) show.isles = { list: plan.isles, home: plan.landing.fire };
  // (Sea 49) The chart's areas, discovered as she sails into them (./areas).
  if (host.field.open) {
    const map = areasOf(plan);
    let sailed: boolean[] | null = null;
    show.areas = {
      map,
      open: (columns, a, b) => void host.field.open!(columns, a, b),
      been(i) {
        sailed ??= sailedIn(map, plan.size, (x, z) => host.field.seen(x, z), (x, z) => host.field.clear?.(x, z) ?? false);
        return sailed[i] ?? false;
      },
    };
  }
  // (Sea 46) The shipwrecked off the harbour's tip.
  const rocks = plan.finds.find((f) => f.kind === 'rescue');
  if (rocks) {
    const great = empire.lighthouses().find((l) => l.step === 'great');
    const find = rocks as unknown as RescueRocks, top = (x: number, z: number): number => { const h = host.height[Math.floor(x) + Math.floor(z) * plan.size] ?? 0; return h > 1 ? h * CELL_H + 1.4 : 0; };
    show.rocks = { find, way: great ? clearWay(top, layRescue(find).high, great) : null };
    show.look = (x, z, r) => void host.field.look(Math.floor(x), Math.floor(z), r);
  }
  useSea(view.stage, show);
  /**
   * The columns of the slips and what stands at them that a world's blocks show, whosever, about her berth: found once a
   * world. (Platform 33: of the docks a yard's length from there, not of every port in the world after every edit.)
   */
  let slipsOf: { w: World; cols: number[] } | null = null;
  const SLIPS_ABOUT = 48;
  const slipCols = (w: World): readonly number[] => {
    if (slipsOf?.w !== w) {
      const { x: bx, z: bz } = voyage.berth;
      const docks = piecesOf(w).docks.filter((c) => Math.abs(keyX(c) - bx) <= SLIPS_ABOUT && Math.abs(keyZ(c) - bz) <= SLIPS_ABOUT);
      const yards = findPieceYards({ blocks: w.blocks, docks, built: builtColumns(w) }, (x, z) => (host.height[x + z * plan.size] ?? 0) === 0);
      slipsOf = { w, cols: yards.flatMap((y) => y.pieces.flatMap((pc) => pc.cols.map((c) => c.x + c.z * plan.size))) };
    }
    return slipsOf.cols;
  };
  /** The free columns about her berth, the pier's own first (a dock over the water), else dry shore, nearest first; never under her hull. */
  const allByBerth = (w: World): { x: number; y: number; z: number }[] => {
    const bx = voyage.berth.x, bz = voyage.berth.z;
    const found: { x: number; y: number; z: number; score: number }[] = [];
    // (2026-12-16) Never on a shipyard's Docks: the Gun's crate stood on the small yard's slip when it lay by her pier.
    const yardCols = new Set(slipCols(w));
    // (Sea 28) Her yards as the rules keep them, every piece of each; and any slip the blocks show besides.
    for (const y of empire.yards()) for (const pc of y.pieces ?? []) for (const c of pc.cols) yardCols.add(c.x + c.z * plan.size);
    for (let dz = -12; dz <= 12; dz++)
      for (let dx = -12; dx <= 12; dx++) {
        const x = Math.floor(bx) + dx, z = Math.floor(bz) + dz;
        if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
        const d = hyp(x + 0.5 - bx, z + 0.5 - bz);
        if (d < 1.9 || d > 12) continue;
        const h = host.height[x + z * plan.size] ?? 0;
        const dock = h === 0 && w.blocks.has(key(x, 0, z)) && !w.blocks.has(key(x, 1, z)) && !yardCols.has(x + z * plan.size);
        const shore = h >= 1 && !w.blocks.has(key(x, h, z));
        if (!dock && !shore) continue;
        found.push({ x: x + 0.5, y: (dock ? 1 : h) * CELL_H, z: z + 0.5, score: d - (dock ? 5 : 0) });
      }
    return found.sort((p, q) => p.score - q.score).map((f) => ({ x: f.x, y: f.y, z: f.z }));
  };
  const byBerth = (w: World, n = 3): { x: number; y: number; z: number }[] => allByBerth(w).slice(0, n);
  /**
   * Where the three crates stand: the free columns nearest her berth (`byBerth`). Fewer than three such
   * columns: the rest by the wreck's beach.
   */
  const crateSpots = (w: World, n = 3, free = allByBerth(w)): { x: number; y: number; z: number }[] => {
    const bx = voyage.berth.x, bz = voyage.berth.z;
    const out = free.slice(0, n);
    const wr = host.wreck;
    while (out.length < n) out.push({ x: (wr?.x ?? bx) + 1.2 + out.length * 0.7, y: wr?.y ?? SEA_Y, z: (wr?.z ?? bz) + 0.6 });
    return out;
  };
  /** The pier is laid out for the world as it is. */
  let pierLaid = true;
  const layPier = (w: World): void => {
    // (Platform 33: looked for once, not four times over.)
    const about = allByBerth(w), cols = crateSpots(w, 3, about);
    const at = about[0];
    const dx = at ? voyage.berth.x - at.x : 0, dz = at ? voyage.berth.z - at.z : 0;
    const d = hyp(dx, dz);
    // (Sea 16j) The quay: the dry shore nearest the pier's column (not one the crates use),
    // inshore of every berth.
    let quay: { x: number; z: number; y: number } | null = null;
    if (at && d > 1e-6) {
      let best = Infinity;
      for (let qz = -8; qz <= 8; qz++)
        for (let qx = -8; qx <= 8; qx++) {
          const x = Math.floor(at.x) + qx, z = Math.floor(at.z) + qz;
          if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
          const h = host.height[x + z * plan.size] ?? 0;
          if (h < 1 || w.blocks.has(key(x, h, z))) continue;
          if (cols.some((c) => Math.floor(c.x) === x && Math.floor(c.z) === z)) continue;
          // (Nearest the pier's column, and away from her berth before toward it.)
          const far = hyp(x + 0.5 - at.x, z + 0.5 - at.z) - 0.3 * hyp(x + 0.5 - voyage.berth.x, z + 0.5 - voyage.berth.z);
          if (far < best) [best, quay] = [far, { x: x + 0.5, z: z + 0.5, y: h * CELL_H }];
        }
    }
    show.pier = at && d > 1e-6 ? { x: at.x, z: at.z, seaward: { x: dx / d, z: dz / d }, quay: quay ? { x: quay.x, z: quay.z } : null } : null;
  };

  // ── (Sea 16) the first boat, step by step: the rules' steps, and the wreck brought round to her pier ──
  let boatNow: BoatStep[] = empire.boatSteps();
  let boatIn = 0;
  const boatStep = (): BoatStep | null => boatNow.find((q) => !q.done) ?? null;
  /** How she lies afloat before the mend: low in the water, listing. */
  const AFLOAT = { y: SEA_Y - 0.2, roll: 0.16, pitch: -0.05 };
  const berthYaw = (): number => ((voyage.berth.heading + 180) * Math.PI) / 180;
  let atPier = false;
  /** (Sea 16b) The berth she was laid at: her pier changed (a Dock more, its head moved) before the mend, she is brought round again. */
  let laidAt: { x: number; z: number; heading: number } | null = null;
  let tow: { pts: { x: number; z: number }[]; lens: number[]; t: number; seconds: number; from: WreckPose } | null = null;
  let seaAge = 0, towIn = 0;
  /** Where the menders come from and stand: the free columns by her berth (the pier's own first), and the dry square nearest them all. */
  const layMend = (w: World): void => {
    const spots = byBerth(w);
    let foot: { x: number; y: number; z: number } | null = null, best = Infinity;
    if (spots.length)
      for (let dz = -8; dz <= 8; dz++)
        for (let dx = -8; dx <= 8; dx++) {
          const x = Math.floor(spots[0]!.x) + dx, z = Math.floor(spots[0]!.z) + dz;
          if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
          const h = host.height[x + z * plan.size] ?? 0;
          if (h < 1 || w.blocks.has(key(x, h, z))) continue;
          const d = spots.reduce((n, q) => n + hyp(x + 0.5 - q.x, z + 0.5 - q.z), 0);
          if (d < best) [best, foot] = [d, { x: x + 0.5, y: h * CELL_H, z: z + 0.5 }];
        }
    show.mend = foot ? { from: foot, spots } : null;
  };
  const layAtBerth = (): void => {
    if (!lies || !laidFor) return;
    const b = voyage.berth;
    Object.assign(lies, { x: b.x, y: AFLOAT.y, z: b.z, yaw: berthYaw(), pitch: AFLOAT.pitch, roll: AFLOAT.roll, afloat: true });
    // (The voyage floats her half a column astern of where the wreck lay: so, exactly at her berth.)
    const [fx, fz] = directionOf(b.heading);
    Object.assign(laidFor, { x: b.x + fx * 0.5, z: b.z + fz * 0.5, yaw: berthYaw() });
    atPier = true;
    laidAt = { x: b.x, z: b.z, heading: b.heading };
    tow = null;
    layMend(world);
  };
  /** Her way round: stern first down the sand on her own line to where she floats, then over open water to her berth. Null: no way. */
  const towWay = (): { x: number; z: number }[] | null => {
    if (!lies) return null;
    const h = ((((lies.yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
    const [fx, fz] = directionOf(h);
    let f: { x: number; z: number } | null = null;
    for (let d = 0.5; d <= 9 && !f; d += 0.25) if (hullFits(voyage.solid, lies.x - fx * d, lies.z - fz * d, h)) f = { x: lies.x - fx * d, z: lies.z - fz * d };
    const size = plan.size, b = voyage.berth;
    const { mask } = solidOf(size, host.height, atSeaOf(world), plan.finds.filter((q) => q.kind === 'wreck'));
    // (A wreck in a narrow inlet, no room for her hull on her own line: down the sand to the nearest open water.)
    for (let r = 1; r <= 9 && !f; r++) {
      let best = Infinity;
      const cx = Math.floor(lies.x), cz = Math.floor(lies.z);
      for (let z = cz - r; z <= cz + r; z++)
        for (let x = cx - r; x <= cx + r; x++) {
          const i = x + z * size, d = hyp(x + 0.5 - lies.x, z + 0.5 - lies.z);
          if (x >= 0 && z >= 0 && x < size && z < size && mask[i] === 0 && d <= r && d < best) {
            best = d;
            f = { x: x + 0.5, z: z + 0.5 };
          }
        }
    }
    if (!f) return null;
    const a = Math.floor(f.x) + Math.floor(f.z) * size;
    for (const clear of [2, 1]) {
      const p = seaWay(size, mask, clear, a, b);
      if (!p) continue;
      const pts = [{ x: lies.x, z: lies.z }, f];
      for (let k = 2; k < p.length - 2; k += 2) pts.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
      pts.push({ x: b.x, z: b.z });
      return pts;
    }
    return null;
  };
  const turnTo = (from: number, to: number, most: number): number => {
    const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + Math.sign(d) * Math.min(Math.abs(d), most);
  };
  /** A frame of it: once her pier stands the wreck is floated round to her berth, watched, in at most six seconds. */
  const stepTow = (dt: number): void => {
    if (!lies || voyage.repaired) return;
    const b = voyage.berth;
    if (atPier && laidAt && (hyp(b.x - laidAt.x, b.z - laidAt.z) > 0.05 || b.heading !== laidAt.heading)) [atPier, laidAt] = [false, null];
    if (atPier) return;
    seaAge += dt;
    if (!(boatNow.length > 0 && boatNow[0]!.done)) return;
    if (!tow) {
      // (A save opened with her pier standing: she lies there already.)
      if (seaAge < 1.2) return void layAtBerth();
      if ((towIn -= dt) > 0) return;
      towIn = 0.5;
      const pts = towWay();
      if (!pts) return void layAtBerth();
      // (Never through another hull: she waits while one lies on her way.)
      if (hullsAfloat().some((o) => pts.some((q) => hyp(o.x - q.x, o.z - q.z) < 3.5))) return;
      const lens = [0];
      for (let k = 1; k < pts.length; k++) lens.push(lens[k - 1]! + hyp(pts[k]!.x - pts[k - 1]!.x, pts[k]!.z - pts[k - 1]!.z));
      tow = { pts, lens, t: 0, seconds: Math.max(3.2, Math.min(5.6, lens[lens.length - 1]! / 1.6)), from: { ...lies } };
      // The view eases (never snaps) to hold her way, if its middle is far from where she is watched.
      const c = view.getCamera();
      const mx = (lies.x + voyage.berth.x) / 2, mz = (lies.z + voyage.berth.z) / 2;
      if (host.jobs.frame.active === null && !view.getEyeCamera() && hyp(c.target[0] - mx, c.target[2] - mz) > 5) easeView(mx, mz, c.zoom, 1.1);
      return;
    }
    const { pts, lens, from } = tow;
    const len = lens[lens.length - 1]!;
    tow.t = Math.min(1, tow.t + dt / tow.seconds);
    const s = tow.t * tow.t * (3 - 2 * tow.t) * len;
    let k = 1;
    while (k < lens.length - 1 && lens[k]! < s) k++;
    const p = pts[k - 1]!, q = pts[k]!;
    const u = Math.max(0, Math.min(1, (s - lens[k - 1]!) / (lens[k]! - lens[k - 1]! || 1)));
    lies.x = p.x + (q.x - p.x) * u;
    lies.z = p.z + (q.z - p.z) * u;
    // Down the sand she settles into the water; afloat her bow comes round along her way, and to her berth's at the end.
    const down = Math.max(0, Math.min(1, s / (lens[1]! || 1)));
    const e = down * down * (3 - 2 * down);
    lies.y = from.y + (AFLOAT.y - from.y) * e;
    lies.pitch = from.pitch + (AFLOAT.pitch - from.pitch) * e;
    lies.roll = from.roll + (AFLOAT.roll - from.roll) * e;
    const want = k === 1 ? from.yaw : len - s < 1.6 ? berthYaw() : ((headingOf(q.x - p.x, q.z - p.z) + 180) * Math.PI) / 180;
    lies.yaw = turnTo(lies.yaw, want, 2.6 * dt);
    if (down >= 1) lies.afloat = true;
    // (Her berth moved while she was on her way: on from where she is, to where it is now.)
    const end = pts[pts.length - 1]!;
    if (tow.t >= 1 && hyp(end.x - voyage.berth.x, end.z - voyage.berth.z) > 0.05) return void (tow = null);
    if (tow.t >= 1 && Math.abs(Math.atan2(Math.sin(berthYaw() - lies.yaw), Math.cos(berthYaw() - lies.yaw))) < 0.03) layAtBerth();
  };

  // ── the helm ──
  const helm = helmJob();
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  host.jobs.frame.register(helm as Job<never>);
  show.lookUp = (degrees) => void (host.jobs.frame.active === 'helm' && helm.lookUp(degrees));
  show.showLight = (light) => (host.jobs.frame.active === 'helm' ? helm.showLight(light) : false);
  // (Fighting 36) The submersible's missile, flown by hand (./missile).
  let counted = true, lookedAt = { x: -99, z: -99 };
  let escapeThen: (() => boolean) | null = null;
  let asked: { x: number; z: number; far: number } | null = null, askIn = 0;
  /** What stands where the missile is aimed has its shapes worked out (a far town's come when they are asked for). */
  const stands = (): boolean => {
    const w = host.world(), shape = mischiefOf(view.stage).town;
    if (!asked || !shape) return true;
    for (let dz = -asked.far; dz <= asked.far; dz += 5) for (let dx = -asked.far; dx <= asked.far; dx += 5) {
      const x = Math.floor(asked.x + dx), z = Math.floor(asked.z + dz);
      if (x < 0 || z < 0 || x >= plan.size || z >= plan.size) continue;
      for (let y = 0; y < 12; y++) {
        const c = key(x, y, z);
        if (w.blocks.has(c)) {
          if (!shape.kinds.has(c)) return false;
          break;
        }
      }
    }
    return true;
  };
  const setOff = (): boolean => pilot.setOff();
  const pilot = createPilot({
    stage: view.stage,
    size: plan.size,
    height: host.height,
    world: () => host.world(),
    // (What stands over the rail is masts and sails: flown between.)
    hulls: () => crowd().map((h) => ({ ...h, tall: Math.min(2.2, 0.5 + h.long * 0.12) })),
    guns: () => empire.foes().filter((f) => f.armed && f.town === undefined).map((f) => ({ id: f.id, x: f.x, y: f.muzzle ?? SEA_Y + 1, z: f.z })).concat((contentOf(empire, lastBattle)?.field.sky() ?? []).map(({ id, x, y, z }) => ({ id, x, y, z, flak: true }))),
    goesOff: (p) => contentOf(empire, monuments)?.hit(p.x, p.z, 60),
    blast: (p) => {
      counted = false;
      contentOf(empire, missileRules)?.blast(p);
    },
    // (Fighting 41) The firework bursts: what it does is its rules', what is seen of it ./firework/firework.show.ts.
    burst: (p, o) => {
      counted = true;
      const f = contentOf(empire, fireworkRules);
      if (f) burstOn(view.stage, { ...p, ...f.burst(p, o.tube ? 'tube' : 'shop'), n: o.n });
    },
    again: (at) => sendUp(at),
    ahead: (x, z, far) => void (asked = { x, z, far }, view.expectAt?.(x, z, far)),
    whole: () => stands() && (view.expectWhole?.() ?? true),
    towns: () => plan.towns ?? [],
    home: () => {
      if (host.jobs.frame.escapeFirst === setOff) host.jobs.frame.escapeFirst = escapeThen;
      contentOf(empire, missileRules)?.home();
    },
  });
  /** What is said while she flies a plane waits till she is down: the last news, and the last few lines. */
  const waits: { news: string | null; lines: PassLine[] } = { news: null, lines: [] };
  const announceNow = helm.announce.bind(helm);
  helm.announce = (title) => void (plane.on ? (waits.news = title) : announceNow(title));
  const sayWaited = (): void => {
    const { news, lines } = waits;
    waits.news = null;
    waits.lines = [];
    if (news !== null) {
      if (host.jobs.frame.active === 'helm') announceNow(news);
      else passLine(view.stage, { key: 'waited', text: news });
    }
    for (const l of lines) passLine(view.stage, l);
  };
  // (Fighting 48) One of her planes, off her runway (../sky): a job of its own, with nobody at a helm.
  const plane = createPlaneJob({
    stage: view.stage,
    size: plan.size,
    height: host.height,
    world: () => host.world(),
    // (Not the carrier she flies from: over its deck the air is hers.)
    hulls: () => crowd().filter((h) => !plane.on?.strip.deck || h.what !== `ship:${voyage.craft.ship}`).map((h) => ({ ...h, tall: Math.min(2.2, 0.5 + h.long * 0.12) })),
    guns: () => [...gunnersOf(empire.foes()), ...(contentOf(empire, lastBattle)?.field.sky() ?? [])],
    ahead: (x, z, far) => void view.expectAt?.(x, z, far),
    launch: (kind) => contentOf(empire, planesRules)?.launch(kind) ?? false,
    back: (kind, how) => contentOf(empire, planesRules)?.back(kind, how),
    bomb: (p) => {
      const fall = contentOf(empire, planesRules)?.bomb(p);
      if (fall) bombedOn(view.stage, { fall, y: p.struck === 'land' ? Math.max(p.y, fall.y ?? p.y) : p.y, dir: p.dir, struck: p.struck });
    },
    bullet: (p) => contentOf(empire, planesRules)?.bullet(p) ?? null,
    freed: () => host.jobs.frame.mouse === 'freed',
    learns: () => contentOf(empire, planesRules)?.taught === false,
    taught: () => contentOf(empire, planesRules)?.learnt(),
    aboard: () => ({ id: 'helm', target: helmTarget }),
    keys: (kind) => ((contentOf(empire, planesRules)?.flown(kind) ?? 9) <= 3 ? skyLines.line(plane.on?.strip.deck && kind !== 'biplane' ? 'sky.keys-deck' : `sky.keys-${kind}`) : null),
    get again() {
      return skyLines.line('sky.again');
    },
  });
  host.jobs.frame.register(plane as Job<never>);
  setFlyer(view.stage, (kind, strip) => host.jobs.frame.active === null && host.jobs.frame.start('plane', { kind, strip }));
  const planeHud = skyHud(host.jobs.frame.el, { drop: () => plane.drop(), skip: () => void plane.skip(), touch }, ([x, y, z]) => {
    const eye = view.getEyeCamera();
    if (!eye) return null;
    const w = W(), h = H(), p = projectEye(eye, [x, y, z], w, h);
    return p ? { x: p[0], y: p[1], behind: false, w, h } : { x: w / 2 + (Math.sin((eye.yaw * Math.PI) / 180) * (z - eye.eye[2]) - Math.cos((eye.yaw * Math.PI) / 180) * (x - eye.eye[0])) * 40, y: h, behind: true, w, h };
  });
  /** (Fighting 48) Her carrier's deck, while she is at its helm or flies from it: one strip, kept where the ship is. */
  const deckStrip = newDeck();
  let deckShip: number | null = null;
  const stepDeck = (): void => {
    const flown = plane.on?.strip === deckStrip, aboard = voyage.craft.ship, d = contentOf(empire, duel);
    const down = d?.sinking?.ship === aboard || (d?.goingShare(craftKey({ kind: voyage.craft.kind, ship: aboard })) ?? null) !== null;
    const on = hasDeck(voyage.craft.kind) && !down && (flown ? aboard === deckShip : host.jobs.frame.active === 'helm' && voyage.helm);
    if (on) {
      deckShip = aboard;
      deckOn(deckStrip, voyage.boat);
    } else if (flown) deckStrip.y = -60; // (Sunk under her: nothing to land on.)
    setDeck(view.stage, on ? deckStrip : null);
  };
  /** Free to send one up from her deck. */
  const deckHere = (): boolean => host.jobs.frame.active === 'helm' && voyage.helm && hasDeck(voyage.craft.kind) && !pilot.on && !host.jobs.frame.gliding && !racing(empire) && !contentOf(empire, duel)?.sinking && !contentOf(empire, duel)?.pass;
  const fliesOff = (kind: PlaneKind): boolean => {
    const p = contentOf(empire, planesRules);
    if (!p || !deckHere() || !p.has(kind) || p.waits(kind) > 0) return false;
    p.choose(kind);
    stepDeck();
    return host.jobs.frame.swap('plane', { kind, strip: deckStrip });
  };
  /** (Fighting 41) At the helm of a ship of hers with a cannon: she may light a firework rocket. */
  const rocketHere = (): boolean => host.jobs.frame.active === 'helm' && !!voyage.helm && !pilot.on && !host.jobs.frame.gliding && voyage.craft.kind !== 'dinghy' && !racing(empire) && !contentOf(empire, duel)?.sinking && !contentOf(empire, duel)?.pass && (contentOf(empire, gun)?.fittedOn(voyage.craft as Parameters<Gun['fittedOn']>[0]).length ?? 0) > 0;
  /** (Fighting 41) V: one is stood at her rail, lit, and flown by hand where she looks. */
  const lightRocket = (): boolean => {
    const f = contentOf(empire, fireworkRules), eye = view.getEyeCamera();
    if (!f || !eye || !rocketHere()) return false;
    if (!f.light()) {
      passing.say({ key: 'firework', text: fireworkLines.line('firework.none', { gold: num(FIREWORK_PRICE) }), life: 3 });
      return false;
    }
    escapeThen = host.jobs.frame.escapeFirst;
    host.jobs.frame.escapeFirst = setOff;
    if (f.flown <= 2) passing.say({ key: 'missile-keys', text: fireworkLines.line('firework.keys'), life: 4 });
    const { dir } = eyeRay(eye, ...aimPoint(), W(), H()), way = touch ? eye.yaw : (Math.atan2(-dir[0], -dir[2]) * 180) / Math.PI;
    // (Aft of her sails and over the side it flies to, so nothing of hers is in its way.)
    const b = voyage.boat, [fx, fz] = directionOf(b.heading), [long, beam] = drawnHullOf(voyage.craft.kind), [wx, wz] = directionOf(way);
    const side = wx * -fz + wz * fx >= 0 ? 1 : -1, out = beam / 2 + RAIL.out;
    pilot.light({ x: b.x, z: b.z, heading: b.heading }, { x: b.x - fx * long * RAIL.aft - fz * side * out, y: RAIL.y, z: b.z - fz * long * RAIL.aft + fx * side * out }, way, f.flown);
    return true;
  };
  /** (Fighting 44) At the helm of the Firecracker, free to send one up: her rack as it stands now. */
  const rackHere = (): { ship: number; most: number; left: number; filling: number } | null => {
    const ship = voyage.craft.ship, r = contentOf(empire, rackRules);
    if (!r || typeof ship !== 'number' || !hasTubes(voyage.craft.kind) || host.jobs.frame.active !== 'helm' || !voyage.helm || host.jobs.frame.gliding) return null;
    return { ship, most: r.most(ship), left: r.left(ship), filling: r.filling(ship) };
  };
  let sentUp = 0;
  /** (Fighting 44) A click at her helm: a rocket out of her tubes, flown by hand where she looks; `at`: the next, as the last has burst there. */
  const sendUp = (at: readonly [number, number, number] | null = null): boolean => {
    const r = rackHere(), f = contentOf(empire, fireworkRules), eye = view.getEyeCamera(), b = voyage.boat;
    if (!r || !f || !eye || (pilot.on && !at) || racing(empire) || contentOf(empire, duel)?.sinking || contentOf(empire, duel)?.pass) return false;
    if (!contentOf(empire, rackRules)?.take(r.ship)) {
      if (!at) passing.say({ key: 'firecracker', text: crackerLines.line('firecracker.empty'), life: 2 });
      return false;
    }
    if (host.jobs.frame.escapeFirst !== setOff) {
      escapeThen = host.jobs.frame.escapeFirst;
      host.jobs.frame.escapeFirst = setOff;
    }
    if (++sentUp <= 2) passing.say({ key: 'missile-keys', text: crackerLines.line('firecracker.keys'), life: 5 });
    let way = eye.yaw;
    if (at) way = hyp(at[0] - b.x, at[2] - b.z) > 6 ? (Math.atan2(b.x - at[0], b.z - at[2]) * 180) / Math.PI : (pilot.on?.f.heading ?? way);
    else if (!touch) {
      const { dir } = eyeRay(eye, ...aimPoint(), W(), H());
      way = (Math.atan2(-dir[0], -dir[2]) * 180) / Math.PI;
    }
    const tube = tubeOf(r.left - 1, r.most);
    pilot.shoot({ x: b.x, z: b.z, heading: b.heading }, () => mouthOf(view.stage, r.ship, tube) ?? { x: voyage.boat.x, y: SEA_Y + 1.3, z: voyage.boat.z }, way, f.tube());
    return true;
  };
  const fireMissile = (): boolean => {
    const m = contentOf(empire, missileRules), s = m?.state(), eye = view.getEyeCamera();
    if (!m || !s || !eye || pilot.on) return false;
    if (!m.launch()) {
      passing.say({ key: 'missile', text: missileLines.line('missile.none'), life: 3 });
      return false;
    }
    escapeThen = host.jobs.frame.escapeFirst;
    host.jobs.frame.escapeFirst = setOff;
    if (m.flown === 1) passing.say({ key: 'missile', text: missileLines.line('missile.keys'), life: 5 });
    // (It goes where her crosshair points, not only where the view does.)
    const { dir } = eyeRay(eye, ...aimPoint(), W(), H());
    pilot.launch({ x: voyage.boat.x, z: voyage.boat.z, heading: voyage.boat.heading }, touch ? eye.yaw : (Math.atan2(-dir[0], -dir[2]) * 180) / Math.PI);
    return true;
  };
  const buyMissile = (): void => {
    if (!contentOf(empire, missileRules)?.buy()) sayLack(missileLines.line('missile.short'));
  };
  const helmTarget = {
    voyage,
    aspect: () => view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight),
    follow: (x: number, z: number) => view.setCamera({ target: [x, 0.5, z] }),
    brail: (on: boolean) => (show.brailed = on),
    ground: (x: number, z: number) => (x >= 0 && z >= 0 && x < plan.size && z < plan.size ? (host.height[x + z * plan.size] ?? 0) : 0),
    find: (id: string) => plan.finds.find((f) => f.id === id) ?? null,
    // The standing wonder nearest her: its look round (the helm's eye, on her first coming or from its name's tag).
    // (Sea 31: ./first-sight/first-sight.ts; every wonder of the chart, the Great Lighthouse named as the chain's Great one.
    // One not yet seen, or the one whose look round shows now, comes before the rest: so a nearer wonder seen before (the
    // Sea Wall beside the Iron City) never cuts a first look round short.)
    wonder: (x: number, z: number) => wonderInSight(plan.wonders ?? [], x, z, (id) => lighthouseName(empire, id), (id) => id !== helm.showing() && wondersSeen(host.state.seaWondersSeen).includes(id)),
    drawn: () => !onPage('lc-loading'),
    // (Sea 55) The Sirens on their rocks: heads and wings and all in the picture.
    // (Fighting 60) A wonder that fights her, and her ship in its hand.
    tall: (x: number, z: number) => Math.max(contentOf(empire, sirensRules)?.tall(x, z) ?? 0, contentOf(empire, wonderFights)?.tall ?? 0),
    aloft: (ex: number, ez: number, x: number, z: number) => contentOf(empire, wonderFights)?.aloft(ex, ez, x, z) ?? null,
    // (Kept in the record's state, `seaWondersSeen`: the wonders whose look round has shown. An older save has none.)
    firstVisit: (id: string) => {
      const seen = wondersSeen(host.state.seaWondersSeen);
      if (seen.includes(id)) return false;
      // (Sea 31) She has seen it whole: its footprint explored, so its look round shows it, not its shape in the mist.
      const w = plan.wonders?.find((v) => v.id === id);
      if (w) seeWonder(host.field, w);
      const mark = (): void => {
        host.state.seaWondersSeen = [...wondersSeen(host.state.seaWondersSeen).filter((v) => v !== id), id];
      };
      // (Slice 06) Its own film (../films/wonders), as soon as nothing is in the way; one without has the look round.
      if (w && hasFilm(id)) {
        meetWonder(view.stage, { id, x: w.x + 0.5, z: w.z + 0.5, reach: sightOf(w.box[2] - w.box[0], id) + 4, since: performance.now(), mark });
        return false;
      }
      mark();
      momentOf(view.stage, 'wonder');
      return true;
    },
    touch,
    mouseLook: true,
    // (Fighting 17) The crosshair's box is a share of the screen; T picks her fleet's target nearest the crosshair.
    screen: () => ({ w: W(), h: H() }),
    pick: (x: number, y: number) => {
      const eye = view.getEyeCamera();
      if (eye) pickAt(empire, voyage.boat, eye, x, y, W(), H());
    },
    click: (_x: number, _y: number, eye: EyePose, at: HelmClick) => helmClick({ ...at }, eye),
    act: () => void doOffer(ringedNow()),
    rush: () => contentOf(empire, dolphins)?.rush ?? 0,
    chase: () => race?.chase ?? null,
    roof: (ex: number, ez: number, x: number, z: number) => race?.roof(ex, ez, x, z) ?? null,
    shake: (dt: number) => viewShake(view.stage, dt),
    pilot: (dt: number, input: JobInput, shown: EyePose | null) => pilot.step(dt, input, shown, host.jobs.frame.mouse === 'freed'),
    // (Fighting 44) One from her tubes: her ship keeps her way while it is flown.
    keepsWay: () => !!pilot.on?.tube,
    // (No line at the bottom for what is in reach: the ring's word carries the key.)
    inReach: () => null,
    // (Lighthouses 08b) Her first boat lost: the ship the duel names next (an idle ship of hers); else the helm job's own
    // choice (the ship she was last at the helm of, the galleon a scene sets her at, else her first boat).
    craft: (): number | undefined => {
      const d = contentOf(empire, duel);
      const n = d?.firstLost ? d.next() : null;
      return typeof n === 'number' ? n : undefined;
    },
  };

  // ── at the helm: clicks act, E does the nearest thing in reach ──
  const W = (): number => view.canvas.clientWidth, H = (): number => view.canvas.clientHeight;
  const eyeToScreen = (p: { x: number; y: number; z: number }, eye: EyePose): [number, number] | null => projectEye(eye, [p.x, p.y, p.z], W(), H());
  // The acts (./acts, found by file name): the nearest thing in reach of her wears the one ring and the one word.
  const acts = allActs();
  const actWorld: ActWorld = {
    empire,
    voyage,
    finds: plan.finds,
    status: (id) => findsOf(view.stage)?.rules.status(id) ?? { found: false, done: false },
    mist: (x, z) => findsOf(view.stage)?.mist(x, z) ?? 0,
    town: (id) => tapBubble(view.stage, id),
    // (Platform 13) What an act says as it is tried passes: at the helm above the keys line, in the town view the toast.
    tell: (line) => {
      told = true;
      sayLack(line);
    },
    // (Sea 37) Mooring: E at a dock of hers, and she sails in to it, the view still behind her, and is tied there.
    dock: () => {
      if (leaving && hyp(voyage.boat.x - leaving.x, voyage.boat.z - leaving.z) > BERTH_REACH + 4) leaving = null;
      return voyage.helm && !leaving && craftShip() !== null ? voyage.dock() : null;
    },
    moor: () => {
      return craftShip() !== null && voyage.moor() !== null;
    },
  };
  /** (Platform 13) What is lacking, said as it is tried: a passing line (at the helm above the keys line, else the toast). */
  const sayLack = (text: string): void => void passLine(view.stage, { key: 'sea-told', text });
  /** (Platform 13) An act said its own line as it was tried (./acts: the relight's price): the lack is not said twice. */
  let told = false;
  // The view in a fight (./fight-view.ts): laid over the helm's own eye while a foe wears the ring.
  const fight = createFightView();
  let fightHer: Held | null = null;
  let fightHeld: Held[] = [];
  let fightSecond: Second = { id: null, quiet: 0 };
  let fightFiring: string[] = [];
  /** (Fighting 10b) The foe the fight view holds: one in the gun's reach that lies in the look's way (kept till it is well off it). */
  let fightOn: string | null = null;
  // (Look 04) A phone's aim (./touch): the foe the Fire button's circle rides with, the one the player tapped, and the
  // foes' ways (the lead). The thumb's buttons themselves are made with the layer, below.
  let thumbs: HelmTouch | null = null;
  let helpOn: string | null = null;
  let helpAsked: string | null = null;
  const lead = createLead();
  /**
   * (Look 04) Where a phone's shot goes now: a little ahead of the foe the help is on, and as far off her on the screen
   * as the thumb has carried it; with no foe in reach, the view's middle carried so. (The mortar: where a shell comes
   * down there.)
   */
  const touchAim = (eye: EyePose, mortar: boolean): { x: number; z: number; y?: number } | null => {
    const at = (ray: Ray): { x: number; z: number; y?: number } | null => (mortar ? mortarTarget(ray) : aimTarget(ray));
    const by = thumbs?.carried ?? { x: 0, y: 0 };
    const k = seaAtHer.rough;
    const dx = by.x + (k > 0.01 ? Math.sin(wildClock * 1.13) * 12 * k : 0), dy = by.y + (k > 0.01 ? Math.sin(wildClock * 0.87 + 1) * 8 * k : 0);
    const f = helpOn === null ? undefined : helpFoes.find((q) => q.id === helpOn);
    let from: readonly [number, number] | null = [W() / 2, H() / 2];
    if (f) {
      const b = voyage.boat, d = hyp(f.x - b.x, f.z - b.z);
      // (Fighting 35: a gun up on a tower is aimed at up there; it needs no lead.)
      const gunUp = mortar ? undefined : empire.foes().find((q) => q.id === f.id && upHigh(q));
      const p: { x: number; z: number; y?: number } = gunUp ? { x: gunUp.x, z: gunUp.z, y: gunUp.muzzle! } : lead.at(f, mortar ? MORTAR.flight + MORTAR.flightPer * d : flightOf(d));
      if (Math.abs(dx) + Math.abs(dy) < 1) return p;
      from = projectEye(eye, [p.x, p.y ?? SEA_Y, p.z], W(), H());
      if (!from) return p;
    }
    return at(eyeRay(eye, Math.max(0, Math.min(W(), from[0] + dx)), Math.max(0, Math.min(H(), from[1] + dy)), W(), H()));
  };
  let helpFoes: ActTarget[] = [];
  // (Fighting 10d) With a mouse the helm's own eye is the view: the mouse turns it (src/empire/jobs/helm.ts), and the
  // gun aims where the view's middle meets the water (`aimPoint`), so a still mouse is a still aim. The fight view
  // (./fight-view.ts) opens round her and the foe on a phone only.
  /** The point on the screen the gun is aimed through (CSS pixels): (Fighting 17) the helm's crosshair, else the view's middle. */
  const aimPoint = (): [number, number] => {
    const c = touch ? null : helm.cursor();
    const x = c ? c.x : W() / 2, y = c ? c.y : H() / 2;
    // (Sea 30) In rough water her aim wobbles with the deck (the reticle and the shot alike).
    const k = seaAtHer.rough;
    return k > 0.01 ? [x + Math.sin(wildClock * 1.13) * 18 * k, y + Math.sin(wildClock * 0.87 + 1) * 12 * k] : [x, y];
  };
  /** A foe as the view holds it: its hull's box (a foe says its length; its beam and height are a hull's of that length). */
  const heldOf = (g: ActTarget): Held => {
    const long = g.long ?? 3;
    return { id: g.id, x: g.x, z: g.z, heading: g.heading ?? null, long, wide: long * 0.3, tall: Math.max(1.2, long * 0.36) };
  };
  /** (For pictures) The screen's box round some points as the eye shows them now (left, top, right, bottom), or null. */
  const screenBox = (pts: readonly (readonly [number, number, number])[]): [number, number, number, number] | null => {
    const eye = view.getEyeCamera();
    if (!eye) return null;
    const sp = pts.map((p) => projectEye(eye, p, W(), H()));
    if (sp.some((p) => !p)) return null;
    return [Math.min(...sp.map((p) => p![0])), Math.min(...sp.map((p) => p![1])), Math.max(...sp.map((p) => p![0])), Math.max(...sp.map((p) => p![1]))];
  };
  /** The ringed thing the player picked by a click, while it stays in reach. */
  let picked: string | null = null;
  let offers: Offer[] = [];
  /** (Sea 39) The ship of hers under the aim now, near or far (`pointedAt`). */
  let pointed: Offer | null = null;
  const ringedNow = (): Offer | null => pointed ?? ringed(offers, picked);
  /**
   * (Sea 39) Of these, the one the view's middle points at: its ring within `POINT.near` pixels of it, or, with nothing
   * else in reach of her, farther out along the way it looks (a ship far off stands over the middle in the picture).
   */
  const POINT = { near: 34, side: 60, over: 0.35, most: 130 } as const;
  const pointedAt = (all: readonly Offer[], eye: EyePose, others: boolean): Offer | null => {
    const [ax, ay] = aimPoint();
    let best: Offer | null = null, least = Infinity;
    for (const o of all) {
      const p = eyeToScreen({ x: o.target.x, y: SEA_Y + 0.6, z: o.target.z }, eye);
      if (!p || p[0] < 0 || p[0] > W() || p[1] < 0 || p[1] > H()) continue;
      const box = ringBox(o, eye);
      if (!box) continue;
      const dx = Math.max(0, box[0] - ax, ax - box[2]), dy = Math.max(0, box[1] - ay, ay - box[3]);
      const on = dx <= POINT.near && dy <= POINT.near;
      if (!on && (others || show.fighting || dx > POINT.side || box[3] > ay)) continue;
      const d = on ? hyp(dx, dy) * 0.1 : 10 + hyp(dx, dy * POINT.over);
      if (d < least && d < POINT.most) [best, least] = [o, d];
    }
    return best;
  };
  /** (Sea 48) The ship of hers right under the aim, wherever she lies (none of them is hers to steer now). */
  const shipPointed = (eye: EyePose): FleetShipView | null => {
    const f = contentOf(empire, fleetRules), ships = (f?.ships() ?? []).filter((s) => !s.helm && Number.isFinite(s.x));
    const hit = pointedAt(ships.map((s) => ({ act: acts[0]!, d: 0, target: { id: `ship:${s.ship}`, x: s.x, z: s.z, reach: 0, long: craftHull(s.kind as Parameters<typeof craftHull>[0])[0], heading: s.heading } })), eye, true);
    return hit ? (ships.find((s) => `ship:${s.ship}` === hit.target.id) ?? null) : null;
  };
  const doOffer = (o: Offer | null): boolean => {
    if (!o) return false;
    const can = o.act.can(actWorld, o.target);
    told = false;
    const at = { x: o.target.x, z: o.target.z }, done = o.act.do(actWorld, o.target);
    actSound(view.stage, o.act.name, at, done);
    if (!done) {
      no(wordB.el);
      // (Platform 13) What is lacking (the word it wears, its key cap dimmed) said once more, at the bottom.
      if (!can && !told) passLine(view.stage, { key: 'sea-lacking', text: o.act.word(actWorld, o.target) });
    }
    return done;
  };
  /** Where a ray from the eye meets the water; one that never does (over the horizon) points far off along its way. */
  const waterAt = (ray: Ray): { x: number; z: number } | null => {
    const o = ray.origin as readonly number[], d = ray.dir as readonly number[];
    const k = d[1]! < -1e-4 ? (0.5 * CELL_H - o[1]!) / d[1]! : -1;
    if (k > 0) return { x: o[0]! + d[0]! * k, z: o[2]! + d[2]! * k };
    const l = hyp(d[0]!, d[2]!);
    return l > 1e-6 ? { x: o[0]! + (d[0]! / l) * 400, z: o[2]! + (d[2]! / l) * 400 } : null;
  };
  /**
   * (2026-12-15, Derek: "if there's a wall you can aim up on it a bit") Where her aim first meets what stands (a
   * block that is not rubble, or the land) within her reach (Fighting 35: at any height): the point a little inside
   * it, at its height. Past that, or with nothing in the way, where the ray meets the water (`waterAt`).
   */
  /**
   * (Fighting 23) The first ship's hull a ray from the eye meets before `far` (its parameter): every foe afloat (a town's
   * ship too), as a box on the water her hull's rectangle and about its freeboard high. Where it meets it, drawn in a
   * little toward her middle so the ball falls inside her; null: none.
   */
  const hullOnRay = (o: readonly number[], d: readonly number[], far: number, from = 0): { x: number; z: number; y: number; t: number } | null => {
    let best: { x: number; z: number; y: number; t: number } | null = null;
    for (const f of empire.foes()) {
      if (!f.afloat || f.taken >= f.hits) continue;
      const h = boxOfFoe(f);
      const [fx, fz] = directionOf(h.heading);
      const top = SEA_Y + 0.35 + h.beam * 0.45;
      // The ray in her own frame: along her keel (u), across her (v), up (y).
      const ox = o[0]! - h.x, oz = o[2]! - h.z;
      const ou = ox * fx + oz * fz, ov = -ox * fz + oz * fx, du = d[0]! * fx + d[2]! * fz, dv = -d[0]! * fz + d[2]! * fx;
      let t0 = from, t1 = Math.min(far, best ? best.t : Infinity);
      const slab = (p: number, q: number, lo: number, hi: number): boolean => {
        if (Math.abs(q) < 1e-9) return p >= lo && p <= hi;
        let a = (lo - p) / q, c = (hi - p) / q;
        if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a);
        t1 = Math.min(t1, c);
        return t0 <= t1;
      };
      if (!slab(ou, du, -h.long / 2, h.long / 2) || !slab(ov, dv, -h.beam / 2, h.beam / 2) || !slab(o[1]!, d[1]!, SEA_Y - 0.2, top)) continue;
      const x = o[0]! + d[0]! * t0, z = o[2]! + d[2]! * t0;
      best = { x: x + (h.x - x) * 0.3, z: z + (h.z - z) * 0.3, y: SEA_Y, t: t0 };
    }
    return best;
  };
  /**
   * (Derek 2026-12-29: "something will enter your fov and your aiming reticle will bloom massively") How far from the eye the
   * aim first looks for anything: what passes between the eye and her (a wall, a mast, a ship close astern) is looked past.
   */
  const pastEye = (o: readonly number[]): number => 0.7 * Math.hypot(voyage.boat.x - o[0]!, SEA_Y - o[1]!, voyage.boat.z - o[2]!);
  const aimTarget = (ray: Ray): { x: number; z: number; y?: number } | null => {
    const sea = waterAt(ray);
    const o = ray.origin as readonly number[], d = ray.dir as readonly number[];
    const len = Math.hypot(d[0]!, d[1]!, d[2]!), clear = pastEye(o);
    const b = voyage.boat, g = contentOf(empire, gun);
    const reach = (g?.reach(voyage.craft as Parameters<Gun['reach']>[0]) ?? 0) + 1;
    // (Fighting 35) A gun up on a tower or a wall first of all, at any height: looked up at over the horizon too.
    const high = gunOnRay(empire.foes(), o, d, b, reach - 1);
    if (high && Math.hypot(high.x - o[0]!, high.y - o[1]!, high.z - o[2]!) >= clear) return high;
    if (len < 1e-9) return sea;
    // (Lighthouses 11) Looked up at over the horizon, the first drawn tower within reach stops the aim.
    if (!sea || d[1]! >= 0) {
      for (let q = clear, far = reach + 30; q < far; q += 0.15) {
        const x = o[0]! + (d[0]! * q) / len, y = o[1]! + (d[1]! * q) / len, z = o[2]! + (d[2]! * q) / len, off = hyp(x - b.x, z - b.z);
        if (off <= reach && off >= 2 && inSolid(x, y, z)) return { x, z, y };
      }
      return sea;
    }
    const w = host.world();
    const k = (0.5 * CELL_H - o[1]!) / d[1]!;
    const step = 0.15 / len;
    // (Fighting 18) The kraken as drawn: the aim stops on an arm or its head where the ray meets it, within her reach.
    // (Fighting 23) And so on a ship's hull (a foe's, a town's trader): aimed at her side, the ball falls on her, not
    // on the water past her.
    const met = fleshOnRay(view.stage, o, d, k), fl = met && met.t * len >= clear ? met : null;
    const hl = hullOnRay(o, d, k, clear / len);
    const near = fl && hl ? (fl.t <= hl.t ? fl : hl) : (fl ?? hl);
    const flesh = near && hyp(near.x - b.x, near.z - b.z) <= reach && hyp(near.x - b.x, near.z - b.z) >= 2 ? { x: near.x, z: near.z, y: near.y, t: near.t } : null;
    // (Fighting 52: walked only over the ground within her reach; the eye hangs well back, and most of the ray lies outside it.)
    const across = d[0]! * d[0]! + d[2]! * d[2]!, mid = across > 1e-12 ? ((b.x - o[0]!) * d[0]! + (b.z - o[2]!) * d[2]!) / across : 0;
    const past = hyp(o[0]! + d[0]! * mid - b.x, o[2]! + d[2]! * mid - b.z), half = across > 1e-12 ? Math.sqrt(Math.max(0, reach * reach - past * past) / across) : past <= reach ? Infinity : 0;
    const from = Math.max(clear / len, mid - half - step), till = Math.min(k, mid + half + step);
    for (let t = from; t < till; t += step) {
      if (flesh && t >= flesh.t) return { x: flesh.x, z: flesh.z, y: flesh.y };
      const x = o[0]! + d[0]! * t, y = o[1]! + d[1]! * t, z = o[2]! + d[2]! * t;
      if (hyp(x - b.x, z - b.z) > reach) continue;
      const cx = Math.floor(x), cy = Math.floor(y / CELL_H), cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= plan.size || cz >= plan.size) continue;
      const land = (host.height[cx + cz * plan.size] ?? 0) > cy;
      const bl = land ? null : w.blocks.get(key(cx, cy, cz));
      if (!land && !(bl && ruinStage(bl.ruin) < 3) && !inSolid(x, y, z)) continue;
      // (Her own rail and the hull she stands on are never what she aims at.)
      if (hyp(x - b.x, z - b.z) < 2) continue;
      return { x, z, y };
    }
    return flesh ? { x: flesh.x, z: flesh.z, y: flesh.y } : sea;
  };
  /**
   * (Sea 29) Where the mortar's shell comes down for a ray from the eye: the first land or standing block the ray meets
   * within the mortar's reach (a tower on a stack, a wall), else where it meets the water. The shell is lobbed: it comes
   * down on what she sees under the circle, whatever its height.
   */
  const mortarTarget = (ray: Ray): { x: number; z: number } | null => {
    const sea = waterAt(ray);
    const o = ray.origin as readonly number[], d = ray.dir as readonly number[];
    const len = Math.hypot(d[0]!, d[1]!, d[2]!);
    if (!sea || len < 1e-9 || d[1]! >= 0) return sea;
    const b = voyage.boat, w = host.world();
    const k = (0.5 * CELL_H - o[1]!) / d[1]!;
    const step = 0.25 / len;
    for (let t = pastEye(o) / len; t < k; t += step) {
      const x = o[0]! + d[0]! * t, y = o[1]! + d[1]! * t, z = o[2]! + d[2]! * t;
      if (hyp(x - b.x, z - b.z) > MORTAR.reach + 2 || hyp(x - b.x, z - b.z) < 3) continue;
      const cx = Math.floor(x), cy = Math.floor(y / CELL_H), cz = Math.floor(z);
      if (cx < 0 || cz < 0 || cx >= plan.size || cz >= plan.size) continue;
      const bl = w.blocks.get(key(cx, cy, cz));
      if ((host.height[cx + cz * plan.size] ?? 0) > cy || (bl && ruinStage(bl.ruin) < 3) || inSolid(x, y, z)) return { x, z };
    }
    return sea;
  };
  /** (Fighting 10b) Fired at the circle: the circle swells once (read by the frame). */
  let aimFired = false;
  /** (Fighting 23) Her weapon at the helm, chosen with C: her guns (with whatever shot is fitted), or the mortar. */
  let weapon: 'guns' | 'mortar' = 'guns';
  /**
   * A click on the open water at the helm (nothing tapped there): with a gun aboard it fires there (Fighting 10b,
   * the gun's `fireAt`: held inside her reach, as the circle shows). Unloaded, it does nothing: the
   * circle, still open, says why.
   */
  const onHelmClick = (point: { x: number; z: number; y?: number } | null): void => {
    if (missileHere()) return void fireMissile();
    if (rackHere()) return void sendUp();
    // (Fighting 23) With the mortar chosen (C), a click fires it at its big circle.
    if (weapon === 'mortar' && mortarHere()) {
      mortarAim.fire();
      return;
    }
    const g = contentOf(empire, gun);
    if (!point || !g || !g.aim(point)?.gun) return;
    if (g.fireAt(point)) aimFired = true;
  };
  const helmClick = (at: HelmClick, helmEye: EyePose): void => {
    // (What she clicks is what she sees: the eye as drawn, which in a fight is not the helm's own.)
    const eye = view.getEyeCamera() ?? helmEye;
    // (Fighting 10d) With a mouse the click is at the view's middle, the circle; a free cursor (not held by the page)
    // may still click a pill or a button where it stands. A click that took a freed mouse back does nothing else.
    const mouse = !touch && at.free !== undefined;
    const r = canvasBox(view.canvas);
    if (mouse && !at.free) [at.x, at.y] = [-1e4, -1e4];
    const { x, y } = at;
    // A pill or a button of the interface's under the point (the finds' salvage and mend pills, a card's
    // buttons): it is under the job's layer, so it is clicked here.
    for (const el of x < -1e3 ? [] : document.elementsFromPoint(r.left + x, r.top + y)) {
      if (el.closest('.lc-job')) continue;
      const b = el.closest('button');
      if (b && !b.closest('[data-ui="sea"]')) {
        b.click();
        return;
      }
      if (el === view.canvas) break;
    }
    if (at.retake) return;
    // The word, or a thing in reach: on the ringed one it is done, on another the ring moves to it.
    const cur = ringedNow();
    const wr = wordB.el.getBoundingClientRect();
    if (cur && !(mouse && cur.act.keyed) && !wordB.el.hidden && r.left + x >= wr.left - 8 && r.left + x <= wr.right + 8 && r.top + y >= wr.top - 8 && r.top + y <= wr.bottom + 12) {
      doOffer(cur);
      return;
    }
    // (The missile's own tag, under a finger or a freed mouse; the held mouse has no cursor to click it with: E, below.)
    if (tubeEmpty() && !missileTag.hidden) {
      const m = missileTag.getBoundingClientRect();
      if (r.left + x >= m.left - 8 && r.left + x <= m.right + 8 && r.top + y >= m.top - 8 && r.top + y <= m.bottom + 8) return buyMissile();
    }
    for (const o of offers) {
      if (mouse && o.act.keyed) continue;
      const box = ringBox(o, eye);
      if (!box || x < box[0] - 10 || x > box[2] + 10 || y < box[1] - 10 || y > box[3] + 10) continue;
      if (o === cur) doOffer(o);
      else picked = o.target.id;
      return;
    }
    // (Look 04) A finger's tap fires nothing (the Fire button does): on a foe it says which one, for the button's
    // circle and her fleet; on a town it is the town's tap.
    if (touch) {
      const by = (f: ActTarget): number => {
        const p = eyeToScreen({ x: f.x, y: SEA_Y + 0.6, z: f.z }, eye);
        return p ? hyp(p[0] - x, p[1] - y) : Infinity;
      };
      const f = [...helpFoes].sort((p, q) => by(p) - by(q))[0];
      if (f && by(f) < 56) {
        helpAsked = f.id;
        pickAt(empire, voyage.boat, eye, x, y, W(), H());
        return;
      }
      townTap(view.stage, eyeRay(eye, x, y, W(), H()));
      return;
    }
    // (Fighting 10d) With a mouse a thing under the view's middle answers the click too, as under a free cursor.
    if (mouse) {
      const [ax, ay] = aimPoint();
      for (const o of offers) {
        if (o.act.keyed) continue;
        const box = ringBox(o, eye);
        if (!box || ax < box[0] - 10 || ax > box[2] + 10 || ay < box[1] - 10 || ay > box[3] + 10) continue;
        if (o === cur) doOffer(o);
        else picked = o.target.id;
        return;
      }
    }
    const ray: Ray = mouse ? eyeRay(eye, ...aimPoint(), W(), H()) : eyeRay(eye, x, y, W(), H());
    if (missileHere() && contentOf(empire, missileRules)?.state()?.aboard) return void fireMissile();
    if (rackHere()?.left) return void sendUp();
    // (Fighting 19, Derek: "You should be able to shoot anything") Her gun loaded and laid there, the click fires,
    // whatever stands under it (a town's trader, a town's own house): the town's taps wait for an unloaded gun.
    const point = aimTarget(ray);
    const ready = mouse && point ? contentOf(empire, gun)?.aim(point) : null;
    if (ready?.gun && ready.loaded <= 1e-6) return onHelmClick(point);
    if (townTap(view.stage, ray)) return;
    onHelmClick(point);
  };
  // The view eased to a point and zoom (the repair, the relight), over `seconds`: never a jump.
  let glide: { from: { x: number; y: number; z: number; zoom: number }; to: { x: number; y: number; z: number; zoom: number }; t: number; seconds: number } | null = null;
  const easeView = (x: number, z: number, zoom: number, seconds: number, y = 0.5): void => {
    const c = view.getCamera();
    glide = { from: { x: c.target[0], y: c.target[1], z: c.target[2], zoom: c.zoom }, to: { x, y, z, zoom }, t: 0, seconds };
  };
  const stepView = (dt: number): void => {
    if (!glide || host.jobs.frame.active !== null) return;
    glide.t = Math.min(1, glide.t + dt / glide.seconds);
    const k = glide.t * glide.t * (3 - 2 * glide.t);
    const g = glide;
    view.setCamera({ target: [g.from.x + (g.to.x - g.from.x) * k, g.from.y + (g.to.y - g.from.y) * k, g.from.z + (g.to.z - g.from.z) * k], zoom: g.from.zoom + (g.to.zoom - g.from.zoom) * k });
    if (glide.t >= 1) glide = null;
  };
  /** Columns a screen's height shows at zoom 1 (the 48-column island). */
  const pxPerColumn = (zoom: number): number => (view.canvas.clientHeight / 48) * zoom;
  /** (Sea 46) Her very first helm, till she first sails: one line, "W to sail". */
  let firstHelm = false;
  /** (Sea 46) Where she first cast off, till she is well away from it: no "Moor" as she only just leaves. */
  let leaving: { x: number; z: number } | null = null;
  const takeHelm = (): boolean => {
    // (Fighting 12) Her first boat is lost and none is laid again: the shipyard is the way back to sea.
    // (Lighthouses 08b: unless a ship of hers lies at home, whose helm she takes instead.)
    const d = contentOf(empire, duel);
    if (d?.firstLost && voyage.craft.kind === 'first' && typeof d.next() !== 'number') {
      host.tell(duelLines.line('duel.to-yard'));
      return false;
    }
    const ok = host.jobs.frame.start('helm', helmTarget);
    // (Sea 16) Her first helm is her casting off: the rules mark it, and no boat step is asked again.
    if (ok && voyage.craft.kind === 'first' && boatNow.length > 0 && empire.castOff('first', true) === null) {
      boatNow = empire.boatSteps();
      host.keep();
      firstHelm = !touch;
      leaving = { x: voyage.boat.x, z: voyage.boat.z };
    }
    return ok;
  };

  /** (Lighthouses 10) At once to a lit light, her ships with her: the view glides down from the map to her helm there. */
  show.travel = (id, go) => {
    const l = empire.lightPower('travel') === null ? undefined : empire.lighthouses().find((q) => q.id === id && q.state === 'lit');
    const b = voyage.boat;
    if (!l || !voyage.repaired || voyage.launching || voyage.craft.kind === 'dinghy' || hyp(l.off.x - b.x, l.off.z - b.z) < TRAVEL.near) return null;
    if (inFight()) return 'fight';
    if (!go) return 'ok';
    return arrive({ x: l.off.x + 0.5, z: l.off.z + 0.5, heading: headingOf(l.x - l.off.x, l.z - l.off.z) }) ? 'ok' : null;
  };
  /** (Fighting 30) Her town attacked: home at once, on open water off it, her bow to them. */
  show.home = (go) => {
    const api = contentOf(empire, townAttack), a = api?.now, to = api?.haven, b = voyage.boat;
    if (!a || !to || !voyage.repaired || voyage.launching || voyage.craft.kind === 'dinghy' || hyp(to.x - b.x, to.z - b.z) < TRAVEL.home) return null;
    if (inFight()) return 'fight';
    if (!go) return 'ok';
    const foe = a.ships.find((s) => s.mode === 'runs') ?? a.ships.find((s) => s.mode !== 'sunk') ?? a.ships[0]!;
    return arrive({ x: to.x, z: to.z, heading: headingOf(foe.x - to.x, foe.z - to.z) }) ? 'ok' : null;
  };
  /** A foe near her, or one laying its guns on her: no going anywhere at once. */
  const inFight = (): boolean => {
    const b = voyage.boat;
    const near = (f: { x: number; z: number }): boolean => hyp(f.x - b.x, f.z - b.z) <= TRAVEL.fight;
    return (contentOf(empire, duel)?.rings().length ?? 0) > 0 || empire.foes().some((f) => f.afloat && f.armed && f.taken < f.hits && f.town === undefined && near(f) && host.field.seen(Math.floor(f.x), Math.floor(f.z)));
  };
  /** At once there at her helm, her ships in her line astern. */
  const arrive = (to: { x: number; z: number; heading: number }): boolean => {
    const b = voyage.boat;
    const fleet = contentOf(empire, fleetRules);
    const mates = (fleet?.ships() ?? []).filter((q) => q.following && !q.helm);
    if (host.jobs.frame.active !== 'helm' && !takeHelm()) return false;
    if (!voyage.travel(to)) return false;
    // Her ships in her line, each on open water astern of the one before.
    const [ax, az] = directionOf(b.heading);
    mates.forEach((m, i) => {
      const [long, beam] = craftHull(m.kind as Parameters<typeof craftHull>[0]);
      const at = nearestClear(voyage.solid, { x: b.x - ax * TRAVEL.astern * (i + 1), z: b.z - az * TRAVEL.astern * (i + 1), heading: b.heading, long, beam });
      if (at) fleet!.lay(m.ship, at.x, at.z, at.heading);
    });
    keepNow();
    return true;
  };

  /** Her ships lie apart in the open water off the beach, clear of the shore, of her and of one another (her line would pile them up in the cove). */
  const spreadOut = (beach: { x: number; z: number }): void => {
    const her = voyage.boat, fleet = contentOf(empire, fleetRules);
    const hull = (kind: string): readonly number[] => craftHull(kind as Parameters<typeof craftHull>[0]);
    const taken = [{ x: her.x, z: her.z, r: hull(voyage.craft.kind)[0]! / 2 }];
    // (One ship a moment: a place looked for is some milliseconds' work, and a film may be running over it.)
    const mates = (fleet?.ships() ?? []).filter((q) => q.following && !q.helm);
    const next = (): void => {
      const m = mates.shift();
      if (!m) return keepNow();
      const [long, beam] = hull(m.kind) as [number, number], r = long / 2;
      // (Nearest first, the ways round tried in turn; none within reach: she stays where she was.)
      search: for (let far = 12; far <= 60; far += 4)
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2, x = her.x + Math.cos(a) * far, z = her.z + Math.sin(a) * far;
          if (Math.hypot(x - beach.x, z - beach.z) < 14 + r || taken.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 2)) continue;
          const lie = nearestClear(voyage.solid, { x, z, heading: her.heading, long: long + 4, beam: beam + 4 }, 1);
          if (!lie) continue;
          fleet!.lay(m.ship, lie.x, lie.z, lie.heading);
          taken.push({ x: lie.x, z: lie.z, r });
          break search;
        }
      setTimeout(next, 50);
    };
    setTimeout(next, 50);
  };

  show.homecoming = () => {
    const b = voyage.berth, at = show.wreck ?? b;
    if (host.jobs.frame.active === 'helm' && voyage.travel({ x: b.x, z: b.z, heading: b.heading })) {
      // (Her own ship is laid there by her fleet's word too: her helm is left this very frame, and that word, a frame old, took her
      // back to where she had been.)
      const fleet = contentOf(empire, fleetRules), hers = fleet?.ships().find((q) => q.helm), now = voyage.boat;
      if (hers) fleet!.lay(hers.ship, now.x, now.z, now.heading);
      spreadOut(at);
    }
    view.setCamera({ target: [at.x, 0.5, at.z], zoom: Math.min(1.5, Math.max(1, view.getCamera().zoom)) });
    if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
    keepNow();
  };

  // ── the layer: bubbles and names ──
  const layer = document.createElement('div');
  layer.className = 'lc-sea';
  layer.dataset.ui = 'sea';
  // Kept while a job runs: at the helm its pill is the way to act on what is in reach.
  layer.dataset.uiKeep = '';
  host.parent.appendChild(layer);
  // Her very first helm's one line ("W to sail"); after it the keys stand in their corner, always (./helm-keys.ts).
  const keysLine = document.createElement('div');
  keysLine.className = 'lc-card lc-job-hint lc-sea-keys';
  keysLine.dataset.ui = 'sea-keys';
  // (Fighting 10d) With a mouse its movement turns the view and a click fires at the circle: the line says so, and
  // says the click only with a gun aboard (set as it comes up).
  const keysText = (): string => {
    // (Fighting 36) The submersible's missile aboard: the click sends it.
    if (voyage.craft.kind === 'submersible' && contentOf(empire, missileRules)?.state()?.aboard) return missileLines.line('missile.helm-keys');
    // (Fighting 44) The Firecracker: the click sends one up.
    if (hasTubes(voyage.craft.kind)) return crackerLines.line('firecracker.helm-keys');
    const armed = (contentOf(empire, gun)?.fittedOn(voyage.craft as Parameters<Gun['fittedOn']>[0]).length ?? 0) > 0;
    // (Fighting 17) With ships of hers out with her, T picks their target: the line says so.
    const base = armed && (contentOf(empire, fleetRules)?.all() ?? 0) > 0 ? `${targetLines.line('target.keys')} · ${nextLines.line('next.keys')}` : gunLines.line(armed ? 'gun.keys' : 'gun.keys-unarmed');
    // (Sea 29) With a mortar fitted to her: how to fire it.
    const c = voyage.craft;
    const mortar = c.kind !== 'dinghy' && (contentOf(empire, shopRules)?.on(c.kind === 'first' || c.ship === null ? 'first' : c.ship).includes('mortar') ?? false);
    const all = mortar ? `${base} · ${mortarLines.line('mortar.keys')}` : base;
    // (Fighting 41) V: a firework rocket.
    const lit = armed && (contentOf(empire, fireworkRules)?.left ?? 0) > 0 ? `${all} · ${fireworkLines.line('firework.helm')}` : all;
    return lit;
  };
  layer.appendChild(keysLine);
  const keyList = touch ? null : mountHelmKeys(layer);
  // (Sea 26) The helm's small chart, bottom left (./chart): the world map round her, turned with the view.
  const charted = chartSource({ view, voyage, empire, seen: (x, z) => host.field.seen(x, z) });
  // (Home 31) M, the button by the chart, or a phone's chart tapped: the world map over the sea; B: the ship menu.
  let escapeWas: (() => boolean) | null = null;
  const shutMap = (): boolean => worldMap.close();
  const worldMap = mountWorldMap(layer, charted, {
    touch,
    opened(on) {
      const f = host.jobs.frame;
      f.hand('map', on);
      if (on) [escapeWas, f.escapeFirst] = [f.escapeFirst, shutMap];
      else if (f.escapeFirst === shutMap) f.escapeFirst = escapeWas;
    },
    // (Sea 47) As the ship menu's Fleet offers it: any ship of hers but one on her trade route; not in a race, nor as she goes down.
    mayHelm: (s) => !s.route && voyage.helm && !racing(empire) && !contentOf(empire, duel)?.sinking && !contentOf(empire, duel)?.pass,
    helm: (s) => voyage.takeHelm(s.ship === 'first' ? true : s.ship),
    home: (chosen) => homeButton(() => empire, chosen),
  });
  // (Sea 48) H: a ship pointed at sent home, or the one she steers.
  const helmHome = mountHelmHome(layer, {
    empire, voyage,
    say: (text) => void passLine(view.stage, { key: 'homeward', text }),
    free: () => !voyage.sailingIn && !pilot.on && !racing(empire) && !contentOf(empire, duel)?.sinking && !contentOf(empire, duel)?.pass,
    leave: () => (host.jobs.frame.active === 'helm' ? host.jobs.frame.leave() : voyage.takeHelm(false)),
  });
  const toggleMap = (): void => {
    host.menu?.close();
    worldMap.toggle();
  };
  // (Sea 47) A mission clicked in the helm's Missions: the map opens there.
  onLookAt((x, z) => {
    host.menu?.close();
    worldMap.lookAt(x, z);
  });
  const toggleMenu = (): boolean => {
    if (!host.menu?.ready()) return false;
    worldMap.close();
    host.menu.toggle();
    return true;
  };
  const helmColumn = mountHelmColumn(layer, { empire, stage: view.stage, touch, map: toggleMap, ship: () => void toggleMenu(), home: () => void helmHome.own() });
  /** Frames drawn; the seconds the chart has waited and whether it was up; and what was in reach when last asked. */
  let frames = 0, chartOwed = 0, chartUp = false, lastGot: ReturnType<typeof offered> | null = null;
  const chart = mountHelmChart(layer, charted, touch, toggleMap);
  // (Platform 13) The passing lines (../tag/passing.ts): at a job one line of the keys line's look just above it
  // (and above the frame's own line when it shows), in the town view the toast.
  const passing = mountPassing(layer, () => {
    const d = document.createElement('div');
    d.className = 'lc-card lc-job-hint lc-pass';
    d.dataset.ui = 'pass';
    return d;
  });
  // (At the helm or at a job: at the bottom, above the keys line when it is up. Else the toast.)
  // (Look 04) On a phone at the helm only what a tap asked for, or a line of a few words, is said: the rest is a picture's.
  const tooLong = (l: { key: string; text: string }): boolean => touch && l.key !== 'sea-told' && l.key !== 'sea-lacking' && wordsIn(l.text) > TOUCH_WORDS;
  /** Kept for when she is down: the last few, a key once. Returned: takes it back. */
  const waitFor = (l: PassLine): (() => void) => {
    waits.lines = [...waits.lines.filter((q) => q.key !== l.key), l].slice(-2);
    return () => void (waits.lines = waits.lines.filter((q) => q !== l));
  };
  /** (Home 41) While an answer waits at the foot ("E Open the chest"), or her very first "W to sail", a line waits too: one thing there at a time. What a click of hers is told is told now. */
  const footTaken = (): boolean => steerNow && (asking() || firstHelm);
  const holds = (key: string): boolean => footTaken() && key !== 'sea-told';
  let held = false;
  setPassing(view.stage, (l) => ((plane.on && !l.key.startsWith('missile')) || (!pilot.on && holds(l.key)) ? waitFor(l) : steerNow || host.jobs.frame.active !== null ? (tooLong(l) ? undefined : passing.say(l)) : void host.tell(l.text)));
  /** The lowest passing line's bottom, CSS pixels (the bottom line's own, ../../../empire/jobs/jobs.css). */
  const passBottom = (): number => (touch && H() > W() ? 180 : 16);
  let frameHint: HTMLElement | null = null;
  // (Sea 20, Sea 33) One note at the top: the chart's edge (./turnback.ts). Nothing turns her back.
  const turnback = mountTurnback(layer, touch);
  let keysUp = false, keysFade = 0;
  /** She is steered now (the helm's view): the passing line is at the bottom. */
  let steerNow = false;
  let helmUp = false;
  type Bubble = { el: HTMLButtonElement; key: string };
  // (Platform 13) Every tag here is a clickable tag (../tag/tag.ts): its words end in the click mark, it lifts under the pointer.
  const bubble = (ui: string, svg: string, act: (b: HTMLButtonElement) => void): Bubble => {
    const b: HTMLButtonElement = actTag({ ui, picture: svg, how: 'click', act: () => act(b) });
    layer.appendChild(b);
    return { el: b, key: svg };
  };
  const no = (b: HTMLElement): void => {
    b.classList.remove('lc-sea-no');
    void b.offsetWidth;
    b.classList.add('lc-sea-no');
  };
  // Lying at her pier she wears the hammer with its price on a tag.
  const repairB = bubble('sea-repair', `<i></i>${HAMMER_SVG}`, (b) => {
    if (empire.repairBoat()) {
      boatNow = empire.boatSteps();
      // The repair is watched: the view comes to the wreck if it is small or off the middle.
      const w = lies;
      const c = view.getCamera();
      if (w && (pxPerColumn(c.zoom) * 3.2 < 120 || hyp(c.target[0] - w.x, c.target[2] - w.z) > 6)) easeView(w.x, w.z, Math.max(c.zoom, 120 / 3.2 / (view.canvas.clientHeight / 48)), 0.6);
      return;
    }
    // (Sea 16b) A shake, no line: the guide's note and the tag say the price and how much is short already.
    no(b);
  });
  repairB.el.classList.add('lc-sea-tag', 'lc-sea-mend');
  repairB.el.style.setProperty('--lift', '16px');
  // (2027-01-01) Mended and never sailed: one big "Sail" over her, and nothing else is needed first.
  const sailB = bubble('sea-sail', SAIL_SVG, () => void (voyage.repaired && host.jobs.frame.active === null && takeHelm()));
  sailB.el.classList.add('lc-sea-first-sail');
  // A click on her as she lies (or E while she glows under the pointer): the helm. (Sea 27: she glows and is picked
  // by her drawing, ../fighting/fleet/pier-helm.ts; no "Take the helm" pill.)
  setWheelAct(view.stage, () => {
    if (!voyage.repaired || host.jobs.frame.active !== null) return;
    void takeHelm();
  });
  const relightB = bubble('sea-relight', FLAME_SVG, (b) => {
    const at = voyage.light;
    const why = voyage.relight();
    if (why === null) {
      // Boat and lamp held in view together, about 500 pixels apart.
      if (at) {
        const lamp = { x: at.x + 0.5, z: at.z + 0.5 };
        const d = Math.max(8, hyp(lamp.x - voyage.boat.x, lamp.z - voyage.boat.z));
        // Looking a little up the tower, so its lamp is in the picture with her.
        easeView((lamp.x + voyage.boat.x) / 2, (lamp.z + voyage.boat.z) / 2, Math.max(1, Math.min(1.7, 500 / d / (view.canvas.clientHeight / 48))), 0.8, groundAt(at.x, at.z) / 2 + 3);
      }
      return;
    }
    no(b);
    const id = (voyage.light ?? voyage.reached)?.id;
    const held = why === 'held' && id ? heldWords(empire, id) : null;
    if (held) sayLack(held);
  });
  // At the helm, the one thing in reach: one word above it, in the sea's paper; on a phone, whose word is on its button, a
  // ring drawn on the water round it (through the helm's eye), that swells once as it comes to a thing.
  const NS = 'http://www.w3.org/2000/svg';
  const ringSvg = document.createElementNS(NS, 'svg');
  ringSvg.setAttribute('class', 'lc-sea-ring');
  ringSvg.dataset.ui = 'sea-ring';
  const ringUnder = document.createElementNS(NS, 'path');
  ringUnder.setAttribute('class', 'lc-sea-ring-under');
  const ringLine = document.createElementNS(NS, 'path');
  ringLine.setAttribute('class', 'lc-sea-ring-line');
  ringSvg.append(ringUnder, ringLine);
  layer.appendChild(ringSvg);
  // (Fighting 10b, 10d) With a gun aboard, the water where her aim lands wears her reticle, the size of where the balls
  // may fall (the gun's `aim`). Past the gun's reach it stops at the reach, greyed, and a faint arc of the reach shows.
  // (Fighting 19, Derek 2026-12-16: "it should be a crosshair, an area of impact. When it's reloading, it should show
  // segmented lines… a cool reload animation where the lines tick up, like tank games") Its ring is cut into RETICLE.
  // ticks; while the crew loads, the ticks fill in one by one clockwise from its far side (the newest bright a moment),
  // the rest faint; four short ticks point in at a small centre. Loaded, it pulses once and the centre lights.
  const aimSvg = document.createElementNS(NS, 'svg');
  aimSvg.setAttribute('class', 'lc-sea-ring lc-sea-aim');
  aimSvg.dataset.ui = 'sea-aim';
  const aimPath = (cls: string): SVGPathElement => {
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('class', cls);
    return el;
  };
  const aimReach = aimPath('lc-sea-aim-reach');
  const aimUnder = aimPath('lc-sea-ring-under');
  const aimEmpty = aimPath('lc-sea-aim-empty');
  const aimLine = aimPath('lc-sea-ring-line lc-sea-aim-ticks');
  const aimFresh = aimPath('lc-sea-aim-fresh');
  const aimCross = aimPath('lc-sea-aim-cross');
  const aimDot = aimPath('lc-sea-aim-dot');
  const aimPulse = aimPath('lc-sea-aim-pulse');
  aimSvg.append(aimReach, aimUnder, aimEmpty, aimLine, aimFresh, aimCross, aimDot, aimPulse);
  layer.appendChild(aimSvg);
  /** The reticle's ticks round its ring, the gap between two (radians), the crosshair's ticks (shares of its radius), the centre's, a fresh tick's and the pulse's seconds. `grow` (Fighting 29, Derek: "bigger and bolder"): drawn this many times wider than the balls fall, for the eye alone. `growEach` (Fighting 51): the same where she lays several guns, each its own reticle side by side (the ironclad's three). */
  const RETICLE = { ticks: 12, gap: 0.16, crossOut: 0.82, crossIn: 0.56, dot: 0.13, fresh: 0.28, pulse: 0.5, pulseGrow: 0.55, grow: 1.6, growEach: 0.7, ease: 10 } as const;
  /** (Sea 39) An aim this many times past her guns' reach is a look, not a shot. */
  const LOOKS_FAR = 1.5;
  /** The reticle's clock (seconds), the ticks filled last frame, when the newest filled and when it was last loaded. */
  /** `size`: how large it is on the screen (its radius over how far it is from the eye); 0: not drawn. */
  const reticle = { t: 0, filled: -1, freshAt: -9, readyAt: -9, size: 0 };
  // (Fighting 17) The helm's crosshair: where the mouse aims (the circle follows it, held inside her reach).
  const cross = document.createElement('div');
  cross.className = 'lc-sea-cross';
  cross.dataset.ui = 'sea-cross';
  hide(cross, true);
  cross.innerHTML = '<svg viewBox="-9 -9 18 18"><path class="lc-sea-cross-under" d="M-6 0H-2M2 0H6M0 -6V-2M0 2V6"/><path class="lc-sea-cross-line" d="M-6 0H-2M2 0H6M0 -6V-2M0 2V6"/></svg>';
  layer.appendChild(cross);
  /** What the circle drew last (for pictures and tests): where, how big, how far loaded (1: loaded), at the reach. */
  let aimDrawn: { x: number; z: number; y?: number; r: number; gun: string; loaded: number; part: number; atReach: boolean; ticks: number } | null = null;
  /** A line through water points as the eye sees them (null: some behind the eye). */
  const waterLine = (eye: EyePose, pts: readonly (readonly [number, number])[], close: boolean, y = SEA_Y + 0.05): string | null => {
    let d = '';
    for (let i = 0; i < pts.length; i++) {
      const p = projectEye(eye, [pts[i]![0], y, pts[i]![1]], W(), H());
      if (!p) return null;
      d += `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }
    return close ? `${d}Z` : d;
  };
  // (Sea 29) The mortar's own big circle where her view looks, with a mortar fitted to the ship at the helm; a right
  // click or R fires it (./mortar/reticle.ts).
  const lobbed = {
    empire,
    her: () => voyage.boat,
    waterLine,
    toScreen: (eye: EyePose, p: readonly [number, number, number]) => projectEye(eye, p, W(), H()),
    heightAt: (x: number, z: number) => {
      const cx = Math.floor(x), cz = Math.floor(z), w = host.world();
      if (cx < 0 || cz < 0 || cx >= plan.size || cz >= plan.size) return SEA_Y;
      const drawn = solidTop(x, z);
      if (drawn !== null) return drawn;
      const land = host.height[cx + cz * plan.size] ?? 0;
      for (let cy = 40; cy >= land; cy--) {
        const bl = w.blocks.get(key(cx, cy, cz));
        if (bl && ruinStage(bl.ruin) < 3) return (cy + 1) * CELL_H;
      }
      return land > 0 ? land * CELL_H : SEA_Y;
    },
    say: (text: string) => void passLine(view.stage, { key: 'mortar', text }),
  };
  const mortarAim = mountMortarReticle(layer, lobbed);
  /** Points round a middle from angle a0 through `sweep` radians, `n` steps. */
  const arcOf = (x: number, z: number, r: number, a0: number, sweep: number, n: number): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + (sweep * i) / n) * r, z + Math.sin(a0 + (sweep * i) / n) * r] as [number, number]);
  /** The reticle where her aim lands, drawn through the eye in use; hidden with no gun, or on a phone while Fire is not held (Look 04). */
  const drawAim = (eye: EyePose | null, on: boolean, dt = 0): void => {
    reticle.t += dt;
    const g = on && eye && (!touch || thumbs?.aiming) ? contentOf(empire, gun) : null;
    const want = g && eye ? (touch ? touchAim(eye, false) : aimTarget(eyeRay(eye, ...aimPoint(), W(), H()))) : null;
    const a = g && want ? g.aim(want) : null;
    // (Sea 36) The ghost ship knows when it is stared at.
    contentOf(empire, ghostShip)?.aimed(a?.gun ? want : null);
    const hide = (): void => {
      aimSvg.style.display = 'none';
      aimDrawn = null;
      show.aim = null;
      reticle.filled = -1;
      reticle.size = 0;
    };
    if (!g || !eye || !want || !a || !a.gun) return hide();
    const part = a.loaded <= 1e-6 ? 1 : Math.max(0, Math.min(1, 1 - a.loaded / Math.max(0.1, a.whole)));
    const b = voyage.boat;
    const reach = g.reach(voyage.craft as Parameters<Gun['reach']>[0]);
    const atReach = hyp(want.x - b.x, want.z - b.z) > reach + 1e-3;
    // (Sea 39) Looking far out past her guns: the crosshair alone, on what she points at (one mark, never two apart).
    if (!touch && hyp(want.x - b.x, want.z - b.z) > reach * LOOKS_FAR) return hide();
    // (From the circle's far side as the eye looks, round clockwise as seen from above.)
    const far = Math.atan2(-Math.cos((eye.yaw * Math.PI) / 180), -Math.sin((eye.yaw * Math.PI) / 180));
    // (Laid up a wall, it is drawn at that height.)
    const ringY = a.y ?? SEA_Y + 0.05;
    const n = RETICLE.ticks, step = (Math.PI * 2) / n;
    const filled = part >= 1 ? n : Math.floor(part * n + 1e-6);
    // A tick filled since last frame is the fresh one; the ring loaded since last frame pulses (not as she first aims).
    if (reticle.filled >= 0 && filled > reticle.filled) {
      if (filled >= n) reticle.readyAt = reticle.t;
      else reticle.freshAt = reticle.t;
    }
    reticle.filled = filled;
    const each = a.each ?? [a];
    // (On the screen it is never larger than it would be at her own side, and it goes from one size to another, never jumps.)
    const away = Math.max(1, Math.hypot(a.x - eye.eye[0], ringY - eye.eye[1], a.z - eye.eye[2])), hers = Math.hypot(b.x - eye.eye[0], SEA_Y - eye.eye[1], b.z - eye.eye[2]);
    const size = (a.r * (a.each ? RETICLE.growEach : RETICLE.grow)) / Math.max(away, hers);
    reticle.size = reticle.size > 0 ? reticle.size + (size - reticle.size) * (1 - Math.exp(-RETICLE.ease * dt)) : size;
    const shown = reticle.size * away;
    /** The same line round every gun's own point (null: one is behind the eye). */
    const round = (line: (p: { x: number; z: number }) => string | null): string | null => {
      let d = '';
      for (const p of each) {
        const one = line(p);
        if (one === null) return null;
        d += one;
      }
      return d;
    };
    const tick = (i: number, r = shown): string | null => round((p) => waterLine(eye, arcOf(p.x, p.z, r, far + i * step + RETICLE.gap / 2, step - RETICLE.gap, 6), false, ringY));
    let loadedD = '', emptyD = '', freshD = '';
    for (let i = 0; i < n; i++) {
      const d = tick(i);
      if (d === null) return hide();
      if (i < filled) loadedD += d;
      else emptyD += d;
      if (i === filled - 1 && filled < n && reticle.t - reticle.freshAt < RETICLE.fresh) freshD = d;
    }
    // Four short ticks pointing in at the centre (square to the eye: at its far, near and two sides), and the centre.
    let crossD = '';
    for (let k = 0; k < 4; k++) {
      const ang = far + (k * Math.PI) / 2;
      const c = Math.cos(ang), sn = Math.sin(ang);
      const d = round((p) => waterLine(eye, [[p.x + c * shown * RETICLE.crossOut, p.z + sn * shown * RETICLE.crossOut], [p.x + c * shown * RETICLE.crossIn, p.z + sn * shown * RETICLE.crossIn]], false, ringY));
      if (d === null) return hide();
      crossD += d;
    }
    const dot = round((p) => waterLine(eye, arcOf(p.x, p.z, shown * RETICLE.dot, far, Math.PI * 2, 14), true, ringY));
    if (dot === null) return hide();
    const bearing = Math.atan2(a.z - b.z, a.x - b.x);
    const edge = atReach ? waterLine(eye, arcOf(b.x, b.z, reach, bearing - 0.5, 1, 20), false) : null;
    aimReach.setAttribute('d', edge ?? '');
    aimUnder.setAttribute('d', loadedD + emptyD + crossD + dot);
    aimEmpty.setAttribute('d', emptyD);
    aimLine.setAttribute('d', loadedD);
    aimFresh.setAttribute('d', freshD);
    aimCross.setAttribute('d', crossD);
    aimDot.setAttribute('d', dot);
    // Loaded: one ring swells out from it and fades (once), and the centre lights.
    const pu = (reticle.t - reticle.readyAt) / RETICLE.pulse;
    const pulse = pu >= 0 && pu < 1 && part >= 1 ? round((p) => waterLine(eye, arcOf(p.x, p.z, shown * (1 + RETICLE.pulseGrow * (1 - (1 - pu) ** 2)), far, Math.PI * 2, 40), true, ringY)) : null;
    aimPulse.setAttribute('d', pulse ?? '');
    if (pulse) aimPulse.style.opacity = (1 - pu).toFixed(2);
    aimSvg.classList.toggle('lc-sea-aim-loading', part < 1);
    aimSvg.classList.toggle('lc-sea-aim-ready', part >= 1);
    aimSvg.classList.toggle('lc-sea-aim-far', atReach);
    aimSvg.classList.toggle('lc-sea-aim-each', !!a.each);
    if (aimFired) {
      aimFired = false;
      aimSvg.classList.remove('lc-sea-ring-on');
      void aimSvg.getBoundingClientRect();
      aimSvg.classList.add('lc-sea-ring-on');
    }
    aimSvg.style.display = 'block';
    aimDrawn = { x: a.x, z: a.z, ...(a.y !== undefined ? { y: a.y } : {}), r: a.r, gun: a.gun, loaded: a.loaded, part, atReach, ticks: filled };
    show.aim = { x: a.x, z: a.z };
  };
  let helmTags: HTMLElement[] | null = null;
  const wordB = bubble('sea-act', '', () => {
    const o = ringedNow();
    if (touch || !o?.act.keyed) doOffer(o);
  });
  wordB.el.classList.add('lc-sea-word');
  const setWord = (text: string, can: boolean): void => {
    const k = `${text}|${can ? 1 : 0}`;
    if (wordB.el.dataset.k === k) return;
    wordB.el.dataset.k = k;
    // (Platform 13) E does it (a finger on touch): the key cap at its end; what is lacking keeps it, dimmed.
    tagWords(wordB.el, '', text);
    setHow(wordB.el, touch ? 'click' : 'e', can);
  };
  /**
   * The ring's radius on the water (order 10). Round a hull (a foe says its length) it lies clear of the hull's
   * ends and the act's own size beyond, so it is never across her and still draws tight and opens as the act's
   * size changes, a frame at a time; round anything else it is the act's size.
   */
  const ringRadius = (g: ActTarget): number => (g.long !== undefined ? g.long / 2 + RING.clear + (g.r ?? 1.5) * RING.aim : (g.r ?? 1.5));
  /**
   * The ring round a target as the eye sees it: its points on the screen, or null (some of it behind the eye).
   * `hidden`: the points that lie behind the foe's own hull or her ship as the eye looks (the ring is on the
   * water, so it is not drawn there).
   */
  // (Look 09) And round anything else: not over her own ship, nor where the ground is not level with it (it lay across a
  // cliff, a wall and the trees of whatever stood on land). With less than RING.least of it to be seen, only its word stands.
  let level: { id: string; on: boolean[] } | null = null;
  const levelRound = (o: Offer, rad: number, y: number, n: number): boolean[] => {
    const id = `${o.target.id}|${Math.round(o.target.x)}|${Math.round(o.target.z)}`;
    if (level?.id === id) return level.on;
    const on = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return Math.abs(lobbed.heightAt(o.target.x + Math.cos(a) * rad, o.target.z + Math.sin(a) * rad) + 0.05 - y) < 0.12;
    });
    level = { id, on };
    return on;
  };
  // Her own ship as she hides the ring: whichever she is at the helm of, to half her masts' height (a boat's to her sail).
  const herSize = (): { long: number; wide: number; tall: number } => {
    const [long, wide] = drawnHullOf(voyage.craft.kind), mast = mastheadOf(voyage.craft.kind);
    return { long: long + 0.2, wide: wide + 0.2, tall: mast === null ? RING.sail : mast / 2 };
  };
  const ringPoints = (o: Offer, eye: EyePose, hidden?: boolean[]): [number, number][] | null => {
    const rad = ringRadius(o.target);
    const y = Math.max(groundAt(o.target.x, o.target.z), SEA_Y) + 0.05;
    const pts: [number, number][] = [];
    const n = RING.points;
    // (The hulls as they hide the water behind them: to their gunwales, not to a masthead or a rib's tip.)
    const hulls = hidden && o.target.long !== undefined ? [{ ...heldOf(o.target), tall: RING.hull }, ...(fightHer ? [{ ...fightHer, long: 3.2, wide: 1.3, tall: RING.hull }] : [])] : [];
    const her = hidden && o.target.long === undefined ? { id: 'her', x: voyage.boat.x, z: voyage.boat.z, heading: voyage.boat.heading, ...herSize() } : null;
    const on = her ? levelRound(o, rad, y, n) : null;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const at: [number, number, number] = [o.target.x + Math.cos(a) * rad, y, o.target.z + Math.sin(a) * rad];
      const p = projectEye(eye, at, W(), H());
      if (!p) return null;
      pts.push(p);
      hidden?.push((on !== null && !on[i]) || (her !== null && hides(eye.eye, at, her)) || hulls.some((q) => hides(eye.eye, at, q)));
    }
    return pts;
  };
  /** The ring's line: the runs of it that are seen. */
  const ringPath = (pts: readonly [number, number][], hidden: readonly boolean[], ashore: boolean): string => {
    const at = (i: number): string => `${pts[i]![0].toFixed(1)} ${pts[i]![1].toFixed(1)}`;
    const first = hidden.indexOf(true);
    if (hidden.filter((h) => !h).length < pts.length * (ashore ? RING.ashore : RING.least)) return '';
    if (first < 0) return `M${pts.map((_, i) => at(i)).join('L')}Z`;
    let d = '', pen = false;
    for (let k = 1; k <= pts.length; k++) {
      const i = (first + k) % pts.length;
      if (hidden[i]) pen = false;
      else {
        d += `${pen ? 'L' : 'M'}${at(i)}`;
        pen = true;
      }
    }
    return d;
  };
  /** The screen's box round a target's ring (left, top, right, bottom), or null. */
  const ringBox = (o: Offer, eye: EyePose): [number, number, number, number] | null => {
    const pts = ringPoints(o, eye);
    if (!pts) return null;
    const top = findTop(view.stage, o.target.id);
    const tp = top ? projectEye(eye, [top.x, top.y, top.z], W(), H()) : null;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys, tp ? tp[1] : Infinity), Math.max(...xs), Math.max(...ys)];
  };
  let ringWas: string | null = null;
  // A find's name, written over it through the helm's eye as it is first seen: a few seconds, then gone.
  const naming: { el: HTMLElement; at: { x: number; y: number; z: number }; age: number }[] = [];
  // What the shows say (order 10, ./show.ts `say`; Platform 13): a passing line (../tag/passing.ts), never a pill on
  // the water. A line held a long while (`life` of a minute or more) passes in the usual time: it is said once.
  show.say = (l) => passLine(view.stage, { key: l.ui, text: l.text, life: l.life && l.life < 60 ? l.life + 1 : undefined });
  /** The sea's pills over the town are hidden (as the last frame found). */
  let pillsAway = true;
  show.hidden = () => pillsAway;
  layPier(world);
  const fill = (b: Bubble, text: string | null): void => {
    const k = `${b.key}|${text ?? ''}`;
    if (b.el.dataset.k === k) return;
    b.el.dataset.k = k;
    tagWords(b.el, b.key, text ?? '');
    b.el.classList.toggle('lc-sea-icon-only', !text);
  };
  const place = (b: Bubble, at: { x: number; y: number; z: number } | null, on: boolean, top = -40, lift = 0, screen: readonly [number, number] | null = null): void => {
    if (!on || !at) {
      hide(b.el, true);
      return;
    }
    // (`screen`: stood there on the screen instead, canvas pixels.)
    const [x, y0] = screen ?? view.worldToScreen([at.x, at.y, at.z]);
    // (`top`: kept under the top's bar while the thing itself is on the screen. `lift`: raised on its stalk.)
    const y = Math.max(y0, top) - lift;
    const r = canvasBox(view.canvas);
    if (x < -40 || y0 < -40 || x > r.width + 40 || y > r.height + 40) {
      hide(b.el, true);
      return;
    }
    if (b.el.hidden) {
      hide(b.el, false);
      b.el.classList.remove('lc-act-in');
      void b.el.offsetWidth;
      b.el.classList.add('lc-act-in');
    }
    b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // ── what stands above the mist (./horizon.ts), and the sea as the mist's shaders are told it ──
  const horizon = createHorizon(layer);
  const beacons = plan.finds.filter((f) => f.kind === 'beacon');
  const groundAt = (x: number, z: number): number => (host.height[Math.floor(x) + Math.floor(z) * plan.size] ?? 0) * CELL_H;
  /** The cloud's top, where a far glow's foot stands (world height). */
  const CLOUD_TOP = 1.1;
  /** What glows over the mist: home's fire (the rules' own light once it burns, else where it is laid) and the lit lands' lights. A lighthouse is drawn as itself. */
  const standing = (): Standing[] => {
    // (Look 09: only over land. Water lit for its own sake has nothing on it to shine, and a lamp hung over the bare sea.)
    const lit = empire.litWater().filter((l) => !l.id.startsWith('beacon:') && (/^(fire$|hail:|town:)/.test(l.id) || groundAt(l.x, l.z) > SEA_Y));
    const home = lit.some((l) => l.id === 'fire') ? [] : [{ id: 'fire', x: plan.landing.fire.x + 0.5, z: plan.landing.fire.z + 0.5 }];
    // (Sea 46) The shipwrecked aboard, or sailed past, and no town met yet: the nearest one's light stands over the sea, however far. No marker.
    const r = contentOf(empire, rescueRules);
    const off = (p: { x: number; z: number }): number => hyp(p.x - voyage.berth.x, p.z - voyage.berth.z);
    const past = r?.state === 'waiting' && voyage.helm && !!show.rocks && off(voyage.boat) > off(show.rocks.find) + 6;
    const towns = r && (r.state === 'aboard' || r.state === 'home' || past) && !empire.towns().some((t) => t.met) ? (plan.towns ?? []) : [];
    const next = [...towns].sort((p, q) => off(p) - off(q)).slice(0, 1).map((t) => ({ id: `town:${t.id}`, x: t.x + 0.5, z: t.z + 0.5, sight: 110 }));
    return [...lit, ...home, ...next].map((l) => {
      const y = Math.max(groundAt(l.x, l.z), CLOUD_TOP);
      // (World 21) A town with a lighthouse of its own is seen by its lamp.
      const lamp = /^(hail|town):/.test(l.id) ? plan.towns?.find((t) => l.id.endsWith(`:${t.id}`))?.lamp : undefined;
      if (lamp) return { id: l.id, x: lamp.x, z: lamp.z, foot: lamp.y - 1.4, head: lamp.y + 0.2, clear: 32, ...('sight' in l ? { sight: l.sight as number, top: true } : {}) };
      return { id: l.id, x: l.x, z: l.z, foot: y, head: y + 1.6, ...('sight' in l ? { sight: l.sight as number, top: true } : {}) };
    });
  };
  const onKey = (e: KeyboardEvent): void => {
    // After a landfall's lifted view, W gives the helm back (as a click on her does).
    const el = e.target as HTMLElement | null;
    if (e.type === 'keydown' && e.code === 'KeyW' && helmBack && host.jobs.frame.active === null && !e.repeat && !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) void takeHelm();
  };
  // ── landfall (order 04): the pennant at the landing, the lifted view, "Light it first" ──
  // Each lighthouse's landing (its steps and ring bolt), drawn once her sight has taken the cloud off its rock:
  // near enough its lamp that, lying beside the steps, she is in reach of it.
  const stepsOf = beacons.map((f) => ({ f, at: landingFor({ x: f.x + 0.5, z: f.z + 0.5 }, voyage.berth, { size: plan.size, height: host.height }, FIND_REACH, plan.finds.filter((q) => q !== f).map((q) => ({ x: q.x + 0.5, z: q.z + 0.5 }))) }));
  const steps: NonNullable<SeaShow['steps']> = [];
  show.steps = steps;
  let stepsSeen = -1;
  /** W gives the helm back. */
  let helmBack = false;
  // A click on ground still under the mist: a small tag in the world, "Light it first".
  const said: { el: HTMLElement; at: { x: number; y: number; z: number }; age: number }[] = [];
  let mistAt: { x: number; z: number; y: number } | null = null;
  const offMistTap = addTapTargets(view.stage, () => mistTap);
  const mistTap = [
    {
      hit: (o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null => {
        if (host.jobs.frame.active !== null) return null;
        const g = groundUnder(o, d, { size: plan.size, height: host.height });
        if (!g || !underMist(actWorld.mist(g.x, g.z))) return null;
        mistAt = g;
        return g.t;
      },
      act: (): void => {
        if (!mistAt) return;
        for (const q of said.splice(0)) q.el.remove();
        const el = document.createElement('div');
        el.className = 'lc-sea-name lc-sea-said';
        el.dataset.ui = 'sea-light-first';
        el.textContent = landfallLines.line('landfall.light-first');
        layer.appendChild(el);
        said.push({ el, at: { x: mistAt.x + 0.5, y: mistAt.y + 0.3, z: mistAt.z + 0.5 }, age: 0 });
      },
      // (Home 36) With a piece in hand the click is the piece's: by the light's edge this took it, and nothing was built.
      card: true,
    },
  ];
  window.addEventListener('keydown', onKey);
  // (Sea 29) At the helm with a mortar fitted. (Fighting 23: C chooses guns or the mortar, and a click fires the one
  // chosen; the right click and R no longer fire it.)
  const mortarHere = (): boolean => host.jobs.frame.active === 'helm' && !!voyage.helm && (contentOf(empire, mortarRules)?.armed() ?? false);
  /** (Fighting 36) At the helm of the submersible: a click fires her missile. */
  const missileHere = (): boolean => host.jobs.frame.active === 'helm' && !!voyage.helm && voyage.craft.kind === 'submersible';
  /** Her tube is empty: another can be bought. */
  const tubeEmpty = (): boolean => {
    const m = missileHere() && !pilot.on ? contentOf(empire, missileRules)?.state() : null;
    return !!m && !m.aboard;
  };
  const changeWeapon = (): void => void (weapon = weapon === 'mortar' ? 'guns' : 'mortar');
  // (Look 04) A phone's thumbs: Fire, the other weapon, and what is in reach (./touch).
  if (touch)
    thumbs = mountHelmTouch(host.parent, {
      fire() {
        const eye = view.getEyeCamera();
        if (!eye) return false;
        if (missileHere()) return fireMissile();
        if (rackHere()) return sendUp();
        const mortar = weapon === 'mortar' && mortarHere();
        const at = touchAim(eye, mortar);
        if (!at) return false;
        if (mortar) return contentOf(empire, mortarRules)?.fire(at) ?? false;
        const fired = contentOf(empire, gun)?.fireAt(at) ?? false;
        if (fired) aimFired = true;
        return fired;
      },
      weapon: () => void (mortarHere() && changeWeapon()),
      next: () => void helmOfNext(),
      act: () => void (contentOf(empire, krakenRules)?.canSpear ? contentOf(empire, krakenRules)?.throwSpear() : ringedNow() ? doOffer(ringedNow()) : special.press() || throwHarpoon()),
    });
  /** (Look 04) What an act costs, for the context button. */
  const priceOfOffer = (o: Offer): number | null => (o.act.name === 'join' ? neighboursOf(empire).joinPrice(o.target.id) : o.act.name === 'sorry' ? neighboursOf(empire).sorryPrice(o.target.id) : null);
  const touchAct = (cur: Offer | null): TouchAct | null => {
    const k = contentOf(empire, krakenRules);
    if (k?.canSpear) return { name: 'spear', can: true, count: k.spears };
    // (Sea 43) A boat with a job of her own: the thumb does it, unless something is offered here and now.
    const own = special.now();
    if (own && !cur) return { name: own.name === 'lifting' ? 'lift' : own.name, can: own.can, ...(own.price ? { price: num(own.price) } : {}) };
    // (Fighting 27) Her harpoon, while a foe lies in its reach and nothing else is offered.
    if (!cur) return contentOf(empire, herHarpoonRules)?.near ? { name: 'harpoon', can: true } : null;
    const price = priceOfOffer(cur);
    return { name: cur.act.name, can: cur.act.can(actWorld, cur.target) && (price === null || empire.gold >= price), ...(price ? { price: num(price) } : {}) };
  };
  /** (Fighting 27) Her own harpoon toward where she points (a thumb: at the nearest foe it reaches). */
  const throwHarpoon = (): boolean => {
    const h = contentOf(empire, herHarpoonRules), eye = view.getEyeCamera();
    const p = eye && !touch ? aimTarget(eyeRay(eye, ...aimPoint(), W(), H())) : null;
    return h ? (p ? h.throwAt(p) : h.throwNear()) : false;
  };
  /** (Sea 43) What F does at the helm of a boat with a job of her own: tow, lift, light, dive (./boatyard/special.ts). */
  const special = mountSpecial(layer, empire, touch, (n) => passLine(view.stage, { key: 'special-short', text: specialLines.line('special.lift-short', { n: num(n) }), life: 4 }));
  /** (Sea 43) What she has from the Shop to use at the helm: a number key each (./shop/belt). */
  /** (Fighting 36) Her tube empty: another missile, for its price. */
  const missileTag = actTag({ ui: 'sea-missile', how: 'e', act: buyMissile });
  layer.appendChild(missileTag);
  let clearSky = false;
  const fuse = missileTimer(layer), rackRow = rackPips(layer);
  let missileSaid = false;
  const stepMissile = (free: boolean): void => {
    // (What she would fire at is made ready while she lies at the helm: it stands before the missile leaves.)
    const lies = view.getEyeCamera();
    if (free && missileHere() && lies && (askIn -= 1) <= 0) {
      askIn = 120;
      const a = aimedAt(voyage.boat.x, voyage.boat.z, lies.yaw, plan.towns ?? []);
      if (!asked || hyp(a.x - asked.x, a.z - asked.z) > 24 || !view.expecting?.()) {
        asked = a;
        view.expectAt?.(a.x, a.z, a.far);
      }
    }
    const s = free && missileHere() ? (contentOf(empire, missileRules)?.state() ?? null) : null;
    // Empty: another, for E (while nothing else in reach wants the E).
    const shown = !!s && !s.aboard && (touch || ringedNow() === null);
    hide(missileTag, !shown);
    if (!s) return;
    if (s.aboard && !missileSaid && !touch) passing.say({ key: 'missile', text: missileLines.line('missile.aboard'), life: 4 });
    missileSaid = s.aboard;
    if (!shown) return;
    const said = `${s.canPay}`;
    if (missileTag.dataset.said !== said) {
      missileTag.dataset.said = said;
      tagWords(missileTag, '', missileLines.line('missile.buy', { gold: num(MISSILE.price) }));
      setHow(missileTag, 'e', s.canPay);
    }
    const [x, y] = seenOnScreen(view, [voyage.boat.x, SEA_Y + 2.7, voyage.boat.z]);
    // (Clear of the Dive tag, which stands over her too.)
    missileTag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y) - 16}px)`;
  };
  const belt = mountBelt(layer, empire, touch, (text) => void passing.say({ key: 'belt', text, life: 2.4 }), {
    // (Fighting 33) Her giant's item: G, toward where the mouse points; on a phone it finds its own mark.
    now() {
      const p = contentOf(empire, giftRules)?.power();
      return p ? { id: p.item, name: itemName(p.item), pic: itemPicture(p.item), ready: p.ready, on: p.on } : null;
    },
    use() {
      const eye = touch ? null : view.getEyeCamera();
      const g = contentOf(empire, giftRules), did = g?.use(eye ? waterAt(eyeRay(eye, ...aimPoint(), W(), H())) : null);
      if (did === 'no' && ['krakens-arm', 'anglers-lamp', 'sirens-shell'].includes(g?.power()?.item ?? '')) passing.say({ key: 'belt', text: giftLines.line('gift.no-foe'), life: 2.4 });
      return did === 'ok';
    },
  }, {
    // (Fighting 41) Her firework rockets: V.
    now() {
      const n = rocketHere() ? (contentOf(empire, fireworkRules)?.left ?? 0) : 0;
      return n > 0 ? { left: n, name: shopLines.line('shop.firework'), pic: beltIcon('firework') } : null;
    },
    use: lightRocket,
  }, {
    // (Fighting 48) The planes on her carrier's deck: J, K, L.
    now() {
      const p = deckHere() ? contentOf(empire, planesRules) : null;
      return p ? PLANE_LIST.flatMap((id, i) => (p.has(id) ? [{ id, name: skyLines.line(`sky.${id}`), pic: beltIcon(id), key: 'JKL'[i]!, ready: 1 - Math.min(1, p.waits(id) / PLANE_PRICE[id].anew) }] : [])) : [];
    },
    use: (id) => fliesOff(id as PlaneKind),
  }, {
    // Her guns and her mortar (a phone has its own button).
    now() {
      if (touch || !mortarHere() || pilot.on) return [];
      const h = voyage.boat, m = contentOf(empire, mortarRules)?.aim({ x: h.x + 10, z: h.z });
      return (['guns', 'mortar'] as const).map((id) => ({ id, name: mortarLines.line(id === 'mortar' ? 'mortar.chosen' : 'mortar.guns'), pic: touchPicture(id), ready: id === 'mortar' ? (m?.loaded ?? 1) : 1, on: weapon === id }));
    },
    use: (id) => (id === weapon ? false : (changeWeapon(), true)),
  });
  /** (Sea 44) The races of the Stacks (./race). Her other ships lie moored in the pool by the dock while she sails one. */
  let penned: ('first' | number)[] = [];
  race = mountRace({
    layer, stage: view.stage, empire, touch,
    solid: () => voyage.solid,
    wind: (x, z) => host.wind(x, z),
    hulls: () => hullsNow(),
    say: (text) => void passing.say({ key: 'race', text, life: 4.5 }),
    see: (p) => seenOnScreen(view, p),
    travel: (at) => {
      if (!voyage.travel(at)) return false;
      helm.behind(at.heading);
      return true;
    },
    look: (x, z, r) => void host.field.look(Math.floor(x), Math.floor(z), r),
    way: (a, b) => voyage.way(a, b),
    hits: () => contentOf(empire, duel)?.hull() ?? { hits: 0, of: 1 },
    wound: (n) => contentOf(empire, duel)?.wounded(voyage.craft, n),
    mend: (n) => contentOf(empire, raceRules)?.mend(voyage.craft, n),
    fleet: (away, at) => {
      const f = contentOf(empire, fleetRules);
      if (away) {
        penned = (f?.ships() ?? []).filter((s) => s.following && !s.helm).map((s) => s.ship).slice(0, at.length);
        penned.forEach((s, i) => f?.tie(s, at[i]!.x, at[i]!.z, at[i]!.heading, at[i]));
      } else {
        for (const s of penned) f?.loose(s);
        penned = [];
      }
    },
    frame: () => host.jobs.frame,
    helm: () => ({ steer: voyage.steer, throttle: voyage.throttle }),
    drive: (at) => void Object.assign(voyage.boat as Boat, at),
  });
  /** The ship R would give her now: hers, near, and not going down (Home 34: nor out of a fight, on her way home). */
  const nextNow = (): ReturnType<Fleet['ships']>[number] | null => {
    const f = contentOf(empire, fleetRules), c = voyage.craft, d = contentOf(empire, duel), l = contentOf(empire, fleetLesson);
    if (!f || !voyage.helm || racing(empire) || d?.sinking || d?.pass || l?.out) return null;
    const now = c.kind === 'first' || c.kind === 'dinghy' ? c.kind : `${c.kind}-${c.ship ?? 0}`;
    return nextShip(f.ships(), now, voyage.boat, (s) => s.key !== l?.limping && !d?.sinkings.some((k) => k.key === s.key) && !d?.hull({ kind: s.kind, ship: s.ship === 'first' ? null : s.ship }).sunk);
  };
  /** (2026-12-25) The next ship of hers with her takes the helm where it is (../fighting/command/next). False: none near. */
  const helmOfNext = (key: string | null = null): boolean => {
    // (`key`: this one, if it is still afloat.)
    const own = key ? contentOf(empire, fleetRules)?.ships().find((s) => s.key === key && !contentOf(empire, duel)?.sinkings.some((k) => k.key === key)) : null;
    const to = own ?? nextNow();
    if (!to || !voyage.takeHelm(to.ship === 'first' ? true : to.ship, { x: to.x, z: to.z, heading: to.heading })) return false;
    passing.say({ key: 'next', text: to.ship === 'first' ? nextLines.line('next.first') : nextLines.line('next.took', { ship: nameOf(to.kind as ShipKind, to.ship) }), life: 2.4 });
    return true;
  };
  const onMortarKey = (e: KeyboardEvent): boolean => {
    // (Fighting 48) X in the air: enough of the lesson.
    if (e.code === 'KeyX' && !e.repeat && host.jobs.frame.active === 'plane' && plane.skip()) {
      e.preventDefault();
      return true;
    }
    // (Sea 44) The board of the races, and a race's own keys, before every other.
    if (host.jobs.frame.active === 'helm' && voyage.helm && race?.key(e)) {
      e.preventDefault();
      return true;
    }
    // (Home 31) M the world map, B the ship menu: in town as here.
    if (host.jobs.frame.active === 'helm' && voyage.helm && !host.jobs.frame.gliding && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (e.code === 'KeyM') toggleMap();
      // (Home 43) A mission by its number.
      else if (missionKey(e)) void 0;
      else if (e.code === 'KeyH' && helmHome.press()) void 0;
      else if (e.code !== 'KeyB' || !toggleMenu()) return helmKey(e);
      e.preventDefault();
      return true;
    }
    return helmKey(e);
  };
  const helmKey = (e: KeyboardEvent): boolean => {
    // (Fighting 36) E: another missile, her tube empty and nothing in reach that E is for.
    if (e.code === 'KeyE' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && tubeEmpty() && ringedNow() === null) {
      buyMissile();
      e.preventDefault();
      return true;
    }
    // (Sea 42) N brings the treasure map out; its numbers while it is open.
    if (host.jobs.frame.active === 'helm' && treasureKey(e)) {
      e.preventDefault();
      return true;
    }
    if (/^Digit[1-5]$/.test(e.code) && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && host.jobs.frame.active === 'helm' && voyage.helm && belt.press(Number(e.code.slice(5)))) {
      e.preventDefault();
      return true;
    }
    // (Fighting 33) G: what her giant's item does.
    if (e.code === 'KeyG' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && host.jobs.frame.active === 'helm' && voyage.helm && belt.giant()) {
      e.preventDefault();
      return true;
    }
    // (Fighting 48) J, K, L: a plane off her carrier's deck.
    if (/^Key[JKL]$/.test(e.code) && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && deckHere() && belt.plane(e.code[3]!)) {
      e.preventDefault();
      return true;
    }
    // (Fighting 41) V: a firework rocket, flown by hand.
    if (e.code === 'KeyV' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && rocketHere()) {
      if (!belt.rocket()) lightRocket();
      e.preventDefault();
      return true;
    }
    // (Fighting 23) F at the helm throws a kraken spear while a kraken is up and she carries one.
    if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && host.jobs.frame.active === 'helm' && voyage.helm) {
      // (Fighting 27) Else her harpoon, thrown where her circle lies.
      if (!contentOf(empire, krakenRules)?.throwSpear() && !special.press() && !throwHarpoon()) return false;
      e.preventDefault();
      return true;
    }
    // (2026-12-25) R: the helm of the next ship of hers sailing with her.
    if (e.code === 'KeyR' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && host.jobs.frame.active === 'helm' && voyage.helm && !pilot.on && helmOfNext()) {
      e.preventDefault();
      return true;
    }
    // (Home 34) X: "I know this", while the lesson of her fleet asks something of her.
    const asks = contentOf(empire, fleetLesson);
    if (e.code === 'KeyX' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && asks && (asks.phase === 'target' || asks.swapTo)) {
      asks.skip();
      e.preventDefault();
      return true;
    }
    if (e.code !== 'KeyC' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !mortarHere()) return false;
    e.preventDefault();
    changeWeapon();
    passing.say({ key: 'weapon', text: mortarLines.line(weapon === 'mortar' ? 'mortar.chosen' : 'mortar.guns'), life: 2 });
    return true;
  };
  // (The job's frame takes every key at a helm: C is handed to the weapons first, F to the kraken spear.)
  host.jobs.frame.keyFirst = onMortarKey;
  let sight = empire.farSight();
  // A wonder's name over it while she is in its waters at the helm: Q (the helm's own key), or a click with the cursor
  // free, shows its look round (src/empire/jobs/helm.ts).
  const wonderTag = actTag({ ui: 'sea-wonder-name', how: 'q', act: () => void helm.showWonder() });
  layer.appendChild(wonderTag);
  let wonderTagFor = '';
  let captionEl: HTMLElement | null = null;
  const placeWonderTag = (): void => {
    const at = host.jobs.frame.active === 'helm' ? helmTarget.wonder(voyage.boat.x, voyage.boat.z) : null;
    // (Fighting 25: in a great fight only the fight speaks; and a name never stands on the helm's caption.)
    captionEl ??= document.querySelector<HTMLElement>('[data-ui="job-show"]');
    if (!at || helm.showing() || inGreatFight(view.stage) || (captionEl && !captionEl.hidden)) {
      hide(wonderTag, true);
      return;
    }
    // (Look 04) On a phone the spyglass alone: a tap shows the wonder, its name held up over it.
    if (wonderTagFor !== at.name) {
      wonderTagFor = at.name;
      tagWords(wonderTag, touch ? touchPicture('place') : '', touch ? '' : at.name);
      wonderTag.setAttribute('aria-label', at.name);
    }
    const [sx, sy] = view.worldToScreen([at.x, at.top + 2, at.z]);
    const W0 = view.canvas.clientWidth, H0 = view.canvas.clientHeight;
    hide(wonderTag, false);
    // (Look 09: whole on the page, whatever its length, and never half under the Missions' card in the corner.)
    const half = Math.max(60, sizeOf(wonderTag).w / 2 + 14), x = Math.max(half, Math.min(W0 - half, sx));
    let y = Math.max(96, Math.min(H0 - 140, sy));
    const card = elementOf(FRAME), box = card && !card.hidden ? stillBox(card) : null;
    if (box && x + half > box.left && x - half < box.right && y - 34 < box.bottom) y = box.bottom + 44;
    wonderTag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // At the helm the frame's caption holds up each find's name as it comes out of the mist.
  const offFound = empire.on('found', (f) => {
    if (host.jobs.frame.active !== 'helm') return;
    const q = plan.finds.find((p) => p.id === f.id);
    if (!q || naming.length >= 2) return;
    const el = document.createElement('div');
    el.className = 'lc-sea-name';
    el.dataset.ui = 'sea-name';
    el.textContent = lighthouseName(empire, q.id) ?? findName(q);
    hide(el, true);
    layer.appendChild(el);
    naming.push({ el, at: { x: q.x + 0.5, y: Math.max(groundAt(q.x, q.z), SEA_Y) + 2.2, z: q.z + 0.5 }, age: 0 });
  });
  // Lit: kept at once (the moment itself is ../lighthouses/lighting.show.ts).
  // (Wonders 02: and one that lit itself, once the rules' tick is over.)
  const offLit = empire.on('relit', () => queueMicrotask(keepNow));

  // ── saving ──
  let savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
  const keepNow = (): void => {
    host.state.voyage = voyage.snapshot();
    savedAt = { x: voyage.boat.x, z: voyage.boat.z, h: voyage.boat.heading };
    host.keep();
  };
  let since = 0;
  let wildClock = 0;
  let seaAtHer: SeaAtHer = { rough: 0, pull: 0 };
  const offMoored = voyage.on('moored', () => {
    const ship = craftShip();
    // (Sea 37) Alongside, her ropes over: tied exactly where she lies, and the view eases out to the town.
    if (voyage.helm && ship !== null) {
      const b = voyage.boat;
      contentOf(empire, fleetRules)?.tie(ship, b.x, b.z, b.heading);
      if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
      else voyage.takeHelm(false);
      wasHelm = false;
    }
    keepNow();
  });
  // Her side on the pier: a soft knock, and the ropes.
  const offTouch = voyage.on('alongside', (p) => {
    soundAt(view.stage, 'hit-wood', { x: p.x, z: p.z }, { gain: 0.22, rate: 0.7 });
    soundAt(view.stage, 'rope', { x: p.x, z: p.z }, { gain: 0.8, wait: 0.15 });
    joltShip(view.stage, p.x, p.z, 0.35);
  });
  const offJob = host.jobs.frame.onChange((a) => {
    if (a === null) pilot.stop();
    if (a === null) keepNow();
    // (Sea 26) A job's passing lines go with it: left, the builder's view has its toast (one said at the helm stood
    // over the tray after S).
    if (a === null) passing.clear();
  });

  return {
    voyage,
    helm,
    takeHelm,
    frame(dt) {
      relist();
      const w = host.world();
      if (w !== world) {
        world = w;
        voyage.world(atSeaOf(w));
        pierLaid = false;
      }
      // (Platform 33) Once the rules have looked: it is laid round her yards, as they keep them.
      if (!pierLaid && (host.looked?.() ?? true)) {
        pierLaid = true;
        layPier(w);
      }
      const b = voyage.boat;
      const steering = host.jobs.frame.active === 'helm' && !voyage.course;
      // (Nothing stands over the sea: the one answer to "at a helm", ../at-helm; the guide and the chapter's card wait.)
      const atHelm = host.jobs.frame.active === 'helm';
      if (atHelm !== helmUp) setAtHelm((helmUp = atHelm));
      // (Look 04: on a phone no line: her first helm shows the stick as a picture, ./touch/controls.ts.)
      // (Sea 46) At her very first helm one line, from the click on, gone at the first press; no list of keys after it.
      if (firstHelm && atHelm && voyage.throttle > 0.1) {
        firstHelm = false;
      }
      // (Her new cannon's line stands alone till she has fired: rescue/call.show.ts.)
      // (One line at the foot: while something is said the keys stand aside, and their time does not run.)
      const told = !firstHelm && passing.shown().length > 0;
      const keys = !told && !touch && steering && !pilot.on && firstHelm && !contentOf(empire, rescueRules)?.trying;
      steerNow = steering;
      // (Sea 26) The chart, while she is at the helm (not while the view glides back up after S).
      // (Sea 27: once the glide down to her is over, so nothing pops up on the way.)
      // (A film's view is the film's: the map is put away for it.)
      const flownNow = pilot.on, flies = !!flownNow || !!plane.on;
      fuse.step(flownNow);
      stepDeck();
      plane.tick(dt);
      // (Fighting 48) The Shop's glider, once: where it is now.
      if (host.jobs.frame.active === null && contentOf(empire, planesRules)?.news()) host.tell(skyLines.line('sky.gift'));
      planeHud.step(plane.on);
      setEyeAway(empire, flies);
      if (flies !== clearSky) {
        // (In flight nothing is on the picture but the flight: ./missile/missile.css. Only the missile's own lines pass.)
        clearSky = flies;
        document.documentElement.classList.toggle('lc-flying', clearSky);
        // (Said as she left her carrier's helm: it waits till she is back.)
        if (plane.on) for (const l of passing.take(() => true)) waitFor(l);
        hushPassing(view.stage, clearSky ? (k) => !plane.on && !k.startsWith('missile') : null, 'missile');
        if (!flies) sayWaited();
      }
      if (!flies && held !== footTaken()) {
        held = !held;
        if (held) for (const l of passing.take(holds)) waitFor(l);
        else sayWaited();
      }
      const charting = !flies && atHelm && voyage.helm && !host.jobs.frame.gliding && !isFilming();
      worldMap.step(dt, charting);
      // (Platform 36: the small chart and what is in reach take turns where the page has little time.)
      frames++;
      chartOwed += dt;
      if (myTurn(frames) || chartUp !== (charting && !worldMap.open)) {
        chart.step(chartOwed, (chartUp = charting && !worldMap.open));
        chartOwed = 0;
      }
      keyList?.show(charting && !firstHelm && !worldMap.open && !contentOf(empire, rescueRules)?.trying ? keysText() : null);
      helmColumn.show(charting, { ships: host.menu?.ready() ?? false, home: helmHome.state(), map: worldMap.open, flies: flies && !isFilming() });
      if (keys !== keysUp) {
        if (keys) keysLine.textContent = firstBoat.line('firstboat.sail');
        keysLine.classList.toggle('lc-sea-keys-on', (keysUp = keys));
        const next = told || waits.lines.length > 0;
        keysLine.classList.toggle('lc-sea-keys-cut', next);
        if (!keys) keysFade = next ? 0 : KEYS.fade;
      }
      if (!keys && keysFade > 0 && passing.shown().length > 0) {
        keysLine.classList.toggle('lc-sea-keys-cut', true);
        keysFade = 0;
      }
      // Things met at sea (order 07a, ./met/deck): the deck is told where she is; what the thing dealt does to
      // her is handed to the voyage here and only here: its sideways set.
      const wind = host.wind(b.x, b.z);
      const met = contentOf(empire, deck);
      if (met) {
        const berth = voyage.berth;
        met.step(dt, { x: b.x, z: b.z, heading: b.heading, kind: voyage.craft.kind, helm: voyage.helm && !racing(empire), home: { x: berth.x, z: berth.z }, bay: plan.landing.bay ?? null, docked: !voyage.helm && voyage.repaired && hyp(b.x - berth.x, b.z - berth.z) <= 8, wind: { x: wind.dirX, z: wind.dirZ }, dark: (x, z) => voyage.darkAt(x, z) });
      }
      // Her craft's share of its pace, the duel's, read for the ship at the helm (none while she goes down: order 12).
      // (Sea 30) Rough water takes a share of it too (Sea 44: none in a race, her rivals sail the same water). (Sea 36) Dolphins at her bow carry her along quicker.
      // (Sea 43) And her storm keel, and what is up from her belt: a kite sail, an anchor dragging, oars.
      const upKey = craftUpKey(voyage.craft), sash = contentOf(empire, beltRules), shopBag = contentOf(empire, shopRules)?.bag;
      const keel = keelShare(shopBag, upKey);
      (b as Boat).pace = (contentOf(empire, duel)?.craftPace(voyage.craft) ?? 1) * (voyage.helm ? (racing(empire) ? 1 : roughPace(empire, b.x, b.z, voyage.craft.kind, keel, voyage.craft.ship)) * (sash?.pace ?? 1) * (race?.hold ?? 1) * (contentOf(empire, dolphins)?.pace ?? 1) : 1);
      // (Fighting 23 §5) Her turn: a big rudder, topsails.
      (b as Boat).turn = turnShare(shopBag, upKey) * scaleTurn(contentOf(empire, serpent)) * (voyage.helm ? (sash?.turn ?? 1) : 1);
      // (Fighting 33) The Serpent's Crest: she leaps to her pace at once, and hardly answers her helm.
      const does = voyage.helm ? contentOf(empire, giftRules)?.power() : null;
      if (does?.item === 'serpents-crest' && does.on) {
        (b as Boat).turn! *= DASH.turn;
        (b as Boat).speed = Math.max(b.speed, CRAFT[voyage.craft.kind].top * (b as Boat).pace! * 0.92);
      }
      (b as Boat).oars = fitted(shopBag, upKey, 'oars');
      (b as Boat).ram = voyage.helm && !voyage.course && (sash?.ramming ?? false);
      // (Sea 43) A catamaran runs quicker where the water is shallow.
      const shallows = boatOf(voyage.craft.kind)?.shallows;
      if (shallows && voyage.helm && shoal(b.x, b.z)) (b as Boat).pace! *= shallows;
      // (And a fire ship, alight, runs for it.)
      if (contentOf(empire, burnRules)?.lit != null) (b as Boat).pace! *= BURN.pace;
      voyage.step(dt, wind);
      // (Sea 35) Let go of the helm, she glides to a stop: her fleet's record follows her, so she is drawn where she
      // lies and is taken there again.
      const fl = contentOf(empire, fleetRules), ship = craftShip();
      const helmed = voyage.helm;
      if (fl && ship !== null && !helmed && (wasHelm || Math.abs(b.speed) > 1e-3 || voyage.coming)) fl.lies(ship, b.x, b.z, b.heading);
      // (Fighting 32) Left in a fight, her own crew sails her on: the voyage has her where they do, so she is drawn and taken there.
      if (fl && ship !== null && !helmed && !voyage.coming && fl.sailsOn(ship)) {
        const at = fl.where(ship);
        if (at) Object.assign(b as Boat, { x: at.x, z: at.z, heading: at.heading, speed: 0, throttle: 0 });
      }
      wasHelm = helmed;
      const set = met?.effect.set, swing = met?.effect.turn ?? 0;
      if (set && (set.x !== 0 || set.z !== 0 || swing !== 0) && voyage.helm && !voyage.course && !voyage.sailingIn) {
        const nx = b.x + set.x * dt, nz = b.z + set.z * dt;
        // (Sea 14: the set carries her no deeper into another hull than she lies.)
        const [hl, hb] = craftHull(voyage.craft.kind);
        const at = (x: number, z: number): HullBox => ({ x, z, heading: b.heading, long: hl + 2 * HULL_GAP, beam: hb + 2 * HULL_GAP });
        const others = voyage.hulls();
        if (hullFits(voyage.solid, nx, nz, b.heading) && deepestIn(at(nx, nz), others) <= deepestIn(at(b.x, b.z), others) + 1e-9) Object.assign(voyage.boat as Boat, { x: nx, z: nz });
        // (Fighting 27: and turns her bow, as guarded.)
        if (swing) {
          const h = (((b.heading + swing * dt) % 360) + 360) % 360, round = { ...at(b.x, b.z), heading: h };
          if (hullFits(voyage.solid, b.x, b.z, h) && deepestIn(round, others) <= deepestIn(at(b.x, b.z), others) + 1e-9) (voyage.boat as Boat).heading = h;
        }
      }
      // (Sea 30) A hostile sea: a whirlpool's current carries her round and in, rough water yaws her about (./hostile).
      wildClock += dt;
      seaAtHer = carryHer(empire, voyage, dt, wildClock, keel);
      if (stepsSeen !== host.field.version) {
        stepsSeen = host.field.version;
        steps.length = 0;
        for (const q of stepsOf) if (q.at && host.field.seen(q.f.x, q.f.z)) steps.push(q.at);
      }
      stepMissile(!flies && !host.jobs.frame.gliding);
      special.step(!flies && atHelm && voyage.helm && !host.jobs.frame.gliding ? { kind: voyage.craft.kind, x: b.x, z: b.z } : null, (p) => seenOnScreen(view, p));
      race?.step(dt, atHelm && voyage.helm ? b : null, voyage.craft.kind);
      belt.step(!flies && atHelm && voyage.helm && !host.jobs.frame.gliding ? b : null);
      if (atHelm) helmBack = false;
      // (Fighting 12) Sunk: once the view is dark she leaves the helm and is at her own pier, on foot; what went
      // down with her is said once; with no ship to sail, the shipyard is named.
      const dl = contentOf(empire, duel);
      // (Platform 33) From the moment she goes down it is known where the view will be when the light comes back.
      if (dl?.sinking || (dl?.came && !dl.came.laid)) view.aheadAt?.(voyage.berth.x, voyage.berth.z);
      // (Fighting 44: with a rocket or a plane in the air she flies on; it is done once that is down.)
      if (dl?.came && !dl.came.laid && !flies) {
        // (Laid at her berth first, so that leaving the helm there she lies at it, as she does coming home.)
        const berth = voyage.berth;
        if (voyage.craft.kind === 'first') Object.assign(voyage.boat as Boat, { x: berth.x, z: berth.z, heading: berth.heading, speed: 0, throttle: 0 });
        if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
        else if (host.jobs.frame.active === null) {
          easeView(berth.x, berth.z, 1.9, 0.05);
          dl.layHome();
          if (dl.firstLost && dl.next() === null) host.tell(duelLines.line('duel.to-yard'));
          helmBack = !dl.firstLost;
        }
      }
      for (let i = said.length - 1; i >= 0; i--) {
        const q = said[i]!;
        q.age += dt;
        if (q.age >= 2.4) {
          q.el.remove();
          said.splice(i, 1);
          continue;
        }
        const [sx, sy] = view.worldToScreen([q.at.x, q.at.y, q.at.z]);
        q.el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(Math.max(96, sy))}px)`;
      }
      if (flies) hide(wonderTag, true);
      else placeWonderTag();
      stepView(dt);
      since += dt;
      if (since > 2 && (hyp(b.x - savedAt.x, b.z - savedAt.z) > 1 || Math.abs(b.heading - savedAt.h) > 10)) {
        since = 0;
        keepNow();
      }
      // The bubbles: none at map zoom, while a job runs (or its glide), while flying or the interface is away.
      const cam = view.getCamera();
      const r = canvasBox(view.canvas);
      const away = host.jobs.frame.active !== null || view.getEyeCamera() !== null || host.hidden() || cam.zoom < Math.max(MAP_ZOOM, flatStart(r.width / Math.max(1, r.height)));
      pillsAway = away;
      // (Sea 16) One boat step at a time: the pier asked for on the beach; the hammer's tag once she lies at her pier.
      if ((boatIn -= dt) <= 0) {
        boatIn = 0.25;
        boatNow = empire.boatSteps();
      }
      stepTow(dt);
      const asked = boatStep()?.step ?? null;
      setBringingIn(false);
      if (layer.dataset.boat !== (asked ?? '')) layer.dataset.boat = asked ?? '';
      // (Slice 04b) From chapter 2: the mend is her first mission.
      // (Home 41: and once the town knows gold: before, "50 short" stood over her with no gold anywhere on the screen.)
      const wrecked = !away && !voyage.repaired && empire.chapter >= 2 && (empire.knows('gold') || empire.gold > 0) && !tow;
      const mend = boatNow.find((q) => q.step === 'mend');
      fill(repairB, mend?.stop === 'gold' ? firstBoat.line('firstboat.mend-short-tag', { gold: mend.gold, short: Math.ceil(mend.short) }) : firstBoat.line('firstboat.mend-tag', { gold: empire.boat.cost }));
      // (Slice 04) The hammer stands over her where she lies, on the sand: the mend comes before any pier.
      place(repairB, lies ? { x: lies.x, y: lies.y + 1.5, z: lies.z } : null, wrecked && asked === 'mend', 100, 16);
      show.lit = empire.boat.repaired;
      const top = drawnBoat(view.stage);
      const lying = voyage.repaired && !voyage.helm && !voyage.launching && repairing(view.stage) === null;
      const relight = voyage.offersRelight();
      fill(sailB, firstBoat.line('firstboat.go'));
      place(sailB, top ? { ...top, y: top.y + 0.6 } : null, !away && lying && asked === 'cast-off' && !relight, 100);
      fill(relightB, chainLines.line('chain.light'));
      // (Sea 16h) Over the light it relights, at its lamp: it stays there as the view moves (as the battle's own).
      // With the light off the screen it stands over her, as before (never lost).
      const lit = relight ? voyage.light : null, high = lit && slotOfLight(lit.id) ? lampOf(view.stage, lit.id) : null;
      const lamp = high ?? (lit ? { x: lit.x + 0.5, y: groundAt(lit.x, lit.z) + 7.6, z: lit.z + 0.5 } : null);
      const lampOn = lamp ? view.worldToScreen([lamp.x, lamp.y, lamp.z]) : null;
      const cv = canvasBox(view.canvas);
      const shown = lampOn && lampOn[0] > 0 && lampOn[0] < cv.width && lampOn[1] > 0 && lampOn[1] < cv.height;
      place(relightB, shown ? lamp : top, !away && lying && relight);
      // (Fighting 10d) The helm's own eye, which the mouse turns (helm.ts), is the view.
      const helmEye = view.getEyeCamera();
      // At the helm: the one ring and the one word, as the helm's eye sees them. (Fighting 10b: never on a foe for
      // the gun; it is aimed by the circle at the view's middle and fired by a click, and E fires no gun.)
      const helming = host.jobs.frame.active === 'helm' && !!helmEye;
      // (Sea 37) Asked while her helm is held (the acts tell the rules where she is: once let go, never again, or she
      // was untied as she was moored); sailing in to moor, nothing else is offered.
      const got = !(helming && voyage.helm) ? null : lastGot && !myTurn(frames + 1, 2) ? lastGot : offered(acts, actWorld);
      lastGot = got;
      offers = voyage.sailingIn || flies ? [] : (got?.offers ?? []).filter((o) => o.act.name !== 'gun');
      // (Sea 39) One of hers pointed at from afar is offered as if it were beside her, first of all.
      pointed = got && helmEye && !flies && !voyage.sailingIn && !touch ? pointedAt([...got.far, ...offers.filter((o) => o.target.point)], helmEye, offers.length > 0) : null;
      if (pointed && !offers.includes(pointed)) offers = [pointed, ...offers];
      if (picked !== null && !offers.some((o) => o.target.id === picked)) picked = null;
      const cur = ringedNow();
      // In a fight the view opens to take in the foe that wears the ring, and her (./fight-view.ts): laid over
      // the helm's eye here, after the job's step and before anything is drawn. Not while the frame glides out.
      let eye = flies ? null : helmEye;
      if (helmEye && !flies && atHelm && voyage.helm) {
        fightHer = { id: 'her', x: b.x, z: b.z, heading: b.heading, ...FIGHT.her, tall: top ? Math.max(1, top.y - SEA_Y + 0.25) : FIGHT.her.tall };
        // (Two foes: the ringed one is held, and a second that is firing at her while it is near.)
        const foes = got?.foes ?? [];
        // (Fighting 10b) The foe held: one in the gun's reach that lies within 60° of the look's way from her,
        // kept till it is 90° off it or out of reach; the nearest such.
        const off = (f: ActTarget): number => Math.abs(((((headingOf(f.x - b.x, f.z - b.z) - helmEye.yaw) % 360) + 540) % 360) - 180);
        const inReachOf = (f: ActTarget): boolean => hyp(f.x - b.x, f.z - b.z) <= f.reach;
        // (Look 04) A phone: the help's foe (tapped, or the nearest as Fire is held) leads.
        if (touch) {
          helpFoes = foes;
          lead.step(dt, foes);
          if (helpAsked !== null && !foes.some((f) => f.id === helpAsked && hyp(f.x - b.x, f.z - b.z) <= f.reach + HELP.slack)) helpAsked = null;
          helpOn = helpFoe(foes, b, helpAsked, thumbs?.aiming ? helpOn : null);
          if (thumbs?.aiming && helpOn !== null) fightOn = helpOn;
        }
        const kept = foes.find((f) => f.id === fightOn && inReachOf(f) && (off(f) < 90 || !!thumbs?.aiming));
        const on = kept ?? foes.filter((f) => inReachOf(f) && off(f) < (thumbs?.aiming ? 181 : 60)).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0] ?? null;
        fightOn = on?.id ?? null;
        fightSecond = on ? secondOf(dt, b, foes, on.id, fightSecond) : { id: null, quiet: 0 };
        const second = fightSecond.id === null ? undefined : foes.find((f) => f.id === fightSecond.id);
        fightHeld = on ? [heldOf(on), ...(second ? [heldOf(second)] : [])] : [];
        show.fighting = on !== null || foes.some((f) => hyp(f.x - b.x, f.z - b.z) < (f.firing || f.long !== undefined ? f.reach * 2.5 : f.reach));
        // (Slice 06) Somebody is firing at her, or was a moment ago: no film begins (../films/calm.ts). Ships only near are no fight yet.
        if (foes.some((f) => f.firing && hyp(f.x - b.x, f.z - b.z) < f.reach * 2.5)) firedOn = performance.now();
        show.underFire = performance.now() - firedOn < FIRED_ON_MS;
        // (Fighting 10d) With a mouse the view is the mouse's alone: the fight view opens round her and the foe on a phone.
        // (Look 04) Fire held, the view never gives way to a look round: she aims.
        const margins = touch ? touchMargins(W(), H()) : undefined;
        eye = touch ? fight.step(dt, helmEye, W(), H(), fightHer, fightHeld, helm.debug().look.held > 1 && !thumbs?.aiming, margins) : helmEye;
        if (eye !== helmEye) view.setEyeCamera(eye);
        fightFiring = foes.filter((f) => f.firing).map((f) => f.id);
      } else {
        fight.reset();
        show.fighting = false;
        show.underFire = false;
        fightOn = null;
        fightHer = null;
        fightHeld = [];
        fightSecond = { id: null, quiet: 0 };
        fightFiring = [];
      }
      turnback.step(!flies && atHelm && voyage.helm ? voyage : null);
      const hidden: boolean[] = [];
      const bare = !!cur?.target.bare;
      const pts = cur && eye ? (bare ? [] : ringPoints(cur, eye, hidden)) : null;
      if (cur && eye && pts) {
        const can = cur.act.can(actWorld, cur.target);
        // (Look 09, Derek 2026-12-27: "What the fuck is the yellow outline?") On a phone only, whose word is on its button: else the word's tag points at the thing, and a pale ring on the water, often round her own ship, only puzzled.
        const d = touch && !bare ? ringPath(pts, hidden, groundAt(cur.target.x, cur.target.z) > SEA_Y) : '';
        ringUnder.setAttribute('d', d);
        ringLine.setAttribute('d', d);
        ringSvg.classList.toggle('lc-sea-ring-lacking', !can);
        ringSvg.style.display = 'block';
        if (ringWas !== cur.target.id) {
          ringSvg.classList.remove('lc-sea-ring-on');
          void ringSvg.getBoundingClientRect();
          ringSvg.classList.add('lc-sea-ring-on');
        }
        if (!touch) setWord(cur.act.word(actWorld, cur.target), can);
        const top = findTop(view.stage, cur.target.id) ?? { x: cur.target.x, y: Math.max(groundAt(cur.target.x, cur.target.z), SEA_Y) + 1.4, z: cur.target.z };
        // (Home 41: a lamp high behind the view: the word is over her, never gone.)
        const sp = (bare ? null : eyeToScreen(top, eye)) ?? eyeToScreen({ x: b.x, y: SEA_Y + 2.4, z: b.z }, eye);
        // (Kept on the screen: under the top's bar, inside the sides. Look 04: a phone's word is its button's.)
        if (sp && !touch) {
          if (wordB.el.hidden) {
            hide(wordB.el, false);
            wordB.el.classList.remove('lc-act-in');
            void wordB.el.offsetWidth;
            wordB.el.classList.add('lc-act-in');
          }
          const half = sizeOf(wordB.el).w / 2 + 8;
          const wx = Math.max(half, Math.min(W() - half, sp[0]));
          // (Home 41: and never under the Missions: "Light it" at a lighthouse's lamp lay behind them.)
          const card = elementOf(FRAME), box = card && !card.hidden ? stillBox(card) : null;
          const under = box && box.width > 0 && wx + half > box.left && wx - half < box.right ? box.bottom + sizeOf(wordB.el).h + 14 : 0;
          wordB.el.style.transform = `translate(${Math.round(wx)}px, ${Math.round(Math.max(96, under, sp[1]))}px)`;
        } else hide(wordB.el, true);
      } else {
        ringSvg.style.display = 'none';
        hide(wordB.el, true);
      }
      ringWas = cur && pts ? cur.target.id : null;
      {
        // (Sea 48) The ship of hers under the aim: her tag, over the word E has for her when that is hers too.
        const mine = helming && voyage.helm && !flies && eye && !touch && !voyage.sailingIn && !show.fighting ? shipPointed(eye) : null;
        const top = mine && findTop(view.stage, `cast-off:${mine.ship}`), over = mine && eyeToScreen(top ?? { x: mine.x, y: SEA_Y + 1.4, z: mine.z }, eye!);
        const word = mine && cur?.target.id === `cast-off:${mine.ship}` ? wordB.el : null;
        helmHome.step(dt, mine, over && [Math.max(120, Math.min(W() - 120, over[0])), Math.max(96, over[1])], word);
      }
      // (Look 09: each of them is placed over its own thing; here they make room for each other.)
      if (atHelm && voyage.helm) keepClear((helmTags ??= HELM_TAGS.flatMap((ui) => [...layer.querySelectorAll<HTMLElement>(`:scope > .lc-act-tag[data-ui='${ui}']`)])), HELM_PAGE, view.canvas);
      // (Fighting 23) One weapon's circle at a time: her guns', or the mortar's when chosen (and still fitted).
      if (weapon === 'mortar' && !mortarHere()) weapon = 'guns';
      drawAim(eye, helming && !flies && !!voyage.helm && weapon === 'guns', dt);
      mortarAim.draw(eye, helming && !flies && !!voyage.helm && (!touch || !!thumbs?.aiming) && weapon === 'mortar', eye && helming && weapon === 'mortar' ? (touch ? touchAim(eye, true) : mortarTarget(eyeRay(eye, ...aimPoint(), W(), H()))) : null, dt);
      // (Look 04) A phone's thumbs: what they hold now.
      if (thumbs) {
        const on = helming && !flies && !!voyage.helm && !host.jobs.frame.gliding && helm.showing() === null;
        const both = on && mortarHere();
        const p = on && eye ? touchAim(eye, weapon === 'mortar') : null;
        const g = p && weapon === 'guns' ? contentOf(empire, gun) : null, a = g && p ? g.aim(p) : null;
        const tube = on && missileHere() ? contentOf(empire, missileRules)?.state() ?? null : null;
        const tubes = on ? rackHere() : null;
        const armed = weapon === 'mortar' ? both : (g?.fittedOn(voyage.craft as Parameters<Gun['fittedOn']>[0]).length ?? 0) > 0;
        const loaded = weapon === 'mortar' ? (p ? (contentOf(empire, mortarRules)?.aim(p)?.loaded ?? 1) : 1) : a?.gun ? 1 - a.loaded / Math.max(0.1, a.whole) : 1;
        thumbs.step({ on, weapon: tube ? (tube.aboard ? 'missile' : null) : tubes ? 'firework' : armed ? weapon : both ? 'mortar' : null, loaded: tube || tubes?.left ? 1 : (tubes?.filling ?? loaded), both: both && armed, act: on ? touchAct(cur) : null, steering: Math.abs(voyage.steer) + Math.abs(voyage.throttle) > 0.1, next: on && nextNow() !== null });
      }
      // (Fighting 17) The crosshair, at the helm with a mouse.
      const cc = helming && !flies && voyage.helm && !touch ? helm.cursor() : null;
      // (Sea 39) One mark for the aim: the gun's circle while it shows, the crosshair only without it.
      // (Sea 46) Nor before she has a gun to aim.
      // (Fighting 36) The submersible has none, and aims her missile with it.
      hide(cross, !cc || aimDrawn !== null || (!missileHere() && !rackHere() && contentOf(empire, gun)?.fittedOn(voyage.craft as Parameters<Gun['fittedOn']>[0]).length === 0));
      if (cc) cross.style.transform = `translate(${Math.round(cc.x)}px, ${Math.round(cc.y)}px)${missileHere() || rackHere() ? ' scale(2.4)' : ''}`;
      // (Fighting 44) Her rack: under the crosshair, and under the clock while one is flown.
      const rackNow = cc || flownNow?.tube ? rackHere() : null;
      rackRow.step(rackNow, cc && !flownNow ? { x: cc.x, y: cc.y + 40 } : null);
      // (Platform 13) The passing lines: just above the keys line while it shows, else where it stands.
      frameHint ??= host.parent.querySelector<HTMLElement>('[data-ui="job-hint"]');
      if (passing.shown().length) passing.clear((key) => hushed(view.stage, key));
      // (Fighting 32: and while it fades, or the line above came down over it.)
      keysFade = Math.max(0, keysFade - dt);
      passing.step(dt, passBottom() + (keysUp || keysFade > 0 ? sizeOf(keysLine).h + 8 : 0) + (frameHint && !frameHint.hidden ? sizeOf(frameHint).h + 8 : 0));
      for (let i = naming.length - 1; i >= 0; i--) {
        const n = naming[i]!;
        n.age += dt;
        const sp = eye && host.jobs.frame.active === 'helm' ? eyeToScreen(n.at, eye) : null;
        if (n.age >= 4 || (n.age > 0.2 && !sp && n.el.hidden)) {
          n.el.remove();
          naming.splice(i, 1);
          continue;
        }
        // (Its four seconds begin as it is first shown; a name off the screen is not written at all.)
        if (sp && sp[0] > 60 && sp[0] < W() - 60 && sp[1] > 110 && sp[1] < H() - 80) {
          if (n.el.hidden) n.age = 0;
          hide(n.el, false);
          n.el.style.transform = `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)`;
        } else if (!n.el.hidden) n.el.style.transform = sp ? `translate(${Math.round(sp[0])}px, ${Math.round(sp[1])}px)` : n.el.style.transform;
      }
      // The boat's lamp at a helm: its pool as wide as her lamp is long. (Sea 25: only at a helm, where the dark water
      // round her is her lamp's warning; left, what she explored is the light lane of explored sea, render/mist.ts
      // SEEN_SEA, and a boat lying out of the helm is not drawn.)
      const there = filmWater(); // (Slice 06) a film seen again: the water where it plays, and the ship in it
      setLampReach(there ? FILM_LAMP : voyage.repaired && voyage.helm ? LAMP_FULL : null);
      // (Fighting 36) What it did, once, small, as the light comes back; the water it flies over is clear and lit to it.
      if (flownNow?.phase === 'blast' && !counted && flownNow.t > 1.5) {
        counted = true;
        const ships = contentOf(empire, missileRules)?.sunk ?? 0;
        const did = [...(ships ? [missileLines.line('missile.ships', { n: ships })] : []), ...(flownNow.buildings ? [missileLines.line('missile.buildings', { n: flownNow.buildings })] : [])];
        if (did.length) passing.say({ key: 'missile-did', text: did.join(', '), life: 3 });
      }
      const seen = flownNow && flownNow.phase !== 'breath' ? { x: flownNow.f.x, z: flownNow.f.z } : null;
      // (From a plane she sees half as far.)
      const g = plane.on?.p;
      if (g) {
        setLampReach(LAMP_FULL);
        const h = (g.heading * Math.PI) / 180, x = g.x - Math.sin(h) * 22, z = g.z - Math.cos(h) * 22;
        if (hyp(x - lookedAt.x, z - lookedAt.z) > 14) {
          lookedAt = { x, z };
          host.field.look(Math.floor(x), Math.floor(z), 44);
        }
      }
      if (flownNow && seen) {
        setLampReach(LAMP_FULL);
        const h = (flownNow.f.heading * Math.PI) / 180, k = flownNow.phase === 'flight' ? 45 : 0, x = seen.x - Math.sin(h) * k, z = seen.z - Math.cos(h) * k;
        if (hyp(x - lookedAt.x, z - lookedAt.z) > 24) {
          lookedAt = { x, z };
          host.field.look(Math.floor(x), Math.floor(z), 72);
        }
      }
      host.setBoat(seen ? seen : there ? there.her : voyage.repaired ? { x: b.x, z: b.z } : null);
      // The sea as the mist is told it: the lit lights nearest her.
      const lights = [{ x: voyage.berth.x, z: voyage.berth.z, reach: 30 }, ...empire.litWater().map((l) => ({ x: l.x, z: l.z, reach: l.reach ?? 30 }))];
      lights.sort((p, q) => hyp(p.x - b.x, p.z - b.z) - p.reach - (hyp(q.x - b.x, q.z - b.z) - q.reach));
      if (there) lights.unshift(there);
      if (seen) lights.unshift({ ...seen, reach: 170 });
      setSeaLook({ lights: lights.slice(0, SEA_LIGHTS), heavy: 0 });
      // What glows above the mist, through the helm's eye.
      const sw = W(), sh = H();
      sight += (Math.min(met?.effect.sight ?? Infinity, empire.farSight()) - sight) * Math.min(1, dt * 2.5);
      if (eye && host.jobs.frame.active === 'helm') horizon.draw({ w: sw, h: sh, dt, project: (p) => projectEye(eye, p, sw, sh), from: b, dark: darkOn(view.stage), sight, things: standing() });
      else horizon.clear();
    },
    boat: () => (voyage.repaired ? { x: voyage.boat.x, z: voyage.boat.z } : null),
    sail(find) {
      if (!voyage.repaired) return false;
      if (host.jobs.frame.active !== 'helm' && !takeHelm()) return false;
      voyage.setCourse({ id: find.id, x: find.x, z: find.z });
      return true;
    },
    debug: () => {
      const cur = ringedNow();
      return {
        standing: horizon.drawn(),
        sight,
        marks: seaMarks(view.stage),
        act: cur ? { id: cur.target.id, name: cur.act.name, word: cur.act.word(actWorld, cur.target), can: cur.act.can(actWorld, cur.target) } : null,
        look: { yaw: helm.debug().look.yaw, tilt: helm.debug().look.tilt, mouse: host.jobs.frame.mouse },
        aim: aimDrawn ? { ...aimDrawn } : null,
        touch: thumbs ? { aiming: thumbs.aiming, foe: helpOn, weapon } : null,
        foes: (contentOf(empire, gun)?.foes() ?? []).map((f) => ({ id: f.id, x: f.x, z: f.z, heading: f.heading, muzzle: f.muzzle })),
        falls: {
          hers: (contentOf(empire, gun)?.falls ?? []).map((f) => ({ at: f.at, hit: f.hit })),
          theirs: (contentOf(empire, duel)?.falls ?? []).map((f) => ({ at: f.at, hit: f.hit })),
          rings: (contentOf(empire, duel)?.rings() ?? []).map((r) => ({ foe: r.foe, x: r.x, z: r.z, r: r.r, in: r.in, closing: r.closing })),
          hull: contentOf(empire, duel)?.hull(voyage.craft as Parameters<Duel['hull']>[0]) ?? null,
        },
        fight: { ...fight.debug(), firing: fightFiring, her: fightHer ? screenBox(cornersOf(fightHer)) : null, foes: fightHeld.map((q) => ({ id: q.id, box: screenBox(cornersOf(q)) })) },
        reach: offers.map((o) => o.target.id),
        lit: show.lit,
        flown: pilot.on,
        plane: plane.on,
        steps: steps.map((p) => ({ ...p })),
        finds: plan.finds.map((f) => ({ id: f.id, kind: f.kind, x: f.x, z: f.z })),
      };
    },
    dispose() {
      offFound();
      document.documentElement.classList.remove('lc-flying');
      onLookAt(null);
      worldMap.dispose();
      helmColumn.dispose();
      keyList?.dispose();
      helmHome.dispose();
      chart.dispose();
      thumbs?.dispose();
      wonderTag.remove();
      setWheelAct(view.stage, null);
      offMistTap();
      setAtHelm(false);
      setBringingIn(false);
      window.removeEventListener('keydown', onKey);
      pilot.stop();
      setFlyer(view.stage, null);
      setDeck(view.stage, null);
      planeHud.remove();
      if (host.jobs.frame.active === 'plane') host.jobs.frame.leave();
      if (host.jobs.frame.keyFirst === onMortarKey) host.jobs.frame.keyFirst = null;
      horizon.dispose();
      setSeaLook(null);
      setLampReach(null);
      offLit();
      offMoored();
      offTouch();
      tellHers(view.stage, null);
      contentOf(empire, duel)?.hulls(null);
      raidsOf(view.stage).keep = null;
      offJob();
      if (host.jobs.frame.active === 'helm') host.jobs.frame.leave();
      useSea(view.stage, null);
      setPassing(view.stage, null);
      passing.clear();
      layer.remove();
    },
  };
}

