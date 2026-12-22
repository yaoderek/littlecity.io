// (Look 04) A phone's tray shows four or five pieces and the rest by a drag along it. A piece the guide points at is
// brought into the row first: its hand never points at what is not there. Owner: Look.

/** Where a row `wide` px across, now at `at`, should stand to show a piece from `left`, `width` across: null where it shows already. */
export function rowTo(at: number, wide: number, left: number, width: number): number | null {
  if (left >= at && left + width <= at + wide) return null;
  return Math.max(0, Math.round(left + width / 2 - wide / 2));
}

/** A piece out of sight is asked for again only after this long (ms): a thumb dragging the row is not fought. */
const AGAIN = 3000;
const asked = new WeakMap<Element, number>();

/** True where `n` can be pointed at now; a piece out of its row's sight is drawn into it (then true a moment later). */
export function shownInRow(n: HTMLElement, now = performance.now()): boolean {
  const row = n.closest<HTMLElement>('.lc-row');
  if (!row || row.scrollWidth <= row.clientWidth) return true;
  const a = n.getBoundingClientRect(), b = row.getBoundingClientRect();
  const to = rowTo(row.scrollLeft, row.clientWidth, a.left - b.left + row.scrollLeft, a.width);
  if (to === null) return true;
  if (now - (asked.get(n) ?? -Infinity) > AGAIN) {
    asked.set(n, now);
    row.scrollTo({ left: to, behavior: 'smooth' });
  }
  return false;
}
