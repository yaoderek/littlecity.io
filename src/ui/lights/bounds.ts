// Where a card standing beside a thing may go, up and down (Stage 3; the helm, Derek 2026-12-10): under the
// count (98 px) and over the tray, and at the helm clear of the Leave button (top left) and the hint line
// (bottom). Owner: Interface.

import { standing, stillBox } from '@/life/lights/boxes';

/** The band a card may stand in, from the top of the screen (CSS pixels): from `ceiling` down to `floor`. */
export function cardBand(height: number, around: { tray?: { top: number; height: number } | null; leave?: { bottom: number; height: number } | null; hint?: { top: number; height: number } | null }): { ceiling: number; floor: number } {
  let floor = height - 110, ceiling = 98;
  for (const r of [around.tray, around.hint]) if (r && r.height > 0) floor = Math.min(floor, r.top - 10);
  if (around.leave && around.leave.height > 0) ceiling = Math.max(ceiling, around.leave.bottom + 10);
  return { ceiling, floor };
}

/** The band for a card in `root` now (its parent is the interface's root; the job's layer is its sibling). */
export function cardBandIn(root: HTMLElement): { ceiling: number; floor: number } {
  // (Platform 33) An open card asks every frame: what lies still is not looked for, nor the page laid out, each time.
  const base = stillBox(root);
  const H = Math.round(base.height) || window.innerHeight;
  const rel = (sel: string, unless = '[hidden]'): { top: number; bottom: number; height: number } | null => {
    const n = standing(sel);
    if (!n || n.closest(unless)) return null;
    const r = stillBox(n);
    return { top: r.top - base.top, bottom: r.bottom - base.top, height: r.height };
  };
  return cardBand(H, { tray: rel('.lc-ui .lc-tray', '[hidden], .lc-hud-hidden'), leave: rel('[data-ui="job-leave"]'), hint: rel('[data-ui="job-hint"]') });
}
