// The dock card's prepared scenes' one helper (./dock-card.scene.ts, ./dock-fleet.scene.ts). Shell code's, as the
// scenes are: it opens the card through the debug handle (`window.__lc.ships.dock`), as walled.scene.ts opens a
// ship's card.

interface DockHandle {
  openShip(ship: 'first' | number): boolean;
  openFleet(): boolean;
}

/** Opens the card once the page has it and her ships are drawn: tried each half second for ten seconds. */
export function openDockCard(lc: unknown, how: (d: DockHandle) => boolean): void {
  const go = (n: number): void => {
    const d = (lc as unknown as { ships?: { dock?: DockHandle | null } | null }).ships?.dock;
    if ((d && how(d)) || n <= 0) return;
    setTimeout(() => go(n - 1), 500);
  };
  go(20);
}
