// `window.__lc.battle`: the fights' dev handle (CONTRACTS Stage 5a). Owner: Battle. Starts each phase until the
// Interface owner's card has "Send the fleet"; the browser checks and the console use it.
//
//   send()        "Send the fleet" to the Red Sails (the rules' `sendFleet`)
//   helm()        takes the flagship's helm;   sailOn()   "Sail on";   relight()   "Relight" at their beacon
//   fire(x, z)    fires the flagship's guns that bear on a point (as a click there would)
//   win()         every ship of theirs at sea strikes (to see what follows without fighting it)
//   state()       where the expedition stands: its phase, the fight's ships, the landing's
//   look()        the builder's view over the flagship

import type { Empire, NationId } from '@/empire/lights-api';
import type { TownView } from '@/render/api';
import type { Battle } from './start';

export function battleHandle(b: Battle, empire: Empire, view: TownView) {
  const sea = () => b.x?.sea ?? b.home.sea;
  return {
    battle: b,
    send: (nation: NationId = 'red-sails') => empire.sendFleet(nation),
    helm: () => b.takeHelm(),
    sailOn: () => b.sailOn(),
    relight: () => b.relight(),
    fire: (x: number, z: number) => {
      const s = sea(), f = s?.flagship;
      return s && f ? s.fire(f.id, x, z, true) : 'no-guns';
    },
    win: () => {
      for (const h of sea()?.hulls ?? []) if (h.side === 'theirs' && h.state === 'fighting') h.state = 'struck';
    },
    look: (zoom = 2) => {
      const f = sea()?.flagship;
      if (f) view.setCamera({ target: [f.boat.x, 0.5, f.boat.z], zoom });
      return !!f;
    },
    state: () => {
      const x = b.x, s = sea();
      return {
        phase: x?.phase ?? (b.home.sea ? 'home-waters' : null),
        voyage: x ? Math.round(x.voyage) : null,
        fort: b.fort && { beacon: b.fort.beacon, gate: b.fort.gate, beach: b.fort.beach, anchorage: b.fort.anchorage, harbour: b.fort.harbour },
        sea: s && {
          time: Math.round(s.time * 10) / 10,
          result: s.result,
          ships: s.hulls.map((h) => ({ id: h.id, side: h.side, kind: h.kind, state: h.state, hits: h.hits, x: Math.round(h.boat.x * 10) / 10, z: Math.round(h.boat.z * 10) / 10, heading: Math.round(h.boat.heading), afire: h.afire > 0, reload: Math.max(h.reload.port, h.reload.starboard) })),
        },
        land: x?.land && { phase: x.land.phase, t: Math.round(x.land.t), gateHits: x.land.gateHits, open: x.land.gateOpen, ours: x.land.standing('ours'), theirs: x.land.standing('theirs') },
        rules: empire.expedition(),
        beaten: empire.nations().find((n) => n.id === 'red-sails')?.beaten ?? false,
      };
    },
  };
}
