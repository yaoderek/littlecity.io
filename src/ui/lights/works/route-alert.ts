// Word of a raider on her trade routes (Home 18, part 2): one line at the top while it is after a ship of hers, with "See"
// that takes the view there; then how it ended, for a few seconds. Owner: Home.

import { contentOf } from '@/empire/lights/shared/content';
import routeRaid from '@/life/lights/home/routes/route-raid.rules';
import { el } from '../../dom';
import type { Empire } from '../api';
import { herName } from '../shipyard';
import lines from './route.lines';

const SAIL = '<svg class="lc-route-sail" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18l-3 4H6z" fill="#5a4332" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 3v14M11 4 4.500 15H11zM12.500 5c4 2 6 6 6.500 10h-6.500z" fill="#2b2123" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M11 3l5-1.200-1 2.400z" fill="#c8362f"/></svg>'.replace(/(\.\d)00/g, '$1');
/** Seconds the end's line stands. */
const STANDS = 7;

export interface RouteAlert {
  readonly el: HTMLElement;
  frame(o: { hidden: boolean }): void;
}

export function createRouteAlert(o: { empire(): Empire; look(x: number, z: number): void }): RouteAlert {
  const words = el('span', {});
  const see = el('button', { class: 'lc-text-btn', text: lines.line('route.see'), attrs: { type: 'button', 'data-act': 'see' } });
  const root = el('div', { class: 'lc-card lc-route-alert', attrs: { 'data-ui': 'route-alert', role: 'status', hidden: '' } }, [el('span', { html: SAIL, attrs: { style: 'display:inline-flex' } }), words, see]);
  see.addEventListener('click', (ev) => {
    ev.stopPropagation();
    // (To her ship: the raider is on its way there, maybe still in the mist.)
    const raid = contentOf(o.empire(), routeRaid), at = raid?.prey ?? raid?.raider;
    if (at) o.look(at.x, at.z);
  });
  let told = -1, until = 0, said = '';
  return {
    el: root,
    frame({ hidden }) {
      const raid = contentOf(o.empire(), routeRaid);
      if (!raid) return;
      const now = performance.now() / 1000;
      if (told < 0) told = raid.ended;
      const r = raid.raider, on = r && r.phase !== 'flees';
      if (raid.ended !== told) {
        told = raid.ended;
        const l = raid.last!;
        said = l.end === 'robbed' ? lines.line('route.took', { name: herName(l.ship) }) : l.end === 'driven' ? lines.line('route.driven', { name: herName(l.guard ?? l.ship) }) : l.end === 'sunk' ? lines.line('route.sunk') : '';
        until = said ? now + STANDS : 0;
      }
      const text = on ? lines.line('route.hunts', { name: herName(r.ship) }) : now < until ? said : '';
      if (text && words.textContent !== text) words.textContent = text;
      if (see.hidden !== !on) see.hidden = !on;
      const hide = hidden || !text;
      if (root.hidden !== hide) root.hidden = hide;
    },
  };
}
