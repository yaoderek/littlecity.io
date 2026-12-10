// A raid as the interface tells it (CONTRACTS Stage 3; design 11). Owner: Interface.
//
//   sails       when the rules say sails have left the mist (`raid`): one plain line at the top ("Sails in
//               the mist! Raiders are coming.", or "Thornwick warns: raiders are coming." when a friendly
//               town warned), and a small mark on the map where they come from while the raid is on.
//               (In Empire this line takes the place of the base game's "Raiders off the coast!" card.)
//   the end     when Defence reports it (`raidOver`): one line saying what happened ("Seen off." / "They
//               burnt 2 buildings and took 40 gold. Mend them: Tools, Mend.").
//
// The guns' bubbles are the Defence owner's and left alone. Nothing here decides anything.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import { el } from '../dom';
import type { Empire, EmpireEvents, RaidLoss, Town } from './api';
import { raidLine, raidEndLine } from './words';

/** The longship's mark on the map: a striped sail over a hull, in ink (24 × 24). */
const SAIL = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v13" fill="none" stroke="#3a2f2a" stroke-width="1.6" stroke-linecap="round"/><path d="M6 5h12l-1 9H7z" fill="#f3ead8" stroke="#3a2f2a" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.4 8h11.2M6.7 11h10.6" stroke="#b8402e" stroke-width="1.8"/><path d="M3 16h18l-3 4H6z" fill="#7a5a3c" stroke="#3a2f2a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

/** Who warned of this raid: the first friendly town the player has met, by name (null: none). */
export function warnerOf(towns: readonly Town[], states: ReturnType<Empire['towns']>): string | null {
  const s = states.find((x) => x.met && x.stance === 'friendly');
  return s ? (towns.find((x) => x.id === s.id)?.name ?? null) : null;
}

export interface RaidUi {
  readonly el: HTMLElement;
  /** Sails out of the mist (the rules' `raid` event). */
  sails(p: EmpireEvents['raid']): void;
  /** The raid is over: what it cost. */
  over(loss: RaidLoss): void;
  /** Once a frame: `map` is whether the view is the map now. */
  frame(map: boolean): void;
  debug(): { from: { x: number; z: number } | null; mark: boolean };
  dispose(): void;
}

export function createRaidUi(o: {
  empire: () => Empire;
  /** The world's survivor towns (for who warned), or none. */
  towns: () => readonly Town[];
  /** One plain line at the top (the count's passing line). */
  line(text: string): void;
  worldToScreen(p: Vec3): readonly [number, number];
}): RaidUi {
  const mark = el('div', { class: 'lc-find-pin lc-raid-mark', attrs: { 'data-ui': 'raid-mark', role: 'img', 'aria-label': t('Raiders'), hidden: '' }, html: SAIL });
  const root = el('div', { class: 'lc-finds lc-raid', attrs: { 'data-ui': 'raid' } }, [mark]);
  /** Where the raid under way comes from, while it is on. */
  let from: { x: number; z: number } | null = null;
  let id: number | null = null;

  // The rules answer what a raid cost only to whoever reports it (Defence): the interface hears it here.
  const e = o.empire();
  const report = e.raidOver.bind(e);
  e.raidOver = (rid, r) => {
    const loss = report(rid, r);
    if (loss) api.over(loss);
    return loss;
  };
  const offRaid = e.on('raid', (p) => api.sails(p));

  const api: RaidUi = {
    el: root,
    sails(p) {
      from = { x: p.from.x, z: p.from.z };
      id = p.id;
      o.line(raidLine(p.warned ? warnerOf(o.towns(), o.empire().towns()) : null));
    },
    over(loss) {
      from = null;
      id = null;
      o.line(raidEndLine(loss));
    },
    frame(map) {
      // The raid closed without a word from Defence (a page left mid-raid): the mark goes quietly.
      if (id !== null && id >= 0 && o.empire().raiding !== id) from = null;
      const show = map && from !== null;
      if (mark.hidden === show) mark.hidden = !show;
      if (!show) return;
      const [x, y] = o.worldToScreen([from!.x + 0.5, 0, from!.z + 0.5]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return void (mark.hidden = true);
      const W = root.clientWidth || window.innerWidth, H = root.clientHeight || window.innerHeight;
      // Kept on the screen's edge when they come from beyond it.
      const cx = Math.min(Math.max(16, x), W - 16), cy = Math.min(Math.max(16, y), H - 16);
      mark.style.transform = `translate(${(cx - 13).toFixed(1)}px, ${(cy - 26).toFixed(1)}px)`;
    },
    debug: () => ({ from, mark: !mark.hidden }),
    dispose() {
      offRaid();
      e.raidOver = report;
      root.remove();
    },
  };
  return api;
}
