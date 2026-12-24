// Word of an attack from the sea on her town (Fighting 30): one line at the top from the moment they are seen till they are
// gone, in the manner of the trade routes' (./route-alert.ts), with "See" that takes the view to them, or, at a helm far off,
// "Sail home" that has her there at once; then how it ended, a few seconds. Owner: Fighting.

import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { atHelm } from '@/life/lights/at-helm/at-helm';
import lines from '@/life/lights/fighting/town-attack/town-attack.lines';
import { HOME } from '@/life/lights/fighting/town-attack/town-attack.show';
import rules, { type Attack, type TownAttack } from '@/life/lights/fighting/town-attack/town-attack.rules';
import { seaOf } from '@/life/lights/sea/show';
import { inJob } from '@/life/lights/view';
import { el } from '../../dom';
import type { Empire } from '../api';

const SAIL = '<svg class="lc-route-sail" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18l-3 4H6z" fill="#5a2f28" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 3v14M11 4 4.5 15H11zM12.5 5c4 2 6 6 6.5 10h-6.5z" fill="#c8362f" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
/** Seconds the end's line stands. */
const STANDS = 7;

export interface AttackAlert {
  readonly el: HTMLElement;
  /** Where they are (the red mark at the screen's edge points there), or null: no attack. */
  at(): { x: number; z: number } | null;
  frame(): void;
}

export const attackOf = (e: Empire): TownAttack | null => contentOf(e, rules);
/** The line of an attack under way: seen, coming on, and as the great ship comes. */
export function sayNow(a: Pick<Attack, 'kind' | 'ships' | 'fired'>): string {
  if (a.ships.some((s) => s.kind === 'great' && (s.mode === 'comes' || s.mode === 'fires'))) return lines.line('town-attack.on-great');
  return a.fired ? lines.line(`town-attack.on-${a.kind}`) : lines.line(`town-attack.seen-${a.kind}`);
}
export const sayEnd = (a: Pick<Attack, 'over' | 'broken'>): string => {
  const n = a.broken.length;
  return a.over !== 'beaten' ? lines.line('town-attack.over', { n }) : n ? lines.line('town-attack.beaten-broken', { n }) : lines.line('town-attack.beaten');
};

export function createAttackAlert(o: { empire(): Empire; stage: LifeStage; look(x: number, z: number): void }): AttackAlert {
  const words = el('span', {});
  const act = el('button', { class: 'lc-text-btn', attrs: { type: 'button', 'data-act': 'see' } });
  const root = el('div', { class: 'lc-card lc-route-alert lc-attack-alert', attrs: { 'data-ui': 'attack-alert', 'data-ui-keep': '', role: 'status', hidden: '' } }, [el('span', { html: SAIL, attrs: { style: 'display:inline-flex' } }), words, act]);
  let told = -1, until = 0, said = '';
  /** What the button does now. */
  let does: 'see' | 'home' | null = null;
  const at = (): { x: number; z: number } | null => {
    const a = attackOf(o.empire())?.now;
    return a?.ships.find((s) => s.mode !== 'sunk' && s.mode !== 'leaves') ?? null;
  };
  root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  act.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (does === 'home') seaOf(o.stage)?.home?.(true);
    else if (does === 'see') {
      const p = at(), town = attackOf(o.empire())?.town;
      // (Between them and her town, so both are in sight.)
      if (p) o.look(town ? (p.x + town.x) / 2 : p.x, town ? (p.z + town.z) / 2 : p.z);
    }
  });
  return {
    el: root,
    at,
    frame() {
      const api = attackOf(o.empire());
      if (!api) return;
      const now = performance.now() / 1000;
      if (told < 0) told = api.ended;
      if (api.ended !== told) {
        told = api.ended;
        said = api.last ? sayEnd(api.last) : '';
        until = now + STANDS;
      }
      const a = api.now, town = api.town, helm = atHelm(), boat = helm ? seaOf(o.stage)?.voyage.boat : null;
      const far = !!boat && !!town && Math.hypot(boat.x - town.x, boat.z - town.z) > HOME;
      // (At a helm off her own harbour the ships and their bar say it: no line over them.)
      const text = a && at() ? (helm && !far ? '' : sayNow(a)) : now < until ? said : '';
      does = !a || !text || (!helm && inJob()) ? null : !helm ? 'see' : seaOf(o.stage)?.home?.(false) === 'ok' ? 'home' : null;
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
