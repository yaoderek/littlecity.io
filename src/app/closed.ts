// (Platform 35) Did this phone close the page while it was being played? Owner: Platform.
//
// Safari closes a page that holds too much and opens it again by itself, and it would be closed again the same way. While
// the town is on the screen a mark stands in the tab's own storage; whoever leaves takes it down (hidden, or gone to
// another page), and a page that was closed under the player's hand cannot. Found at the next opening, that tab opens
// lighter from then on.

const PLAYING = 'lc:playing', LIGHTER = 'lc:lighter';

function tab(): Storage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** Asked once, at the start: this tab was closed in the middle of a game (now or before). */
export function wasClosed(): boolean {
  const s = tab();
  if (!s) return false;
  try {
    if (s.getItem(PLAYING)) s.setItem(LIGHTER, '1');
    s.removeItem(PLAYING);
    return s.getItem(LIGHTER) !== null;
  } catch {
    return false;
  }
}

/** The town is on the screen being played (true), or left (false). */
export function playing(on: boolean): void {
  try {
    if (on) tab()?.setItem(PLAYING, '1');
    else tab()?.removeItem(PLAYING);
  } catch {
    // No storage in this tab: it opens as any other.
  }
}
