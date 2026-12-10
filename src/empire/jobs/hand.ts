// The hand buttons (design 9): a small hand over someone doing work the player can take over, or over a
// thing that offers it; tapping it starts that job from their own eyes. Owner: Jobs.
//
//   fishing   over anybody fishing (a pier's fisher, the settler on the rocks at the landing), and over
//             the rocks at the landing themselves while nobody fishes there (./rocks.ts)
//   felling   over any tree inside the player's light that is standing (not felled and growing back)
//
// Small, and nothing but the button itself takes a click, so building round it is never in the way. It
// follows a person as they move. At most a few at once, the nearest the middle of the view. None while a
// job runs, while flying, or while the interface is put away.

import { CELL_H, columnIndex, inColumnBounds, type CellKey } from '@/core/grid';
import { t } from '@/i18n';
import type { Person } from '@/life/people/crowd';
import { crowdOf } from '@/life/doors/table';
import type { TownView } from '@/render/api';
import type { ShapePlan } from '@/resolve/plan';
import { el } from './dom';
import type { Felled } from './felled';
import { isFishing } from './fishing';
import type { JobFrame } from './frame';
import type { ShoreRock } from './rocks';
import type { JobId, JobsEmpire } from './types';
import { treeHeight, treesOf } from './woods';

/** At most this many hands at once, and of them this many over trees (the nearest the middle of the view first). */
const MOST = 4;
const TREES = 3;
/** Over a person's head, world units (a person is 0.42 tall). */
const ABOVE = 0.62;
/** A person this near the rock (squares) is the one fishing from it. */
const AT_ROCK = 2;

/** An open hand, drawn in the game's line. */
const HAND_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.6a1.4 1.4 0 0 1 2.8 0V11"/><path d="M10.8 10.6V4.2a1.4 1.4 0 0 1 2.8 0v6.6"/><path d="M13.6 10.8V5.4a1.4 1.4 0 0 1 2.8 0v6.4"/><path d="M16.4 11.6V8.2a1.4 1.4 0 0 1 2.8 0v5.6c0 4-2.6 6.8-6.4 6.8h-.6c-2.2 0-3.6-.9-4.9-2.6l-2.7-3.7a1.4 1.4 0 0 1 2.1-1.8L8 13.4"/></svg>`;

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
  /** The rocks (fishing with nobody there). */
  rock?: ShoreRock;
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
}): Offer[] {
  const out: Offer[] = [];
  const lit = (x: number, z: number): boolean => !o.clear || o.clear(Math.floor(x), Math.floor(z));
  let rockTaken = false;
  for (const p of o.people) {
    if (!isFishing(p) || !lit(p.x, p.z)) continue;
    out.push({ job: 'fishing', person: p, x: p.x, y: p.y, z: p.z });
    if (o.rock && Math.hypot(p.x - (o.rock.x + 0.5), p.z - (o.rock.z + 0.5)) <= AT_ROCK) rockTaken = true;
  }
  if (o.rock && !rockTaken && lit(o.rock.x, o.rock.z)) {
    const x = o.rock.x + 0.5, z = o.rock.z + 0.5;
    out.push({ job: 'fishing', person: null, rock: o.rock, x, y: o.groundAt?.(x, z) ?? 0, z });
  }
  if (o.shape) {
    for (const tr of treesOf(o.shape)) {
      if (o.felled?.at(tr.cell) != null || !lit(tr.x, tr.z)) continue;
      out.push({ job: 'felling', person: null, cell: tr.cell, x: tr.x, y: tr.y + treeHeight(tr) - ABOVE + 0.12, z: tr.z });
    }
  }
  return out;
}

export function createHandButtons(host: HandsHost): HandButtons {
  const layer = el('div', { class: 'lc-job-hands', attrs: { 'data-ui': 'job-hands' } });
  host.parent.appendChild(layer);
  const buttons: { b: HTMLButtonElement; offer: Offer | null }[] = [];
  const start = (o: Offer): void => {
    if (o.job === 'fishing' && o.person) host.frame.start('fishing', { at: 'pier', person: o.person });
    else if (o.job === 'fishing' && o.rock) host.frame.start('fishing', { at: 'rocks', x: o.rock.x, z: o.rock.z, heading: o.rock.heading });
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

  let tick = 0;
  let shown: Offer[] = [];
  const all = (): Offer[] => offersOf({ people: crowdOf(host.view.stage)?.people ?? [], shape: host.shape(), clear: host.clear, rock: host.rock?.() ?? null, felled: host.felled?.() ?? null, groundAt });
  return {
    offers: all,
    take: start,
    frame() {
      const off = !host.empire() || host.frame.active !== null || host.view.getEyeCamera() !== null || host.hidden?.() === true;
      if (off) {
        for (const s of buttons) s.b.hidden = true;
        return;
      }
      // Who has work to take over: looked for a few times a second; where they are, every frame.
      if (tick++ % 10 === 0) {
        shown = all();
      }
      const r = host.view.canvas.getBoundingClientRect();
      const w = r.width || window.innerWidth, h = r.height || window.innerHeight;
      const onScreen = shown
        .map((o) => {
          // Where a person is now (they move); a tree or a rock stays put.
          if (o.person) {
            o.x = o.person.x;
            o.y = o.person.y;
            o.z = o.person.z;
          }
          const [x, y] = host.view.worldToScreen([o.x, o.y + ABOVE, o.z]);
          return { o, x, y, d: Math.hypot(x - w / 2, y - h / 2) };
        })
        .filter((p) => p.x > 8 && p.y > 40 && p.x < w - 8 && p.y < h - 8 && (p.o.person?.visible ?? true))
        .sort((a, b) => a.d - b.d);
      // Work with a person first, then the nearest trees.
      let trees = 0;
      const placed = onScreen.filter((p) => p.o.job !== 'felling' || trees++ < TREES).slice(0, MOST);
      placed.forEach((p, i) => {
        const s = button(i);
        if (s.offer?.person !== p.o.person || s.offer.job !== p.o.job || s.offer.cell !== p.o.cell) {
          s.offer = p.o;
          const label = p.o.job === 'felling' ? t('Fell this tree yourself') : t('Fish from here yourself');
          s.b.setAttribute('aria-label', label);
          s.b.title = label;
        }
        s.b.hidden = false;
        s.b.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
      });
      for (let i = placed.length; i < buttons.length; i++) {
        buttons[i]!.b.hidden = true;
        buttons[i]!.offer = null;
      }
    },
    dispose() {
      layer.remove();
      buttons.length = 0;
    },
  };
}
