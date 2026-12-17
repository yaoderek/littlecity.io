// The ship's card's scenes' one helper (./ship-card.scene.ts, ./ship-shop.scene.ts): opens the card through the debug
// handle (`window.__lc.ships.dock`) once the page has it and her ships are drawn, tried each half second for ten seconds.

interface CardHandle {
  openShip(ship: 'first' | number): boolean;
  openShop(ship?: 'first' | number | null): boolean;
}

export function openShipCard(lc: unknown, how: (d: CardHandle) => boolean): void {
  const go = (n: number): void => {
    const d = (lc as { ships?: { dock?: CardHandle | null } | null }).ships?.dock;
    if ((d && how(d)) || n <= 0) return;
    setTimeout(() => go(n - 1), 500);
  };
  go(20);
}
