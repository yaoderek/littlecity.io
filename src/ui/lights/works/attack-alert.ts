// Word of an attack from the sea on her town (Fighting 30): one line at the top from the moment they are seen till they are
// gone, in the manner of the trade routes' (./route-alert.ts), with "See" that takes the view to them, or, at a helm far off,
// "Sail home" that has her there at once; then how it ended, a few seconds. (Fighting 34) Her gold on its way out to sea has the
// line to itself, and its mark and sum stand over the ship that has it. Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { atHelm } from '@/life/lights/at-helm/at-helm';
import lines from '@/life/lights/fighting/town-attack/town-attack.lines';
import { HOME } from '@/life/lights/fighting/town-attack/town-attack.show';
import { carrierOf } from '@/life/lights/fighting/town-attack/robbery.draw';
import rules, { type Attack, type TownAttack } from '@/life/lights/fighting/town-attack/town-attack.rules';
import { whereFrom } from '@/life/lights/fighting/where';
import { seaOf } from '@/life/lights/sea/show';
import { inJob } from '@/life/lights/view';
import type { Loot } from '@/life/lights/fighting/town-attack/thieves';
import { num } from '@/i18n';
import { el } from '../../dom';
import { COIN } from '../count';
import type { Empire } from '../api';

const SAIL = '<svg class="lc-route-sail" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18l-3 4H6z" fill="#5a2f28" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 3v14M11 4 4.5 15H11zM12.5 5c4 2 6 6 6.5 10h-6.5z" fill="#c8362f" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
/** Seconds the end's line stands. */
const STANDS = 7;
/** (Home 41) And the word of her first raid's sails. */
const SIGHTED = 14;
/** (Neighbours 10) Seconds a town's ship come to help is told of. */
const HELPS = 6;
/** Pixels down the screen the sum's foot stands at the least: under the foe's bar, and under the line at the top while it is there. */
const UNDER = { line: 130, bar: 84 } as const;
/** How high over the water the sum stands: the masthead. */
const MAST = { brig: 3.6, sloop: 2.9, great: 5.6, longship: 3.2 } as const;

export interface AttackAlert {
  readonly el: HTMLElement;
  /** The sum over the ship that has her gold. */
  readonly tag: HTMLElement;
  /** Where her gold is on its way out to sea (the map's mark), or null. */
  thief(): { x: number; z: number } | null;
  /** Where they are (the red mark at the screen's edge points there), or null: no attack. */
  at(): { x: number; z: number } | null;
  /** The view goes to them, her town in sight too (its button, and the mission's click). False: no attack. */
  see(): boolean;
  frame(): void;
}

export const attackOf = (e: Empire): TownAttack | null => contentOf(e, rules);
/** The line of an attack under way: seen, coming on, and as the great ship comes. */
export function sayNow(a: Pick<Attack, 'kind' | 'ships' | 'fired'> & Partial<Pick<Attack, 'boat' | 'loot' | 'by'>>): string {
  if (a.loot) return sayLoot(a.loot);
  const b = a.boat;
  if (b && b.phase !== 'gone' && !b.empty) return lines.line(b.phase === 'out' ? 'town-attack.on-boat' : 'town-attack.on-rob');
  if (b?.folk && b.phase === 'back') return lines.line('town-attack.loot-folk');
  if (a.ships.some((s) => s.kind === 'great' && (s.mode === 'comes' || s.mode === 'fires'))) return lines.line('town-attack.on-great');
  if (a.kind === 'chase') return '';
  // (Neighbours 10) A town she fired on, come for it: by its name.
  if (a.by) return lines.line(a.fired ? 'town-attack.on-revenge' : 'town-attack.seen-revenge', { town: a.by.name });
  return a.fired ? lines.line(`town-attack.on-${a.kind}`) : lines.line(`town-attack.seen-${a.kind}`);
}
/** Her gold: gone, back, or lost. */
export const sayLoot = (l: Pick<Loot, 'gold' | 'end'>): string => lines.line(l.end === 'won' ? 'town-attack.loot-won' : l.end === 'lost' ? 'town-attack.loot-lost' : 'town-attack.on-loot', { gold: num(l.gold) });
export const sayEnd = (a: Pick<Attack, 'over' | 'broken'> & Partial<Pick<Attack, 'loot' | 'back'>>): string => {
  if (a.loot) return sayLoot(a.loot);
  if (a.back) return lines.line('town-attack.back');
  const n = a.broken.length;
  return a.over !== 'beaten' ? lines.line('town-attack.over', { n }) : n ? lines.line('town-attack.beaten-broken', { n }) : lines.line('town-attack.beaten');
};

export function createAttackAlert(o: { empire(): Empire; stage: LifeStage; look(x: number, z: number): void; screen(p: [number, number, number]): readonly [number, number] }): AttackAlert {
  const words = el('span', {});
  const act = el('button', { class: 'lc-text-btn', attrs: { type: 'button', 'data-act': 'see' } });
  const root = el('div', { class: 'lc-card lc-route-alert lc-attack-alert', attrs: { 'data-ui': 'attack-alert', 'data-ui-keep': '', role: 'status', hidden: '' } }, [el('span', { html: SAIL, attrs: { style: 'display:inline-flex' } }), words, act]);
  const sum = el('b', {});
  const tag = el('div', { class: 'lc-loot-tag', attrs: { 'data-ui': 'loot-tag', 'data-ui-keep': '', hidden: '' } }, [el('span', { html: COIN, attrs: { style: 'display:inline-flex' } }), sum]);
  let told = -1, until = 0, said = '', rested = false, sighted = false;
  /** Since when she has been near the ship that has her gold, at a helm (0: she is not). */
  let near = 0;
  /** (Neighbours 10) The attack a town's ship came to help in, and since when. */
  let helped = -1, helps = 0;
  /** What the button does now. */
  let does: 'see' | 'home' | null = null;
  const thief = (): { x: number; z: number } | null => {
    const l = attackOf(o.empire())?.now?.loot;
    return l && l.ship && !l.end ? l : null;
  };
  /** The mark and the sum ride over its masts. */
  const mark = (): void => {
    // (In the town it goes with the men who carry it, then with their boat.)
    const l = thief() as Loot | null, man = l ? null : carrierOf(o.stage);
    if (tag.hidden !== (!l && !man)) tag.hidden = !l && !man;
    if (!l && !man) return;
    const [x, y] = o.screen(l ? [l.x, MAST[l.kind], l.z] : [man!.x, man!.y, man!.z]), text = num(l ? l.gold : attackOf(o.empire())!.stake());
    if (sum.textContent !== text) sum.textContent = text;
    // (Far off its masts reach up behind the line at the top: the sum stands under that.)
    const least = root.hidden ? UNDER.bar : UNDER.line, down = y > -160 && y < least ? least : y;
    tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(down)}px) translate(-50%, -100%)`;
  };
  const at = (): { x: number; z: number } | null => {
    const api = attackOf(o.empire()), a = api?.now;
    if (a?.loot) return a.loot.end ? null : thief() ?? api!.town;
    return a?.ships.find((s) => s.mode !== 'sunk' && s.mode !== 'leaves') ?? null;
  };
  const see = (): boolean => {
    const p = at(), town = attackOf(o.empire())?.town;
    // (Between them and her town, so both are in sight.)
    if (p && thief()) o.look(p.x, p.z);
    else if (p) o.look(town ? (p.x + town.x) / 2 : p.x, town ? (p.z + town.z) / 2 : p.z);
    return !!p;
  };
  root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  act.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (does === 'home') seaOf(o.stage)?.home?.(true);
    else if (does === 'see') see();
  });
  return {
    el: root,
    tag,
    thief,
    at,
    see,
    frame() {
      const api = attackOf(o.empire());
      if (!api) return;
      mark();
      const now = performance.now() / 1000;
      if (told < 0) told = api.ended;
      if (api.ended !== told) {
        told = api.ended;
        said = api.last ? sayEnd(api.last) : '';
        until = now + STANDS;
      }
      // (Fighting 42) Her fleet home with a raid due soon: said once in a game.
      if (!rested && api.rest !== null) {
        rested = true;
        said = lines.line('town-attack.rest', { n: Math.max(1, Math.round(api.rest / 60)) });
        until = now + STANDS;
      }
      // (Home 41) Her first raid's sails, some minutes before it: said once, and "Place a Cannon by the shore" stands in the Missions.
      const s = api.sails;
      if (s && !sighted) {
        sighted = true;
        const from = api.town ?? { x: s.x, z: s.z };
        said = lines.line('town-attack.sails', { where: whereFrom(from, s), n: Math.max(1, Math.round(s.left / 60)) });
        until = now + SIGHTED;
      }
      const a = api.now, town = api.town, helm = atHelm(), boat = helm ? seaOf(o.stage)?.voyage.boat : null;
      const far = !!boat && !!town && Math.hypot(boat.x - town.x, boat.z - town.z) > HOME;
      // (At a helm off her own harbour the ships and their bar say it: no line over them.)
      // (Her gold's line stands wherever she is: it says what to do.)
      // (Near them it steps aside after a moment, for it would cover the ship she is after; the Missions say it still.)
      const l = a?.loot?.ship && !a.loot.end ? a.loot : null;
      near = l && boat && Math.hypot(boat.x - l.x, boat.z - l.z) < HOME ? near || now : 0;
      if (a?.ally && helped !== a.id) [helped, helps] = [a.id, now];
      const help = a?.ally && !a.loot && !a.boat && now - helps < HELPS ? lines.line('town-attack.ally', { town: a.ally.name }) : '';
      const text = help ? help : a?.loot ? (near && now - near > STANDS ? '' : sayNow(a)) : a && at() ? (helm && !far && !a.boat ? '' : sayNow(a)) : now < until ? said : '';
      does = !a || !text || a.loot?.end || (!helm && inJob()) ? null : !helm ? 'see' : seaOf(o.stage)?.home?.(false) === 'ok' ? 'home' : null;
      if (text && words.textContent !== text) words.textContent = text;
      if (does) {
        const w = lines.line(`town-attack.${does}`);
        if (act.textContent !== w) act.textContent = w;
        act.dataset.act = does;
      }
      if (act.hidden !== !does) act.hidden = !does;
      if (root.hidden !== !text) root.hidden = !text;
    },
  };
}
