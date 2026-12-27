// Do raids still come to one who sails a lot (Platform 37)? Run by tools/hunt-away.mjs, by the rules alone: a town by the sea with
// her first boat only, played for hours of so many minutes out and so many at home.
import { letHerGo, tellHer } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { fleetIs } from '@/life/lights/fighting/town-attack/fleet-home';
import { GUARDS, SIZES, townBySea } from '@/life/lights/fighting/town-attack/harness';

/** `out`, `home`: minutes; `left`: she sails out once, lets go of the helm out there, and is in the town from then on. */
export function away(o: { out: number; home: number; hours: number; seed: number; ship?: boolean; left?: boolean }): string {
  const t = townBySea({ ...SIZES.small, ...GUARDS.fair.small, ...(o.ship ? { ships: ['cog'] } : {}) }, o.seed, [], { gun: { fitted: true } });
  const s = t.ctx.s, craft = o.ship ? { kind: 'cog', ship: 50 } : { kind: 'first', ship: null };
  s.sea.sailed = true;
  Object.assign(s.raid, { count: 1, nextAt: s.played + 600 });
  const t0 = s.played, came: number[] = [], is = new Set<string>();
  let was: number | null = null, early = 0, back = -Infinity, homeFor = 0;
  const begun = (): void => {
    const id = t.e.raiding;
    if (id !== null && id !== was) {
      came.push(Math.round((s.played - t0) / 60));
      if (s.played - back < 175) early++;
    }
    // (A landing is drawn by the page, not here: over at once.)
    if (id !== null && !t.api.now) t.ctx.closeRaid({ repelled: true, burnt: 0, stolen: false, prize: null } as never);
    was = t.e.raiding;
  };
  while (s.played - t0 < o.hours * 3600) {
    if (o.out > 0) t.run(o.out * 60, () => (tellHer(t.ctx, { x: 100, z: 300, heading: 0, craft }), begun(), false), 0.25);
    letHerGo(t.ctx);
    if (!o.left && o.out > 0) contentOf(t.e, fleet)!.moor(297.5, 300), contentOf(t.e, fleet)!.sendTo(o.ship ? 50 : 'first', 'home');
    if (!o.left) tellHer(t.ctx, { x: 296, z: 300, heading: 0, craft });
    back = s.played;
    t.run((o.left ? o.hours * 60 : o.home) * 60, () => (o.left || tellHer(t.ctx, { x: 296, z: 300, heading: 0, craft }), is.add(fleetIs(t.ctx)), begun(), false), 0.25);
    homeFor += s.played - back;
  }
  return `${o.ship ? 'a cog  ' : 'first  '} ${o.left ? `out ${o.out}, left lying there` : `out ${o.out}, home ${o.home}`}: ${came.length} in ${o.hours} h (${(homeFor / 3600).toFixed(1)} h of it home), at ${came.join(', ') || 'NEVER'} min${early ? `; ${early} under 3 min after she was back` : ''}; at home: ${[...is].join(',')}`;
}
