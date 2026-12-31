// The helm's one sea note (Sea 20, remade by Sea 33). Owner: Sea.
//
// (Sea 33, Derek 2026-12-18: "You should be able to sail anywhere: you just push into the mist, and the only areas you
// can't go are the borders of the map.") Nothing turns her back for unlit water any more: no "too rough beyond your
// light", no water taken, no arrow home. One plain note is left (Home 45: the rough water's went with the squalls):
//
//   edge     near the chart's edge (the voyage's `edge`, src/empire/voyage/voyage.ts: she eases over its last
//            columns and is held at its line): "The chart ends here…". Up from NOTE.edgeOn, gone under NOTE.edgeOff
//
// The note is the helm's keys line's look (`lc-card lc-job-hint`) set under the top edge where the frame's caption
// stands (`.lc-job-show`). The dinghy and anything but her helm: no note. It fades in and out.

import lines from './turnback.lines';
import './turnback.css';

/** The thresholds, on the voyage's own numbers. */
export const NOTE = {
  /** The voyage's `edge` from which the chart's end is told, and under which it goes (a little under, so it never flickers). */
  edgeOn: 0.3,
  edgeOff: 0.2,
} as const;

export type Note = 'edge';

/** What she feels, as the voyage says it. */
export interface Felt {
  edge: number;
}

/** The note for what she feels, or null. `was`: the note up now (the edge's holds until `edge` is under NOTE.edgeOff). */
export function noteOf(f: Felt, was: Note | null = null): Note | null {
  return f.edge >= NOTE.edgeOn || (was === 'edge' && f.edge >= NOTE.edgeOff) ? 'edge' : null;
}

/** The words for a note (`short`: a phone's few). */
export function wordsOf(n: Note, short = false): string {
  return lines.line(short ? `turnback.${n}-short` : `turnback.${n}`);
}

/** The note, on the sea's layer (./start.ts mounts it and steps it once a frame with what she feels, or null off a helm). */
export function mountTurnback(layer: HTMLElement, short = false): { step(felt: Felt | null): void; readonly note: Note | null } {
  const el = document.createElement('div');
  el.className = 'lc-card lc-job-hint lc-sea-turnback';
  el.dataset.ui = 'sea-turnback';
  layer.appendChild(el);
  let note: Note | null = null;
  return {
    get note() {
      return note;
    },
    step(felt) {
      const now = felt ? noteOf(felt, note) : null;
      if (now === note) return;
      // (Its words change in place; going, it fades with its last words still on it.)
      if (now) el.textContent = wordsOf(now, short);
      el.classList.toggle('lc-sea-turnback-on', now !== null);
      note = now;
    },
  };
}
