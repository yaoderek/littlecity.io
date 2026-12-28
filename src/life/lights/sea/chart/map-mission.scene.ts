// `?empire=new&ready=map-mission` (Sea 47): at the helm out of home by day, a mission clicked: the world map opens where it
// is, its gold pin with its name in the mist nobody has seen through. The map put away (M): the pin at the edge of the view.

import { defineScene } from '@/app/ready/scene';
import { boatAt, foundSoFar } from './found';

/** Columns off the town's berth she lies, out toward home. */
const OFF = 14;

export default defineScene({
  id: 'map-mission',
  name: 'A mission’s place in the mist',
  sees: 'At the helm, the world map open at the next lighthouse she is to light: a gold pin with the mission’s name, in the mist. M puts the map away: the same pin stands at the edge of the view with how far it is, and on the small chart’s rim. Click any line of the Missions: the map opens there.',
  from: 'launch',
  make(kit) {
    const f = foundSoFar(kit.st);
    if (!f) return kit.look;
    const home = { x: kit.st.fire.x + 0.5, z: kit.st.fire.z + 0.5 }, b = f.town.berth, d = Math.max(1, Math.hypot(home.x - b.x, home.z - b.z));
    const her = boatAt(kit.st, { x: b.x + ((home.x - b.x) * OFF) / d, z: b.z + ((home.z - b.z) * OFF) / d }, home);
    if (!her) return kit.look;
    kit.state.voyage = her;
    return { x: her.x, z: her.z, zoom: 2.6, on: 'boat' };
  },
  up(lc) {
    lc.sea?.takeHelm();
    let left = 1200;
    const look = (): void => {
      const row = document.querySelector<HTMLElement>('[data-ui="helm-missions"]:not([hidden]) .lc-mission-now[data-todo^="next-light-"] .lc-mission-go') ?? document.querySelector<HTMLElement>('[data-ui="helm-missions"]:not([hidden]) [data-todo^="next-light-"]');
      const chart = document.querySelector<HTMLElement>('[data-ui="helm-chart"]');
      if (row && chart && !chart.hidden) {
        // (Picked, then its line: the map opens there.)
        row.click();
        if (!row.classList.contains('lc-mission-go') && left-- > 0) requestAnimationFrame(look);
      } else if (left-- > 0) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  },
});
