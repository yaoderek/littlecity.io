// What the helm's small chart (./chart.ts) is drawn from (Sea 26): her ship and the view's way, her fleet, the foes
// she has seen, her lighthouses and the dead ones seen, and the places the map marks (as the map's own place marks,
// ../../places/marks.show.ts: a guarded place or a lookout that has seen her red, gold once hers; a place marked ink).
// (World 16) As on the map, only what she has found: a place once she explored round it, or marked, or hers; never a
// guarded one before (its red dot showed the Red Sails' outposts from the start). Each with its name.

import type { Empire } from '@/empire/lights-api';
import type { Voyage } from '@/empire/voyage/voyage';
import { boatOf } from '@/empire/lights/sea/boats';
import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';
import type { WorldPlace } from '@/world/big/places';
import { LOOKOUT } from '@/world/big/towers';
import type { TownView } from '@/render/api';
import fleetRules from '@/life/lights/fighting/fleet/fleet.rules';
import towers from '@/life/lights/fighting/towers/towers.rules';
import { isArmedTower } from '@/life/lights/places/guarded.rules';
import harpoonerRules from '../../fighting/harpooners/harpooners.rules';
import harpoonerLines from '../../fighting/harpooners/harpooners.lines';
import { areasOnMap } from '../areas/names';
import { goalsOf } from './goals';
import { herShips } from './her-ships';
import roundsRules from '../../towns/rounds/rounds.rules';
import { traderAt } from '../../towns/towns.system';
import { CHART, type ChartDot, type ChartSource } from './chart';
import { placeFound, RANK } from '@/render/maplabels';
import { placeName } from '../acts/place.act';
import towerLines from '../../fighting/towers/towers.lines';
import { towerSite } from '@/world/big/towers';
import { nameOf } from '../../lighthouses/chain';
import { watchedFoes } from '../../lighthouses/chart';
import { chartShare } from '@/empire/lights/sea/gear';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import shopRules from '../shop/shop.rules';
import jobs from '../jobs/jobs.rules';
import jobLines from '../jobs/jobs.lines';
import { huntNow } from '../treasure/hunt';
import { DOCK } from '../race/dock';
import { raceNow } from '../race/race';
import raceLines from '../race/race.lines';
import raceRules from '../race/race.rules';
import { whirlName, whirlsFound } from '../hostile/whirlpool/on-map';

export interface ChartHost {
  view: TownView;
  voyage: Voyage;
  empire: Empire;
  /** Explored: the light field's own (a foe or a lighthouse on water nobody has seen is not shown). */
  seen(x: number, z: number): boolean;
}

const guarded = (p: WorldPlace): boolean => p.kind === 'outpost' || p.kind === 'raider-camp' || isArmedTower(p);

export function chartSource(h: ChartHost): ChartSource {
  const { view, voyage, empire } = h;
  const seen = (x: number, z: number): boolean => h.seen(Math.floor(x), Math.floor(z));
  return {
    view,
    her: () => ({ x: voyage.boat.x, z: voyage.boat.z, heading: voyage.boat.heading }),
    yaw: () => view.getEyeCamera()?.yaw ?? voyage.boat.heading,
    // (Fighting 23 §5) A spyglass: the chart reaches twice as far. (Home 45) So much farther with the Drowned Cathedral's light.
    reach: () => CHART.reach * chartShare(contentOf(empire, shopRules)?.bag, craftUpKey(voyage.craft)) * (empire.lightPower('sight') ?? 1) * (boatOf(voyage.craft.kind)?.sees ? 1.5 : 1),
    dots() {
      const out: ChartDot[] = [];
      const target = contentOf(empire, fleetRules)?.focused ?? null;
      const watched = new Set(watchedFoes(empire, voyage.boat, contentOf(empire, shopRules)?.bag).map((f) => f.id));
      for (const f of empire.foes()) {
        if (f.taken >= f.hits || (!seen(f.x, f.z) && !watched.has(f.id)) || f.town !== undefined) continue; // (Fighting 19: a town's ship is no foe's red dot)
        out.push({ x: f.x, z: f.z, tone: 'red', ...(f.id === target ? { ringed: true } : {}), ...(watched.has(f.id) ? { rim: true } : {}) });
      }
      for (const b of raceNow()?.rivals ?? []) out.push({ x: b.x, z: b.z, tone: 'ink' });
      return out;
    },
    traders() {
      const home = empire.traderHere() ? traderAt(view.stage) : null;
      return [...(home ? [{ x: home.x, z: home.z }] : []), ...(contentOf(empire, roundsRules)?.lying() ?? [])];
    },
    ships: () => herShips(view.stage, empire, voyage),
    goals: () => goalsOf(),
    areas: () => areasOnMap(empire),
    // (Sea 44) In a race: the way yet to sail of this lap, and the next gate.
    hunt() {
      const r = raceNow();
      return r ? { route: r.pts, x: null, gate: r.next } : { route: null, x: huntNow()?.x ?? null, gate: null };
    },
    still(reach = 200) {
      const lights: { x: number; z: number; lit: boolean; name?: string }[] = [];
      for (const l of empire.lighthouses()) if (l.state === 'lit' || seen(l.x, l.z)) lights.push({ x: l.x, z: l.z, lit: l.state === 'lit', name: nameOf(l.n) });
      const api = contentOf(empire, places);
      const watch = contentOf(empire, towers);
      const dots: ChartDot[] = [];
      for (const p of api?.all() ?? []) {
        const lookout = p.kind === LOOKOUT;
        const over = api!.done(p.id) || api!.taken(p.id) || (lookout && !!watch?.taken(p.id));
        // (Only near her: the rest is off the chart.)
        if (Math.abs(p.x - voyage.boat.x) > reach || Math.abs(p.z - voyage.boat.z) > reach) continue;
        if (!api!.marked(p.id) && !over && !placeFound(p, seen)) continue;
        const name = lookout ? towerLines.line(`towers.${towerSite(p.id)?.people ?? 'red-sails'}`) : placeName(p);
        dots.push({ x: p.x + 0.5, z: p.z + 0.5, tone: lookout || guarded(p) ? (over ? 'gold' : 'red') : 'ink', name: name.charAt(0).toLocaleUpperCase() + name.slice(1), rank: p.signature ? RANK.town : RANK.place });
      }
      // (Fighting 27) A ship of hers the Harpooners hold, where it lies: hers once its guard is beaten.
      for (const c of contentOf(empire, harpoonerRules)?.captives ?? []) dots.push({ x: c.x, z: c.z, tone: c.free ? 'gold' : 'red', name: harpoonerLines.line('harpooners.captive-mark'), rank: RANK.town });
      // (Home 38) The merchant with a cargo, and the raider with a price on it.
      const work = contentOf(empire, jobs), boat = work?.merchant(), raider = work?.raider();
      if (boat) dots.push({ x: boat.x, z: boat.z, tone: 'gold', name: jobLines.line('jobs.merchant'), rank: RANK.town });
      if (raider) dots.push({ x: raider.x, z: raider.z, tone: 'red', name: work!.bounty!.name, rank: RANK.town });
      // (Sea 44) The racers' dock, once come upon.
      if (contentOf(empire, raceRules)?.seen) dots.push({ x: DOCK.x, z: DOCK.z, tone: 'gold', name: raceLines.line('race.dock'), rank: RANK.town });
      return { lights, places: dots, whirls: whirlsFound(seen).map((p) => ({ ...p, name: whirlName(p.id) })) };
    },
  };
}
