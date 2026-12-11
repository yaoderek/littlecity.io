// The hand buttons (design 9): a small hand over someone doing work the player can take over, or over a
// thing that offers it; tapping it starts that job from their own eyes. Owner: Jobs.
//
//   fishing   over anybody fishing (a pier's fisher, the landing's own settler on its rocks: Round A mend 2,
//             src/life/lights/shore/fisher.ts), and over the rocks at the landing themselves while nobody
//             fishes there (./rocks.ts)
//   felling   over any tree inside the player's light that is standing (not felled and growing back)
//
// An invitation, not clutter (art-1 fix 4): a small paper bubble in the game's ink with a hand in it, its
// tail on the thing it is about (the fisher's head, the tree's crown). At most two on screen: the fisher,
// and the one tree in the light worth felling nearest the middle of the view. None before chapter 2's first
// morning, none at map zoom or on the flat map, none while a job runs, while flying, or while the interface
// is put away. They step aside (up) from the interface's cards and the discovery names. With no blocks and
// no gold, the felling hand pulses softly: it is the way out. Which hands show is `chooseHands` (pure).

import { CELL_H, columnIndex, inColumnBounds, type CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { Person } from '@/life/people/crowd';
import { crowdOf } from '@/life/doors/table';
import type { TownView } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { rockFisherOf, type RockFisher } from '@/life/lights/shore/fisher';
import { flatStart } from '@/render/sea/plan';
import { el } from './dom';
import type { Felled } from './felled';
import { isFishing } from './fishing';
import type { JobFrame } from './frame';
import type { ShoreRock } from './rocks';
import type { JobId, JobsEmpire } from './types';
import { treeHeight, treesOf } from './woods';

/** Over a person's head, world units (a person is 0.42 tall). */
const ABOVE = 0.5;
/** Over a tree's crown, world units. */
const OVER_CROWN = 0.03;
/** Below this zoom (or once the flat map starts to take over) the view is a map: no hands. */
export const MAP_ZOOM = 0.5;
/** A tree shown keeps its hand while it is no further from the middle than this many times the nearest's distance (and pixels). */
const KEEP = { times: 1.6, plus: 60 } as const;
/** The pointer this near a hand (CSS pixels) brings it to full strength. */
const NEAR = 70;
/** A person this near the rock (squares) is the one fishing from it. */
const AT_ROCK = 2;

/** An open hand, drawn in the game's line. */
/** A paper bubble with its tail down, an open hand in it: all in the game's ink (the town's request bubbles' look). */
export const HAND_SVG =
  `<svg viewBox="0 0 24 26" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">` +
  `<path class="lc-job-hand-paper" d="M7 2.2h10.2c3 0 4.8 1.9 4.8 4.8v6.4c0 2.9-1.8 4.8-4.8 4.8h-2.6L12 23.6l-2.4-5.4H7c-3 0-4.8-1.9-4.8-4.8V7c0-2.9 1.8-4.8 4.8-4.8z" stroke="currentColor" stroke-width="1.5"/>` +
  `<g transform="translate(5.3 3.4) scale(0.56)" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M8 13V5.6a1.4 1.4 0 0 1 2.8 0V11"/><path d="M10.8 10.6V4.2a1.4 1.4 0 0 1 2.8 0v6.6"/><path d="M13.6 10.8V5.4a1.4 1.4 0 0 1 2.8 0v6.4"/><path d="M16.4 11.6V8.2a1.4 1.4 0 0 1 2.8 0v5.6c0 4-2.6 6.8-6.4 6.8h-.6c-2.2 0-3.6-.9-4.9-2.6l-2.7-3.7a1.4 1.4 0 0 1 2.1-1.8L8 13.4"/></g></svg>`;

export interface HandsHost {
  view: TownView;
  frame: JobFrame;
  parent: HTMLElement;
  empire(): JobsEmpire | null;
  /** The interface is put away (a job, a glide). */
  hidden?(): boolean;
  /** The town's plans now (where the trees are). */
  shape(): ShapePlan | null;
  /** The player's light: whether a column may be worked (null: everywhere, as in a test). */
  clear?(x: number, z: number): boolean;
  /** The rocks at the landing, or null. */
  rock?(): ShoreRock | null;
  /** The felled trees. */
  felled?(): Felled | null;
}

export interface HandButtons {
  /** Once a frame: who has work to take over, and where their hand goes. */
  frame(): void;
  /** For tests and the dev page: every offer now, on screen or not. */
  offers(): Offer[];
  /** Starts an offer's job as its hand would. */
  take(o: Offer): void;
  dispose(): void;
}

export interface Offer {
  job: JobId;
  /** Whose work it is (fishing), or null (a tree, the rocks). */
  person: Person | null;
  /** The tree's cell (felling). */
  cell?: CellKey;
  /** The rocks (fishing from the rocks at the landing; with or without the settler there). */
  rock?: ShoreRock;
  /** A tree worth felling (not a bush: it pays). */
  worth?: boolean;
  /** The landing's own settler fishing from the rocks (not one of the crowd's people): his hand follows him. */
  settler?: RockFisher;
  x: number;
  y: number;
  z: number;
}

/** What the hands may offer now, before they are placed on the screen: people fishing, the rocks, standing trees in the light. */
export function offersOf(o: {
  people: readonly Person[];
  shape: ShapePlan | null;
  clear?: (x: number, z: number) => boolean;
  rock?: ShoreRock | null;
  felled?: Felled | null;
  groundAt?: (x: number, z: number) => number;
  /** The landing's settler fishing from its rocks (src/life/lights/shore/fisher.ts), or null. */
  rockFisher?: RockFisher | null;
}): Offer[] {
  const out: Offer[] = [];
  const lit = (x: number, z: number): boolean => !o.clear || o.clear(Math.floor(x), Math.floor(z));
  let rockTaken = false;
  for (const p of o.people) {
    if (!isFishing(p) || !lit(p.x, p.z)) continue;
    const atRock = o.rock && Math.hypot(p.x - (o.rock.x + 0.5), p.z - (o.rock.z + 0.5)) <= AT_ROCK ? o.rock : undefined;
    out.push({ job: 'fishing', person: p, ...(atRock ? { rock: atRock } : {}), x: p.x, y: p.y, z: p.z });
    if (atRock) rockTaken = true;
  }
  // (Mend 2: the landing's own settler on the rocks is not one of the crowd's people; his hand is offered too.)
  const f = o.rockFisher;
  if (o.rock && !rockTaken && f && Math.hypot(f.x - (o.rock.x + 0.5), f.z - (o.rock.z + 0.5)) <= AT_ROCK && lit(f.x, f.z)) {
    out.push({ job: 'fishing', person: null, rock: o.rock, settler: f, x: f.x, y: f.y, z: f.z });
    rockTaken = true;
  }
  if (o.rock && !rockTaken && lit(o.rock.x, o.rock.z)) {
    const x = o.rock.x + 0.5, z = o.rock.z + 0.5;
    out.push({ job: 'fishing', person: null, rock: o.rock, x, y: o.groundAt?.(x, z) ?? 0, z });
  }
  if (o.shape) {
    for (const tr of treesOf(o.shape)) {
      if (o.felled?.at(tr.cell) != null || !lit(tr.x, tr.z)) continue;
      out.push({ job: 'felling', person: null, cell: tr.cell, worth: tr.species !== 'bush', x: tr.x, y: tr.y + treeHeight(tr) + OVER_CROWN, z: tr.z });
    }
  }
  return out;
}

/** An offer where it is on the screen (CSS pixels) and how far from the middle of the view. */
export interface Placed {
  o: Offer;
  x: number;
  y: number;
  d: number;
}

/** What decides which hands show (all plain numbers: see `chooseHands`). */
export interface HandsNow {
  /** Offers on the screen now. */
  onScreen: readonly Placed[];
  /** The empire's chapter (none before chapter 2's first morning); undefined: no chapters (the dev page). */
  chapter?: number | undefined;
  /** The view's zoom, and the zoom below which it is a map. */
  zoom: number;
  mapZoom: number;
  /** A job runs, the eye is somewhere else, or the interface is put away. */
  away: boolean;
  /** The tree whose hand showed last (it keeps it while it is still about as near). */
  keep?: Offer | null;
}

/**
 * Which hands show (art-1 fix 4): at most two, the fisher (a person fishing; never the rock with nobody on
 * it, never open water) and the tree in the light worth felling nearest the middle of the view. None
 * before the first morning, at map zoom, or while away.
 */
export function chooseHands(n: HandsNow): Placed[] {
  if (n.away || (n.chapter !== undefined && n.chapter < 2) || n.zoom < n.mapZoom) return [];
  const near = [...n.onScreen].sort((a, b) => a.d - b.d);
  const out: Placed[] = [];
  const fisher = near.find((p) => p.o.job === 'fishing' && (p.o.person !== null || p.o.settler !== undefined));
  if (fisher) out.push(fisher);
  const trees = near.filter((p) => p.o.job === 'felling' && p.o.worth !== false);
  const best = trees[0];
  if (best) {
    const kept = n.keep?.cell !== undefined ? trees.find((p) => p.o.cell === n.keep!.cell) : undefined;
    out.push(kept && kept.d <= best.d * KEEP.times + KEEP.plus ? kept : best);
  }
  return out;
}

/** A box on the screen, CSS pixels. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Where a hand of size `w` × `h` whose tail is at (x, y) goes so it covers none of `boxes`: up past what it
 * would cover (a few times at most), or null if there is no room (it hides). Returns its tail's new y.
 */
export function stepAside(x: number, y: number, w: number, h: number, boxes: readonly Box[]): number | null {
  let ty = y;
  for (let i = 0; i < 4; i++) {
    const me: Box = { left: x - w / 2, right: x + w / 2, top: ty - h, bottom: ty };
    const hit = boxes.find((b) => me.left < b.right && me.right > b.left && me.top < b.bottom && me.bottom > b.top);
    if (!hit) return ty < h + 4 ? null : ty;
    ty = hit.top - 3;
  }
  return null;
}

export function createHandButtons(host: HandsHost): HandButtons {
  const layer = el('div', { class: 'lc-job-hands', attrs: { 'data-ui': 'job-hands' } });
  host.parent.appendChild(layer);
  const buttons: { b: HTMLButtonElement; offer: Offer | null }[] = [];
  const start = (o: Offer): void => {
    if (o.job === 'fishing' && o.rock) host.frame.start('fishing', { at: 'rocks', x: o.rock.x, z: o.rock.z, heading: o.rock.heading, person: o.person });
    else if (o.job === 'fishing' && o.person) host.frame.start('fishing', { at: 'pier', person: o.person });
    else if (o.job === 'felling' && o.cell !== undefined) host.frame.start('felling', { cell: o.cell, yaw: host.view.getCamera().yaw });
  };
  const button = (i: number): { b: HTMLButtonElement; offer: Offer | null } => {
    let slot = buttons[i];
    if (slot) return slot;
    const b = el('button', { class: 'lc-job-hand', attrs: { type: 'button', 'data-ui': 'job-hand', hidden: '' } });
    b.innerHTML = HAND_SVG;
    slot = { b, offer: null };
    const s = slot;
    // Down and up on the button itself: the town under it never sees the click.
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (s.offer) start(s.offer);
    });
    layer.appendChild(b);
    buttons.push(slot);
    return slot;
  };

  const groundAt = (x: number, z: number): number => {
    const shape = host.shape();
    if (!shape) return 0;
    const cx = Math.floor(x), cz = Math.floor(z);
    return inColumnBounds(cx, cz) ? (shape.facts.terrain.height[columnIndex(cx, cz)] ?? 0) * CELL_H : 0;
  };

  // The pointer: a hand near it comes up to full strength.
  let pointer: { x: number; y: number } | null = null;
  const onMove = (e: PointerEvent): void => {
    const r = layer.getBoundingClientRect();
    pointer = e.pointerType === 'mouse' ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  /** What the hands step aside from: the interface's cards and tray, the discovery names. */
  const obstacles = (): Box[] => {
    const r = layer.getBoundingClientRect();
    const out: Box[] = [];
    for (const n of host.parent.querySelectorAll<HTMLElement>('.lc-unlock, [data-ui="lights-hud"] > :not([hidden]), .lc-lights-card:not([hidden]), .lc-tray, .lc-corner-right, .lc-corner-left')) {
      const b = n.getBoundingClientRect();
      if (b.width > 0 && b.height > 0) out.push({ left: b.left - r.left, top: b.top - r.top, right: b.right - r.left, bottom: b.bottom - r.top });
    }
    return out;
  };

  let tick = 0;
  let shown: Offer[] = [];
  let keep: Offer | null = null;
  const all = (): Offer[] => offersOf({ people: crowdOf(host.view.stage)?.people ?? [], shape: host.shape(), clear: host.clear, rock: host.rock?.() ?? null, felled: host.felled?.() ?? null, groundAt, rockFisher: rockFisherOf(host.view.stage) });
  const hideAll = (): void => {
    for (const s of buttons) {
      s.b.hidden = true;
      s.offer = null;
    }
  };
  return {
    offers: all,
    take: start,
    frame() {
      const e = host.empire();
      const r = host.view.canvas.getBoundingClientRect();
      const w = r.width || window.innerWidth, h = r.height || window.innerHeight;
      const away = !e || host.frame.active !== null || host.view.getEyeCamera() !== null || host.hidden?.() === true;
      const mapZoom = Math.max(MAP_ZOOM, flatStart(w / Math.max(1, h)));
      const zoom = host.view.getCamera().zoom;
      if (away || (e?.chapter !== undefined && e.chapter < 2) || zoom < mapZoom) return hideAll();
      // Who has work to take over: looked for a few times a second; where they are, every frame.
      if (tick++ % 10 === 0) shown = all();
      const onScreen: Placed[] = [];
      for (const o of shown) {
        // Where a person is now (they move); a tree stays put.
        if (o.person) {
          if (!o.person.visible) continue;
          o.x = o.person.x;
          o.y = o.person.y;
          o.z = o.person.z;
        } else if (o.settler) {
          // The landing's fisher: still on his rock with his line out (else his hand goes until he is back).
          const f = rockFisherOf(host.view.stage);
          if (!f) continue;
          o.settler = f;
          o.x = f.x;
          o.y = f.y;
          o.z = f.z;
        }
        const [x, y] = host.view.worldToScreen([o.x, o.y + (o.person || o.settler ? ABOVE : 0), o.z]);
        if (x > 8 && y > 40 && x < w - 8 && y < h - 8) onScreen.push({ o, x, y, d: Math.hypot(x - w / 2, y - h / 2) });
      }
      const placed = chooseHands({ onScreen, chapter: e?.chapter, zoom, mapZoom, away, keep });
      keep = placed.find((p) => p.o.job === 'felling')?.o ?? null;
      // No blocks and no gold: felling is the way out, and its hand says so.
      const broke = e !== null && e.blocks !== undefined && e.gold !== undefined && e.blocks <= 0 && e.gold < (e.blockPrice?.(1) ?? 1);
      const boxes = placed.length > 0 ? obstacles() : [];
      let n = 0;
      for (const p of placed) {
        const s = button(n);
        const size = s.b.offsetWidth || 18, tall = s.b.offsetHeight || 20;
        const y = stepAside(p.x, p.y, size, tall, boxes);
        if (y === null) continue;
        n++;
        boxes.push({ left: p.x - size / 2, right: p.x + size / 2, top: y - tall, bottom: y });
        if (s.offer?.person !== p.o.person || s.offer?.job !== p.o.job || s.offer?.cell !== p.o.cell || !s.offer?.settler !== !p.o.settler) {
          const label = p.o.job === 'felling' ? t('Fell this tree yourself') : t('Fish from here yourself');
          s.b.setAttribute('aria-label', label);
          s.b.title = label;
        }
        s.offer = p.o;
        // (Guide, marked: which job this hand offers, for the guide's pointer: src/ui/lights/guide.)
        if (s.b.dataset.job !== p.o.job) s.b.dataset.job = p.o.job;
        s.b.hidden = false;
        s.b.classList.toggle('lc-job-hand-asked', broke && p.o.job === 'felling');
        s.b.classList.toggle('lc-job-hand-near', pointer !== null && Math.hypot(pointer.x - p.x, pointer.y - (y - tall / 2)) < NEAR);
        s.b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(y)}px)`;
      }
      for (let i = n; i < buttons.length; i++) {
        buttons[i]!.b.hidden = true;
        buttons[i]!.offer = null;
      }
    },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      layer.remove();
      buttons.length = 0;
    },
  };
}
