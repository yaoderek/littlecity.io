// The fight that goes on without her at the helm, told to the town (Fighting 32, ./away.ts): where it is and how her ships
// stand, four times a second, and one line as a ship of hers is badly hurt or goes down. Nothing is drawn or saved here.

import { askHelm } from '@/empire/jobs/helm';
import type { ShipKind } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { sayAtSea, seaOf } from '@/life/lights/sea/show';
import { nameOf } from '@/life/lights/ships/launch-plate';
import duel from '../duel/duel.rules';
import fleet, { type FleetShip } from '../fleet/fleet.rules';
import { BADLY, setAway, type AwayShip } from './away';
import lines from './away.lines';

const EVERY = 0.25;
interface State {
  stage: LifeStage;
  in: number;
  /** Her ships seen in this fight, by key: her name's kind and number, and what has been said of her. */
  ships: Map<string, { kind: string; ship: FleetShip; share: number; sunk: boolean; hurt: boolean }>;
}

const sea = (): { takeHelm?(): boolean } | null | undefined => (globalThis as { __lc?: { sea?: { takeHelm?(): boolean } | null } }).__lc?.sea;

const wordsOf = (what: 'on' | 'hurt' | 'lost', s: { kind: string; ship: FleetShip }): string =>
  s.ship === 'first' ? lines.line(`fight-away.${what}-first`) : lines.line(`fight-away.${what}`, { ship: nameOf(s.kind as ShipKind, s.ship) });

function say(st: State, what: 'hurt' | 'lost', s: { kind: string; ship: FleetShip }): void {
  sayAtSea({ ui: `sea-away-${what}`, text: wordsOf(what, s), x: 0, y: 0, z: 0, life: 4 }, st.stage);
}

export default defineSystem<State>({
  id: 'lights.fighting.away',
  // (After the rules' step, before the bar and the mark read it.)
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, in: 0, ships: new Map() }),
  update(st, dt) {
    if ((st.in -= dt) > 0) return;
    st.in = EVERY;
    const e = empireOf(st.stage), f = e ? contentOf(e, fleet) : null, d = e ? contentOf(e, duel) : null;
    const voyage = seaOf(st.stage)?.voyage;
    const lead = f && d && voyage && !voyage.helm ? f.lead : null;
    if (!f || !d || !voyage || voyage.helm || (lead === null && !st.ships.size)) {
      st.ships.clear();
      setAway(st.stage, null);
      return;
    }
    // (Her last ship gone down ends it: said below, then nothing is left to show.)
    const all = f.ships(), first = all.find((s) => s.ship === lead);
    for (const s of all) {
      if (!st.ships.has(s.key) && (lead === null || !(s.ship === lead || f.sailsOn(s.ship)))) continue;
      const h = d.hull({ kind: s.kind, ship: s.ship === 'first' ? null : s.ship });
      const share = h.sunk ? 0 : Math.max(0, 1 - h.hits / Math.max(1, h.of));
      let had = st.ships.get(s.key);
      if (!had) st.ships.set(s.key, (had = { kind: s.kind, ship: s.ship, share, sunk: h.sunk, hurt: share <= BADLY }));
      had.share = share;
      if (h.sunk && !had.sunk) {
        had.sunk = true;
        say(st, 'lost', had);
      } else if (!h.sunk && share <= BADLY && !had.hurt) {
        had.hurt = true;
        say(st, 'hurt', had);
      }
    }
    for (const [k, s] of st.ships) if (!s.sunk && !all.some((q) => q.key === k)) {
      s.sunk = true;
      s.share = 0;
      say(st, 'lost', s);
    }
    if (lead === null || !first) {
      st.ships.clear();
      setAway(st.stage, null);
      return;
    }
    const ships: AwayShip[] = [...st.ships].map(([key, s]) => ({ key, share: s.share, sunk: s.sunk })).sort((a, b) => Number(b.key === first.key) - Number(a.key === first.key));
    setAway(st.stage, {
      lead, words: wordsOf('on', first), x: first.x, z: first.z, ships,
      // (Her craft's helm as a click on her takes it: ../fleet/pier-helm.ts.)
      take: () => {
        const own = voyage.craft.kind === 'first' || voyage.craft.ship === null ? 'first' : voyage.craft.ship;
        if (own !== lead) askHelm(voyage, lead === 'first' ? (true as unknown as number) : lead);
        sea()?.takeHelm?.();
      },
    });
  },
  dispose(st) {
    setAway(st.stage, null);
  },
});
