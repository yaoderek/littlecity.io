// `?empire=new&ready=walled`: a ship's route walled off by the player's own Docks (Sea 16d). The route scene (two
// cogs, two friendly towns, one plying), then a ring of Docks laid round the far town's berth with one column's gap:
// the trader's way still finds the gap, no hull fits it. Her card opens on her, its line saying her way is closed.

import { defineScene, type SceneHandle } from './scene';
import { plying, wallRoute } from './ships';

let her: number | null = null;

export default defineScene({
  id: 'walled',
  name: 'A route walled by her own piers',
  sees: 'Two cogs at the shipyard town; one plies to a friendly town whose berth the player has ringed with Docks. Her card is open on her and says her way there is closed.',
  from: 'route',
  make({ st, look }) {
    const p = plying(st);
    her = p?.id ?? null;
    if (!p) return look;
    wallRoute(st, p.town);
    st.tick(1);
    return look;
  },
  up(lc: SceneHandle) {
    // (The ships' card comes up a little after the page: tried each half second for ten seconds.)
    const id = her;
    if (id === null) return;
    const open = (n: number): void => {
      const card = (lc as unknown as { ships?: { card?: { openShip?(id: number): boolean } | null } | null }).ships?.card;
      if (card?.openShip?.(id) || n <= 0) return;
      setTimeout(() => open(n - 1), 500);
    };
    open(20);
  },
});
