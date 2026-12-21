// The Missions at the helm (Fighting 15). Ashore the Missions card on the right says what to do; at the helm the
// town's cards are put away, so a fight's mission (a show's row through the logbook's hook, ../../todo.ts: the
// kraken's "Drive off the kraken", the Grey Court's patrol) was never seen there. Here those rows are, at the helm
// only, in the Missions card's own paper and lines (src/ui/lights/logbook.css), top right where it stands ashore:
// the fight nearest her first, in full ink, its hint under it. (Neighbours 09) And the town in sight's step (Hail her, ask
// her to join), placed among them by how far it is from her. Its title's small button tucks it away to the title alone (as a hint
// tucks into the Missions); a tap brings it back. With no such row, nothing shows. Nothing here is saved.

import { defineSystem, type LifeStage } from '@/life/api';
import { seaOf } from '@/life/lights/sea/show';
import { todosOf, type TodoLine } from '@/life/lights/todo';
import { townTodo } from '@/life/lights/towns/town-step';
import { appView } from '@/life/lights/view';
import lines from './helm-missions.lines';
import './helm-missions.css';

interface State {
  stage: LifeStage;
  el: HTMLElement | null;
  list: HTMLElement | null;
  tuck: HTMLButtonElement | null;
  tucked: boolean;
  drawn: string;
}

const layerOf = (): HTMLElement | null => (typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]'));
const mapK = (): number => (appView() as { nav?: { map(): { k: number } } } | undefined)?.nav?.map().k ?? 0;

function make(st: State, layer: HTMLElement): void {
  const el = document.createElement('div');
  el.className = 'lc-card lc-missions lc-helm-missions';
  el.dataset.ui = 'helm-missions';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', lines.line('helm-missions.title'));
  const h3 = document.createElement('h3');
  const title = document.createElement('span');
  title.textContent = lines.line('helm-missions.title');
  const tuck = document.createElement('button');
  tuck.type = 'button';
  tuck.className = 'lc-helm-tuck';
  tuck.dataset.ui = 'helm-missions-tuck';
  h3.append(title, tuck);
  const list = document.createElement('div');
  list.className = 'lc-logbook-list';
  el.append(h3, list);
  // Never a shot or a turn of the view: a press here stays here.
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'click', 'wheel'] as const) el.addEventListener(ev, (e) => e.stopPropagation());
  el.addEventListener('click', () => {
    st.tucked = !st.tucked;
    paintTuck(st);
  });
  layer.appendChild(el);
  Object.assign(st, { el, list, tuck });
  paintTuck(st);
}

function paintTuck(st: State): void {
  if (!st.el || !st.tuck) return;
  st.el.classList.toggle('lc-helm-tucked', st.tucked);
  st.tuck.textContent = st.tucked ? '+' : '–';
  st.tuck.setAttribute('aria-label', lines.line(st.tucked ? 'helm-missions.open' : 'helm-missions.tuck'));
  st.tuck.setAttribute('aria-expanded', String(!st.tucked));
}

function rowEl(r: TodoLine, rank: number): HTMLElement {
  const row = document.createElement('div');
  row.className = 'lc-logbook-row';
  row.dataset.todo = r.id;
  row.dataset.rank = String(rank);
  const words = document.createElement('span');
  words.className = 'lc-logbook-words';
  const b = document.createElement('b');
  b.textContent = r.text;
  words.appendChild(b);
  if (r.hint && rank === 0) {
    const hint = document.createElement('span');
    hint.className = 'lc-helm-hint';
    hint.textContent = r.hint;
    words.appendChild(hint);
  }
  row.appendChild(words);
  return row;
}

export default defineSystem<State>({
  id: 'lights.fighting.helm-missions',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, el: null, list: null, tuck: null, tucked: false, drawn: '' }),
  update(st) {
    const voyage = seaOf(st.stage)?.voyage;
    const layer = layerOf();
    // The fight nearest her leads (a row's `at`, from her boat); rows with no place after.
    const b = voyage?.boat;
    const far = (r: TodoLine): number => (r.at && b ? Math.hypot(r.at.x - b.x, r.at.z - b.z) : Infinity);
    // (Neighbours 09) The town in sight's step too ("Hail Haverstock", "Ask Haverstock to join: 800 gold"): it is done
    // at the helm, and ashore its line was the only one that said so.
    const town = voyage?.helm ? townTodo() : null;
    const rows = voyage?.helm && layer && mapK() <= 0.05 ? [...todosOf(st.stage), ...(town ? [town] : [])].sort((p, q) => far(p) - far(q)).slice(0, 3) : [];
    if (!rows.length || !layer) {
      if (st.el) st.el.hidden = true;
      return;
    }
    if (!st.el || !st.el.isConnected) make(st, layer);
    st.el!.hidden = false;
    const key = rows.map((r) => `${r.id}:${r.text}:${r.hint ?? ''}`).join('|');
    if (key === st.drawn) return;
    st.drawn = key;
    st.list!.replaceChildren(...rows.map((r, i) => rowEl(r, i)));
  },
  dispose(st) {
    st.el?.remove();
  },
});
