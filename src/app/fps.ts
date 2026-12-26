// (Platform 36) The line at `?fps`, for Derek: how fast it runs, at what graphics level, and what was given up last.
// Plain English, not t(): never seen by a player. Loaded in its own chunk, only when the address asks.

export interface FpsNow {
  /** The level now, as the menu says it ("Auto · High"), and how sharp the picture is (samples a CSS pixel each way). */
  level: string;
  sharp: number;
  /** The page's own work in a frame, and the card's (0: this browser does not tell), ms. */
  page: number;
  card: number;
  /** What changed last, or ''. */
  last: string;
}

/** Puts the line up; the function returned is told of every frame (its gap, ms). */
export function fpsLine(now: () => FpsNow): (gap: number) => void {
  const line = document.createElement('div');
  line.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:9999;pointer-events:none;font:11px/1.5 ui-monospace,Menlo,monospace;color:#3a302a;background:#fffdf6e6;padding:1px 8px;border-radius:6px;white-space:nowrap';
  document.body.append(line);
  let time = 0, frames = 0, late = 0, page = 0;
  return (gap) => {
    const n = now();
    time += gap;
    frames++;
    page += n.page;
    if (gap > 25) late++;
    if (time < 1000) return;
    line.textContent = `${Math.round((frames * 1000) / time)} fps · late ${late} · page ${(page / frames).toFixed(1)} ms · card ${n.card > 0 ? `${n.card.toFixed(1)} ms` : '?'} · ${n.level} · ${n.sharp}x${n.last ? ` · last: ${n.last}` : ''}`;
    time = frames = late = page = 0;
  };
}
