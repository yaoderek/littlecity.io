// Where a card standing beside a thing may go, up and down (Stage 3; the helm, Derek 2026-12-10): under the
// count (98 px) and over the tray, and at the helm clear of the Leave button (top left) and the hint line
// (bottom). Owner: Interface.

/** The band a card may stand in, from the top of the screen (CSS pixels): from `ceiling` down to `floor`. */
export function cardBand(height: number, around: { tray?: { top: number; height: number } | null; leave?: { bottom: number; height: number } | null; hint?: { top: number; height: number } | null }): { ceiling: number; floor: number } {
  let floor = height - 110, ceiling = 98;
  for (const r of [around.tray, around.hint]) if (r && r.height > 0) floor = Math.min(floor, r.top - 10);
  if (around.leave && around.leave.height > 0) ceiling = Math.max(ceiling, around.leave.bottom + 10);
  return { ceiling, floor };
}

/** The band for a card in `root` now (its parent is the interface's root; the job's layer is its sibling). */
export function cardBandIn(root: HTMLElement): { ceiling: number; floor: number } {
  const base = root.getBoundingClientRect();
  const H = root.clientHeight || window.innerHeight;
  const rel = (sel: string): { top: number; bottom: number; height: number } | null => {
    const n = document.querySelector<HTMLElement>(sel);
    if (!n || n.hidden || n.closest('[hidden]')) return null;
    const r = n.getBoundingClientRect();
    return { top: r.top - base.top, bottom: r.bottom - base.top, height: r.height };
  };
  return cardBand(H, { tray: rel('.lc-ui:not(.lc-hud-hidden) .lc-tray'), leave: rel('[data-ui="job-leave"]'), hint: rel('[data-ui="job-hint"]') });
}
