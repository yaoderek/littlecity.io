// The hand buttons (design 9.6): a small hand over each resident whose work the player can take over
// (the fisher at their pier, a farmhand in a ripe field); tapping it starts that job from their eyes.
//
// Small, and nothing but the button itself takes a click, so building round it is never in the way. It
// bobs a little over their head and follows them as they move; seen from the whole island it still
// says where they are. During a raid the only hands are over the cannons a longship is in reach of
// (the pieces owner's cannon job). None while a job runs, while flying, or while the interface is put away.

import type { EmpireStage, JobId } from '../api';
import type { LifeStage } from '@/life/api';
import type { Person } from '@/life/people/crowd';
import { crowdOf } from '@/life/doors/table';
import { livingTownOf } from '@/life/people/reach';
import type { TownView } from '@/render/api';
import { t } from '@/i18n';
import { el } from './dom';
import { isFishing } from './fishing';
import type { JobFrame } from './frame';
import { harvestHandOf } from './harvest';
import { cannonTarget } from './cannon';
import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { cannonsOf } from '@/life/empire/cannon-guns';
import { requestSpots } from '@/life/empire/requests.system';

/** At most this many hands at once (the nearest the middle of the view first). */
const MOST = 4;
/** Over the head, world units (a person is 0.42 tall). */
const ABOVE = 0.62;

/** An open hand, drawn in the game's line. */
const HAND_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.6a1.4 1.4 0 0 1 2.8 0V11"/><path d="M10.8 10.6V4.2a1.4 1.4 0 0 1 2.8 0v6.6"/><path d="M13.6 10.8V5.4a1.4 1.4 0 0 1 2.8 0v6.4"/><path d="M16.4 11.6V8.2a1.4 1.4 0 0 1 2.8 0v5.6c0 4-2.6 6.8-6.4 6.8h-.6c-2.2 0-3.6-.9-4.9-2.6l-2.7-3.7a1.4 1.4 0 0 1 2.1-1.8L8 13.4"/></svg>`;

export interface HandsHost {
  view: TownView;
  frame: JobFrame;
  parent: HTMLElement;
  empire(): EmpireStage | null;
  /** The interface is put away (a job, the helm, a glide). */
  hidden?(): boolean;
}

export interface HandButtons {
  /** Once a frame: who has work to take over, and where their hand goes. */
  frame(): void;
  dispose(): void;
}

interface Offer {
  job: JobId;
  /** Whose work it is (fishing, harvest), or the gun's cell (cannon). */
  person: Person | null;
  cell?: CellKey;
  x: number;
  y: number;
  z: number;
}

/** Jobs an open request on the island in view asks for (the pier lesson asks for the fisher's): their hands call. */
export function askedJobs(empire: EmpireStage): Set<JobId> {
  const out = new Set<JobId>();
  for (const r of empire.requests()) {
    if (r.done || r.region !== empire.state.at) continue;
    if (r.want.type === 'lesson' && r.want.id === 'pier') out.add('fishing');
    else if (r.want.type === 'job') out.add(r.want.job);
  }
  return out;
}

export function createHandButtons(host: HandsHost): HandButtons {
  const layer = el('div', { class: 'lc-job-hands', attrs: { 'data-ui': 'job-hands' } });
  host.parent.appendChild(layer);
  const buttons: { b: HTMLButtonElement; offer: Offer | null }[] = [];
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
      const o = s.offer;
      if (!o) return;
      if (o.job === 'fishing' && o.person) host.frame.start('fishing', { at: 'pier', person: o.person });
      else if (o.job === 'harvest' && o.person) host.frame.start('harvest', { person: o.person });
      else if (o.job === 'cannon' && o.cell !== undefined) {
        const target = cannonTarget(host.view.stage, o.cell);
        if (target) host.frame.start('cannon', target);
      }
    });
    layer.appendChild(b);
    buttons.push(slot);
    return slot;
  };

  const offers = (stage: LifeStage, raid: boolean): Offer[] => {
    const out: Offer[] = [];
    if (raid) {
      // A raid: the guns that can be manned.
      const battery = cannonsOf(stage);
      if (battery?.raidOn) for (const cell of battery.guns.keys()) out.push({ job: 'cannon', person: null, cell, x: keyX(cell) + 0.5, y: keyY(cell) * CELL_H, z: keyZ(cell) + 0.5 });
      return out;
    }
    const crowd = crowdOf(stage);
    const board = livingTownOf(stage)?.town.board ?? null;
    if (!crowd) return [];
    for (const p of crowd.people) {
      if (isFishing(p)) out.push({ job: 'fishing', person: p, x: p.x, y: p.y, z: p.z });
      else if (board && p.goal?.errand?.tag?.startsWith('harvest:') && harvestHandOf(board, p)) out.push({ job: 'harvest', person: p, x: p.x, y: p.y, z: p.z });
    }
    return out;
  };

  let tick = 0;
  let shown: Offer[] = [];
  let asked = new Set<JobId>();
  /** The town's request bubbles on the screen now (CSS pixels). */
  let bubbles: [number, number][] = [];
  return {
    frame() {
      const empire = host.empire();
      const off = !empire || host.frame.active !== null || host.view.getEyeCamera() !== null || host.hidden?.() === true;
      if (off) {
        for (const s of buttons) s.b.hidden = true;
        return;
      }
      // Who has work to take over: looked for a few times a second; where they are, every frame.
      if (tick++ % 10 === 0) {
        shown = offers(host.view.stage, empire.raid.on);
        asked = askedJobs(empire);
      }
      if (tick % 3 === 0) bubbles = requestSpots(host.view.stage).map((b) => host.view.worldToScreen([b.x, b.y, b.z]));
      const r = host.view.canvas.getBoundingClientRect();
      const w = r.width || window.innerWidth, h = r.height || window.innerHeight;
      const placed = shown
        .map((o) => {
          // Where a person is now (they move); a gun stays put.
          if (o.person) {
            o.x = o.person.x;
            o.y = o.person.y;
            o.z = o.person.z;
          }
          const [x, y] = host.view.worldToScreen([o.x, o.y + ABOVE, o.z]);
          return { o, x, y, d: Math.hypot(x - w / 2, y - h / 2) };
        })
        .filter((p) => p.x > 8 && p.y > 40 && p.x < w - 8 && p.y < h - 8 && (p.o.person?.visible ?? true))
        .sort((a, b) => a.d - b.d)
        .slice(0, MOST);
      // A request's bubble over the same head (the lesson's resident at the pier's foot): the hand steps aside.
      const room = 40;
      for (const p of placed) {
        for (const [bx, by] of bubbles) {
          if (Math.hypot(p.x - bx, p.y - by) >= room) continue;
          p.x = bx + (p.x >= bx ? room : -room);
          break;
        }
      }
      placed.forEach((p, i) => {
        const s = button(i);
        if (s.offer?.person !== p.o.person || s.offer.job !== p.o.job || s.offer.cell !== p.o.cell) {
          s.offer = p.o;
          s.b.setAttribute('aria-label', p.o.job === 'fishing' ? t('Fish from the pier yourself') : p.o.job === 'harvest' ? t('Mow the wheat yourself') : t('Man the cannon'));
          s.b.title = s.b.getAttribute('aria-label')!;
        }
        s.b.hidden = false;
        s.b.classList.toggle('lc-job-hand-asked', asked.has(p.o.job));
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
