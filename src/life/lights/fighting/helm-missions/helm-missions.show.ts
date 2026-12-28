// The Missions at the helm (Fighting 15). Ashore the Missions card on the right says what to do; at the helm the
// town's cards are put away, so a fight's mission (a show's row through the logbook's hook, ../../todo.ts: the
// kraken's "Drive off the kraken", the Grey Court's patrol) was never seen there. Here those rows are, at the helm
// only, in the Missions card's own paper and lines (src/ui/lights/logbook.css), top right where it stands ashore:
// the fight nearest her first, in full ink, its hint under it. (Neighbours 09) And the town in sight's step (Hail her, ask
// her to join), placed among them by how far it is from her (at her pier, first). (09b) A row that says when it is done
// (`isDone`: the next lighthouse's line, lit) is struck through as it leaves, as a town's is. Its title's small button tucks it away to the title alone (as a hint
// tucks into the Missions); a tap brings it back. (Look 04) On a phone it is one line beside the way out, the first
// mission's name alone; a tap opens the card with its hints, the next puts it back; in a fight it is not there. With no such row, nothing shows. Nothing here is saved.
// (Sea 47) A row that is somewhere is clicked: it is the one chosen (first, and pointed at: ../../sea/chart/goals.ts), and the map opens there.

import { defineSystem, type LifeStage } from '@/life/api';
import { seaOf } from '@/life/lights/sea/show';
import { todosOf, type TodoLine } from '@/life/lights/todo';
import { townStepDone, townTodo } from '@/life/lights/towns/town-step';
import { mapK } from '@/life/lights/view';
import { isPicked, lookAt, pick } from '@/life/lights/sea/chart/goals';
import lines from './helm-missions.lines';
import './helm-missions.css';
import { seaLayer } from '@/life/page';
import { helmColumn } from '@/life/lights/frame/helm-column';

interface State {
  stage: LifeStage;
  el: HTMLElement | null;
  list: HTMLElement | null;
  tuck: HTMLButtonElement | null;
  tucked: boolean;
  drawn: string;
  /** (Neighbours 09) The rows drawn last, and those since done: struck through as they leave (as ashore), then gone. */
  last: TodoLine[];
  ticked: { row: TodoLine; at: number }[];
}

/** (Neighbours 09b) Columns from a town's ring within which she lies at her pier: her line sorts first. */
const AT_PIER = 12;
/** A done line stays struck through this long (ms), as the Missions' ashore (src/ui/lights/logbook.ts). */
const TICKED_MS = 1800;
/** (Look 04) A phone: one line, and nothing in a fight. */
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

const layerOf = seaLayer;

function make(st: State, layer: HTMLElement): void {
  const el = document.createElement('div');
  el.className = `lc-card lc-missions lc-helm-missions${TOUCH ? ' lc-helm-missions-touch' : ''}`;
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
  // (Home 42) In the frame's column, under the places; on a phone its own line.
  (TOUCH ? layer : (helmColumn() ?? layer)).appendChild(el);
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

function rowEl(st: State, r: TodoLine, rank: number, done = false): HTMLElement {
  const row = document.createElement('div');
  row.className = done ? 'lc-logbook-row lc-logbook-done' : 'lc-logbook-row';
  row.dataset.todo = r.id;
  row.dataset.rank = String(rank);
  const at = r.at;
  if (at && !done) {
    row.classList.add('lc-helm-goes');
    row.setAttribute('role', 'button');
    if (isPicked(r.id)) row.dataset.on = '';
    row.addEventListener('click', (e) => {
      // (A phone's one line: its first tap opens the card.)
      if (st.tucked) return;
      e.stopPropagation();
      pick(r.id);
      lookAt(at.x + 0.5, at.z + 0.5);
    });
  }
  const words = document.createElement('span');
  words.className = 'lc-logbook-words';
  const b = document.createElement('b');
  b.textContent = r.text;
  words.appendChild(b);
  if (r.gives && rank === 0) {
    const gives = document.createElement('span');
    gives.className = 'lc-helm-gives';
    gives.innerHTML = r.gives.svg;
    gives.append(r.gives.text);
    words.appendChild(gives);
  }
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
  create: (ctx) => ({ stage: ctx.stage, el: null, list: null, tuck: null, tucked: TOUCH, drawn: '', last: [], ticked: [] }),
  update(st) {
    const voyage = seaOf(st.stage)?.voyage;
    const layer = layerOf();
    // The fight nearest her leads (a row's `at`, from her boat); rows with no place after.
    const b = voyage?.boat;
    const far = (r: TodoLine): number => (r.at && b ? Math.hypot(r.at.x - b.x, r.at.z - b.z) : Infinity);
    // (Neighbours 09) The town in sight's step too ("Talk to Haverstock", "Ask Haverstock to join you: 800 gold"): it is done
    // at the helm, and ashore its line was the only one that said so.
    const town = voyage?.helm ? townTodo() : null;
    // (Neighbours 09b) At her pier her line leads: a shoal nearer than her ring ("Fish here") no longer sorts above it.
    // (Fighting 46) A siege's own row before all but (Wonders 02) her wonder's; (World 25) one that can wait after all.
    const rank = (r: TodoLine): number => (r.first ? -4 : r.siege ? -3 : isPicked(r.id) ? -2 : r === town && far(r) <= AT_PIER ? -1 : r.waits ? 1e6 + far(r) : far(r));
    const sorted = voyage?.helm && layer && mapK() <= 0.05 ? [...todosOf(st.stage), ...(town ? [town] : [])].sort((p, q) => rank(p) - rank(q)) : [];
    // (Neighbours 09b) A row that is always kept (the next lighthouse's) holds the last of the three when nearer ones fill them.
    const kept = sorted.find((r) => r.keep);
    const rows = kept && !sorted.slice(0, 3).includes(kept) ? [...sorted.filter((r) => r !== kept).slice(0, 2), kept] : sorted.slice(0, 3);
    // (Neighbours 09) A town's line that has left because it is done (she was hailed, she joined): struck through a moment.
    const now = performance.now();
    for (const r of st.last) if (!rows.some((q) => q.id === r.id) && !st.ticked.some((k) => k.row.id === r.id) && (townStepDone(r.id) === true || r.isDone?.() === true)) st.ticked.push({ row: r, at: now });
    // (Not forgotten while the card is put away a moment: the map, a glide.)
    if (rows.length) st.last = rows;
    st.ticked = st.ticked.filter((k) => now - k.at < TICKED_MS && !rows.some((q) => q.id === k.row.id));
    if ((!rows.length && !st.ticked.length) || !layer || (TOUCH && seaOf(st.stage)?.fighting)) {
      if (TOUCH && st.el && !st.tucked) {
        st.tucked = true;
        paintTuck(st);
      }
      if (st.el) st.el.hidden = true;
      return;
    }
    if (!st.el || !st.el.isConnected) make(st, layer);
    st.el!.hidden = false;
    const key = [...st.ticked.map((k) => `done:${k.row.id}`), ...rows.map((r) => `${r.id}:${r.text}:${r.hint ?? ''}:${r.gives?.text ?? ''}:${isPicked(r.id) ? 1 : 0}`)].join('|');
    if (key === st.drawn) return;
    st.drawn = key;
    st.list!.replaceChildren(...st.ticked.map((k) => rowEl(st, k.row, -1, true)), ...rows.map((r, i) => rowEl(st, r, i)));
  },
  dispose(st) {
    st.el?.remove();
  },
});
