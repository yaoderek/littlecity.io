// The guide (docs/lights/requests/guide.md): a gentle hand that teaches Empire by doing, one thing at a time.
// Owner: Guide.
//
//   one small paper note, in one calm place just above the tray (the goal pill's family: its size and type)
//   ┌────────────────────────────────────────────┐
//   │ The House is in your hand. Tap the marked  │        and a pointer at the exact thing to touch:
//   │ ground to put up a roof.                   │          a soft ring on a thing of the interface,
//   └────────────────────────────────────────────┘          a small ink arrow over a thing in the town,
//   ┌ Blocks ┊ Auto [House] Tower …              ┐          a marked square of ground for the first roof
//
// Nothing is dimmed and play is never stopped: the note waits, and passes the moment the player does the
// thing by any route. What to say comes from the rules' state (./steps.ts), never a script. What has been
// taught is kept in the empire's save (`state.guide`); Empire's menu shows it again or hides it.

import { CELL_H, colKey, columnIndex, inColumnBounds, key, keyX, keyY, keyZ, SEA_Y, type CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { Game } from '@/app/game';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { contentOf } from '@/empire/lights/shared/content';
import firstShape from '@/life/lights/home/first-shape/first-shape.rules';
import { flagOn } from '@/life/lights/flag.system';
import { settlersOn } from '@/life/lights/settlers.system';
import { firePoint, fireTapped } from '@/life/lights/shore/fire';
import { addTapTargets, NEAR_PX, type TapTarget } from '@/life/lights/taps';
import { hitBox } from '@/life/lights/shore/ground';
import { duskOn } from '@/life/lights/shore/firepool.system';
import { promisedOn } from '@/life/lights/shore/lantern.system';
import { pencilOn, plotTrees, setPlotHidden } from '@/life/lights/shore/pencil';
import { ripeTop } from '@/life/lights/ripe.system';
import { holdDawn } from '@/life/lights/shore/runon';
import promisedRules from '@/life/lights/shore/promised.rules';
import { el } from '../../dom';
import type { Empire, Wish } from '../api';
import { goldHere } from '../count';
import { kindName } from '../words';
import { tapped, type Tapped } from './answer';
import { flagOffered, flagShort } from './offer';
import { flagSpot, roofSpot, type P2 } from './spot';
import { atHelm, onAtHelm } from '@/life/lights/at-helm/at-helm';
import { columnTops, herRunsJob, lieAt, pierSearch, pierTown, runInSight, type Job, type PierView } from '@/life/lights/sea/pier-run';
import { findsOf } from '@/life/lights/finds/finds';
import { raidSayingOf } from '@/life/lights/raid/kept';
import { seaOf } from '@/life/lights/sea/show';
import { townsOf } from '@/life/lights/towns/show';
import { todoDone, todoRows, type TodoRow } from './todo';
import { advance, cardLine, dawnWaits, FLAG_HUSH, firstThing, keptOf, outOfSight, progressFrom, promisedSaid, STEPS, type Facts, type Seen, type Step, type Target } from './steps';
import './guide.css';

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
   * or (while the note asks for the fire) close enough under the arrow. The interface shows no piece's preview there.
   */
  overFire(origin: readonly [number, number, number], dir: readonly [number, number, number], x: number, y: number): boolean;
  /**
   * (Home 06b3) A wish's picture was tapped: the rules are asked what answers it (./answer.ts). With a `note`
   * the guide says it and points (the piece on the bar, then a marked square); without, the caller opens the
   * almanac at `entry`.
   */
  asked(w: Pick<Wish, 'home' | 'good' | 'at'>): Tapped;
  /** (Home 06b) The goal card's line from the first sale to the Flag (./steps.ts cardLine), or null: the rules' words. */
  card(): string | null;
  /** (Home 09) The logbook's To do now (./todo.ts): the card's line first, then the story's next stops. */
  todo(): TodoRow[];
  /** (Home 09) Whether a to-do (a row's id) is done now. */
  isDone(id: string): boolean;
  /**
   * (Home 09) A to-do's line was tapped: the note says that step and points where it is done (the marked
   * square, or the piece on the bar), as a wish's tap does, for a while or until it is done. False: none of
   * its steps can point now.
   */
  show(steps: readonly string[]): boolean;
  /** "Show the guide again": from the chapter being played. */
  again(): void;
  /** "Hide tips". */
  readonly off: boolean;
  setOff(off: boolean): void;
  /** What is on it (tests, the console). */
  debug(): { step: string | null; text: string | null; taught: string[]; off: boolean; pier?: { run: P2[]; seen: boolean | null; at(yaw: number, pitch: number): boolean } | null };
  dispose(): void;
}

/** The first night's spars at landfall (the rules' FIRE_NIGHT.spars). */
const SPARS = 5;
/** (Home 06a) A settler this near where she stepped ashore is still on the sand (columns). */
const SAND = 5;
/** The steps are looked at again every this many frames. */
const EVERY = 12;
/** A note leaves, and the next comes, over this long (ms): never a jump. */
const SWAP_MS = 380;
/** (Home 09) A tapped to-do's note stays this long (ms), unless it is done first. */
const PIN_MS = 12000;

const ARROW =
  '<svg viewBox="0 0 24 30" aria-hidden="true" focusable="false"><g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
  '<path class="lc-tutor-arrow-paper" d="M12.4 3.2c-.5 6.4-.3 12.6.1 19.6M5.6 16.8c2.4 2.6 4.8 5.6 6.9 9.4 1.6-3.8 3.6-7 6.2-9.8"/>' +
  '<path class="lc-tutor-arrow-ink" d="M12.4 3.2c-.5 6.4-.3 12.6.1 19.6M5.6 16.8c2.4 2.6 4.8 5.6 6.9 9.4 1.6-3.8 3.6-7 6.2-9.8"/></g></svg>';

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
  /** (Home 09) The note was tapped (not its Next): the logbook opens. */
  openLog?(): void;
  /**
   * (Sea 16c) The camera (../index.ts): its turn and tilt now, and a smooth turn to a pose looking at `target`
   * (world units). Her pier's squares hidden behind a roof from the view are brought into sight by it.
   */
  camera?: { pose(): PierView; turn(to: PierView & { target: Vec3 }): void };
}): Guide {
  const empire = o.empire;
  const text = el('span', { class: 'lc-tutor-text' });
  const next = el('button', { class: 'lc-tutor-next', attrs: { type: 'button', 'data-ui': 'tutor-next', hidden: '' }, text: t('Next') });
  const note = el('div', { class: 'lc-card lc-tutor-note', attrs: { 'data-ui': 'tutor-note', role: 'status', hidden: '' } }, [text, next]);
  const arrow = el('div', { class: 'lc-tutor-point', attrs: { 'data-ui': 'tutor-point', 'aria-hidden': 'true', hidden: '' }, html: ARROW });
  const ring = el('div', { class: 'lc-tutor-ring', attrs: { 'data-ui': 'tutor-ring', 'aria-hidden': 'true', hidden: '' } });
  // (Home 06b5) The bubble over the door a note calls "this door" (the wish she tapped), ringed as a tray piece is.
  const doorRing = el('div', { class: 'lc-tutor-ring', attrs: { 'data-ui': 'tutor-door', 'aria-hidden': 'true', hidden: '' } });
  const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ghost.setAttribute('class', 'lc-tutor-ghost');
  ghost.setAttribute('data-ui', 'tutor-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  const square = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  // (Home 05: the second Block's other square, the first roof's top.)
  const square2 = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  square2.setAttribute('data-square', 'top');
  // (Sea 16: a first pier's three squares in the water; the second and third.)
  const square3 = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  // (Home 06b5: four Garden squares asked for, four marked: the field's fourth.)
  const square4 = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  ghost.append(square, square2, square3, square4);
  ghost.style.display = 'none';
  // (Kept while the interface is put away, so that its note leaves softly by itself: frame(). At a helm, in a
  // fight or a film nothing is said, Platform 07.)
  const root = el('div', { class: 'lc-tutor', attrs: { 'data-ui': 'tutor', 'data-ui-keep': '' } }, [ghost, ring, doorRing, arrow, note]);
  next.addEventListener('pointerdown', (e) => e.stopPropagation());
  // (Home 09) The note is a way into the logbook: a tap on it (not on Next) opens it, and goes no further.
  note.addEventListener('pointerdown', (e) => o.openLog && e.stopPropagation());
  note.addEventListener('click', (e) => {
    if (!o.openLog || next.contains(e.target as Node)) return;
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
  const offs: (() => void)[] = [
    e0.on('discovered', (d) => {
      seen.add('discovered');
      discoveredAt ??= d.at;
    }),
    // A settlers' sail in sight, until they land.
    e0.on('boat', () => void seen.add('sail')),
    e0.on('settlers', () => void seen.delete('sail')),
    e0.on('blocks', (b) => void (b.why === 'felling' && seen.add('felled'))),
    e0.on('earned', (p) => void (p.why === 'gather' ? seen.add('gathered') : p.why === 'spar' ? seen.add('spar') : 0)),
    e0.on('relit', () => void seen.add('relit')),
    e0.on('traded', () => void seen.add('traded')),
    e0.on('raidEnded', (r) => void (r.burnt > 0 && seen.add('raidBurnt'))),
  ];
  const onClick = (ev: Event): void => {
    if (!(ev.target instanceof Element)) return;
    if (ev.target.closest('[data-ui="almanac-open"]')) seen.add('almanac');
    // (A spar tapped: somebody goes to fetch it; the step is done at the tap.)
    if (ev.target.closest('[data-ui="spar-hand"]')) seen.add('spar');
    // (Home 06b) A wish's picture tapped: the almanac opens at what would answer it (../wanted.ts).
    if (ev.target.closest('[data-ui="wish"]')) seen.add('wish');
    // (Home 06a4) The afternoon's invitation is passed by her own tap on the pencilled plot: its little
    // picture (which takes no click: the ground under it does) or the ground inside its outline.
    if (progress.showing === 'afternoon' && ev instanceof MouseEvent && onPlot(ev.clientX, ev.clientY)) seen.add('plot');
  };
  window.addEventListener('click', onClick, true);
  offs.push(() => window.removeEventListener('click', onClick, true));
  // Taken or left a helm: the steps are looked at again on the next frame (a card owed shows within a second).
  offs.push(onAtHelm(() => (frames = 0)));

  const parent = (): HTMLElement | null => root.parentElement;
  const visible = (sel: string): HTMLElement | null => {
    for (const n of parent()?.querySelectorAll<HTMLElement>(sel) ?? []) {
      if (n.closest('[hidden]')) continue;
      const r = n.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) return n;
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
  /**
   * The promised boat (Home 05d): the rules' word for where the promise stands, and the town's for where she
   * lies: until she is seen at anchor she is still coming (none where the rules are not loaded: a fake's).
   */
  const promisedNow = (e: Empire): Facts['promised'] => {
    try {
      const phase = contentOf(e, promisedRules)?.phase() ?? null;
      if (phase !== 'waits' && phase !== 'kept') return phase;
      // As she is drawn: still on her way to her anchor (or not yet made after a reload), nothing is said of her;
      // her people going ashore (the rules count them before they land), nothing is said of boats.
      const stepping = settlersOn(o.stage)?.skiffs.some((k) => k.phase === 'in' || k.phase === 'off') ?? false;
      return promisedSaid(phase, promisedOn(o.stage)?.phase ?? null, stepping);
    } catch {
      return null;
    }
  };
  const facts = (): Facts => {
    const e = empire();
    const specials = e.specials();
    const producers = e.producers();
    const stall = specials.find((s) => s.piece === 'stall');
    const stalls = producers.filter((p) => p.kind === 'stall');
    const earning = stalls.filter((p) => p.staffed && p.rate > 0).length;
    const flag = specials.find((s) => s.piece === 'flag');
    const raised = e.chapter > 2 || (e.chapter === 2 && e.goal.done - (e.people >= 12 ? 1 : 0) - (earning > 0 ? 1 : 0) > 0);
    const helm = atHelm();
    if (helm) seen.add('helm');
    if (o.asksOpen()) seen.add('asks');
    if (e.spars < SPARS) seen.add('spar');
    if (progress.showing === 'afternoon') {
      pencilFrom ??= o.game.world.blocks.size;
      if (o.game.world.blocks.size > pencilFrom) seen.add('plot');
    } else pencilFrom = null;
    const links = e.links();
    const ships = e.ships();
    // (Home 06b) The Flag's moment in this sitting: while the town gathers and the banner goes up, and for how
    // long it has been over since.
    const moment = flagOn(o.stage)?.phase ?? null;
    if (moment) {
      flagSeen = true;
      flagOver = null;
    } else if (flagSeen) flagOver ??= performance.now();
    const chained = e.knows('chain');
    // (Home 06b3) The tapped wish's note stands while the rules still give that answer, a minute at most.
    if (asking) {
      const r = answerOf(e, asking.w);
      if (!r.note || performance.now() - asking.since > ASKED_MS) asking = null;
      else asking.said = r.note;
    }
    const mill = specials.find((s) => s.piece === 'windmill');
    return {
      chapter: e.chapter,
      goalDone: e.goal.done,
      blocks: e.blocks,
      gold: e.gold,
      rate: e.rate,
      people: e.people,
      homes: e.homes,
      night: e.night,
      spars: e.spars,
      placed: placed(),
      shapes: shapes(e),
      found: shapes(e) + (e.knows('shape') || seen.has('discovered') ? 1 : 0),
      almanac: e.knows('almanac') || seen.has('almanac'),
      inHand: o.tray()?.inHand ?? null,
      fire: { level: e.fire.level, price: e.fire.price },
      stall: stall || stalls.length ? { price: stall?.price ?? 0, blocks: e.priceInBlocks('stall'), held: stall?.held ?? 0, built: stalls.length, earning } : null,
      knows: { people: e.knows('people'), orchard: e.knows('orchard'), gold: e.knows('gold'), buying: e.knows('buying'), chain: chained, wish: e.knows('wish'), flag: e.knows('flag') },
      chain:
        e.chapter === 2 && !chained
          ? {
              gardens: patch().length,
              field: producers.some((p) => p.kind === 'wheat-field'),
              mill: mill || mills().length ? { price: mill?.price ?? 0, held: mill?.held ?? 0, built: mills().length } : null,
              plazas: plazas().length,
              bakery: producers.some((p) => p.kind === 'bakery'),
            }
          : undefined,
      wish: !!visible('[data-ui="wish"]'),
      flagOffered: flagOffered(e),
      offer: flagShort(e),
      asked: asking?.said ?? null,
      flagFor: !flagSeen ? null : flagOver === null ? 0 : (performance.now() - flagOver) / 1000,
      sand: onSand().n,
      orchards: producers.filter((p) => p.kind === 'orchard').length,
      plot: pencilOn(o.stage)?.entry ?? null,
      goldShown: goldHere(e),
      blockPrice: e.blockPrice(1),
      flag: flag ? { held: flag.held, raised } : raised ? { held: 0, raised } : null,
      // (Home 06b6) Only while a bubble she can tap is drawn: a crop being gathered, or one waiting for hands,
      // has none, and the note stood over nothing (06b5's seed 12 stall).
      ripe: e.ripe().some((r) => ripeTop(o.stage, r.key) !== null),
      pencil: !!visible('[data-ui="pencil"]'),
      promised: promisedNow(e),
      dusk: duskOn(o.stage),
      sparHand: !!visible('[data-ui="spar-hand"]'),
      hands: { tree: !!visible('.lc-job-hand[data-job="felling"]') },
      boat: { ...e.boat, oil: e.kit.oil },
      boatSteps: e.boatSteps(),
      beaconPrice: e.beaconPrice,
      atHelm: helm,
      trader: e.traderHere() !== null,
      raid: e.raiding !== null,
      raidSaid: raidSayingOf(o.stage)?.say(kindName) ?? null,
      gun: !!visible('[data-ui="gun-bubble"]'),
      carriedOnFoot: links.length > 0 && links.every((l) => !l.cart),
      yards: e.yards().length,
      ships: ships.length,
      cogToSend: ships.some((s) => s.kind === 'cog' && s.state === 'idle') && e.towns().some((tw) => tw.stance === 'friendly' && !tw.route),
      seen,
      taught: progress.taught,
    };
  };

  // ── (Home 06b) the first chain, as it stands on the ground ──
  let flagSeen = false;
  let flagOver: number | null = null;
  const NEAR = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
  /**
   * (Home 06b3) Of her own town: within TOWN columns of her fire. The world holds other towns' Windmills and
   * gardens from the start (twenty Windmill blocks on seed 7), and counted among hers they told the guide her
   * Windmill stood before she had one: the built game went from the garden straight to "Lay a Plaza square
   * near the Windmill" with nothing marked, and stopped there.
   */
  const TOWN = 30;
  const hers = (x: number, z: number): boolean => {
    const fire = o.source.fire;
    return !fire || Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z) < TOWN;
  };
  /** (Home 06b3) The wish tapped last, and the rules' answer to it as the note says it. */
  const ASKED_MS = 60_000;
  let asking: { w: Pick<Wish, 'home' | 'good' | 'at'>; said: NonNullable<Tapped['note']>; since: number } | null = null;
  const answerOf = (e: Empire, w: Pick<Wish, 'home' | 'good'>): Tapped => {
    const ask = (e as Partial<Empire>).wishAnswer;
    if (typeof ask !== 'function') return { note: null, entry: '' };
    return tapped(ask.call(e, w), (piece) => piece === 'house' || e.specials().some((sp) => sp.piece === piece));
  };
  /**
   * (Home 06b3) A square is in plain sight: on the screen, and not under the tray, its tabs, the note or a
   * card. The camera is hers and never moved for her, so a marked square is looked for where she can see it.
   */
  const COVERS = '[data-ui="goal-line"], [data-ui="count"], [data-ui="almanac-open"], [data-ui="length"], [data-ui="gold-open"], .lc-drawer-tab';
  const inSight = (): ((q: P2) => boolean) => {
    const host = parent();
    if (!host) return () => true;
    const r0 = host.getBoundingClientRect();
    const rects: DOMRect[] = [];
    const tr = o.tray()?.el;
    if (tr) rects.push(tr.getBoundingClientRect());
    rects.push(note.getBoundingClientRect());
    for (const n of host.querySelectorAll<HTMLElement>(COVERS)) rects.push(n.getBoundingClientRect());
    const PAD = 18;
    return (q) => {
      const [x, y] = o.worldToScreen([q.x + 0.5, level(q.x, q.z) * CELL_H, q.z + 0.5]);
      if (!(x > 40 && y > 70 && x < r0.width - 40 && y < r0.height - 40)) return false;
      return !rects.some((r) => r.width > 0 && r.height > 0 && x + r0.left > r.left - PAD && x + r0.left < r.right + PAD && y + r0.top > r.top - PAD && y + r0.top < r.bottom + PAD);
    };
  };
  /** Those of the squares in plain sight; all of them when none is (better a square off the edge than none). */
  const seenFirst = (cands: P2[]): P2[] => {
    const see = inSight();
    const out = cands.filter(see);
    return out.length ? out : cands;
  };
  const floorAt = (x: number, z: number): string | undefined => o.game.world.floors.get(key(x, level(x, z), z)) as string | undefined;
  const blockAt = (x: number, z: number): boolean => o.game.world.blocks.has(key(x, level(x, z), z));
  /** The biggest patch of Garden squares that touch side to side (a wheat field wants four, and a Windmill). */
  const patch = (): P2[] => {
    const all = new Map<number, P2>();
    for (const [k, f] of o.game.world.floors) if ((f as string) === 'garden' && hers(keyX(k), keyZ(k))) all.set(colKey(keyX(k), keyZ(k)), { x: keyX(k), z: keyZ(k) });
    let best: P2[] = [];
    const done = new Set<number>();
    for (const [k0, p0] of all) {
      if (done.has(k0)) continue;
      const group: P2[] = [];
      const todo = [p0];
      done.add(k0);
      while (todo.length) {
        const q = todo.pop()!;
        group.push(q);
        for (const [ax, az] of NEAR) {
          const k = colKey(q.x + ax, q.z + az);
          const n = all.get(k);
          if (n && !done.has(k)) {
            done.add(k);
            todo.push(n);
          }
        }
      }
      if (group.length > best.length) best = group;
    }
    return best;
  };
  const mills = (): P2[] => {
    const out: P2[] = [];
    for (const [k, b] of o.game.world.blocks) if ((b as { kind?: string }).kind === 'windmill' && hers(keyX(k), keyZ(k)) && !out.some((q) => q.x === keyX(k) && q.z === keyZ(k))) out.push({ x: keyX(k), z: keyZ(k) });
    return out;
  };
  /** The Plaza squares within a short walk of a Windmill (a house on one of them bakes). */
  const plazas = (): P2[] => {
    const ms = mills();
    const out: P2[] = [];
    for (const [k, f] of o.game.world.floors) if ((f as string) === 'plaza' && ms.some((m) => Math.abs(m.x - keyX(k)) + Math.abs(m.z - keyZ(k)) <= 4)) out.push({ x: keyX(k), z: keyZ(k) });
    return out;
  };
  /** Open ground: on the land, nothing standing on it and nothing laid. */
  const bare = (x: number, z: number): boolean => level(x, z) > 0 && !blockAt(x, z) && floorAt(x, z) === undefined;
  const canFloor = (x: number, z: number, floor: string): boolean => o.game.can({ type: 'placeFloor', cell: key(x, level(x, z), z), floor } as never).ok;
  const canBlock = (x: number, z: number, kind: string): boolean => o.game.can({ type: 'placeBlock', cell: key(x, level(x, z), z), kind: kind as never, color: 'auto', from: null }).ok;
  const screenY = (x: number, z: number): number => o.worldToScreen([x + 0.5, level(x, z) * CELL_H, z + 0.5])[1];
  const sq = (q: P2 | null): (P2 & { y: number }) | null => (q ? { ...q, y: level(q.x, q.z) * CELL_H } : null);
  /** The best of the squares by a score (higher first); null when there is none. */
  const pick = (cands: P2[], score: (q: P2) => number): P2 | null => {
    let best: P2 | null = null, top = -Infinity;
    for (const q of cands) {
      const v = score(q);
      if (v > top) {
        top = v;
        best = q;
      }
    }
    return best;
  };
  /**
   * (Home 06b3) Clear of the fire: not on its square nor within `by` of it. The fire is no Block, so its square
   * read as bare ground: seed 7's Plaza square was marked on the fire itself, where every tap is the fire's.
   */
  const offFire = (x: number, z: number, by = 1.6): boolean => {
    const fire = o.source.fire;
    return !fire || Math.hypot(x + 0.5 - fire.x, z + 0.5 - fire.z) >= by;
  };
  /** Bare ground a chain piece can take: clear of the fire, and level with `like` (a walk, not a cliff). */
  const open = (x: number, z: number, like?: P2): boolean => bare(x, z) && offFire(x, z) && (!like || level(x, z) === level(like.x, like.z));
  /** The squares within `reach` steps along the grid of any of `ps` (not the squares themselves), with the steps to the nearest. */
  const within = (ps: readonly P2[], reach: number): (P2 & { d: number })[] => {
    const out = new Map<number, P2 & { d: number }>();
    for (const q of ps)
      for (let ax = -reach; ax <= reach; ax++)
        for (let az = -reach; az <= reach; az++) {
          const d = Math.abs(ax) + Math.abs(az);
          if (d === 0 || d > reach) continue;
          const k = colKey(q.x + ax, q.z + az), was = out.get(k);
          if (!was || d < was.d) out.set(k, { x: q.x + ax, z: q.z + az, d });
        }
    for (const q of ps) out.delete(colKey(q.x, q.z));
    return [...out.values()];
  };
  const around = (ps: readonly P2[]): P2[] => {
    const out = new Map<number, P2>();
    for (const q of ps) for (const [ax, az] of NEAR) out.set(colKey(q.x + ax, q.z + az), { x: q.x + ax, z: q.z + az });
    return [...out.values()];
  };
  /** The next Garden square: beside the patch where it makes the tightest field, or, with none laid, open flat ground near the homes. */
  const findField = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    const mine = patch();
    if (mine.length) {
      const h = level(mine[0]!.x, mine[0]!.z);
      const has = new Set(mine.map((q) => colKey(q.x, q.z)));
      const beside8 = (q: P2): number => {
        let n = 0;
        for (let ax = -1; ax <= 1; ax++) for (let az = -1; az <= 1; az++) if ((ax || az) && has.has(colKey(q.x + ax, q.z + az))) n++;
        return n;
      };
      // (Home 06b3: a clear square kept between the field and the fire, where one can be; seed 7's field lay hard against it.)
      const free = around(mine).filter((q) => bare(q.x, q.z) && offFire(q.x, q.z) && level(q.x, q.z) === h && canFloor(q.x, q.z, 'garden'));
      const clear = free.filter((q) => offFire(q.x, q.z, 2.6));
      return sq(pick(seenFirst(clear.length ? clear : free), (q) => beside8(q) * 1000 - screenY(q.x, q.z)));
    }
    if (!fire) return null;
    // A flat open place four squares by three (the field, the Windmill, the plaza and the bakery beside it), the
    // nearest to the fire that is clear of it.
    const fx = Math.floor(fire.x), fz = Math.floor(fire.z);
    // (Home 06b3) A place wholly in plain sight first (its four corners); none, the nearest as before.
    const see = inSight();
    let best: P2 | null = null, bestD = Infinity, seen: P2 | null = null, seenD = Infinity;
    for (let x = fx - 12; x <= fx + 12; x++)
      for (let z = fz - 12; z <= fz + 12; z++) {
        const d = Math.hypot(x + 2 - fire.x, z + 1.5 - fire.z);
        if (d < 4 || (d >= bestD && d >= seenD)) continue;
        const h = level(x, z);
        let ok = h > 0;
        for (let ax = 0; ok && ax < 4; ax++) for (let az = 0; ok && az < 3; az++) ok = bare(x + ax, z + az) && level(x + ax, z + az) === h && canFloor(x + ax, z + az, 'garden');
        if (!ok) continue;
        if (d < bestD) {
          bestD = d;
          best = { x, z: z + 1 };
        }
        if (d < seenD && see({ x, z }) && see({ x: x + 3, z }) && see({ x, z: z + 2 }) && see({ x: x + 3, z: z + 2 })) {
          seenD = d;
          seen = { x, z: z + 1 };
        }
      }
    return sq(seen ?? best);
  };
  /**
   * (Home 06b5) Four Garden squares are asked for, so as many as are still wanting are marked: `first` (the
   * square findField chose) and the open squares that grow the patch side by side from it, tightest first.
   */
  const fieldMore = (first: P2 & { y: number }): (P2 & { y: number })[] => {
    const mine = patch();
    const want = Math.max(0, 4 - mine.length - 1);
    const h = level(first.x, first.z);
    const has = new Set([...mine, first].map((q) => colKey(q.x, q.z)));
    const out: (P2 & { y: number })[] = [];
    while (out.length < want) {
      const grown = [...mine, first, ...out];
      const beside = (q: P2): number => NEAR.filter(([ax, az]) => has.has(colKey(q.x + ax, q.z + az))).length;
      const next = pick(
        around(grown).filter((q) => !has.has(colKey(q.x, q.z)) && bare(q.x, q.z) && offFire(q.x, q.z) && level(q.x, q.z) === h && canFloor(q.x, q.z, 'garden')),
        (q) => beside(q) * 1000 - Math.hypot(q.x - first.x, q.z - first.z),
      );
      if (!next) break;
      has.add(colKey(next.x, next.z));
      out.push(sq(next)!);
    }
    return out;
  };
  /** Where the Windmill goes: against the garden, behind it on the screen, with open ground beside it for the plaza. */
  const findMill = (): (P2 & { y: number }) | null => {
    const mine = patch();
    const has = new Set(mine.map((q) => colKey(q.x, q.z)));
    // (Home 06b3: the room beside it is ground the plaza can take: level with it and clear of the fire.)
    const room = (q: P2): number => NEAR.filter(([ax, az]) => !has.has(colKey(q.x + ax, q.z + az)) && open(q.x + ax, q.z + az, q) && canFloor(q.x + ax, q.z + az, 'plaza')).length;
    const free = around(mine).filter((q) => open(q.x, q.z, mine[0]) && canBlock(q.x, q.z, 'windmill'));
    return sq(pick(seenFirst(free.some((q) => room(q) > 0) ? free.filter((q) => room(q) > 0) : free), (q) => Math.min(2, room(q)) * 1000 - screenY(q.x, q.z)));
  };
  /** Where the Plaza square goes: against the Windmill, with open ground beside it for the bakery. */
  const findPlaza = (): (P2 & { y: number }) | null => {
    // (Home 06b3: never the fire's square; level with the Windmill; and where none lies against the Windmill, the
    // nearest within three steps of it: `plazas()` counts a square that near, and a note with no square is a dead end.)
    const ms = mills();
    const room = (q: P2): number => NEAR.filter(([ax, az]) => open(q.x + ax, q.z + az, q) && canBlock(q.x + ax, q.z + az, 'house')).length;
    const free = within(ms, 3).filter((q) => open(q.x, q.z, ms[0]) && canFloor(q.x, q.z, 'plaza') && room(q) > 0);
    const seen = seenFirst(free);
    const byStep = new Map(free.map((q) => [colKey(q.x, q.z), q.d] as const));
    return sq(pick(seen, (q) => -(byStep.get(colKey(q.x, q.z)) ?? 9) * 10000 + screenY(q.x, q.z)));
  };
  /** Where the bakery's House goes: against the plaza. */
  const findShop = (): (P2 & { y: number }) | null => {
    const ps = plazas();
    return sq(pick(seenFirst(around(ps).filter((q) => open(q.x, q.z, ps[0]) && canBlock(q.x, q.z, 'house'))), (q) => screenY(q.x, q.z)));
  };
  /**
   * (Home 06b3) Where the piece in hand would answer the tapped wish: the open square in plain sight nearest
   * that home's door where the rules say it would (`wouldAnswer`: on foot, never along the grid).
   */
  const findAnswer = (): (P2 & { y: number }) | null => {
    if (!asking) return null;
    const e = empire();
    const w = asking.w;
    const cx = keyX(w.at), cz = keyZ(w.at), reach = 10, piece = asking.said.piece;
    const ok = (q: P2): boolean => !!e.wouldAnswer(w, piece as never, key(q.x, level(q.x, q.z), q.z))?.answers;
    const see = inSight();
    const cands: P2[] = [];
    for (let x = cx - reach; x <= cx + reach; x++) for (let z = cz - reach; z <= cz + reach; z++) if ((x !== cx || z !== cz) && bare(x, z) && offFire(x, z) && canBlock(x, z, piece) && see({ x, z })) cands.push({ x, z });
    cands.sort((p, q) => Math.hypot(p.x - cx, p.z - cz) - Math.hypot(q.x - cx, q.z - cz));
    // (The rules walk the town for each square asked: the nearest few dozen are enough.)
    for (const q of cands.slice(0, 60)) if (ok(q)) return sq(q);
    return null;
  };
  /**
   * Where the Flag goes (Home 06b2): on the fire's own ground, the open square nearest the fire (./spot.ts
   * `flagSpot`: never over water or up a cliff from the fire, clear of roofs, paths, a pencilled plot, the wreck).
   */
  const findFlag = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    if (!fire) return null;
    const pen = pencilOn(o.stage);
    // (Home 06b5) Anything laid in a column at any height is laid ground: a garden or a field's square read
    // as open ground when looked for at the column's top alone (06b3 Ask 6).
    const laidCols = new Set<number>();
    for (const k of o.game.world.floors.keys()) laidCols.add(colKey(keyX(k), keyZ(k)));
    return sq(
      flagSpot({
        fire,
        wreck: o.source.wreck?.() ?? null,
        level,
        built: blockAt,
        laid: (x, z) => laidCols.has(colKey(x, z)) || floorAt(x, z) !== undefined,
        kept: (x, z) => !!pen && x >= pen.x0 && x <= pen.x1 && z >= pen.z0 && z <= pen.z1,
        can: (x, z) => canBlock(x, z, 'flag'),
      }),
    );
  };
  const chainSq: { field?: (P2 & { y: number }) | null; mill?: (P2 & { y: number }) | null; plaza?: (P2 & { y: number }) | null; shop?: (P2 & { y: number }) | null; flag?: (P2 & { y: number }) | null; answer?: (P2 & { y: number }) | null } = {};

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
    return runInSight(v, pierTop, run, lieAt(run, pierWater, (c) => o.game.world.blocks.has(c)));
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
    const taken = new Set<number>();
    for (const k of o.game.world.blocks.keys()) taken.add(colKey(keyX(k), keyZ(k)));
    const clear = (x: number, z: number): boolean => !taken.has(colKey(x, z));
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
    const taken = new Set<number>();
    const houses: P2[] = [];
    for (const [k, b] of o.game.world.blocks) {
      const x = keyX(k), z = keyZ(k);
      taken.add(colKey(x, z));
      if ((b as { kind?: string }).kind === 'house' && Math.hypot(x - fire.x, z - fire.z) < 14) houses.push({ x, z });
    }
    // The one nearest the eye: nothing of the town stands in front of it.
    let best: P2 | null = null, bestD = -Infinity;
    for (const h of houses)
      for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
        const x = h.x + ax, z = h.z + az;
        if (taken.has(colKey(x, z)) || level(x, z) <= 0 || level(x, z) !== level(h.x, h.z)) continue;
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
  /** The top of the player's house nearest the fire with nothing on it, where a Block may be set (Home 05). */
  let onTop: (P2 & { y: number }) | null = null;
  const findTop = (): (P2 & { y: number }) | null => {
    const fire = o.source.fire;
    if (!fire) return null;
    let best: (P2 & { y: number }) | null = null, bestD = Infinity;
    for (const [k, b] of o.game.world.blocks) {
      if ((b as { kind?: string }).kind !== 'house') continue;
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
      // (Not the promised boat's: her people have their roof, and her note is the morning's own.)
      if (k.promised) continue;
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
  const findPlot = (): (P2 & { y: number }) | null => {
    const pen = pencilOn(o.stage);
    if (!pen || pen.entry !== 'orchard') return null;
    // (Home 06a2) The six trees an orchard needs, on the plot's own squares (./pencil.ts plotTrees).
    const trees = plotTrees(pen);
    const taken = new Set<number>();
    for (const k of o.game.world.blocks.keys()) taken.add(colKey(keyX(k), keyZ(k)));
    // The free square highest on the screen first: a tree planted in front would stand over the next tap.
    let best: (P2 & { y: number }) | null = null, top = Infinity;
    for (const q of trees) {
      const { x, z } = q;
      if (taken.has(colKey(x, z))) continue;
      const y = level(x, z) * CELL_H, sy = o.worldToScreen([x + 0.5, y, z + 0.5])[1];
      if (sy < top) {
        top = sy;
        best = { x, z, y };
      }
    }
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
        return w ? [w.x, level(Math.floor(w.x), Math.floor(w.z)) * CELL_H + 1.4, w.z] : null;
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
        const y = e.yards()[0];
        return y ? cellPoint(y.at, 1.6) : null;
      }
      case 'cart': {
        const l = e.links().find((x) => !x.cart);
        return l ? cellPoint(l.fromAt, 1.4) : null;
      }
      case 'field':
      case 'mill':
      case 'plaza':
      case 'shop': {
        if (chainSq[what] === undefined) chainSq[what] = what === 'field' ? findField() : what === 'mill' ? findMill() : what === 'plaza' ? findPlaza() : findShop();
        const q = chainSq[what];
        return q ? [q.x + 0.5, q.y, q.z + 0.5] : null;
      }
      case 'pier': {
        if (pierRun === undefined) {
          const run = pierSearched.ask();
          if (run !== undefined) [pierRun, pierTop, pierWas] = [run, null, run];
        }
        const q = pierLeft()[0];
        return q ? [q.x + 0.5, q.y, q.z + 0.5] : null;
      }
      case 'flagpole': {
        if (chainSq.flag === undefined) chainSq.flag = findFlag();
        const q = chainSq.flag;
        return q ? [q.x + 0.5, q.y, q.z + 0.5] : null;
      }
      case 'answer': {
        if (chainSq.answer === undefined) chainSq.answer = findAnswer();
        const q = chainSq.answer;
        return q ? [q.x + 0.5, q.y, q.z + 0.5] : null;
      }
      case 'loaves': {
        const ls = e.links();
        const l = ls.find((x) => x.good === 'loaves' && x.share > 0) ?? ls.find((x) => x.good === 'flour');
        return l ? cellPoint(l.fromAt, 1.4) : null;
      }
    }
  };

  /** (Home 06b) The Flag's moment, and the quiet after it. */
  const hushed = (f: Facts): boolean => f.flagFor !== null && f.flagFor !== undefined && f.flagFor < FLAG_HUSH;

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
  /** (Home 09) A to-do's line tapped: its step is said and pointed at until this time (ms), or until it is done. */
  let pinned: { step: Step; until: number } | null = null;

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
  const ringAt = (n: HTMLElement, r0: DOMRect, on = ring): void => {
    const r = n.getBoundingClientRect();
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
  /** (Home 06b5) The bubble over the tapped wish's door, while the note about it ("this door") is up: or null. */
  const askedBubble = (): HTMLElement | null => {
    if (!asking || noteUp() !== 'wish-answer') return null;
    const w = asking.w;
    const [ex, ey] = o.worldToScreen([keyX(w.at) + 0.5, keyY(w.at) * CELL_H + 1.35, keyZ(w.at) + 0.5]);
    let best: HTMLElement | null = null, bestD = 24;
    for (const n of document.querySelectorAll<HTMLElement>('[data-ui="wish"]')) {
      if (n.dataset.good !== w.good) continue;
      const d = Math.hypot(parseFloat(n.style.left) - ex, parseFloat(n.style.top) - ey);
      if (d < bestD) [best, bestD] = [n, d];
    }
    return best;
  };
  const point = (): void => {
    const host = parent();
    // One note at a time (Home 05c): while the guide's note is up, the brush's own tip (the length stepper's
    // hint, Free build's) is not shown. The switch is this class, which only an Empire's guide ever sets.
    host?.classList.toggle('lc-guide-says', !!written && !note.hidden && note.classList.contains('lc-tutor-in'));
    if (!host || !written || note.hidden || !note.classList.contains('lc-tutor-in')) {
      hide(arrow);
      hide(ring);
      hide(doorRing);
      ghost.style.display = 'none';
      return;
    }
    const r0 = host.getBoundingClientRect();
    let ringOn = false, arrowOn = false, ghostOn = false, topOn = false, thirdOn = false, fourthOn = false;
    for (const target of targets) {
      if ('ui' in target) {
        const n = visible(target.ui);
        if (!n) continue;
        ringAt(n, r0);
        ringOn = true;
        break;
      }
      if ('over' in target) {
        const n = visible(target.over);
        if (!n) continue;
        const r = n.getBoundingClientRect();
        place(arrow, r.left - r0.left + r.width / 2, r.top - r0.top - 3);
        arrowOn = true;
        break;
      }
      const p = worldPoint(target.world);
      if (!p) continue;
      const [x, y] = o.worldToScreen(p);
      if (!(x > 20 && y > 60 && x < r0.width - 20 && y < r0.height - 20)) continue;
      const sq =
        target.world === 'spot' ? spot
        : target.world === 'beside' ? beside
        : target.world === 'second' ? (beside ?? onTop)
        : target.world === 'plot' ? plot
        : target.world === 'field' || target.world === 'mill' || target.world === 'plaza' || target.world === 'shop' ? (chainSq[target.world] ?? null)
        : target.world === 'flagpole' ? (chainSq.flag ?? null)
        : target.world === 'answer' ? (chainSq.answer ?? null)
        : target.world === 'pier' ? (pierInSight() ? (pierLeft()[0] ?? null) : null)
        : null;
      const corners = (q: P2 & { y: number }): string => ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([ax, az]) => o.worldToScreen([q.x + ax, q.y + 0.02, q.z + az])).map(([cx, cy]) => `${cx.toFixed(1)},${cy.toFixed(1)}`).join(' ');
      // (Both squares for the second Block: beside the house, and its top.)
      if (target.world === 'second' && beside && onTop) {
        square2.setAttribute('data-square', 'top');
        square2.setAttribute('points', corners(onTop));
        topOn = true;
      }
      // (Sea 16: the pier's other squares still to build.)
      if (target.world === 'pier' && pierInSight()) {
        const [, b, c] = pierLeft();
        if (b) {
          square2.setAttribute('data-square', 'pier');
          square2.setAttribute('points', corners(b));
          topOn = true;
        }
        if (c) {
          square3.setAttribute('points', corners(c));
          thirdOn = true;
        }
      }
      // (Home 06b5: the field's other squares still wanting, so four are marked where four are asked for.)
      if (target.world === 'field' && sq) {
        const more = fieldMore(sq);
        const polys = [square2, square3, square4];
        more.slice(0, 3).forEach((q, i) => {
          polys[i]!.setAttribute('data-square', 'field');
          polys[i]!.setAttribute('points', corners(q));
        });
        if (more[0]) topOn = true;
        if (more[1]) thirdOn = true;
        if (more[2]) fourthOn = true;
      }
      if (sq) {
        const c = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([ax, az]) => o.worldToScreen([sq.x + ax, sq.y + 0.02, sq.z + az]));
        square.setAttribute('points', c.map(([cx, cy]) => `${cx.toFixed(1)},${cy.toFixed(1)}`).join(' '));
        ghostOn = true;
        // (The arrow stands a little above the square, clear of the house that will rise there.)
        place(arrow, x, y - 10);
      } else place(arrow, x, target.world === 'ripe' ? y - 8 : y);
      arrowOn = true;
      break;
    }
    // Nothing of the interface pointed at: the thing the note is about is ringed.
    const look = ringOn || !looking ? null : visible(looking.ui);
    if (look) {
      ringAt(look, r0);
      ringOn = true;
    }
    ring.dataset.kind = look ? 'look' : 'tap';
    const door = askedBubble();
    if (door) ringAt(door, r0, doorRing);
    else hide(doorRing);
    if (!ringOn) hide(ring);
    if (!arrowOn) hide(arrow);
    ghost.style.display = ghostOn ? '' : 'none';
    square2.style.display = topOn ? '' : 'none';
    square3.style.display = thirdOn ? '' : 'none';
    square4.style.display = fourthOn ? '' : 'none';
  };

  const write = (s: Step, f: Facts): void => {
    const words = s.text(f);
    if (text.textContent !== words) text.textContent = words;
    next.hidden = s.kind !== 'read';
    note.dataset.step = s.id;
    targets = s.point?.(f) ?? [];
    looking = typeof s.look === 'function' ? s.look(f) : (s.look ?? null);
  };

  // (Home 06b5) The fire's own square is the fire's: a tap anywhere on it (its ground, its flames, a piece an old
  // save left there) is a tap on the fire, never a piece laid there, whatever is in hand (../gate.ts refuses the
  // square to a run). While the note asks for the fire, a tap a little off it (under the arrow) is the fire's too,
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
  /** The fire's square as the tap sees it (one box), with the arrow's point while its note is up. */
  const overFire = (origin: readonly [number, number, number], dir: readonly [number, number, number], x: number, y: number): boolean => {
    const t = fireSquare()[0];
    if (!t) return false;
    if (t.hit({ x: origin[0], y: origin[1], z: origin[2] }, { x: dir[0], y: dir[1], z: dir[2] }) !== null) return true;
    if (!t.near) return false;
    const [sx, sy] = o.worldToScreen([t.near.at.x, t.near.at.y, t.near.at.z]);
    return Math.hypot(x - sx, y - sy) <= (t.near.px ?? 0) + NEAR_PX;
  };

  const api: Guide = {
    el: root,
    asking: noteUp,
    overFire,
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
          const key2 = `${o.game.world.blocks.size}|${o.game.world.floors.size}|${now.inHand}|${now.plot}|${asking ? `${asking.w.home}${asking.said.kind}` : ''}`;
          if (key2 !== besideKey) {
            besideKey = key2;
            chainSq.field = chainSq.mill = chainSq.plaza = chainSq.shop = chainSq.flag = chainSq.answer = undefined;
            pierRun = undefined;
            beside = null;
            onTop = null;
            plot = null;
          }
          // (Platform 07) Put away with the interface (a job, a fight, the flag's moment, a film) or at a helm,
          // nothing is read: the note keeps its place and its time, and a chapter's card waits until she is left.
          // (Home 06b) And through the Flag's moment, and FLAG_HUSH seconds after it, nothing is said.
          const away = outOfSight({ map, hud: host.classList.contains('lc-hud-hidden'), helm: now.atHelm }) || hushed(now);
          const r = off ? { step: null, changed: false } : advance(STEPS, now, progress, dt, { paused: away });
          step = r.step;
          if (r.changed) save();
          // (Home 09) A tapped to-do is said over whatever else, for its while, unless it is done.
          if (pinned && (t0 > pinned.until || pinned.step.done?.(now) || away)) pinned = null;
          if (pinned) step = pinned.step;
          // (Home 06a4) The first dawn is not called while the lantern's note is still to be read.
          holdDawn(o.stage, !off && dawnWaits(now, progress));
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
            for (const s of [square, square2, square3, square4]) {
              if (s.style.display === 'none' || !s.getAttribute('points')) continue;
              const r = s.getBoundingClientRect();
              if (r.height > 0 && r.bottom > top - 8 - nh && r.top < top && r.left < hr.left + hr.width / 2 + half && r.right > hr.left + hr.width / 2 - half) top = Math.min(top, r.top - 4);
            }
            // The arrow over that square stays in sight too.
            const a = arrow.hidden ? null : arrow.getBoundingClientRect();
            if (a && a.height > 0 && a.bottom > top - 8 - nh && a.top < tr.top && a.left < hr.left + hr.width / 2 + half && a.right > hr.left + hr.width / 2 - half) top = Math.min(top, a.top - 4);
          }
          note.style.bottom = `${Math.round(hr.bottom - top + 8)}px`;
        }
      }
      const away = outOfSight({ map, hud: host.classList.contains('lc-hud-hidden'), helm: atHelm() }) || (!!now && hushed(now));
      const want = away ? null : step;
      if (want !== written) {
        // The old note leaves; the new one comes after a breath.
        if (written && note.classList.contains('lc-tutor-in')) {
          note.classList.remove('lc-tutor-in');
          swapAt = t0 + SWAP_MS;
        }
        if (t0 >= swapAt) {
          written = want;
          if (written && now) {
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
    todo() {
      try {
        return faulted ? [] : todoRows(now ?? facts());
      } catch (error) {
        console.error('lights: the logbook could not be read', error);
        return [];
      }
    },
    isDone(id) {
      try {
        return !faulted && todoDone(now ?? facts(), id);
      } catch {
        return false;
      }
    },
    show(ids) {
      try {
        const f = now ?? facts();
        const list = ids.map((id) => STEPS.find((s) => s.id === id)).filter((s): s is Step => !!s && !s.mark);
        // The step that is wanted now, else the first that has somewhere to point.
        const s = list.find((x) => x.when(f) && !x.done?.(f)) ?? list.find((x) => !x.done?.(f) && (x.point?.(f).length ?? 0) > 0) ?? null;
        if (!s) return false;
        pinned = { step: s, until: performance.now() + PIN_MS };
        frames = 0;
        return true;
      } catch (error) {
        console.error('lights: a to-do could not be shown', error);
        return false;
      }
    },
    asked(w) {
      try {
        const r = answerOf(empire(), w);
        asking = r.note ? { w: { home: w.home, good: w.good, at: w.at }, said: r.note, since: performance.now() } : null;
        // Said again at each tap: the step is un-taught, and looked at on the next frame.
        if (r.note) {
          progress.taught.delete('wish-answer');
          if (progress.showing === 'wish-answer') progress.shownFor = 0;
          chainSq.answer = undefined;
          frames = 0;
        }
        return r;
      } catch (error) {
        console.error('lights: a wish could not be answered', error);
        return { note: null, entry: '' };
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
