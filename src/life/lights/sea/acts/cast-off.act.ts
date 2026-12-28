// (Sea 39, Derek 2026-12-23: "it should just be on hover so you can select anything in fleet without having to move close
// to it") Pointed at from the helm at any distance, a ship of hers that is not with her offers it too, and comes.
// (Sea 35) At the helm beside a moored ship of hers (at home, or at another pier of hers), the word over her is "Join
// fleet": E unmoors her where she lies (her fleet's `loose`, src/life/lights/fighting/fleet/fleet.rules.ts), and, within
// FLEET.join of the ship at the helm, she comes to her and sails with her fleet. (Taking her helm unmoors her too.)

import { contentOf } from '@/empire/lights/shared/content';
import { hullOf } from '@/empire/voyage/sailing';
import duel from '@/life/lights/fighting/duel/duel.rules';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import lesson from '@/life/lights/fighting/fleet-lesson/fleet-lesson.rules';
import lines from '../moor/moor.lines';
import { defineAct, type ActTarget } from './act';
import type { CraftKind } from '@/empire/lights/sea/tuning';

/** Columns from her (bow, middle or stern) to a moored ship's middle within which "Join fleet" is offered. */
export const CAST_REACH = 9;

export default defineAct({
  name: 'cast-off',
  targets(w) {
    const f = contentOf(w.empire, fleet);
    if (!f) return [];
    // (Home 34) One out of the fight goes home first.
    const limping = contentOf(w.empire, lesson)?.limping ?? null;
    // (Sea 47) Where she may moor, E moors her: no ship lying moored is asked along from there, pointed at or not (the view's
    // middle lies on the ships at the pier as she comes in: E sent one of them off, and she took her place). From further off
    // they are, pointed at.
    const mooring = !!w.dock?.();
    const d = contentOf(w.empire, duel);
    const out: ActTarget[] = [];
    for (const s of f.ships()) {
      if (s.helm || s.lies === 'with' || s.key === limping) continue;
      // (Sea 56) Going under, or just taken by the Harpooners.
      if (d?.hull({ kind: s.kind, ship: s.ship === 'first' ? null : s.ship }).sunk) continue;
      const at = f.where(s.ship);
      if (!at || (mooring && s.lies !== 'sea')) continue;
      out.push({ id: `cast-off:${s.ship}`, x: at.x, z: at.z, reach: CAST_REACH, point: true, long: hullOf(s.kind as CraftKind)[0], heading: at.heading });
    }
    return out;
  },
  word: () => lines.line('moor.cast-off'),
  can: () => true,
  do(w, target) {
    const f = contentOf(w.empire, fleet);
    const id = target.id.slice('cast-off:'.length);
    return !!f && f.loose(id === 'first' ? 'first' : Number(id));
  },
});
