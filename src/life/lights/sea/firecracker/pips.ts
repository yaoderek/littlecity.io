// The Firecracker's rack beside the crosshair: a small rocket for each tube, the empty ones filling from below (Fighting 44).
// Owner: Fighting.
import './pips.css';

const ROCKET = '<svg viewBox="0 0 16 30" aria-hidden="true"><path class="lc-rack-shade" d="M8 1.500 14 11v13H2V11z"/><g class="lc-rack-full"><path d="M3 11h10v12H3z" fill="#f7ecd2"/><path d="M3 11h10v4H3zM3 19h10v4H3z" fill="#d8503f"/><path d="M8 1.500 14 11.500H2z" fill="#4f8fd0"/></g><path d="M8 1.500 14 11v13H2V11zM8 24v5" fill="none" stroke="#3a2a33" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';

export interface RackNow {
  most: number;
  left: number;
  filling: number;
}
/** `at`: under the crosshair (CSS pixels); null: at the top, under the clock. */
export function rackPips(layer: HTMLElement): { step(now: RackNow | null, at: { x: number; y: number } | null): void } {
  const box = document.createElement('div');
  box.className = 'lc-rack';
  box.setAttribute('aria-hidden', 'true');
  box.hidden = true;
  layer.appendChild(box);
  let drawn = '', place = '';
  return {
    step(now, at) {
      if (box.hidden === !!now) box.hidden = !now;
      if (!now) return;
      if (box.childElementCount !== now.most) box.innerHTML = ROCKET.repeat(now.most);
      const part = Math.round(now.filling * 16) / 16, said = `${now.most}:${now.left}:${part}`;
      if (said !== drawn) {
        drawn = said;
        [...box.children].forEach((e, i) => (e as SVGElement).style.setProperty('--lc-full', String(i < now.left ? 1 : i === now.left ? part : 0)));
      }
      const to = at ? `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translateX(-50%)` : '';
      if (to !== place) box.style.transform = place = to;
      box.classList.toggle('lc-rack-top', !at);
    },
  };
}
