// A discovery's name, written on the ground beside the building (design 7.3; Home 05). Owner: Interface.
//
// The town plays the discovery (src/life/lights/discovery.system.ts): a pencil line runs round the new
// building, and through `labelsOn(stage)` it says which names are being written where and for how long.
// Here each is written in the same pencil, just under the line's nearest corner as the view has it, a
// letter at a time in about half a second, following the town as the view moves, faded out as the town's
// label ends. The name alone: no "Discovered!", no card behind it.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { labelsOn, type TownLabel } from '@/life/lights/discovery.system';
import { shapeOfEntry } from '@/life/lights/home/first-shape/first-shape.rules';
import { sizeOf } from '@/life/lights/boxes';
import { el } from '../dom';
import { entryOf } from './words';
import './recipes.css';

/**
 * The name of an entry as the player reads it (the first shapes' are their own lines). (Slice 04e) In an Empire a house
 * right beside a windmill bakes (src/empire/lights/home/gold.ts): the guide asks for it as a bakery, so it is the Bakery.
 */
export const discoveryName = (entry: string): string => (shapeOfEntry(entry) ? t(entry) : entry === 'mill-house' ? t('Bakery') : (entryOf(entry)?.name ?? entry));

/** Seconds a name takes to write itself, and to fade at its end. */
const WRITE = 0.55, FADE = 0.6;

export interface DiscoveryNames {
  readonly el: HTMLElement;
  /** Once a frame: new names appear, old ones go, all follow the town. */
  frame(): void;
  /** The entries whose names are showing (tests, the console). */
  showing(): string[];
  dispose(): void;
}

/**
 * (Home 06b5) `nameOf`: the name the town gives this building now, where it is not the entry's own (a Shop that
 * bakes is the Bakery the guide's note and card asked for), else null. `told`: an unlock note over the town says
 * this name already (Home 09's): it is not written on the ground as well, for the whole of its time (the note
 * and the name last about as long; written after the note goes it would only flash up as it fades).
 */
export function createDiscoveryNames(
  stage: LifeStage,
  worldToScreen: (p: Vec3) => readonly [number, number],
  nameOf: (l: TownLabel) => string | null = () => null,
  told: (l: TownLabel) => boolean = () => false,
): DiscoveryNames {
  const layer = el('div', { class: 'lc-unlocks', attrs: { 'data-ui': 'discoveries' } });
  const shown = new Map<TownLabel, HTMLElement>();
  const quiet = new WeakSet<TownLabel>();
  const place = (l: TownLabel, node: HTMLElement, taken: { l: number; t: number; r: number; b: number }[]): void => {
    // Under the pencil line's lowest corner on the page, centred on the building.
    const [x] = worldToScreen([l.x, l.y, l.z]);
    let low = -Infinity;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) low = Math.max(low, worldToScreen([l.x + sx * l.rx, l.y, l.z + sz * l.rz])[1]);
    const { w, h } = sizeOf(node), room = sizeOf(layer);
    const W = room.w || window.innerWidth;
    const H = room.h || window.innerHeight;
    const left = Math.min(Math.max(8, x - w / 2), Math.max(8, W - w - 8));
    let top = Math.min(Math.max(8, low + 4), Math.max(8, H - h - 8));
    // Two names never lie on each other (Home 05c: two Discoveries side by side): the later is written a line lower.
    for (let i = 0; i < 4; i++) {
      const on = taken.find((q) => left < q.r && left + w > q.l && top < q.b && top + h > q.t);
      if (!on) break;
      top = on.b + 2;
    }
    taken.push({ l: left, t: top, r: left + w, b: top + h });
    node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px) rotate(-2deg)`;
    // Written a letter at a time; the whole name fades at the end.
    const letters = node.children;
    const upTo = Math.ceil((l.age / WRITE) * letters.length);
    for (let i = 0; i < letters.length; i++) (letters[i] as HTMLElement).style.opacity = i < upTo ? '1' : '0';
    node.style.opacity = Math.max(0, Math.min(1, (l.life - l.age) / FADE)).toFixed(2);
  };
  return {
    el: layer,
    frame() {
      const labels = labelsOn(stage);
      const live = new Set(labels);
      for (const [l, node] of shown) {
        if (!live.has(l)) {
          node.remove();
          shown.delete(l);
        }
      }
      const taken: { l: number; t: number; r: number; b: number }[] = [];
      for (const l of labels) {
        if (quiet.has(l) || told(l)) {
          quiet.add(l);
          shown.get(l)?.remove();
          shown.delete(l);
          continue;
        }
        let node = shown.get(l);
        const name = nameOf(l) ?? discoveryName(l.entry);
        if (node && node.getAttribute('aria-label') !== name) {
          node.remove();
          node = undefined;
        }
        if (!node) {
          node = el('div', { class: 'lc-ground-name', attrs: { 'data-ui': 'discovery', 'data-entry': l.entry, 'aria-label': name } }, Array.from(name).map((ch) => el('span', { text: ch })));
          shown.set(l, node);
          layer.append(node);
        }
        place(l, node, taken);
      }
    },
    showing: () => [...shown.keys()].map((l) => l.entry),
    dispose() {
      for (const node of shown.values()) node.remove();
      shown.clear();
      layer.remove();
    },
  };
}
