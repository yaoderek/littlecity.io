// "Send home" and "Stop here" (Sea 48), the one act behind every place that offers it: the tag by a ship, at the helm and
// in the town; her boat on the maps; her card and the Fleet list. Owner: Sea.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { herName } from '@/life/lights/ships/names';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import { hullBar, wholeOf } from '../mends/hull-bar';
import lines from './homeward.lines';
import type { FleetShip } from './fleet.rules';
import homewardRules from './homeward.rules';

type Rules = Parameters<typeof contentOf>[0];

/** She may be sent home, is on her way, or neither (she lies at home, or is in her hand). */
export type HomeState = 'may' | 'going' | null;

export function homeState(e: Rules, ship: FleetShip): HomeState {
  const h = contentOf(e, homewardRules);
  return h?.going(ship) ? 'going' : h?.may(ship) ? 'may' : null;
}
export const homeWord = (s: HomeState): string => (s ? lines.line(s === 'going' ? 'homeward.stay' : 'homeward.send') : '');
/** Sends her, or stops her on her way. Why not, in words, or null: done. */
export function homeAct(e: Rules, ship: FleetShip): string | null {
  const h = contentOf(e, homewardRules);
  if (h?.going(ship)) h.stay(ship);
  else if (h?.send(ship) === 'fight') return lines.line('homeward.fight');
  return null;
}
export const nameOf = (ship: FleetShip): string => (ship === 'first' ? chartLines.line('chart.first-boat') : herName(ship));

/** A map tag's button for it, and her bar while she is hurt; `set` as often as the tag is drawn. */
export function homeButton(e: () => Rules | null, chosen: () => FleetShip | null): { el: HTMLButtonElement; bar: HTMLElement; set(ship: FleetShip | null): void } {
  const b = document.createElement('button'), bar = hullBar();
  b.type = 'button';
  b.className = 'lc-text-btn';
  b.dataset.act = 'send-home';
  b.hidden = true;
  /** Why not, said on the button this long. */
  let no: { ship: FleetShip; text: string; till: number } | null = null;
  const set = (ship: FleetShip | null): void => {
    const em = e(), s = ship === null || !em ? null : homeState(em, ship);
    if (no && (no.ship !== ship || performance.now() > no.till)) no = null;
    const w = no?.text ?? homeWord(s);
    if (b.hidden !== !s) b.hidden = !s;
    if (s && b.textContent !== w) b.textContent = w;
    const kind = ship === null ? undefined : ship === 'first' ? 'first' : (em as unknown as Pick<Empire, 'ships'> | null)?.ships().find((x) => x.id === ship)?.kind;
    bar.set(em && ship !== null && kind ? wholeOf(em, ship, kind) : null);
  };
  b.addEventListener('click', () => {
    const em = e(), ship = chosen();
    if (!em || ship === null) return;
    const text = homeAct(em, ship);
    no = text ? { ship, text, till: performance.now() + 1600 } : null;
    set(ship);
  });
  return { el: b, bar: bar.el, set };
}
