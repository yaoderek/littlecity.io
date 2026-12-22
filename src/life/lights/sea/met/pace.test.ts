// How often things are met at sea (Sea 36), over an hour's sailing with every card in the deck: something to see within about
// forty seconds of open sailing, something to fight every two or three minutes, never two fights at once, quiet between;
// and never more than about twenty bodies awake.
import { expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import castaways from './castaways/castaways.rules';
import crab from './crab/crab.rules';
import ghost from './ghost-ship/ghost-ship.rules';
import jellies from './jellies/jellies.rules';
import { HOME, seaWith } from './kit/testing';
import manta from './manta/manta.rules';
import turtle from './old-turtle/old-turtle.rules';
import sharks from './sharks/sharks.rules';
import squall from './squall/squall.rules';
import swordfish from './swordfish/swordfish.rules';

const FOES = ['crab', 'ghost-ship', 'jellies', 'sharks', 'swordfish'];
/** Islets, one every 90 columns or so, for the crab to stand by. */
const water = (x: number, z: number): boolean => {
  const u = ((x % 90) + 90) % 90 - 45, v = ((z % 90) + 90) % 90 - 45;
  return u * u + v * v > 36;
};
const HOUR = 3600;

test.each([1, 2, 3])('an hour at sea, seed %i', (seed) => {
  const s = seaWith([castaways, crab, ghost, jellies, manta, turtle, sharks, squall, swordfish], { seed, kind: 'cog', at: { x: HOME.x + 145, z: HOME.z + 90 }, ships: [{ id: 9, kind: 'cog' }, { id: 10, kind: 'cog' }, { id: 11, kind: 'cog' }], water, dt: 1 / 10 });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = contentOf(s.e, jellies) as any, met: { name: string; from: number; to: number; fight: boolean }[] = [];
  let t = 0, bodies = 0, two = 0;
  const seen = new Set<string>();
  s.run(HOUR, (dt) => {
    t += dt;
    // Dusk comes round as the days do; she wanders, bent back whenever she is far out or near home.
    j.evening?.(t % 480 > 330 && t % 480 < 420);
    const cx = s.boat.x - (HOME.x + 260), cz = s.boat.z - (HOME.z + 200), out = Math.hypot(cx, cz);
    const a = out > 120 ? Math.atan2(-cx, -cz) + 0.5 : Math.sin(t / 47 + seed) * 2.6 + t / 90;
    s.steerTo(a);
    const last = met[met.length - 1], now = s.d.now;
    if (now && (!last || last.to >= 0)) met.push({ name: now, from: t, to: -1, fight: FOES.includes(now) });
    else if (!now && last && last.to < 0) last.to = t;
    if (now) seen.add(now);
    const owners = new Set(FOES.concat('manta').filter((f) => s.own(f).length > 0));
    two = Math.max(two, owners.size);
    bodies = Math.max(bodies, [...owners].reduce((n, f) => n + s.own(f).length, 0));
  });
  const gaps = met.slice(1).map((m, i) => m.from - met[i]!.to), fights = met.filter((m) => m.fight);
  const between = fights.slice(1).map((m, i) => m.from - fights[i]!.from), mean = (l: number[]): number => l.reduce((p, q) => p + q, 0) / l.length;
  const report = { met: met.length, seen: [...seen].sort(), first: met[0]?.from, gap: mean(gaps), longest: Math.max(...gaps), fights: fights.length, every: mean(between), rarest: Math.max(...between), soonest: Math.min(...between), bodies, two };
  if (process.env.PACE) console.log(JSON.stringify(report), met.map((m) => `${m.name}@${m.from.toFixed(0)}-${m.to.toFixed(0)}`).join(' '));
  expect(two).toBeLessThanOrEqual(1);
  expect(bodies).toBeLessThanOrEqual(20);
  expect(report.gap).toBeLessThanOrEqual(40);
  expect(report.longest).toBeLessThanOrEqual(75);
  expect(report.every).toBeGreaterThanOrEqual(120);
  expect(report.every).toBeLessThanOrEqual(180);
  expect(report.soonest).toBeGreaterThanOrEqual(75);
  expect(seen.size).toBeGreaterThanOrEqual(8);
}, 60_000);
