// The treasure's trail on the big map, drawn or put by (Sea 45): one small button, the same on the helm's map (../chart/world-map.ts)
// and on the town's (./map.show.ts), and one answer for both. Owner: Sea.
import { TAG_ART } from './tag-art';
import lines from './treasure.lines';
import './treasure.css';

let on = true;
const all = new Set<HTMLButtonElement>();
export const trailOn = (): boolean => on;

export function trailButton(changed: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lc-trail-btn';
  b.dataset.ui = 'treasure-trail';
  b.title = lines.line('treasure.case');
  b.setAttribute('aria-label', lines.line('treasure.case'));
  b.setAttribute('aria-pressed', String(on));
  b.innerHTML = TAG_ART;
  b.hidden = true;
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    b.blur();
    on = !on;
    for (const o of all) o.setAttribute('aria-pressed', String(on));
    changed();
  });
  all.add(b);
  return b;
}
