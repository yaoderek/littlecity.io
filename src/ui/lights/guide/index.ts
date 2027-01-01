// The guide (docs/lights/requests/guide.md): a gentle hand that teaches Empire by doing, one thing at a time.
// Owner: Guide.
//
//   one small paper note, in one calm place just above the tray (the goal pill's family: its size and type)
//   ┌────────────────────────────────────────────┐
//   │ The House is in your hand. Tap the marked  │        and a pointer at the exact thing to touch:
//   │ ground to put up a roof.                   │          a soft ring on a thing of the interface,
//   └────────────────────────────────────────────┘          the pointing hand on a thing in the town,
//   ┌ Blocks ┊ Auto [House] Tower …              ┐          a marked square of ground for the first roof
//
// Nothing is dimmed and play is never stopped: the note waits, and passes the moment the player does the
// thing by any route. What to say comes from the rules' state (./steps.ts), never a script. What has been
// taught is kept in the empire's save (`state.guide`); Empire's menu shows it again or hides it.

import { GUN_KINDS } from '@/core/guns';
import { CELL_H, colKey, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { World } from '@/core/world';
import type { Game } from '@/app/game';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { contentOf } from '@/empire/lights/shared/content';
import firstShape from '@/life/lights/home/first-shape/first-shape.rules';
import { settlersOn } from '@/life/lights/settlers.system';
import { canvasBox, stillBox } from '@/life/lights/boxes';
import { firePoint, fireTapped } from '@/life/lights/shore/fire';
import { addTapTargets, NEAR_PX, type TapTarget } from '@/life/lights/taps';
import { hitBox } from '@/life/lights/shore/ground';
import { duskOn } from '@/life/lights/shore/firepool.system';
import { pencilOn, plotHiddenOf, plotTrees, setPlotHidden } from '@/life/lights/shore/pencil';
import { ripeTop } from '@/life/lights/ripe.system';
import { el, iconButton } from '../../dom';
import { icon } from '../../icons';
import { trayItem, type ItemId } from '../../pieces';
import { isWork } from '@/empire/lights/home/works';
import start from './start.lines';
import type { Empire } from '../api';
import { goldHere } from '../count';
import { kindName } from '../words';
import { roofSpot, type P2 } from './spot';
import { dockShips } from '@/life/lights/ships/dock';
import { fleetOf } from '@/life/lights/ships/fleet.system';
import { launchesOf } from '@/life/lights/ships/yard.system';
import { atHelm, onAtHelm } from '@/life/lights/at-helm/at-helm';
import { columnTops, herRunsJob, lieAt, pierSearch, pierTown, runInSight, type Job, type PierView } from '@/life/lights/sea/pier-run';
import { findsOf } from '@/life/lights/finds/finds';
import { raidSayingOf } from '@/life/lights/raid/kept';
import { seaOf } from '@/life/lights/sea/show';
import { hullOf } from '@/life/lights/sea/boat.system';
import { townsOf } from '@/life/lights/towns/show';
import { missionOver, openStops, todoDone, type OpenStop } from './todo';
import { CLAIMS, claimSpot, LOOK as CLAIM_LOOK, newGround } from './claim-spot';
import { SMALL_REACH } from '@/empire/light';
import { litColumn } from '../gate';
import { shipName } from '../shipyard';
import { nextShip } from './next-ship';
import { DOCK_GOLD } from '@/empire/lights/tuning';
import { pencilEntry } from '@/life/lights/shore/pencil.system';
import { fellableTrees, fellingOn } from '@/life/lights/work/fell.system';
import { PART_PIECE } from './half-hour';
import { nextPart, PART_OF, planYard, type YardPart, type YardPlan } from './yard-plan';
import { BREAD_PARTS, BREAD_PIECE, colsOf, nextBreadPart, planBread, type BreadPart, type BreadPlan } from './bread-plan';
import { EARNER_PIECE, planBakery, planShop, type Earner, type EarnerGround, type EarnerPlan, type Home } from './earner-plan';
import { shopTypeOf } from '@/rules/roles/R-H07.shop.rule';
import { bakesAt } from '@/rules/life/L23.jobs.rule';
import { distToDock } from '@/rules/joinery/houses.fact';
import { earnerUp, waitsForGold } from './half-hour';
import breadRules from '@/life/lights/home/bread/bread.rules';
import { townStep } from '@/life/lights/towns/town-step';
import { realmDone, realmStep } from './realm-todo';
import { litLights, nextLight } from './next-light';
import { advance, cardLine, firstThing, keptOf, missionStep, outOfSight, progressFrom, speaksOf, STEPS, type Facts, type Seen, type Step, type Target } from './steps';
import { phoneHint } from '../phone/hint';
import { THUMB, touchLook } from '../phone/look';
import { createAway } from '../phone/away';
import { shownInRow } from '../phone/tray-row';
import { attr } from '@/life/page';
import './guide.css';
import { builtColumns, cellsOfKind, keptCells } from '@/world/standing';

/** (Home 41) The space (px) beside a drawer's name inside its tab. */
const TAB_PAD = 10;

/** What the shell gives the guide (src/app/main.ts, marked). */
export interface GuideSource {
  /** The empire's saved state (the record's `state`): the guide keeps `guide` in it. */
  readonly kept: Record<string, unknown>;
  /** Something kept changed: written with the empire. */
  keep(): void;
  /** A new empire, never opened before. */
  readonly fresh: boolean;
  /** The landing's fire and the wreck (columns). */
  readonly fire?: P2;
  wreck?(): P2 | null;
}

export interface Guide {
  readonly el: HTMLElement;
  /** Once a frame. `map`: the view is a map (the guide steps back). */
  frame(map: boolean): void;
  /** The single next thing toward the chapter's goal (The town asks leads with it), or null. */
  first(): string | null;
  /** (Home 06b5) The step whose note is up now (`fire`: a tap on the fire builds it up), or null. */
  asking(): string | null;
  /**
   * (Home 06b5) The pointer at (x, y), its ray (origin, unit dir), would tap the fire: on its square or its flames,
   * or (while the note asks for the fire) close enough by the hand. The interface shows no piece's preview there.
   */
  overFire(origin: readonly [number, number, number], dir: readonly [number, number, number], x: number, y: number): boolean;
  /**
   * (Slice 04f) The pale square drawn for the piece in hand (`item`) that a click along this ray (origin, unit dir) lands
   * on, seen as drawn (over whatever stands in front of it): the cell to lay the piece in, or null. Derek, 2026-12-16: the
   * yard's house went one square off; a square half hidden behind the last house laid the next on top of it.
   */
  markedAt(origin: readonly [number, number, number], dir: readonly [number, number, number], item: string): CellKey | null;
  /**
   * (Sea 28) A click along this ray on a pale square of the shipyard's part (the piece in hand, `item`): every cell of
   * that part still to lay, the lower storeys first, so one click lays it all (what her Blocks pay for). Null: not on one.
   */
  partRun(origin: readonly [number, number, number], dir: readonly [number, number, number], item: string): CellKey[] | null;
  /** (Home 06b) The goal card's line in chapter 2 from the Stall's first load (./steps.ts cardLine), or null: the rules' words. */
  card(): string | null;
  /** (Home 42) Everything of the story that may be done now (./todo.ts `openStops`), for the Missions; null: not to be read. */
  open(): { guided: string | null; stops: OpenStop[] } | null;
  /** (Home 09) Whether a to-do (a row's id) is done now. */
  isDone(id: string): boolean;
  /**
   * (Home 09, 36) A mission's line was clicked: it starts. Its hints come, one at a time, till it is done or she lets it
   * go (a click on its line again, or the note's cross). False: it has nothing to say.
   */
  show(steps: readonly string[], id?: string): boolean;
  /** (Home 41) Another mission began that is not said here: the one she had clicked before is let go of. */
  letGo(): void;
  /**
   * (Sea 28) The shipyard card's "Show me": the note on her yard's next part and the hand on its piece (as a tap on
   * Missions' "Grow your shipyard"), and the view brought round smoothly to its pale squares (her click: the one move
   * of the camera it makes). False: nothing to show.
   */
  showYard(): boolean;
  /** (Slice 04b) Something of the interface was seen or used: the Almanac opened. */
  saw(what: 'almanac'): void;
  /** (Slice 04b) The step wanted now, its note up or tucked away (the Almanac's button breathes for its own), or null. */
  calling(): string | null;
  /** (Home 39) Something of hers sells and the start is over: roads are worth laying, so the Path is on the bar. */
  sells(): boolean;
  /** (Slice 04b) The Almanac's button is due on the screen: from the step that asks for it on. */
  almanacDue(): boolean;
  /** "Show the guide again": from the chapter being played. */
  again(): void;
  /** "Hide tips". */
  readonly off: boolean;
  setOff(off: boolean): void;
  /** What is on it (tests, the console). */
  debug(): { step: string | null; text: string | null; taught: string[]; off: boolean; pier?: { run: P2[]; seen: boolean | null; at(yaw: number, pitch: number): boolean } | null };
  dispose(): void;
}

/** (Slice 04d) Columns she sails from where she took the helm before "Set sail and get exploring!" is done. */
const SAILED = 14;
/** (Home 06a) A settler this near where she stepped ashore is still on the sand (columns). */
const SAND = 5;
/** The steps are looked at again every this many frames. */
const EVERY = 12;
/** A note leaves, and the next comes, over this long (ms): never a jump. */
const SWAP_MS = 380;
export function createGuide(o: {
  empire(): Empire;
  source: GuideSource;
  game: Game;
  stage: LifeStage;
  worldToScreen(p: Vec3): readonly [number, number];
  /** The tray's element and what is in hand. */
  tray(): { el: HTMLElement; inHand: string | null } | null;
  /** The town asks is open. */
  asksOpen(): boolean;
  /** The trader's mast top (the Towns owner's), or null. */
  traderTop?(): { x: number; y: number; z: number } | null;
  /** (Home 09) The note was tapped (not its Next): the Missions are looked at. */
  openLog?(): void;
  /** (Slice 04b) Where a hint put away goes: the mission's line in the Missions on the right (null: just fades). */
  tuckTo?(): HTMLElement | null;
  /**
   * (Sea 16c) The camera (../index.ts): its turn and tilt now, and a smooth turn to a pose looking at `target`
   * (world units). Her pier's squares hidden behind a roof from the view are brought into sight by it.
   */
  camera?: { pose(): PierView; turn(to: PierView & { target: Vec3 }): void };
}): Guide {
  const empire = o.empire;
  const text = el('span', { class: 'lc-tutor-text' });
  const next = el('button', { class: 'lc-tutor-next', attrs: { type: 'button', 'data-ui': 'tutor-next', hidden: '' }, text: t('Next') });
  // (Slice 04b, Derek) Every hint can be put away: it tucks into the Missions on the right, where the same mission is
  // listed; a click on that mission brings it back; the next mission's hint shows again.
  const tuck = iconButton('close', start.line('start.tuck'), { class: 'lc-tutor-tuck', attrs: { 'data-ui': 'tutor-tuck' } });
  const note = el('div', { class: 'lc-card lc-tutor-note', attrs: { 'data-ui': 'tutor-note', role: 'status', hidden: '' } }, [text, next, tuck]);
  const ring = el('div', { class: 'lc-tutor-ring', attrs: { 'data-ui': 'tutor-ring', 'aria-hidden': 'true', hidden: '' } });
  // (2026-12-15, Derek: "reuse the hand from the initial tutorial of the game … point you where the almanac is, the way
  // you should click … do it for the on-screen stuff too".) Free build's tutorial hand (../../tutorial.ts, its look in
  // ui.css), bouncing at the thing of the interface to click: from above at what is low on the screen, from below
  // (upside down) at what is high.
  const finger = el('div', { class: 'lc-tutor-hand lc-guide-hand', attrs: { 'data-ui': 'tutor-hand', 'aria-hidden': 'true', hidden: '' }, html: icon('point') });
  // (Sea 46, Derek: "I don't know why it's an arrow instead of the pointing hand here") The same hand at a thing in the
  // town, its fingertip on it; a few words over it where the step has them (`Step.hand`, the first tutorial's own look).
  const handSays = el('div', { class: 'lc-tutor-say', attrs: { 'data-ui': 'tutor-say', hidden: '' } });
  const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ghost.setAttribute('class', 'lc-tutor-ghost');
  ghost.setAttribute('data-ui', 'tutor-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  const square = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  // (Home 05: the second Block's other square, the first roof's top.)
  const square2 = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  attr(square2, 'data-square', 'top');
  // (Sea 16: a first pier's three squares in the water; the second and third.)
  const square3 = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  ghost.append(square, square2, square3);
  // (Slice 04: the shipyard's next part, up to twelve squares, pale on the ground.)
  const partSquares: SVGPolygonElement[] = [];
  for (let i = 0; i < 12; i++) {
    const q = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    q.setAttribute('data-square', 'part');
    q.style.display = 'none';
    partSquares.push(q);
    ghost.append(q);
  }
  ghost.style.display = 'none';
  /** (Slice 04f) The pale squares drawn this frame, for `markedAt`: each square's corner, the top it lies on, its cell, and its piece. */
  let marks: { x: number; z: number; top: number; cell: CellKey; piece: string; yard?: true }[] = [];
  // (Kept while the interface is put away, so that its note leaves softly by itself: frame(). At a helm, in a
  // fight or a film nothing is said, Platform 07.)
  // (Look 04) What the note asks for may lie past the screen's edge: the way there, a tap from it. (Home 30: on a wide screen
  // too. She leaves the helm far from home, and "Click a pale square" had none in sight.)
  let awayTo: Vec3 | null = null;
  const away = createAway(() => {
    const cam = o.camera?.pose();
    if (cam && awayTo) o.camera!.turn({ yaw: cam.yaw, pitch: cam.pitch, target: awayTo });
  });
  const root = el('div', { class: 'lc-tutor', attrs: { 'data-ui': 'tutor', 'data-ui-keep': '' } }, [ghost, ring, finger, handSays, away.el, note]);
  next.addEventListener('pointerdown', (e) => e.stopPropagation());
  tuck.addEventListener('pointerdown', (e) => e.stopPropagation());
  // (Home 09) The note is a way into the logbook: a tap on it (not on Next) opens it, and goes no further.
  note.addEventListener('pointerdown', (e) => o.openLog && e.stopPropagation());
  note.addEventListener('click', (e) => {
    if (!o.openLog || next.contains(e.target as Node) || tuck.contains(e.target as Node)) return;
    e.stopPropagation();
    o.openLog();
  });
  if (o.openLog) note.classList.add('lc-tutor-opens');

  // ── what is remembered (the empire's save) ──
  // An empire saved before the guide (or opened at a later chapter) counts every earlier chapter as taught.
  const was = progressFrom(o.source.kept.guide, o.source.fresh, empire().chapter);
  const progress = was.progress;
  let off = was.off;
  const save = (): void => {
    o.source.kept.guide = keptOf(progress, off);
    o.source.keep();
  };
  if (!was.had) save();

  // ── what has happened in this sitting ──
  const seen = new Set<Seen>();
  let discoveredAt: CellKey | null = null;
  const e0 = empire();
  /** (Slice 04b) The rules' Discoveries made (not the first shapes): read once from the save, then counted as told. */
  let made = 0;
  try {
    const snap = e0.snapshot() as { discovered?: unknown };
    made = Array.isArray(snap.discovered) ? snap.discovered.length : 0;
  } catch {
    // (A fake's empire: none.)
  }
  const offs: (() => void)[] = [
    e0.on('discovered', (d) => {
      if (!d.entry.startsWith('first-shape.')) made++;
      seen.add('discovered');
      discoveredAt ??= d.at;
    }),
    // A settlers' sail in sight, until they land.
    e0.on('boat', () => void seen.add('sail')),
    e0.on('settlers', () => void seen.delete('sail')),
    e0.on('blocks', (b) => {
      if (b.why === 'felling') seen.add('felled');
      // (Home 32) Blocks or gold that came aboard at her helm: she has something to bring home.
      if ((b.why === 'salvage' || b.why === 'wreck') && atHelm()) seen.add('brought');
    }),
    e0.on('earned', (p) => {
      if (p.why === 'gather') seen.add('gathered');
      if ((p.why === 'salvage' || p.why === 'job' || p.why === 'deal') && atHelm()) seen.add('brought');
    }),
    e0.on('relit', () => void seen.add('relit')),
    // (Slice 04d) Something found at sea, from her helm: she has been exploring.
    e0.on('found', () => void (atHelm() && seen.add('sailed'))),
    e0.on('traded', () => void seen.add('traded')),
  ];
  const onClick = (ev: Event): void => {
    if (!(ev.target instanceof Element)) return;
    // (A spar tapped: somebody goes to fetch it; the step is done at the tap.)
    // (Home 06a4) The afternoon's invitation is passed by her own tap on the pencilled plot: its little
    // picture (which takes no click: the ground under it does) or the ground inside its outline.
    if (progress.showing === 'afternoon' && ev instanceof MouseEvent && onPlot(ev.clientX, ev.clientY)) seen.add('plot');
    // (Slice 04) A click on her dock (its card is Slice 05's): the step is the click.
    if (!seen.has('dock') && ev instanceof MouseEvent && onDock(ev.clientX, ev.clientY)) seen.add('dock');
  };
  window.addEventListener('click', onClick, true);
  offs.push(() => window.removeEventListener('click', onClick, true));
  // Taken or left a helm: the steps are looked at again on the next frame (a card owed shows within a second).
  offs.push(onAtHelm(() => (frames = 0)));


  const parent = (): HTMLElement | null => root.parentElement;
  const visible = (sel: string): HTMLElement | null => {
    // (Slice 04f) A list of selectors is tried in its own order, the first that shows wins: "the Tree, or the Nature tab"
    // rang the tab (first in the page) even with the drawer open and the Tree on it. Derek, 2026-12-16: "it doesn't
    // highlight the tree".
    for (const one of sel.split(/,\s*(?![^[]*\])/)) {
      for (const n of parent()?.querySelectorAll<HTMLElement>(one) ?? []) {
        if (n.closest('[hidden]')) continue;
        const r = n.getBoundingClientRect();
        // (Slice 04b: the column on the right steps aside under a card, unseen but laid out.)
        if (r.width > 1 && r.height > 1 && !n.closest('.lc-lights-side-away')) return n;
      }
    }
    return null;
  };

  /** (Home 06a4) A point of the screen is on the pencilled plot: on its little picture, or inside its outline on the ground. */
  const onPlot = (cx: number, cy: number): boolean => {
    const chip = visible('[data-ui="pencil"]')?.getBoundingClientRect();
    if (chip && cx >= chip.left - 4 && cx <= chip.right + 4 && cy >= chip.top - 4 && cy <= chip.bottom + 4) return true;
    const pen = pencilOn(o.stage), host = parent()?.getBoundingClientRect();
    if (!pen || !host) return false;
    const q = ([[pen.x0, pen.z0], [pen.x1 + 1, pen.z0], [pen.x1 + 1, pen.z1 + 1], [pen.x0, pen.z1 + 1]] as const).map(([x, z]) => o.worldToScreen([x, pen.y, z]));
    const x = cx - host.left, y = cy - host.top;
    let inside = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const [xi, yi] = q[i]!, [xj, yj] = q[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  /** (Slice 04) Her Docks at the sea's level near home: their columns. */
  const herDocks = (): P2[] => {
    const fire = o.source.fire;
    const out: P2[] = [];
    if (!fire) return out;
    for (const k of cellsOfKind(o.game.world, 'dock')) if (keyY(k) === 0 && Math.hypot(keyX(k) - fire.x, keyZ(k) - fire.z) < 40) out.push({ x: keyX(k), z: keyZ(k) });
    return out;
  };
  /** (Slice 04) A point of the screen is on one of her Docks (its deck's square, a little round it). */
  const onDock = (cx: number, cy: number): boolean => {
    const host = parent()?.getBoundingClientRect();
    if (!host) return false;
    const x = cx - host.left, y = cy - host.top;
    for (const d of herDocks()) {
      const q = ([[-0.2, -0.2], [1.2, -0.2], [1.2, 1.2], [-0.2, 1.2]] as const).map(([ax, az]) => o.worldToScreen([d.x + ax, SEA_Y + 0.15, d.z + az]));
      let inside = false;
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
        const [xi, yi] = q[i]!, [xj, yj] = q[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  };
  // (Home 06a4) What of the ground is behind the bar (and the note over it) as the screen stands, or off the
  // screen: told to the town, which pencils no plot there while ground in sight will do.
  setPlotHidden(o.stage, (x, y, z) => {
    const host = parent()?.getBoundingClientRect(), tr = o.tray()?.el.getBoundingClientRect();
    if (!host || host.width < 1) return false;
    const [sx, sy] = o.worldToScreen([x, y, z]);
    if (sx < 0 || sy < 0 || sx > host.width || sy > host.height) return true;
    if (!tr || tr.height < 1) return false;
    return sy > tr.top - host.top - 48 && sx > tr.left - host.left - 40 && sx < tr.right - host.left + 40;
  });
  offs.push(() => setPlotHidden(o.stage, null));
  /** (Home 06a4) The Blocks standing when the afternoon's invitation came up (null: it is not up): one more is "by building". */
  let pencilFrom: number | null = null;

  /** The first shapes found (Home 05; none where the rules are not loaded: a fake's). */
  const shapes = (e: Empire): number => {
    try {
      return contentOf(e, firstShape)?.found().length ?? 0;
    } catch {
      return 0;
    }
  };
  // (Slice 04) The shipyard the guide asks for, part by part: where it fits (./yard-plan.ts), kept while she builds
  // along it (its squares still free or built as asked), looked for again when the town changes and it no longer fits.
  let yardPlan: YardPlan | null = null, yardKey = '', growing = false;
  const yardBuilt = (part: YardPart, cols: readonly P2[], y: number): number => {
    let n = 0;
    for (const c of cols) {
      if (PART_PIECE[part] === 'dock') n += (o.game.world.blocks.get(key(c.x, 0, c.z)) as { kind?: string } | undefined)?.kind === 'dock' ? 1 : 0;
      else for (let k = 0; k < PART_OF[part].storeys; k++) n += (o.game.world.blocks.get(key(c.x, y + k, c.z)) as { kind?: string } | undefined)?.kind === 'house' ? 1 : 0;
    }
    return n;
  };
  const partNeeds = (part: YardPart, cols: readonly P2[]): number => cols.length * PART_OF[part].storeys;
  /** (Home 30) Since when the planned slip's four Docks stand with no yard come of them (ms; 0: they do not). */
  let slipSince = 0;
  const yardNow = (e: Empire): Facts['yard'] => {
    // (Sea 24) A yard standing: its next tier where the rules lay it (`Yard.grow`), its squares the ghost's.
    // (Sea 28) Her first yard, always: the guide speaks only of the one she has, whatever else stands; never of a new one.
    // (Home 37) Only what stops it: a Dock gone from its slip. However big it is, it builds every ship.
    const ys = e.yards();
    if (ys.length > 0) {
      const y = ys.find((x) => x.slip > 0) ?? ys[0]!;
      const tier = y.slip, g = tier === 0 ? (y.grow ?? null) : null;
      if (!g || g.part !== 'slip' || !g.cols.length) return { part: null, short: 0, tier };
      const none = { cols: [], y: 0 };
      yardPlan = { parts: { slip: { cols: [...g.cols], y: g.y }, shed: none, long: none, quay: none, loft: none, works: none }, dx: 0, dz: 0 };
      growing = true;
      const left = partNeeds('slip', g.cols) - yardBuilt('slip', g.cols, g.y);
      return { part: 'slip', short: Math.max(0, left - e.blocks), tier };
    }
    const fire = o.source.fire;
    // (Home 30: nor before her dock stands. Planned at the mend, the slip could share the water her pier was then laid on: on seed 12
    // two of its four Docks were the pier's, no yard came of them, and the guide said nothing more.)
    if (!fire || !e.boat.repaired || !(e.boat.pier === true || progress.taught.has('dock'))) return null;
    const k = `${o.game.world.blocks.size}|${o.game.world.floors.size}`;
    if (growing) [yardPlan, growing] = [null, false];
    if (k !== yardKey || !yardPlan) {
      yardKey = k;
      const fits = (pl: YardPlan): boolean =>
        (Object.keys(pl.parts) as YardPart[]).every((part) =>
          pl.parts[part].cols.every((c) => {
            const here = PART_PIECE[part] === 'dock' ? key(c.x, 0, c.z) : key(c.x, pl.parts[part].y, c.z);
            const b = o.game.world.blocks.get(here) as { kind?: string } | undefined;
            return b ? b.kind === PART_PIECE[part] : !o.game.world.blocks.has(key(c.x, level(c.x, c.z), c.z)) || PART_PIECE[part] === 'dock';
          }),
        );
      if (!yardPlan || !fits(yardPlan)) {
        const taken = builtColumns(o.game.world);
        const may = new Map<number, boolean>();
        const dockAtXZ = (x: number, z: number): boolean => (o.game.world.blocks.get(key(x, 0, z)) as { kind?: string } | undefined)?.kind === 'dock';
        yardPlan = planYard(
          {
            water: (x, z) => inColumnBounds(x, z) && level(x, z) === 0,
            level,
            free: (x, z) => !(inColumnBounds(x, z) && taken.has(columnIndex(x, z))),
            may: (x, z, kind) => {
              const mk = colKey(x, z) * 2 + (kind === 'dock' ? 1 : 0);
              let v = may.get(mk);
              if (v === undefined) may.set(mk, (v = inColumnBounds(x, z) && canBlock(x, z, kind)));
              return v;
            },
            dock: dockAtXZ,
          },
          fire,
        );
      }
    }
    const pl = yardPlan;
    if (!pl) return null;
    // (Sea 24) No yard yet: its first tier only, the slip of four Docks (the rest is asked of the yard once it stands).
    const part = nextPart(pl, (p, cols) => yardBuilt(p, cols, pl.parts[p].y) >= partNeeds(p, cols)) === 'slip' ? 'slip' : null;
    if (!part) {
      // (All four stand and the rules see no yard in them, a moment on: another place is looked for.)
      slipSince ||= performance.now();
      if (performance.now() - slipSince > 4000) [yardPlan, slipSince] = [null, 0];
      return { part: null, short: 0 };
    }
    slipSince = 0;
    const left = partNeeds(part, pl.parts[part].cols) - yardBuilt(part, pl.parts[part].cols, pl.parts[part].y);
    return { part, short: Math.max(0, left - e.blocks) };
  };
  // (Slice 04e) The bread chain the guide asks for, part by part: where it fits by her stall (./bread-plan.ts), kept while
  // she builds along it, looked for again when the town changes and it no longer fits. Done by the rules' own word: a
  // wheat field and a Windmill of hers standing.
  let breadPlan: BreadPlan | null = null, breadKey = '';
  const breadHas = (x: number, z: number): 'garden' | 'windmill' | 'house' | 'other' | null => {
    const y = level(x, z);
    const b = o.game.world.blocks.get(key(x, y, z)) as { kind?: string } | undefined;
    if (b) return b.kind === 'windmill' || b.kind === 'house' ? b.kind : 'other';
    const f = o.game.world.floors.get(key(x, y, z));
    if (f) return f === 'garden' ? 'garden' : 'other';
    return null;
  };
  /** A producer's anchor (its smallest cell) as a column, from its key `kind@anchor`. */
  const cellOfKey = (k: string): { x: number; z: number }[] => {
    const c = Number(k.slice(k.indexOf('@') + 1));
    return Number.isFinite(c) && k.includes('@') ? [{ x: keyX(c), z: keyZ(c) }] : [];
  };
  const breadNow = (e: Empire): Facts['bread'] => {
    const producers = e.producers();
    const stall = producers.find((p) => p.kind === 'stall');
    if (!stall || !producers.some((p) => p.kind === 'orchard')) return null;
    const have = (k: string): boolean => producers.some((p) => p.kind === k);
    // (Home 36) Both standing anywhere: done, and both pay.
    const sold = have('wheat-field') && have('windmill');
    if (sold) return { part: null, short: 0, sold };
    const k = `${o.game.world.blocks.size}|${o.game.world.floors.size}|${stall.at}`;
    if (k !== breadKey || !breadPlan) {
      breadKey = k;
      const fits = (pl: BreadPlan): boolean => BREAD_PARTS.every((p) => colsOf(pl, p).every((c) => level(c.x, c.z) === pl.y && (breadHas(c.x, c.z) ?? BREAD_PIECE[p]) === BREAD_PIECE[p]));
      if (!breadPlan || !fits(breadPlan)) {
        const may = new Map<number, boolean>();
        const hidden = plotHiddenOf(o.stage);
        breadPlan = planBread(
          {
            level,
            has: breadHas,
            may: (x, z, part) => {
              const mk = colKey(x, z) * 3 + BREAD_PARTS.indexOf(part);
              let v = may.get(mk);
              if (v === undefined) {
                const y = level(x, z);
                v = inColumnBounds(x, z) && y > 0 && (part === 'field' ? o.game.can({ type: 'placeFloor', cell: key(x, y, z), floor: 'garden' }).ok : canBlock(x, z, BREAD_PIECE[part]));
                may.set(mk, v);
              }
              return v;
            },
            seen: hidden ? (x, z) => !hidden(x + 0.5, level(x, z) * CELL_H, z + 0.5) : undefined,
          },
          { x: keyX(stall.at), z: keyZ(stall.at) },
          12,
          // (Her stall itself, its counter, the fire: each one's ring kept clear.)
          [{ x: keyX(stall.at), z: keyZ(stall.at) }, ...cellOfKey(stall.key), ...(o.source.fire ? [o.source.fire] : [])],
        );
      }
    }
    const pl = breadPlan;
    if (!pl) return null;
    const part = nextBreadPart(pl, { has: breadHas });
    // (Her own field or Windmill elsewhere counts: the rules say what stands.)
    const now: BreadPart | null = part === 'field' && have('wheat-field') ? 'mill' : part === 'mill' && have('windmill') ? 'field' : part;
    if (now === null) return { part: null, short: 0, sold };
    const left = now === 'field' ? colsOf(pl, 'field').filter((c) => breadHas(c.x, c.z) !== 'garden').length : 1;
    const cost =
      now === 'field' ? (contentOf(e, breadRules)?.costOf(left) ?? 1)
      : now === 'mill' ? (e.specials().find((s) => s.piece === 'windmill')?.held ?? 0) > 0 ? 0 : (e.priceInBlocks('windmill') ?? 0)
      : 1;
    return { part: now, short: Math.max(0, cost - e.blocks), sold };
  };
  // (Home 30) What earns her more while she waits for gold (./earner-plan.ts), looked for only in a wait and when the town changes.
  let earnPlan: (EarnerPlan & { kind: Earner; gain: number }) | null = null, earnKey = '', shopLaid = 0;
  const lies = (x: number, z: number): string | null => {
    const c = key(x, level(x, z), z);
    return o.game.world.blocks.get(c)?.kind ?? o.game.world.floors.get(c) ?? null;
  };
  const earnGround = (): EarnerGround => {
    const hidden = plotHiddenOf(o.stage);
    return {
      level,
      bare: (x, z) => inColumnBounds(x, z) && lies(x, z) === null,
      may: (x, z, piece) => (piece === 'house' ? canBlock(x, z, 'house') : o.game.can({ type: 'placeFloor', cell: key(x, level(x, z), z), floor: 'plaza' }).ok),
      seen: hidden ? (x, z) => !hidden(x + 0.5, level(x, z) * CELL_H, z + 0.5) : undefined,
    };
  };
  const planEarner = (e: Empire, kind: Earner): typeof earnPlan => {
    if (kind === 'stall') return { kind, cols: [], y: 0, gain: e.paysNext('stall').gold };
    const fire = o.source.fire;
    if (!fire) return null;
    const near = (c: CellKey): boolean => Math.hypot(keyX(c) - fire.x, keyZ(c) - fire.z) < 30;
    if (kind === 'bakery') {
      const mills = e.producers().filter((p) => p.kind === 'windmill').flatMap((p) => cellOfKey(p.key));
      const p = planBakery(earnGround(), mills, (x, z) => ['house', 'windmill', 'auto'].includes(lies(x, z) ?? ''));
      return p && { ...p, kind, gain: e.paysNext('bakery').gold };
    }
    // (A town with no bakery bakes in its shop, and it pays as one: L51.)
    const bakes = !e.producers().some((p) => p.kind === 'bakery');
    const shape = o.game.shape, docks = distToDock(shape.facts), homes: Home[] = [];
    shape.structures.forEach((s) => {
      if (s.kind !== 'house' || !s.cells.length || !near(s.cells[0]!)) return;
      if (shape.roles.get(s.id)?.role === 'mill-house') return;
      const ground = s.cells.filter((c) => keyY(c) === level(keyX(c), keyZ(c)));
      if (!ground.length) return;
      const type = shopTypeOf(o.game.world.seed, s.cells[0]!, s.cells.some((c) => docks.at(keyX(c), keyZ(c)) <= 6));
      homes.push({ cols: ground.map((c) => ({ x: keyX(c), z: keyZ(c) })), y: keyY(ground[0]!), pays: e.paysNext(bakes || type === 'bakery' || bakesAt(o.game.world.seed, s.id) ? 'bakery' : 'shop').gold });
    });
    const p = planShop(earnGround(), homes, fire);
    return p && { ...p, kind, gain: p.pays };
  };
  /** The one thing offered now: the first she has not and that fits. A second bakery only to her who has found one. */
  const earnNow = (e: Empire, f: Facts): Facts['earn'] => {
    if (!waitsForGold(f)) return null;
    const k = `${o.game.world.blocks.size}|${o.game.world.floors.size}|${f.shops}|${f.stall?.built}|${f.bakeries}|${f.yards}`;
    // (Her Plaza laid, the town takes a moment to make the shop of it: the offer stands till then. If none comes of it, it goes.)
    const laying = earnPlan?.kind === 'shop' && !earnerUp(f, 'shop') && earnPlan.cols.some((c) => lies(c.x, c.z) === 'plaza');
    if (laying) shopLaid ||= performance.now();
    if (laying && performance.now() - shopLaid < 6000) return { kind: 'shop', gain: earnPlan!.gain, short: 0 };
    if (k !== earnKey) {
      earnKey = k;
      earnPlan = null;
      for (const kind of ['shop', 'stall', 'bakery'] as const) {
        if (earnerUp(f, kind) || (kind === 'shop' && shopLaid > 0) || (kind === 'bakery' && !f.bakeries)) continue;
        if ((earnPlan = planEarner(e, kind))) break;
      }
    }
    if (!earnPlan) return null;
    return { kind: earnPlan.kind, gain: earnPlan.gain, short: earnPlan.kind === 'shop' || (earnPlan.kind === 'stall' && (f.stall?.held ?? 0) > 0) ? 0 : Math.max(0, (earnPlan.kind === 'stall' ? (e.priceInBlocks('stall') ?? 1) : 1) - e.blocks) };
  };
  /** (Slice 04) The nearest thing in the mist worth sailing to from home: a wreck not yet sailed through, a dead lighthouse. */
  let sailAt: { x: number; z: number } | null = null, errand = false;
  const sailNow = (e: Empire): Facts['sailTo'] => {
    const fire = o.source.fire;
    const list = findsOf(o.stage)?.finds ?? [];
    if (!fire || !list.length) return undefined;
    const done = e.finds();
    // (Home 32) Found in an earlier sitting (or an older save): she has brought something home already.
    if (done.salvaged.length || done.relit.length) seen.add('brought');
    let best: Facts['sailTo'] = null, bd = Infinity;
    sailAt = null;
    // (Home 41) A wreck emptied and nothing lit yet: the dark lighthouse is next, though another wreck lies nearer (the way ended there, out at sea).
    const lamp = !!done.salvaged.length && !done.relit.length && list.some((f) => (f as { kind?: string }).kind === 'beacon');
    for (const f of list) {
      const kind = (f as { kind?: string }).kind;
      if (kind !== 'beacon' && (kind !== 'wreck' || lamp)) continue;
      if (done.salvaged.includes(f.id) || done.relit.includes(f.id)) continue;
      const d = Math.hypot(f.x - fire.x, f.z - fire.z);
      if (d > 20 && d < bd) [bd, best, sailAt] = [d, kind, { x: f.x, z: f.z }];
    }
    // (Told to light it, it is done by lighting it: a wreck emptied on the way beside it had ended the errand, the lamp still dark.)
    errand = !done.relit.length && (!done.salvaged.length || best === 'beacon');
    return best;
  };
  /** (Slice 04b) Her House Blocks by the landing (within 30 columns of the fire), counted when the town changes. */
  let housesKey = -1, housesN = 0, cannonsN = 0;
  let homeHouses: { x: number; z: number; cells: (w: World) => readonly CellKey[] } | null = null;
  const housesNow = (): number => {
    const fire = o.source.fire;
    if (!fire) return 0;
    if (housesKey === o.game.world.blocks.size) return housesN;
    housesKey = o.game.world.blocks.size;
    // (Platform 33: kept along the edits, @/world/standing.)
    if (homeHouses?.x !== fire.x || homeHouses.z !== fire.z) {
      const { x, z } = fire;
      homeHouses = { x, z, cells: keptCells((b, k) => b.kind === 'house' && (keyX(k) - x) ** 2 + (keyZ(k) - z) ** 2 < 900) };
    }
    housesN = homeHouses.cells(o.game.world).length;
    cannonsN = GUN_KINDS.reduce((n, k) => n + cellsOfKind(o.game.world, k).length, 0);
    return housesN;
  };
  /** (Neighbours 09) Her Cannons standing (counted with her houses, when the town changes). */
  const cannonsNow = (): number => (housesNow(), cannonsN);
  /** (Neighbours 09) The town in sight's step, for the guide's `town` note (./steps.ts). */
  const townFact = (): Facts['town'] => {
    const st = townStep();
    if (!st) return null;
    return { name: st.town.name, act: st.act, gold: st.gold };
  };
  /** (Slice 04d) Where her hull was when she took the helm (null: not at a helm). */
  let sailFrom: { x: number; z: number } | null = null;
  const facts = (): Facts => {
    const e = empire();
    const specials = e.specials();
    const producers = e.producers();
    const stall = specials.find((s) => s.piece === 'stall');
    const stalls = producers.filter((p) => p.kind === 'stall');
    const earning = stalls.filter((p) => p.staffed && p.rate > 0).length;
    const helm = atHelm();
    if (helm) seen.add('helm');
    if (helm && !seen.has('ship-helm') && dockShips(e, null).some((s) => s.ship !== 'first' && s.where === 'helm')) seen.add('ship-helm');
    // (Slice 04d) "Set sail and get exploring!": done once she has sailed `SAILED` columns from where she took the helm.
    if (helm && !seen.has('sailed')) {
      const h = hullOf(o.stage);
      if (h) {
        sailFrom ??= { x: h.x, z: h.z };
        if (Math.hypot(h.x - sailFrom.x, h.z - sailFrom.z) > SAILED) seen.add('sailed');
      }
    } else if (!helm) sailFrom = null;
    if (o.asksOpen()) seen.add('asks');
    // (Slice 04c) A tree felled: the felling mission is done at the click.
    if (!seen.has('felled') && (fellingOn(o.stage)?.felled ?? 0) > 0) seen.add('felled');
    if (progress.showing === 'afternoon') {
      pencilFrom ??= o.game.world.blocks.size;
      if (o.game.world.blocks.size > pencilFrom) seen.add('plot');
    } else pencilFrom = null;
    const ships = e.ships(), goingDown = launchesOf(o.stage);
    const f: Facts = {
      chapter: e.chapter,
      goalDone: e.goal.done,
      blocks: e.blocks,
      gold: e.gold,
      rate: e.rate,
      people: e.people,
      homes: e.homes,
      night: e.night,
      placed: placed(),
      shapes: shapes(e),
      found: shapes(e) + (e.knows('shape') || seen.has('discovered') ? 1 : 0),
      inHand: o.tray()?.inHand ?? null,
      fire: { level: e.fire.level, price: e.fire.price },
      stall: stall || stalls.length ? { price: stall?.price ?? 0, blocks: e.priceInBlocks('stall'), held: stall?.held ?? 0, built: stalls.length, earning } : null,
      knows: { people: e.knows('people'), orchard: e.knows('orchard'), gold: e.knows('gold'), buying: e.knows('buying') },
      sand: onSand().n,
      orchards: producers.filter((p) => p.kind === 'orchard').length,
      plot: pencilOn(o.stage)?.entry ?? null,
      goldShown: goldHere(e),
      blockPrice: e.blockPrice(1),
      // (Home 06b6) Only while a bubble she can tap is drawn: a crop being gathered, or one waiting for hands,
      // has none, and the note stood over nothing (06b5's seed 12 stall).
      ripe: e.ripe().some((r) => ripeTop(o.stage, r.key) !== null),
      pencil: !!visible('[data-ui="pencil"]'),
      dusk: duskOn(o.stage),
      boat: e.boat,
      boatSteps: e.boatSteps(),
      dockGold: DOCK_GOLD,
      yard: yardNow(e),
      bread: breadNow(e),
      shops: producers.filter((p) => p.kind === 'shop').length,
      bakeries: producers.filter((p) => p.kind === 'bakery').length,
      sailTo: sailNow(e),
      sailAt,
      errand,
      atHelm: helm,
      trader: e.traderHere() !== null,
      raid: e.raiding !== null,
      raidSaid: raidSayingOf(o.stage)?.say(kindName) ?? null,
      gun: !!visible('[data-ui="gun-bubble"]'),
      yards: e.yards().length,
      ships: ships.length,
      next: (() => {
        const n = nextShip(e);
        return n && { ...n, name: shipName(n.kind) };
      })(),
      // (Home 30: not while she still goes down the ways, where a click is the yard's.)
      afloat: ships.filter((s) => s.state !== 'building' && !goingDown.some((l) => l.ship === s.id)).length,
      houses: housesNow(),
      discoveries: shapes(e) + made,
      realm: realmStep(e),
      realmDone: realmDone(e),
      town: townFact(),
      light: nextLight(e),
      lit: litLights(e),
      cannons: cannonsNow(),
      seen,
      claimed: claimNow(),
      helps: helpsNow(e, earning > 0),
      taught: progress.taught,
    };
    f.earn = earnNow(e, f);
    return f;
  };

  /** Can a block of this kind stand on the square (the game's own test, at the ground's level)? */
  const canBlock = (x: number, z: number, kind: string): boolean => o.game.can({ type: 'placeBlock', cell: key(x, level(x, z), z), kind: kind as never, color: 'auto', from: null }).ok;
  // ── the player's own pieces (the world's own are there before the first look) ──
  const base = o.game.world.blocks.size;
  const placed = (): number => Math.max(o.game.world.blocks.size - base, progress.taught.has('second') ? 2 : 0);

  // ── the things in the town the hand points at ──
  const level = (x: number, z: number): number => (inColumnBounds(x, z) ? (o.game.shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);
  // (Sea 16) A first pier's squares: the run src/life/lights/sea/pier-run.ts chooses (Sea 16b: the nearest by water
  // to the wreck, off her hull, never one that closes water; Sea 16c: one in sight from the home view first), the
  // first the tray's Dock may stand on: one source, never swapped for another because the view has turned. Kept while she builds along it (the squares still to
  // build stay marked); looked for again when the town changes. (Sea 19h) Looked for after the frame (pier-run.ts
  // `pierSearch`), never inside an edit or a tap: the squares come when it answers; a town already looked at, at once.
  // (Sea 19i) A slice at a time (`herRunsJob`), each in its own idle callback: never a frozen page.
  let pierRun: P2[] | null | undefined, pierWas: P2[] | null = null;
  const dockAt = (q: P2): boolean => (o.game.world.blocks.get(key(q.x, 0, q.z)) as { kind?: string } | undefined)?.kind === 'dock';
  const pierLeft = (): (P2 & { y: number })[] => (pierRun ?? []).filter((q) => !dockAt(q)).map((q) => ({ ...q, y: SEA_Y }));
  const findPier = function* (): Job<P2[] | null> {
    // (The wreck as the beach lays her: her heading too, so the squares keep off her hull.)
    const wreck = o.source.wreck?.() ?? null;
    if (!wreck) return null;
    // (Sea 19h) The scenes' own search and sea (pier-run.ts `herRuns`): the ways from her berth to the towns as the sea
    // draws them stay open, the wrecks at sea among the world's finds; in sight from the view the town opens on first.
    const v = seaOf(o.stage)?.voyage ?? null;
    const town = { height: o.game.shape.terrain.height, blocks: o.game.world.blocks, finds: findsOf(o.stage)?.finds ?? [], from: v?.berth ?? null, towns: townsOf(o.stage)?.towns ?? [], wreck, lit: (x: number, z: number) => canBlock(x, z, 'dock') };
    return (yield* herRunsJob(town, 10)).find((run) => run.every((q) => canBlock(q.x, q.z, 'dock'))) ?? null;
  };
  const pierSearched = pierSearch({
    // (The town as it stands: what is built where, and her berth.)
    town: () => pierTown(o.game.world.blocks.keys(), seaOf(o.stage)?.voyage.berth ?? null),
    find: findPier,
    // (The run she is building along, while the rest of it may still be built.)
    kept: () => (pierWas && pierWas.some(dockAt) && pierWas.every((q) => dockAt(q) || canBlock(q.x, q.z, 'dock')) ? pierWas : null),
  });
  // (Sea 16c) The squares from the view as it is now (`o.camera`): behind a roof from it they are never drawn over
  // the roof, and the view turns, once for a run, to bring them and her lying alongside into sight.
  let pierTop: ((x: number, z: number) => number) | null = null, pierSight: { key: string; seen: boolean } | null = null, pierTurned: string | null = null;
  const pierWater = (x: number, z: number): boolean => inColumnBounds(x, z) && level(x, z) === 0;
  const pierSeen = (run: P2[], v: PierView): boolean => {
    const height = o.game.shape.terrain.height;
    pierTop ??= columnTops(Math.round(Math.sqrt(height.length)), height, o.game.world.blocks.keys());
    // (Home 30) Her Docks laid along it are the run itself, and hide nothing of it: with one of them laid, the squares still to
    // build went out for good.
    const own = new Set(run.map((q) => `${q.x},${q.z}`)), high = pierTop;
    const top = (x: number, z: number): number => (own.has(`${x},${z}`) ? 0 : high(x, z));
    return runInSight(v, top, run, lieAt(run, pierWater, (c) => o.game.world.blocks.has(c)));
  };
  const pierInSight = (): boolean => {
    const cam = o.camera?.pose(), run = pierRun;
    if (!cam || !run) return true;
    const id = run.map((q) => `${q.x},${q.z}`).join(' ');
    const k = `${id}|${Math.round(cam.yaw)}|${Math.round(cam.pitch)}|${o.game.world.blocks.size}`;
    if (pierSight?.key !== k) pierSight = { key: k, seen: pierSeen(run, cam) };
    if (!pierSight.seen && pierTurned !== id) {
      pierTurned = id;
      // (The least turn that shows them, tilted no more than needed.)
      const mid = run[1]!;
      look: for (const pitch of [cam.pitch, Math.min(60, cam.pitch + 15)])
        for (let a = 15; a <= 180; a += 15)
          for (const yaw of [cam.yaw + a, cam.yaw - a])
            if (pierSeen(run, { yaw, pitch })) {
              o.camera!.turn({ yaw, pitch, target: [mid.x + 0.5, 1, mid.z + 0.5] });
              break look;
            }
    }
    return pierSight.seen;
  };
  let spot: (P2 & { y: number }) | null = null;
  const findSpot = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    if (!fire) return null;
    const taken = builtColumns(o.game.world);
    const clear = (x: number, z: number): boolean => !(inColumnBounds(x, z) && taken.has(columnIndex(x, z)));
    const legal = (x: number, z: number): boolean => clear(x, z) && !hidesFire(x, z) && o.game.can({ type: 'placeBlock', cell: key(x, level(x, z), z), kind: 'house', color: 'auto', from: null }).ok;
    const wreck = o.source.wreck?.() ?? null;
    const at = roofSpot({ fire, wreck, level, free: legal }) ?? roofSpot({ fire, wreck, level, free: clear });
    return at ? { ...at, y: level(at.x, at.z) * CELL_H } : null;
  };
  /** A free square beside the player's houses (within a dozen columns of the fire) for the piece in hand. */
  let beside: (P2 & { y: number }) | null = null;
  const findBeside = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    const piece = o.tray()?.inHand ?? 'house';
    if (!fire) return null;
    const taken = builtColumns(o.game.world);
    const houses: P2[] = [];
    for (const k of cellsOfKind(o.game.world, 'house')) {
      const x = keyX(k), z = keyZ(k);
      if (Math.hypot(x - fire.x, z - fire.z) < 14) houses.push({ x, z });
    }
    // The one nearest the eye: nothing of the town stands in front of it.
    let best: P2 | null = null, bestD = -Infinity;
    for (const h of houses)
      for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
        const x = h.x + ax, z = h.z + az;
        if (!inColumnBounds(x, z) || taken.has(columnIndex(x, z)) || level(x, z) <= 0 || level(x, z) !== level(h.x, h.z)) continue;
        if (!o.game.can({ type: 'placeBlock', cell: key(x, level(x, z), z), kind: piece as never, color: 'auto', from: null }).ok) continue;
        // (Not on the fire itself, nor hard against it, nor in front of it.)
        if (Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z) < 1.6 || hidesFire(x, z)) continue;
        const d = o.worldToScreen([x + 0.5, level(x, z) * CELL_H, z + 0.5])[1];
        if (d <= bestD) continue;
        bestD = d;
        best = { x, z };
      }
    return best ? { ...best, y: level(best.x, best.z) * CELL_H } : null;
  };
  /** (Home 36) The square by the light's edge where a house claims the most new ground. */
  let claimAt: (P2 & { y: number }) | null | undefined;
  /** Light reaches this column. */
  const litAt = (x: number, z: number): boolean => litColumn(o.game, x, z, level(x, z));
  const findClaim = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    if (!fire) return null;
    const at = claimSpot({ level, lit: litAt, may: (x, z) => canBlock(x, z, 'house') && !hidesFire(x, z), ...inView() }, fire);
    return at && { ...at, y: level(at.x, at.z) * CELL_H };
  };
  /** What a square on the ground is to the eye: in plain sight, and how far from the middle of the view. */
  const inView = (): { seen(x: number, z: number): boolean; aside(x: number, z: number): number } => {
    const hidden = plotHiddenOf(o.stage);
    // (Near the middle of the view, not at its corner: half the new ground lay off the screen there.)
    const w = window.innerWidth / 2, h = window.innerHeight / 2;
    // (Seed 12: the square lay under the Missions, where no click reached it. Their column at the right, with room for its lines.)
    const col = document.querySelector('[data-ui="lights-side"]')?.getBoundingClientRect() ?? null;
    const under = (x: number, z: number): boolean => {
      const [px, py] = o.worldToScreen([x + 0.5, level(x, z) * CELL_H, z + 0.5]);
      // (A game loaded at this step: the column is not laid out yet. Where it will stand.)
      const there = col && col.width > 0, left = Math.min(there ? col.left : Infinity, window.innerWidth - 280), foot = there ? Math.max(col.bottom, col.top + 280) : 380;
      return px > left - 40 && py < foot + 30;
    };
    const aside = (x: number, z: number): number => {
      const [px, py] = o.worldToScreen([x + 0.5, level(x, z) * CELL_H, z + 0.5]);
      return Math.max(Math.abs(px - w) / w, Math.abs(py - h) / h);
    };
    return { seen: (x, z) => !under(x, z) && !hidden?.(x + 0.5, level(x, z) * CELL_H, z + 0.5), aside };
  };
  /**
   * (Home 47) The good square for a house: near a building of hers that sells, or a block works, where it brings the most; standing by
   * itself (against another house it would be one with it), clear of doors and of the fire. Kept till the town changes.
   */
  type Helps = P2 & { y: number; gain: number };
  const helpsAt = new Map<'near' | 'near-works', Helps | null>();
  const findHelps = (what: 'near' | 'near-works'): Helps | null => {
    const had = helpsAt.get(what);
    if (had !== undefined) return had;
    const e = empire(), view = inView();
    let best: Helps | null = null, score = -Infinity;
    for (const s of (e.served?.() ?? []).filter((s) => isWork(s.kind) === (what === 'near-works')).slice(0, 4)) {
      const c = s.cells[0]!, across = (x: number, z: number): number => o.worldToScreen([x + 0.5, level(x, z) * CELL_H, z + 0.5])[0];
      // (To one side of it as she looks: right behind, the square lay on the stall's roof; right before, the house would hide it.)
      const mid = across(keyX(c), keyZ(c)), wide = Math.max(Math.abs(across(keyX(c) + 1, keyZ(c)) - mid), Math.abs(across(keyX(c), keyZ(c) + 1) - mid));
      for (let dz = -4; dz <= 4; dz++)
        for (let dx = -4; dx <= 4; dx++) {
          const x = keyX(c) + dx, z = keyZ(c) + dz;
          if (!inColumnBounds(x, z) || level(x, z) <= 0 || lies(x, z) !== null || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => lies(x + ax!, z + az!) !== null)) continue;
          if (!canBlock(x, z, 'house') || hidesFire(x, z)) continue;
          const g = e.wouldEarn?.([key(x, level(x, z), z)], 'house'), gain = (what === 'near' ? g?.gold : g?.blocks) ?? 0;
          if (gain <= 0) continue;
          const v = gain * 1000 - (view.seen(x, z) ? 0 : 50) - (Math.abs(across(x, z) - mid) < 1.9 * wide ? 30 : 0) - Math.max(0, view.aside(x, z) - 0.5) * 40 - Math.hypot(dx, dz);
          if (v > score) [best, score] = [{ x, z, y: level(x, z) * CELL_H, gain }, v];
        }
    }
    helpsAt.set(what, best);
    return best;
  };
  /** (Home 47) How many houses had joined what sells when her stall first sold in this sitting. */
  let joinedThen: number | null = null, helped = false;
  const helpsNow = (e: Empire, selling: boolean): Facts['helps'] => {
    if (!e.served) return undefined;
    const served = e.served(), sellers = served.filter((s) => !isWork(s.kind)), works = served.filter((s) => isWork(s.kind)), n = sellers.reduce((a, s) => a + s.houses.length, 0);
    if (progress.taught.has('house-near')) helped = true;
    if (!helped && selling) {
      // (A town that sold already as it opened, with a house by its stall, has done it.)
      if (joinedThen === null) joinedThen = now ? n : 0;
      helped = n > joinedThen || !findHelps('near');
    }
    const first = works[0], alone = !!first && !progress.taught.has('house-works') && works.every((s) => !s.houses.length), at = alone ? findHelps('near-works') : null;
    return { sells: helped, gain: helped ? 0 : (findHelps('near')?.gain ?? 0), works: at ? { name: trayItem(first!.kind as ItemId, true).label, gain: at.gain } : null };
  };
  /**
   * (Home 36) New ground is hers: a house set since the step began (two houses up, a tree felled) has carried the light on
   * past the fire's and those first houses'. The first two never count, however far out she put them: the step is where
   * she sees the light move.
   */
  let claimKey = -1, claimIs = false, first: { houses: ReadonlySet<CellKey>; lit(x: number, z: number): boolean } | null = null;
  const claimNow = (): boolean => {
    const fire = o.source.fire;
    if (!fire || progress.taught.has('claim')) return true;
    if (housesNow() < 2 || !(seen.has('felled') || progress.taught.has('fell'))) return false;
    if (claimKey === o.game.world.blocks.size) return claimIs;
    claimKey = o.game.world.blocks.size;
    const houses = cellsOfKind(o.game.world, 'house');
    if (!first) {
      // The light as the step begins, column by column, out to where a house at its edge would carry it.
      const then = new Set<number>(), far = CLAIM_LOOK + SMALL_REACH, fx = Math.floor(fire.x), fz = Math.floor(fire.z);
      for (let z = fz - far; z <= fz + far; z++) for (let x = fx - far; x <= fx + far; x++) if (litAt(x, z)) then.add(colKey(x, z));
      first = { houses: new Set(houses), lit: (x, z) => then.has(colKey(x, z)) };
    }
    const was = first;
    claimIs = houses.some((k) => !was.houses.has(k) && Math.hypot(keyX(k) - fire.x, keyZ(k) - fire.z) < CLAIM_LOOK && newGround({ level, lit: was.lit }, keyX(k), keyZ(k)) >= CLAIMS);
    // (No square near would claim any: nothing to ask.)
    if (!claimIs && !findClaim()) claimIs = true;
    return claimIs;
  };
  /** The top of the player's house nearest the fire with nothing on it, where a Block may be set (Home 05). */
  let onTop: (P2 & { y: number }) | null = null;
  const findTop = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    if (!fire) return null;
    let best: (P2 & { y: number }) | null = null, bestD = Infinity;
    for (const k of cellsOfKind(o.game.world, 'house')) {
      const x = keyX(k), y = keyY(k), z = keyZ(k);
      const d = Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z);
      if (d >= 14 || d >= bestD || o.game.world.blocks.has(key(x, y + 1, z))) continue;
      if (!o.game.can({ type: 'placeBlock', cell: key(x, y + 1, z), kind: 'house', color: 'auto', from: null }).ok) continue;
      bestD = d;
      best = { x, z, y: (y + 1) * CELL_H };
    }
    return best;
  };
  /**
   * (Home 06a) The settlers on the sand: off the boat and standing with their bundles, or still within a few
   * columns of where they stepped ashore. How many, and the middle of them.
   */
  const onSand = (): { n: number; x: number; z: number } => {
    let n = 0, x = 0, z = 0;
    for (const k of settlersOn(o.stage)?.skiffs ?? []) {
      for (const q of k.people) {
        if (q.at !== 'ashore' && !(q.at === 'home' && Math.hypot(q.x - k.shore.x, q.z - k.shore.z) < SAND)) continue;
        n++;
        x += q.x;
        z += q.z;
      }
    }
    return n ? { n, x: x / n, z: z / n } : { n: 0, x: 0, z: 0 };
  };
  /** (Home 06a) The next square of the Orchard's pencilled plot with no tree on it yet: its trees stand two apart. */
  let plot: (P2 & { y: number }) | null = null;
  /** (Slice 04f) The plot's other squares with no tree on them yet, drawn pale beside the next one. */
  let plotLeft: (P2 & { y: number })[] = [];
  const findPlot = (): (P2 & { y: number }) | null => {
    plotLeft = [];
    const pen = pencilOn(o.stage);
    if (!pen || pen.entry !== 'orchard') return null;
    // (Home 06a2) The four trees an orchard needs, on the plot's own squares (./pencil.ts plotTrees).
    const trees = plotTrees(pen);
    const taken = builtColumns(o.game.world);
    // The free square highest on the screen first: a tree planted in front would stand over the next tap.
    let best: (P2 & { y: number }) | null = null, top = Infinity;
    for (const q of trees) {
      const { x, z } = q;
      if (inColumnBounds(x, z) && taken.has(columnIndex(x, z))) continue;
      const y = level(x, z) * CELL_H, sy = o.worldToScreen([x + 0.5, y, z + 0.5])[1];
      plotLeft.push({ x, z, y });
      if (sy < top) {
        top = sy;
        best = { x, z, y };
      }
    }
    if (best) plotLeft = plotLeft.filter((q) => q.x !== best!.x || q.z !== best!.z);
    return best;
  };
  const skiffPoint = (): Vec3 | null => {
    const s = settlersOn(o.stage)?.skiffs[0];
    return s ? [s.x, SEA_Y + 1.6, s.z] : null;
  };
  /** A house on this square would stand in front of the fire on the screen (the fire must stay in reach of a tap). */
  const hidesFire = (x: number, z: number): boolean => {
    const f = firePoint(o.stage);
    if (!f) return false;
    const y = level(x, z) * CELL_H;
    const [fx, fy] = o.worldToScreen([f.x, f.y, f.z]);
    const [cx, cy] = o.worldToScreen([x + 0.5, y, z + 0.5]);
    const cell = Math.hypot(...(([ax, ay]) => [ax - cx, ay - cy] as const)(o.worldToScreen([x + 1.5, y, z + 0.5])));
    return Math.abs(cx - fx) < cell * 1.3 && cy > fy - cell * 0.3 && cy - fy < cell * 4.5;
  };
  const cellPoint = (k: CellKey, up = 1.1): Vec3 => [keyX(k) + 0.5, keyY(k) * CELL_H + up, keyZ(k) + 0.5];
  const worldPoint = (what: Extract<Target, { world: string }>['world']): Vec3 | null => {
    const e = empire();
    switch (what) {
      case 'spot':
        spot ??= findSpot();
        return spot ? [spot.x + 0.5, spot.y, spot.z + 0.5] : null;
      case 'beside':
        beside ??= findBeside();
        return beside ? [beside.x + 0.5, beside.y, beside.z + 0.5] : null;
      case 'claim':
        if (claimAt === undefined) claimAt = findClaim();
        return claimAt ? [claimAt.x + 0.5, claimAt.y, claimAt.z + 0.5] : null;
      case 'near':
      case 'near-works': {
        const q = findHelps(what);
        return q && [q.x + 0.5, q.y, q.z + 0.5];
      }
      case 'second':
        beside ??= findBeside();
        onTop ??= findTop();
        return beside ? [beside.x + 0.5, beside.y, beside.z + 0.5] : onTop ? [onTop.x + 0.5, onTop.y, onTop.z + 0.5] : null;
      case 'fire': {
        const p = firePoint(o.stage);
        // (Home 06b5) Just over the flames (the point is their top already): at 0.9 above it the arrow hung
        // some 70 px over a small fire, pointing at the sky, and a tap under it missed the fire.
        return p ? [p.x, p.y + 0.3, p.z] : null;
      }
      case 'skiff':
        return skiffPoint();
      case 'boat': {
        // (Sea 27) Her mended boat as she lies, a click on her takes the helm: drawn afloat, and
        // not while she is at a helm or out of the town's view.
        const h = hullOf(o.stage);
        // (Sea 46: on her hull, where the click goes.)
        return h ? [h.x, h.y + 0.35, h.z] : null;
      }
      case 'ship': {
        // (Home 30) Her first ship as she is drawn, on her hull: on her way to her mooring too.
        const h = fleetOf(o.stage)[0];
        return h ? [h.x, SEA_Y + 0.5, h.z] : null;
      }
      case 'town': {
        // (Neighbours 09) The town in sight's banner, a little over its foot (her roofs round it).
        const tw = townStep()?.town;
        return tw ? [tw.banner.x, tw.banner.y + 1.6, tw.banner.z] : null;
      }
      case 'light': {
        // (Neighbours 09b) The next lighthouse's tower, a little over its foot.
        const l = now?.light?.at;
        return l ? [l.x + 0.5, level(Math.floor(l.x), Math.floor(l.z)) * CELL_H + 3, l.z + 0.5] : null;
      }
      case 'sand': {
        const q = onSand();
        return q.n ? [q.x, level(Math.floor(q.x), Math.floor(q.z)) * CELL_H + 1.5, q.z] : null;
      }
      case 'plot':
        plot ??= findPlot();
        return plot ? [plot.x + 0.5, plot.y, plot.z + 0.5] : null;
      case 'stall': {
        const q = e.producers().find((x) => x.kind === 'stall');
        return q ? cellPoint(q.at, 1.5) : null;
      }
      case 'trader': {
        const p = o.traderTop?.() ?? null;
        return p ? [p.x, p.y + 0.4, p.z] : null;
      }
      case 'wreck': {
        const w = o.source.wreck?.() ?? null;
        return w ? [w.x, level(Math.floor(w.x), Math.floor(w.z)) * CELL_H + 0.5, w.z] : null;
      }
      case 'discovery':
        return discoveredAt === null ? null : cellPoint(discoveredAt, 1.6);
      case 'ripe': {
        // (Home 06b6) On the top of a bubble as it is drawn: 1.5 over the grower's cell stood the arrow under
        // an orchard's bubble (drawn higher, over the trees), and a crop being gathered, its bubble gone, was
        // still pointed at (seed 12 stood 51 s tapping a bare tree). Only a bubble she can tap now.
        for (const r of e.ripe()) {
          const p = ripeTop(o.stage, r.key);
          if (p) return [p.x, p.y, p.z];
        }
        return null;
      }
      case 'yard': {
        const ys = e.yards(), y = ys.find((x) => x.slip > 0) ?? ys[0];
        if (!y) return null;
        // (Home 41: the middle of its slip. Its first Dock's place is the deck's edge, and a click a little under the finger missed.)
        const cols = y.pieces?.find((p) => p.kind === 'slip')?.cols;
        if (!cols?.length) return cellPoint(y.at, 0.6);
        return [cols.reduce((n, c) => n + c.x, 0) / cols.length + 0.5, SEA_Y + 0.2, cols.reduce((n, c) => n + c.z, 0) / cols.length + 0.5];
      }
      case 'tree': {
        // (Slice 04c) The nearest tree she may fell, at its top (where its timber mark comes under the pointer).
        const f = o.source.fire;
        const t0 = fellableTrees(o.stage, 1, f ?? null)[0];
        return t0 ? [t0.x, t0.y + 0.2, t0.z] : null;
      }
      case 'dock': {
        // (Slice 04) Her dock's head: the pier's own, else the Dock farthest out.
        const q = e.producers().find((x) => x.kind === 'pier');
        if (q) return cellPoint(q.at, 1.1);
        const d = herDocks()[0];
        return d ? [d.x + 0.5, SEA_Y + 1.1, d.z + 0.5] : null;
      }
      case 'part': {
        const y = now?.yard?.part && yardPlan ? yardPlan.parts[now.yard.part] : null;
        if (!y) return null;
        const free = y.cols.filter((c) => !o.game.world.blocks.has(key(c.x, PART_PIECE[now!.yard!.part!] === 'dock' ? 0 : y.y, c.z)));
        const c = (free.length ? free : y.cols)[0]!;
        return [c.x + 0.5, (PART_PIECE[now!.yard!.part!] === 'dock' ? SEA_Y : y.y * CELL_H) + 0.02, c.z + 0.5];
      }
      case 'bread': {
        // (Slice 04e) The bread chain's next part: its first square still to build.
        const part = now?.bread?.part;
        if (!part || !breadPlan) return null;
        const cols = colsOf(breadPlan, part);
        const c = cols.find((q) => breadHas(q.x, q.z) !== BREAD_PIECE[part]) ?? cols[0]!;
        return [c.x + (part === 'field' && cols.length === 4 ? 1 : 0.5), breadPlan.y * CELL_H + 0.02, c.z + (part === 'field' && cols.length === 4 ? 1 : 0.5)];
      }
      case 'earn': {
        // (Home 30) What earns more in a wait: its first square still to build.
        const c = earnPlan?.cols.find((q) => lies(q.x, q.z) === null);
        return c ? [c.x + 0.5, earnPlan!.y * CELL_H + 0.02, c.z + 0.5] : null;
      }
      case 'pier': {
        if (pierRun === undefined) {
          const run = pierSearched.ask();
          if (run !== undefined) [pierRun, pierTop, pierWas] = [run, null, run];
        }
        const q = pierLeft()[0];
        return q ? [q.x + 0.5, q.y, q.z + 0.5] : null;
      }
    }
  };


  // ── the note and the pointer ──
  let step: Step | null = null;
  /** (Home 06b5) The step whose note is up now, or null. */
  const noteUp = (): string | null => (written && !note.hidden ? written.id : null);
  /** The step written on the note now (it follows `step` after the swap's pause). */
  let written: Step | null = null;
  let swapAt = 0;
  let targets: readonly Target[] = [];
  let looking: { ui: string } | null = null;
  let frames = 0;
  let last = performance.now();
  let now: Facts | null = null;
  let faulted = false;
  let ringFor: HTMLElement | null = null;
  let besideKey = '';
  /** (Home 36) The mission she has clicked: its steps speak, one at a time, till it is done or she lets it go. */
  let mission: { id: string; steps: readonly string[] } | null = null;
  /** (Slice 04b) The step whose hint she put away: not said again while it is the one wanted (its mission's click brings it back). */
  let tucked: string | null = null;
  /** (Slice 04b) The step wanted now, said or tucked. */
  let wanted: string | null = null;
  /** The note flies into its mission's line on the right, small, and is gone; that line glows a moment. */
  const flyAway = (): void => {
    const from = note.getBoundingClientRect();
    const host = parent();
    const to = o.tuckTo?.() ?? null;
    if (!host || from.width < 1) return;
    const hr = host.getBoundingClientRect();
    const copy = note.cloneNode(true) as HTMLElement;
    copy.removeAttribute('data-ui');
    copy.querySelector('[data-ui="tutor-tuck"]')?.remove();
    copy.setAttribute('aria-hidden', 'true');
    copy.classList.add('lc-tutor-flying');
    copy.style.cssText = `position:absolute;left:${Math.round(from.left - hr.left)}px;top:${Math.round(from.top - hr.top)}px;bottom:auto;translate:none;width:${Math.round(from.width)}px;margin:0;opacity:1;transition:none;pointer-events:none;transform-origin:0 0;`;
    root.append(copy);
    const t = to?.getBoundingClientRect();
    const dx = t ? t.left + t.width / 2 - (from.left + from.width / 2) : 0;
    const dy = t ? t.top + t.height / 2 - (from.top + from.height / 2) : -24;
    const k = t ? Math.max(0.15, Math.min(1, t.width / from.width)) : 0.9;
    const end = `translate(${(dx + (from.width * (1 - k)) / 2).toFixed(1)}px, ${(dy + (from.height * (1 - k)) / 2).toFixed(1)}px) scale(${k.toFixed(3)})`;
    const quiet = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const anim = copy.animate?.(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: end, opacity: 0.85, offset: 0.8 },
        { transform: end, opacity: 0 },
      ],
      { duration: quiet ? 1 : 520, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
    );
    const done = (): void => {
      copy.remove();
      if (!to) return;
      to.classList.remove('lc-missions-took');
      void to.offsetWidth;
      to.classList.add('lc-missions-took');
    };
    if (anim) anim.onfinish = done;
    else done();
  };
  tuck.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!written) return;
    // (Look 04) On a phone a note only to be read has no Next: its cross is read as one.
    if (touchLook() && written.kind === 'read') return void next.click();
    // (Home 36) A mission's note put away: the mission is let go of. The start's own hint waits in its line on the right.
    if (mission) mission = null;
    else tucked = written.id;
    flyAway();
    written = null;
    note.classList.remove('lc-tutor-in');
    note.hidden = true;
    point();
  });

  next.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!written) return;
    progress.taught.add(written.id);
    save();
    frames = 0;
  });

  const hide = (n: HTMLElement): void => {
    if (!n.hidden) n.hidden = true;
  };
  const place = (n: HTMLElement, x: number, y: number): void => {
    n.hidden = false;
    n.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  /** The hand's size on the page: asked once a second (it changes with the screen, not from frame to frame). */
  let fingerWide = 0, fingerAt = -Infinity;
  const fingerSize = (): number => {
    const t0 = performance.now();
    if (t0 - fingerAt > 1000 || fingerWide === 0) [fingerWide, fingerAt] = [finger.offsetWidth, t0];
    return fingerWide || 56;
  };
  /** (Platform 33) What shows of what is pointed at, looked for ten times a second, not every frame (and again as soon as it is off the page). */
  const found = new Map<string, { n: HTMLElement | null; until: number }>();
  const shown = (sel: string): HTMLElement | null => {
    const t0 = performance.now(), had = found.get(sel);
    if (had && t0 < had.until && had.n?.isConnected !== false && !had.n?.hidden) return had.n;
    if (found.size > 40) found.clear();
    const n = visible(sel);
    found.set(sel, { n, until: t0 + 100 });
    return n;
  };
  const ringAt = (n: HTMLElement, r0: DOMRect, on = ring): void => {
    const r = stillBox(n);
    place(on, r.left - r0.left - 4, r.top - r0.top - 4);
    on.style.width = `${Math.round(r.width + 8)}px`;
    on.style.height = `${Math.round(r.height + 8)}px`;
    if (on !== ring) on.style.borderRadius = '14px';
    else if (ringFor !== n) {
      ringFor = n;
      const round = getComputedStyle(n).borderRadius;
      ring.style.borderRadius = !round || round === '0px' ? '12px' : `calc(${round.split(' ')[0]} + 4px)`;
    }
  };
  /** The hand's fingertip at the element: on its top from above when it is low on the screen, else on its bottom from below. */
  /** How far the note steps up out of the hand's way (px). */
  let lift = 0;
  /**
   * (Home 41) The hand at a piece on the bar stands over the drawers' tabs: the first whose name it would cover moves aside
   * (and those after it), where the row has the room; back as the hand goes. `x`: the hand's middle on the page; null: no hand.
   */
  /** Moved by `translate`: their places in the bar (and its width) stay, so what is measured here never moves with them. */
  let aside: HTMLElement[] = [], pushed = 0;
  /** What the hand is on in the bar this frame (several are tried in one frame, the last one stands). */
  const inBar: { hand: { n: HTMLElement; x: number; size: number } | null } = { hand: null };
  const barHand = (): typeof inBar.hand => inBar.hand;
  const tabsAside = (n: HTMLElement | null, x = 0, size = 0): void => {
    const row = n && !touchLook() ? n.closest('.lc-row')?.closest('.lc-tray')?.querySelector<HTMLElement>('.lc-tabs') : null;
    const tabs = row ? [...row.querySelectorAll<HTMLElement>('.lc-tab')].filter((b) => b.offsetWidth > 0) : [];
    let from = tabs.length, push = 0;
    if (row && tabs.length) {
      const last = tabs[tabs.length - 1]!, base = last.offsetParent === row ? 0 : row.offsetLeft, at = (b: HTMLElement): number => b.offsetLeft - base;
      const mid = x - row.getBoundingClientRect().left;
      const hit = tabs.findIndex((b) => at(b) + b.offsetWidth - TAB_PAD > mid - size / 2 && at(b) + TAB_PAD < mid + size / 2);
      const by = hit < 0 ? 0 : Math.ceil(mid + size / 2 - at(tabs[hit]!));
      if (by > 0 && at(last) + last.offsetWidth + by <= row.clientWidth) [from, push] = [hit, by];
    }
    // (The same but for a pixel or two: the bar and the hand breathe.)
    if (aside.length === tabs.length - from && aside[0] === tabs[from] && Math.abs(push - pushed) < 3) return;
    const now = tabs.slice(from);
    for (const b of aside) if (!now.includes(b)) b.style.translate = '';
    for (const b of now) b.style.translate = `${push}px`;
    [aside, pushed] = [now, push];
  };
  const handAt = (n: HTMLElement, r0: DOMRect): void => {
    const r = stillBox(n);
    const size = fingerSize();
    const x = r.left - r0.left + r.width / 2;
    const up = r.top + r.height / 2 < r0.top + r0.height * 0.5;
    const y = up ? r.bottom - r0.top - 2 : r.top - r0.top + 2;
    finger.classList.toggle('lc-guide-hand-up', up);
    // (Pointing down at the bar below the note: the note steps up out of the hand's way.)
    const nr = stillBox(note);
    lift = !up && r.top >= nr.top - 4 && x + r0.left > nr.left - size && x + r0.left < nr.right + size ? size + 4 : 0;
    // (The fingertip is at (0.475, 0.95) of the drawing; drawn upside down when pointing up: ../../tutorial.ts.)
    place(finger, x - size * 0.475, up ? y + size * 0.02 : y - size * 0.95);
    inBar.hand = up ? null : { n, x: x + r0.left, size: size * 0.8 };
  };
  /** (Sea 46) The hand's fingertip on a thing in the town, from above (from below where the top of the screen is too near). */
  const handOver = (x: number, y: number, h: number): void => {
    inBar.hand = null;
    const size = fingerSize(), up = y < size + 70 && y < h / 2;
    finger.classList.toggle('lc-guide-hand-up', up);
    place(finger, x - size * 0.475, up ? y + size * 0.02 : y - size * 0.95);
  };
  /** The hand is on a thing in the town now (the note keeps clear of it). */
  let inTown = false;
  /** A few words over the hand, inside the screen. */
  let saidWide = 0;
  const sayOver = (words: string, at: { x: number; y: number }, w: number): void => {
    if (handSays.textContent !== words || handSays.hidden) {
      handSays.textContent = words;
      handSays.hidden = false;
      saidWide = handSays.offsetWidth;
    }
    const size = fingerSize(), up = finger.classList.contains('lc-guide-hand-up');
    place(handSays, Math.max(8, Math.min(w - saidWide - 8, at.x - saidWide / 2)), up ? at.y + size + 16 : at.y - size - 44);
  };
  const point = (): void => {
    const host = parent();
    // One note at a time (Home 05c): while the guide's note is up, the brush's own tip (the length stepper's
    // hint, Free build's) is not shown. The switch is this class, which only an Empire's guide ever sets.
    // (Platform 33: written only when it changes. A browser takes the same class written again for a change of the page.)
    const says = !!written && !note.hidden && note.classList.contains('lc-tutor-in');
    if (host && host.classList.contains('lc-guide-says') !== says) host.classList.toggle('lc-guide-says', says);
    // (Home 41) "Click the shipyard": clicked, its card is open. The note and its hand stand aside while it is.
    const aside = targets.some((t) => 'world' in t && t.world === 'yard') && !!host?.querySelector('.lc-yard-card:not([hidden])');
    if (note.classList.contains('lc-tutor-aside') !== aside) note.classList.toggle('lc-tutor-aside', aside);
    if (!host || !written || aside || note.hidden || !note.classList.contains('lc-tutor-in')) {
      hide(ring);
      hide(finger);
      hide(handSays);
      tabsAside(null);
      ghost.style.display = 'none';
      away.show(null, 0, 0);
      if (host?.classList.contains('lc-guide-marks')) host.classList.remove('lc-guide-marks');
      return;
    }
    const r0 = canvasBox(host);
    lift = 0;
    marks = [];
    inBar.hand = null;
    let ringOn = false, handOn = false, ghostOn = false, topOn = false, thirdOn = false, partOn = 0, plotOn = false;
    awayTo = null;
    /** The thing of the town pointed at, on the screen: the hand's, unless a piece is to be picked first. */
    let there: { x: number; y: number } | null = null;
    let past: { x: number; y: number } | null = null;
    for (const target of targets) {
      if ('ui' in target) {
        const n = shown(target.ui);
        if (!n) continue;
        if (touchLook() && !shownInRow(n)) break;
        ringAt(n, r0);
        ringOn = true;
        handAt(n, r0);
        handOn = true;
        break;
      }
      if ('over' in target) {
        const n = shown(target.over);
        if (!n) continue;
        // (Home 41) Its tag rides on a thing past the screen's edge: not the hand, but the arrow to that thing (the next target).
        const q = n.getBoundingClientRect(), mx = (q.left + q.right) / 2 - r0.left, my = (q.top + q.bottom) / 2 - r0.top;
        if (mx < 12 || my < 12 || mx > r0.width - 12 || my > r0.height - 12) continue;
        handAt(n, r0);
        handOn = true;
        break;
      }
      const p = worldPoint(target.world);
      if (!p) continue;
      const [x, y] = o.worldToScreen(p);
      if (!(x > 20 && y > 60 && x < r0.width - 20 && y < r0.height - 20)) {
        if (!past) {
          past = { x, y };
          awayTo = p;
        }
        continue;
      }
      const sq =
        target.world === 'spot' ? spot
        : target.world === 'beside' ? beside
        : target.world === 'claim' ? (claimAt ?? null)
        : target.world === 'near' || target.world === 'near-works' ? findHelps(target.world)
        : target.world === 'second' ? (beside ?? onTop)
        : target.world === 'plot' ? plot
        : target.world === 'pier' ? (pierInSight() ? (pierLeft()[0] ?? null) : null)
        : null;
      const corners = (q: P2 & { y: number }): string => ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([ax, az]) => o.worldToScreen([q.x + ax, q.y + 0.02, q.z + az])).map(([cx, cy]) => `${cx.toFixed(1)},${cy.toFixed(1)}`).join(' ');
      // (Home 36, seed 12) The square to claim from takes the click as it is drawn: a rise of dark ground before it caught the ray,
      // and the House was refused as too dark.
      if (target.world === 'claim' && claimAt) marks.push({ x: claimAt.x, z: claimAt.z, top: claimAt.y, cell: key(claimAt.x, Math.round(claimAt.y / CELL_H), claimAt.z), piece: 'house' });
      if ((target.world === 'near' || target.world === 'near-works') && sq) marks.push({ x: sq.x, z: sq.z, top: sq.y, cell: key(sq.x, Math.round(sq.y / CELL_H), sq.z), piece: 'house' });
      // (Home 41: the pier's too. The beach lies over the lower half of the first one, and a click there said "open water".)
      if (target.world === 'pier' && sq) for (const q of pierLeft()) marks.push({ x: q.x, z: q.z, top: q.y, cell: key(q.x, 0, q.z), piece: 'dock' });
      // (Both squares for the second Block: beside the house, and its top.)
      if (target.world === 'second' && beside && onTop) {
        attr(square2, 'data-square', 'top');
        attr(square2, 'points', corners(onTop));
        topOn = true;
      }
      // (Sea 16: the pier's other squares still to build.)
      if (target.world === 'pier' && pierInSight()) {
        const [, b, c] = pierLeft();
        if (b) {
          attr(square2, 'data-square', 'pier');
          attr(square2, 'points', corners(b));
          topOn = true;
        }
        if (c) {
          attr(square3, 'points', corners(c));
          thirdOn = true;
        }
      }
      // (Slice 04) The shipyard's next part: all its squares still to build, pale on the ground.
      if (target.world === 'part' && yardPlan && now?.yard?.part) {
        const part = now.yard.part, yp = yardPlan.parts[part];
        const dockish = PART_PIECE[part] === 'dock';
        const top = dockish ? SEA_Y : yp.y * CELL_H;
        let i = 0;
        for (const c of yp.cols) {
          if (i >= partSquares.length) break;
          // (Its square lies on what stands of it: a house's next storey.)
          let up = 0;
          while (up < PART_OF[part].storeys && o.game.world.blocks.has(key(c.x, (dockish ? 0 : yp.y) + up, c.z))) up++;
          if (up >= PART_OF[part].storeys) continue;
          const lift = up * CELL_H;
          attr(partSquares[i]!, 'points', corners({ x: c.x, z: c.z, y: top + lift }));
          attr(partSquares[i]!, 'data-square', 'part');
          marks.push({ x: c.x, z: c.z, top: top + lift, cell: key(c.x, dockish ? 0 : yp.y + up, c.z), piece: PART_PIECE[part], yard: true });
          partSquares[i]!.style.display = '';
          i++;
        }
        partOn = i;
        ghostOn = i > 0;
        there = { x, y };
        break;
      }
      // (Slice 04e) The bread chain's next part: its squares still to build, pale on the ground.
      if (target.world === 'bread' && breadPlan && now?.bread?.part) {
        const part = now.bread.part;
        let i = 0;
        for (const c of colsOf(breadPlan, part)) {
          if (i >= partSquares.length || breadHas(c.x, c.z) === BREAD_PIECE[part]) continue;
          attr(partSquares[i]!, 'points', corners({ x: c.x, z: c.z, y: breadPlan.y * CELL_H }));
          attr(partSquares[i]!, 'data-square', 'part');
          marks.push({ x: c.x, z: c.z, top: breadPlan.y * CELL_H, cell: key(c.x, breadPlan.y, c.z), piece: BREAD_PIECE[part] });
          partSquares[i]!.style.display = '';
          i++;
        }
        partOn = i;
        ghostOn = i > 0;
        there = { x, y };
        break;
      }
      // (Home 30) What earns more in a wait: the same, its squares pale on the ground.
      const wanted = target.world === 'earn' && earnPlan ? { cols: earnPlan.cols, y: earnPlan.y, piece: EARNER_PIECE[earnPlan.kind] } : null;
      if (wanted) {
        const { piece, y: ground } = wanted;
        let i = 0;
        for (const c of wanted.cols) {
          if (i >= partSquares.length || lies(c.x, c.z) !== null) continue;
          attr(partSquares[i]!, 'points', corners({ x: c.x, z: c.z, y: ground * CELL_H }));
          attr(partSquares[i]!, 'data-square', 'part');
          marks.push({ x: c.x, z: c.z, top: ground * CELL_H, cell: key(c.x, ground, c.z), piece });
          partSquares[i]!.style.display = '';
          i++;
        }
        partOn = i;
        ghostOn = i > 0;
        there = { x, y };
        break;
      }
      // (Slice 04f) The orchard: every tree's own square pale on the plot, two apart as the orchard needs, the next one
      // marked as before (its square breathes, the hand on it).
      if (target.world === 'plot' && plot) {
        let i = 0;
        for (const q of [plot, ...plotLeft]) {
          marks.push({ x: q.x, z: q.z, top: q.y, cell: key(q.x, Math.round(q.y / CELL_H), q.z), piece: 'tree' });
          if (q === plot || i >= partSquares.length) continue;
          attr(partSquares[i]!, 'points', corners(q));
          attr(partSquares[i]!, 'data-square', 'plot');
          partSquares[i]!.style.display = '';
          i++;
        }
        partOn = i;
        plotOn = true;
      }
      if (sq) {
        const c = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([ax, az]) => o.worldToScreen([sq.x + ax, sq.y + 0.02, sq.z + az]));
        attr(square, 'points', c.map(([cx, cy]) => `${cx.toFixed(1)},${cy.toFixed(1)}`).join(' '));
        ghostOn = true;
      }
      there = { x, y };
      break;
    }
    // Nothing of the interface pointed at: the thing the note is about is ringed.
    const look = ringOn || !looking ? null : shown(looking.ui);
    if (look && (!touchLook() || shownInRow(look))) {
      ringAt(look, r0);
      ringOn = true;
      // (The piece to pick, or the button to press, while the ground is marked: the hand at it too.)
      if (!handOn) {
        handAt(look, r0);
        handOn = true;
      }
    }
    if (!handOn && there) {
      handOver(there.x, there.y, r0.height);
      handOn = true;
    }
    const words = there && handOn && !looking ? (written.hand?.(now!) ?? '') : '';
    if (words) sayOver(words, there!, r0.width);
    else hide(handSays);
    // (Nor before there is anything to point at: her boat still sliding down the beach.)
    note.classList.toggle('lc-tutor-by-hand', !!words || (!!written.hand && (!handOn || !there) && !past));
    inTown = !!there && !ringOn;
    away.show(handOn ? null : past, r0.width, r0.height);
    // (Look 04: a tag over the squares she is to fill takes no tap from them: ../phone/phone.css.)
    host.classList.toggle('lc-guide-marks', ghostOn || partOn > 0);
    attr(ring, 'data-kind', look ? 'look' : 'tap');
    if (!ringOn) hide(ring);
    if (!handOn) {
      hide(finger);
      lift = 0;
    }
    const hand = handOn ? barHand() : null;
    if (hand) tabsAside(hand.n, hand.x, hand.size);
    else tabsAside(null);
    const liftCss = lift > 0 && note.classList.contains('lc-tutor-in') ? `-50% -${lift}px` : '';
    if (note.style.translate !== liftCss) note.style.translate = liftCss;
    ghost.style.display = ghostOn ? '' : 'none';
    square2.style.display = topOn ? '' : 'none';
    square3.style.display = thirdOn ? '' : 'none';
    for (let i = partOn; i < partSquares.length; i++) partSquares[i]!.style.display = 'none';
    // (The first square of the old three stays hidden while a part is drawn; the orchard's next square stays with the rest.)
    if (partOn > 0 && !plotOn) square.style.display = 'none';
    else square.style.display = '';
  };

  const write = (s: Step, f: Facts): void => {
    // (Look 04) On a phone the step is one line of five words at most (../phone/hint.ts).
    const words = (touchLook() ? phoneHint(s, f) : null) ?? s.text(f);
    if (text.textContent !== words) text.textContent = words;
    if (next.hidden !== (s.kind !== 'read')) next.hidden = s.kind !== 'read';
    attr(note, 'data-step', s.id);
    targets = s.point?.(f) ?? [];
    looking = typeof s.look === 'function' ? s.look(f) : (s.look ?? null);
  };

  // (Home 06b5) The fire's own square is the fire's: a tap anywhere on it (its ground, its flames, a piece an old
  // save left there) is a tap on the fire, never a piece laid there, whatever is in hand (../gate.ts refuses the
  // square to a run). While the note asks for the fire, a tap a little off it (by the hand) is the fire's too,
  // and builds it up (../fire.ts `asked`). Before, every tap under the arrow laid the House in hand behind it.
  const fireSquare = (): TapTarget[] => {
    const f = o.source.fire;
    const p = firePoint(o.stage);
    if (!f || !p) return [];
    const fx = Math.floor(f.x), fz = Math.floor(f.z);
    const ground = level(fx, fz) * CELL_H;
    const top = Math.max(p.y, ground + 1);
    const asked = noteUp() === 'fire';
    return [
      {
        hit: (o2, d) => hitBox(o2, d, { x: fx, y: ground, z: fz }, { x: fx + 1, y: top, z: fz + 1 }),
        act: () => void fireTapped(o.stage),
        ...(asked ? { near: { at: { x: p.x, y: p.y + 0.15, z: p.z }, px: 26 } } : {}),
      },
    ];
  };
  offs.push(addTapTargets(o.stage, fireSquare));
  /** The fire's square as the tap sees it (one box), with the hand's point while its note is up. */
  const overFire = (origin: readonly [number, number, number], dir: readonly [number, number, number], x: number, y: number): boolean => {
    const t = fireSquare()[0];
    if (!t) return false;
    if (t.hit({ x: origin[0], y: origin[1], z: origin[2] }, { x: dir[0], y: dir[1], z: dir[2] }) !== null) return true;
    if (!t.near) return false;
    const [sx, sy] = o.worldToScreen([t.near.at.x, t.near.at.y, t.near.at.z]);
    return Math.hypot(x - sx, y - sy) <= (t.near.px ?? 0) + NEAR_PX;
  };

  /** (Slice 04) The town's size when the Orchard's plot was last pencilled for the empty stall. */
  let penKey = -1;
  const api: Guide = {
    el: root,
    asking: noteUp,
    overFire,
    markedAt(origin, dir, item) {
      // (Only while the squares are drawn: the note up, the ghost shown.)
      if (ghost.style.display === 'none') return null;
      let best: CellKey | null = null, bestT = Infinity;
      for (const m of marks) {
        if (m.piece !== item || !(dir[1] < -1e-3)) continue;
        const t = (m.top - origin[1]) / dir[1];
        const x = origin[0] + dir[0] * t, z = origin[2] + dir[2] * t;
        if (t > 0 && t < bestT && x >= m.x && x < m.x + 1 && z >= m.z && z < m.z + 1) [bestT, best] = [t, m.cell];
      }
      // (Home 41) A thumb beside a square means that square: on a phone one is a dozen pixels high.
      if (best === null && touchLook() && dir[1] < -1e-3) {
        let near: number = THUMB;
        for (const m of marks) {
          if (m.piece !== item) continue;
          const t = (m.top - origin[1]) / dir[1];
          const [ax, ay] = o.worldToScreen([origin[0] + dir[0] * t, m.top, origin[2] + dir[2] * t]), [bx, by] = o.worldToScreen([m.x + 0.5, m.top, m.z + 0.5]);
          const d = Math.hypot(ax - bx, ay - by);
          if (t > 0 && d <= near) [near, best] = [d, m.cell];
        }
      }
      return best;
    },
    partRun(origin, dir, item) {
      const at = api.markedAt(origin, dir, item);
      const part = now?.yard?.part;
      if (at === null || !part || !yardPlan || !marks.some((m) => m.yard && m.cell === at)) return null;
      const yp = yardPlan.parts[part];
      const storeys = PART_OF[part].storeys;
      const out: CellKey[] = [];
      for (let k = 0; k < storeys; k++)
        for (const c of yp.cols) {
          const cell = PART_PIECE[part] === 'dock' ? key(c.x, 0, c.z) : key(c.x, yp.y + k, c.z);
          if (!o.game.world.blocks.has(cell)) out.push(cell);
        }
      return out.length ? out : null;
    },
    frame(map) {
      const host = parent();
      if (!host || faulted) return;
      const t0 = performance.now();
      if (frames++ % EVERY === 0) {
        const dt = Math.min(1, (t0 - last) / 1000);
        last = t0;
        try {
          now = facts();
          // The marked squares are looked for again as the town and the hand change.
          if (spot && !written?.point?.(now).some((x) => 'world' in x && x.world === 'spot')) spot = null;
          const key2 = `${o.game.world.blocks.size}|${o.game.world.floors.size}|${now.inHand}|${now.plot}`;
          if (key2 !== besideKey) {
            besideKey = key2;
            pierRun = undefined;
            claimAt = undefined;
            helpsAt.clear();
            beside = null;
            onTop = null;
            plot = null;
          }
          // (Platform 07) Put away with the interface (a job, a fight, a film) or at a helm, nothing is read: the
          // note keeps its place and its time, and a chapter's card waits until she is left.
          const away = outOfSight({ map, hud: host.classList.contains('lc-hud-hidden'), helm: now.atHelm });
          const r = off ? { step: null, changed: false } : advance(STEPS, now, progress, dt, { paused: away, speaks: speaksOf });
          step = r.step;
          if (r.changed) save();
          // (Home 36) The mission she clicked speaks; only a danger speaks over it. Done, it is ticked in the Missions and
          // nothing follows: the next one waits for her click.
          if (mission && missionOver(now, mission.id)) mission = null;
          if (mission && !away && step?.says !== 'danger') step = missionStep(STEPS, mission.steps, now);
          // (Slice 04b) A tucked hint stays put away while its step is the one wanted; the next one is said again.
          wanted = step?.id ?? null;
          if (tucked && (progress.taught.has(tucked) || (step && step.id !== tucked && !STEPS.find((x) => x.id === tucked)?.when(now)))) tucked = null;
          // (Slice 04) "Grow something for it": the Orchard's plot is pencilled on the ground beside her stall, the
          // pale ghost of where it fits, as the note comes up (once a town change; she may pencil another herself).
          if (step?.id === 'stall-empty' && pencilOn(o.stage)?.entry !== 'orchard' && penKey !== o.game.world.blocks.size) {
            // (Slice 04b) Beside the stall it is for (wherever she put it), so its apples reach it: once the rules see it.
            const stallAt = empire().producers().find((p) => p.kind === 'stall')?.at;
            if (stallAt !== undefined) {
              penKey = o.game.world.blocks.size;
              pencilEntry(o.stage, 'orchard', stallAt);
            }
          }
        } catch (error) {
          // The guide never stops the game: a fault here is reported once and the guide goes quiet.
          console.error('lights: the guide failed', error);
          faulted = true;
          note.hidden = true;
          point();
          return;
        }
        // The note sits just above the tray, wherever the tray is on this screen.
        // (On a narrow screen the length stepper stands over the tray's end: the note goes above that too.)
        const tr = o.tray()?.el.getBoundingClientRect();
        if (tr && tr.height > 0) {
          const hr = host.getBoundingClientRect();
          let top = tr.top;
          const stepper = visible('[data-ui="length"]')?.getBoundingClientRect();
          const half = Math.min(350, hr.width - 32) / 2;
          if (stepper && stepper.left < hr.left + hr.width / 2 + half && stepper.right > hr.left + hr.width / 2 - half) top = Math.min(top, stepper.top);
          // (Home 06b5) A row the tray opens over itself (the House's kinds, the colours) is the tray's too: a note
          // of two lines lay over the House's kinds. It goes above whichever is open under it.
          for (const pop of document.querySelectorAll<HTMLElement>('.lc-pop')) {
            if (pop.hidden || pop.closest('[hidden]') || pop.offsetParent === null) continue;
            const r = pop.getBoundingClientRect();
            if (r.height > 0 && r.top < top && r.bottom > top - 160 && r.left < hr.left + hr.width / 2 + half && r.right > hr.left + hr.width / 2 - half) top = r.top;
          }
          // (Home 06b5, seed 12 timed) Nor over its own marked square: the House's square just above the tray lay
          // under the note, and the tap meant for it fell on the note. The note goes above the square.
          if (ghost.style.display !== 'none') {
            const nh = note.offsetHeight || 50;
            // (Sea 34) Every pale square the guide draws: a part's squares too (the yard's next part, the orchard).
            for (const s of [square, square2, square3, ...partSquares]) {
              if (s.style.display === 'none' || !s.getAttribute('points')) continue;
              const r = s.getBoundingClientRect();
              if (r.height > 0 && r.bottom > top - 8 - nh && r.top < top && r.left < hr.left + hr.width / 2 + half && r.right > hr.left + hr.width / 2 - half) top = Math.min(top, r.top - 4);
            }
            // The hand over that square stays in sight too.
            const a = finger.hidden || !inTown ? null : finger.getBoundingClientRect();
            if (a && a.height > 0 && a.bottom > top - 8 - nh && a.top < tr.top && a.left < hr.left + hr.width / 2 + half && a.right > hr.left + hr.width / 2 - half) top = Math.min(top, a.top - 4);
          }
          note.style.bottom = `${Math.round(hr.bottom - top + 8)}px`;
        }
      }
      const away = outOfSight({ map, hud: host.classList.contains('lc-hud-hidden'), helm: atHelm() });
      const want = away || (step && step.id === tucked) ? null : step;
      if (want !== written) {
        // The old note leaves; the new one comes after a breath.
        if (written && note.classList.contains('lc-tutor-in')) {
          note.classList.remove('lc-tutor-in');
          swapAt = t0 + SWAP_MS;
        }
        if (t0 >= swapAt) {
          written = want;
          if (written && now) {
            note.classList.toggle('lc-tutor-by-hand', !!written.hand);
            write(written, now);
            note.hidden = false;
            void note.offsetWidth;
            note.classList.add('lc-tutor-in');
          } else note.hidden = true;
        }
      } else if (written && now && frames % EVERY === 1) write(written, now);
      point();
    },
    first() {
      try {
        return off ? null : firstThing(STEPS, now ?? facts());
      } catch {
        return null;
      }
    },
    card() {
      try {
        return now && !faulted ? cardLine(now) : null;
      } catch {
        return null;
      }
    },
    open() {
      try {
        return faulted ? null : openStops(now ?? facts());
      } catch (error) {
        console.error('lights: the missions could not be read', error);
        return null;
      }
    },
    isDone(id) {
      try {
        return !faulted && todoDone(now ?? facts(), id);
      } catch {
        return false;
      }
    },
    showYard() {
      const f = now ?? facts();
      const ok = mission?.id === 'yard-next' || api.show(['yard-next'], 'yard-next');
      const part = f.yard?.part;
      const cols = part && yardPlan ? yardPlan.parts[part].cols : [];
      const cam = o.camera?.pose();
      if (ok && cam && cols.length) {
        const mx = cols.reduce((a, c) => a + c.x + 0.5, 0) / cols.length, mz = cols.reduce((a, c) => a + c.z + 0.5, 0) / cols.length;
        o.camera!.turn({ yaw: cam.yaw, pitch: cam.pitch, target: [mx, 1, mz] });
      }
      return ok;
    },
    show(ids, id) {
      try {
        tucked = null;
        frames = 0;
        if (id !== undefined && mission?.id === id) {
          mission = null;
          return true;
        }
        const f = now ?? facts();
        const s = missionStep(STEPS, ids, f);
        if (!s) return false;
        // (The guided part's own step: its note only comes back.)
        mission = speaksOf(s) ? null : { id: id ?? s.id, steps: ids };
        return true;
      } catch (error) {
        console.error('lights: a to-do could not be shown', error);
        return false;
      }
    },
    letGo() {
      if (!mission) return;
      mission = null;
      frames = 0;
    },
    saw(what) {
      seen.add(what);
      // (Kept with the save: its line in the Missions is done for good.)
      if (!progress.taught.has(what)) {
        progress.taught.add(what);
        save();
      }
      try {
        if ((now ?? facts()).orchards > 0) seen.add('almanac-more');
      } catch {
        // (Nothing more to mark.)
      }
      frames = 0;
    },
    calling: () => (off || faulted ? null : wanted),
    sells: () => (now?.orchards ?? 0) > 0 && !!empire().served?.().some((s) => s.kind === 'stall' || s.kind === 'shop'),
    almanacDue() {
      if (progress.taught.has('almanac') || progress.taught.has('house-2')) return true;
      try {
        const f = now ?? facts();
        return f.shapes > 0 || (f.houses ?? 0) >= 2;
      } catch {
        return false;
      }
    },
    again() {
      const ch = empire().chapter;
      for (const s of STEPS) if (s.chapter >= ch) progress.taught.delete(s.id);
      off = false;
      progress.showing = null;
      frames = 0;
      save();
    },
    get off() {
      return off;
    },
    setOff(v) {
      off = v;
      if (v) progress.showing = null;
      frames = 0;
      save();
    },
    debug: () => ({ step: written?.id ?? null, text: written && !note.hidden ? text.textContent : null, taught: [...progress.taught], off, pier: pierRun ? { run: pierRun, seen: pierSight?.seen ?? null, at: (yaw: number, pitch: number) => pierSeen(pierRun!, { yaw, pitch }) } : null }),
    dispose() {
      for (const f of offs) f();
      parent()?.classList.remove('lc-guide-says');
      root.remove();
    },
  };
  return api;
}
