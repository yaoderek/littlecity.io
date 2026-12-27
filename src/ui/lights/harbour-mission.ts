// "Guard your harbour" (Fighting 40): what is asked as her first raid nears and after it, one thing at a time. Derek, 2026-12-25: "a
// corresponding tutorial ... it tells you to defend your base with the cannon ... and one part of it will be like upgrade the
// cannon". Where it stands is kept by src/life/lights/fighting/town-guns/town-guns.rules.ts.
//
//   a row      in the Missions, and nothing else till she clicks it
//   place      the Cannon is in her hand, and the good places along her shore glow
//   upgrade    the view goes to her Cannon, the hand over it; pointed at, its own tag has the price
//   meets      a light brig comes by day and her gun sinks it: "Your Cannon got one!"
//   Mortar     once it is offered: in her hand, as the Cannon was
//
// Silent while the first raid's tools are shown (./raid-tools.ts), and in any raid. Owner: Fighting.

import { CELL_H, columnIndex, key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { isGrownGun } from '@/core/guns';
import type { Edit, World } from '@/core/world';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import lines from '@/life/lights/fighting/town-guns/town-guns.lines';
import rules from '@/life/lights/fighting/town-guns/town-guns.rules';
import { toolsOf } from '@/life/lights/fighting/tools/tools.show';
import { addTodos } from '@/life/lights/todo';
import { inJob } from '@/life/lights/view';
import { el } from '../dom';
import { icon } from '../icons';
import type { ItemId } from '../pieces';
import type { Empire } from './api';
import { attackOf } from './works/attack-alert';
import './guide/guide.css';
import './harbour-mission.css';

export const HARBOUR_ROW = 'guard-harbour';
/** Seconds "Your Cannon got one!" stands; places that glow; columns between two; columns of open sea a good one looks over. */
const T = { got: 6 } as const;
const PLACES = { most: 5, kept: 16, again: 0.3, apart: 3, sees: 9, from: 22 } as const;
const NS = 'http://www.w3.org/2000/svg';

export interface HarbourMission {
  readonly el: HTMLElement;
  /** Its row was clicked. */
  begin(): boolean;
  frame(map: boolean): void;
  dispose(): void;
}

export function createHarbourMission(o: {
  empire(): Empire;
  stage: LifeStage;
  town(): { world: World; height: ArrayLike<number> };
  /** Her landing's fire. */
  home(): { x: number; z: number } | null;
  can(e: Edit): boolean;
  /** The top of the ground at a square is seen and clicked from the view as it is now. */
  seen(cell: CellKey): boolean;
  /** The first raid's tools are being shown. */
  teaching(): boolean;
  tray(): { select(id: ItemId): void; inHand: ItemId | null } | null;
  screen(p: [number, number, number]): readonly [number, number];
  look(x: number, z: number): void;
  /** The gun the pointer is on. */
  pointed(): CellKey | null;
}): HarbourMission {
  const finger = el('div', { class: 'lc-tutor-hand lc-guide-hand', attrs: { 'data-ui': 'harbour-hand', 'aria-hidden': 'true', hidden: '' }, html: icon('point') });
  const words = el('span', { class: 'lc-tutor-text' });
  const note = el('div', { class: 'lc-card lc-tutor-note', attrs: { 'data-ui': 'harbour-note', role: 'status', hidden: '' } }, [words]);
  const glow = document.createElementNS(NS, 'svg');
  glow.setAttribute('class', 'lc-harbour-places');
  glow.innerHTML = '<path/>';
  glow.style.display = 'none';
  const glowPath = glow.querySelector('path')!;
  const root = el('div', { class: 'lc-harbour-mission', attrs: { 'data-ui': 'harbour-mission', 'data-ui-keep': '' } });
  root.append(glow, finger, note);

  const api = () => contentOf(o.empire(), rules);
  const now = (): number => performance.now() / 1000;
  /** The gun she was shown to; what her town's guns had sunk; until when the good word stands. */
  let shown: CellKey | null = null, got: number | null = null, till = -Infinity;
  let good: { world: World; cells: CellKey[] } | null = null;

  const TEXT = { place: 'town-guns.place', upgrade: 'town-guns.first-up', mortar: 'town-guns.build-mortar' } as const;
  const off = addTodos(o.stage, () => {
    const asks = o.teaching() ? null : (api()?.asks ?? null);
    return asks ? [{ id: HARBOUR_ROW, text: lines.line(TEXT[asks]), picture: asks === 'mortar' ? 'mortar' : 'cannon', isDone: () => api()?.asks !== asks }] : [];
  });

  /** Free squares of hers by the water with open sea before them, the nearest her town first, a few and well apart. */
  const places = (): readonly CellKey[] => {
    const { world, height } = o.town();
    if (good?.world === world) return good.cells;
    const cells: CellKey[] = [], fire = o.home();
    good = { world, cells };
    if (!fire) return cells;
    const h = (x: number, z: number): number => height[columnIndex(x, z)] ?? 0;
    const near: { x: number; z: number; s: number }[] = [];
    const fx = Math.round(fire.x), fz = Math.round(fire.z), r = PLACES.from;
    for (let z = fz - r; z <= fz + r; z++)
      for (let x = fx - r; x <= fx + r; x++) {
        if (h(x, z) === 0 || Math.hypot(x - fx, z - fz) > r) continue;
        let sees = 0, by = false;
        for (let i = 0; i < 8; i++) {
          const ax = Math.cos((i * Math.PI) / 4), az = Math.sin((i * Math.PI) / 4);
          if (h(Math.round(x + ax), Math.round(z + az)) === 0) by = true;
          let open = true;
          for (let d = 2; d <= PLACES.sees && open; d++) open = h(Math.round(x + ax * d), Math.round(z + az * d)) === 0;
          if (open) sees++;
        }
        if (by && sees >= 2) near.push({ x, z, s: Math.hypot(x - fx, z - fz) - sees * 1.5 });
      }
    near.sort((a, b) => a.s - b.s);
    for (const p of near) {
      if (cells.length >= PLACES.kept) break;
      if (cells.some((c) => Math.hypot(keyX(c) - p.x, keyZ(c) - p.z) < PLACES.apart)) continue;
      const cell = key(p.x, h(p.x, p.z), p.z);
      if (!world.blocks.has(cell) && !world.floors.has(cell) && o.can({ type: 'placeBlock', cell, kind: 'cannon', color: 'auto', from: null })) cells.push(cell);
    }
    return cells;
  };
  /** Those in sight (behind a house a square would lie on its roof, and a click there on the house), looked at again as the view turns. */
  let sight: { at: number; of: readonly CellKey[]; cells: CellKey[] } = { at: -Infinity, of: [], cells: [] };
  const inSight = (): readonly CellKey[] => {
    const of = places();
    if (sight.of !== of || now() - sight.at > PLACES.again) sight = { at: now(), of, cells: of.filter((c) => o.seen(c)).slice(0, PLACES.most) };
    return sight.cells;
  };
  const drawPlaces = (on: boolean): void => {
    const cells = on ? inSight() : [];
    glow.style.display = cells.length ? '' : 'none';
    if (!cells.length) return;
    glowPath.setAttribute('d', cells.map((c) => {
      const y = keyY(c) * CELL_H + 0.03, x = keyX(c), z = keyZ(c);
      return `M${[[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]].map(([a, b]) => o.screen([x + a!, y, z + b!]).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
    }).join(''));
  };
  const hideHand = (): void => {
    if (!finger.hidden) finger.hidden = true;
  };
  const say = (text: string | null): void => {
    if (text !== null && words.textContent !== text) words.textContent = text;
    if (note.hidden !== (text === null)) note.hidden = text === null;
    note.classList.toggle('lc-tutor-in', text !== null);
  };

  return {
    el: root,
    begin() {
      const g = api(), asks = g?.asks;
      if (!g || !asks) return false;
      if (asks === 'upgrade') {
        // Her first that can grow, the plain Cannon before the Mortar.
        const gun = g.guns().filter((x) => !isGrownGun(x.kind)).sort((a, b) => Number(a.kind === 'mortar') - Number(b.kind === 'mortar'))[0];
        if (!gun) return false;
        shown = gun.cell;
        o.look(keyX(gun.cell) + 0.5, keyZ(gun.cell) + 0.5);
        return true;
      }
      o.tray()?.select(asks === 'mortar' ? 'mortar' : 'cannon');
      const at = inSight()[0] ?? places()[0];
      if (at !== undefined) o.look(keyX(at) + 0.5, keyZ(at) + 0.5);
      return true;
    },
    frame(map) {
      const g = api(), attack = attackOf(o.empire());
      if (!g) return;
      if (g.step === 'no') {
        if ((attack?.sails || toolsOf(o.stage)?.taught) && !o.teaching() && o.empire().raiding === null) g.begin();
        return;
      }
      const sunk = attack?.got ?? 0;
      if (got !== null && sunk > got && g.gotOne()) till = now() + T.got;
      got = sunk;
      if (g.look()?.lone) attack?.next('shelling', true);
      const quiet = map || inJob() || o.teaching();
      say(!quiet && now() < till ? lines.line('town-guns.got') : null);
      const asks = quiet ? null : g.asks;
      drawPlaces(asks === 'place' && o.tray()?.inHand === 'cannon');
      if (asks !== 'upgrade') shown = null;
      // (Pointed at, its tag is up and says the rest.)
      if (shown === null || o.pointed() === shown) return hideHand();
      const [x, y] = o.screen([keyX(shown) + 0.5, keyY(shown) * CELL_H + 0.9, keyZ(shown) + 0.5]);
      if (x < 20 || y < 60 || x > root.clientWidth - 20 || y > root.clientHeight - 140) return hideHand();
      finger.hidden = false;
      const s = finger.offsetWidth || 56;
      finger.style.transform = `translate(${Math.round(x - s * 0.475)}px, ${Math.round(y - s * 0.95)}px)`;
    },
    dispose() {
      off();
      root.remove();
    },
  };
}
