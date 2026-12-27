// Do raids still come to one who sails a lot (Platform 37)? Run by tools/hunt-away.mjs, by the rules alone: a new town by the sea
// that has never been raided, played for hours of so many minutes out and so many at home, her helm's hold on as on the page.
import { letHerGo, tellHer } from '@/empire/lights/fighting/foes';
import { RAID } from '@/empire/lights/fighting/tuning';
import { GUARDS, SIZES, townBySea } from '@/life/lights/fighting/town-attack/harness';

export interface Went { first: number; raids: number; back: number; homes: number; running: number; soonest: number; struckOut: number }

/** `out`, `home`: minutes; `left`: she sails out once, lets go of the helm out there, and is in the town from then on. */
export function away(o: { out: number; home: number; hours: number; seed: number; pace: number; ship?: boolean; left?: boolean }): Went {
  (RAID as { awayPace: number }).awayPace = o.pace;
  const t = townBySea({ ...SIZES.small, ...GUARDS.fair.small, ...(o.ship ? { ships: ['cog'] } : {}) }, o.seed, [], { gun: { fitted: true } });
  const s = t.ctx.s, craft = o.ship ? { kind: 'cog', ship: 50 } : { kind: 'first', ship: null };
  s.sea.sailed = true;
  // (As a town's first deal sets it.)
  Object.assign(s.raid, { count: 0, nextAt: s.played + RAID.afterFirstDeal });
  const t0 = s.played, w: Went = { first: Infinity, raids: 0, back: 0, homes: 0, running: 0, soonest: Infinity, struckOut: 0 };
  let was: number | null = null, back = -Infinity, home = true, lastIn = -9, row = 0, under = false;
  t.e.on('raidEnded', () => void (under = false));
  const look = (): void => {
    const id = t.e.raiding;
    if (id !== null && id !== was) {
      if (!home) w.struckOut++;
      w.raids++;
      w.first = Math.min(w.first, (s.played - t0) / 60);
      if (w.homes > 0) w.soonest = Math.min(w.soonest, s.played - back);
      // (Raids in homecomings one after another.)
      if (o.out > 0 && !o.left) [row, lastIn] = [w.homes === lastIn + 1 ? row + 1 : row, w.homes];
      under = true;
    }
    // (A landing is drawn by the page, not here: over at once.)
    if (id !== null && !t.api.now) t.ctx.closeRaid({ repelled: true, burnt: 0, stolen: false, prize: null } as never);
    was = t.e.raiding;
    if (under && t.api.now?.back) [under, w.back] = [false, w.back + 1];
  };
  while (s.played - t0 < o.hours * 3600) {
    if (o.out > 0) {
      home = false;
      t.e.holdRaids('helm', true);
      t.run(o.out * 60, () => (tellHer(t.ctx, { x: 100, z: 300, heading: 0, craft }), look(), false), 0.25);
      home = true;
      w.homes++;
    }
    letHerGo(t.ctx);
    // (Her ship is home as she lets go: told there once.)
    if (!o.left && o.out > 0) t.run(2, () => (tellHer(t.ctx, { x: 296, z: 300, heading: 0, craft }), false), 0.25);
    t.e.holdRaids('helm', false);
    back = s.played;
    t.run((o.left ? o.hours * 60 : o.home) * 60, () => (o.left || tellHer(t.ctx, { x: 296, z: 300, heading: 0, craft }), look(), false), 0.25);
  }
  w.running = row;
  return w;
}
