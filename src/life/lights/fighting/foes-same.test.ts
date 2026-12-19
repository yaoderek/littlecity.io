// Platform 14d: `foesOf` made cheaper (the owners' order kept, her ships seen asked once a listing, no object made but
// the foe) and `foeById` (the one foe of an id, as `foesOf(ctx).find`) answer as the old `foesOf` did, tick by tick,
// in the fight scenes (the fort's longships, two foes at sea, fleet command), her boat closing on the nearest foe and
// her gun firing whenever it may; for the second half a veil round her boat (her guns' smoke: the foes' lay unbounded).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import type { FoundScene } from '@/app/ready/scene';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, defineRules, foundRules, loadContentRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { claimVeils, FOE_HULL, foeById, foeClaimsOf, foesOf, shipsSeen, veiledAt, veilsOf, type Foe, type FoeClaim, type FoeMoves, type SeenShip } from '@/empire/lights/fighting/foes';
import gun from '../sea/acts/gun.rules';
import fort from './fleet/fleet-fort.scene';
import command from './fleet/fleet-command.scene';

const NOW = 1_700_000_000_000;

// ── the old foesOf, as it was before Platform 14d (over the claims as the owners list them) ──
const finite = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const MOVES: readonly FoeMoves[] = ['drift', 'hold', 'hunt'];
function armsOf(f: FoeClaim): Pick<Foe, 'armed' | 'boards' | 'moves' | 'home' | 'speed'> | null {
  const a = f.armed;
  if (!a || typeof a !== 'object') return null;
  const reach = finite(a.reach, NaN), lay = finite(a.lay, NaN), wait = finite(a.wait, NaN), reload = finite(a.reload, NaN);
  if (![reach, lay, wait, reload].every((v) => v > 0)) return null;
  const h = f.home;
  const home = h && typeof h === 'object' && [h.x, h.z].every(Number.isFinite) && finite(h.r, 0) > 0 ? { x: h.x, z: h.z, r: h.r } : null;
  return { armed: { reach, lay, wait, reload }, boards: f.boards === true, moves: MOVES.includes(f.moves as FoeMoves) ? f.moves! : 'drift', home, speed: Math.max(0, finite(f.speed, 0)) };
}
function oldFoesOf(ctx: Ctx): Foe[] {
  const out: Foe[] = [];
  const veiled = veilsOf(ctx);
  for (const { owner, list: of } of foeClaimsOf(ctx)) {
    let list: readonly FoeClaim[];
    try {
      list = of();
    } catch {
      list = [];
    }
    for (const f of Array.isArray(list) ? list : []) {
      if (!f || typeof f.id !== 'string' || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
      out.push({
        id: f.id,
        owner,
        x: f.x,
        z: f.z,
        r: Math.max(0.05, finite(f.r, FOE_HULL)),
        hits: Math.max(1, Math.floor(finite(f.hits, 1))),
        taken: Math.max(0, Math.floor(finite(f.taken, 0))),
        afloat: f.afloat !== false,
        heading: typeof f.heading === 'number' && Number.isFinite(f.heading) ? f.heading : null,
        ...(typeof f.long === 'number' && Number.isFinite(f.long) && f.long > 0 ? { long: f.long } : {}),
        ...(typeof f.beam === 'number' && Number.isFinite(f.beam) && f.beam > 0 ? { beam: f.beam } : {}),
        ...(typeof f.muzzle === 'number' && Number.isFinite(f.muzzle) ? { muzzle: f.muzzle } : {}),
        ...armsOf(f),
      });
      const last = out[out.length - 1]!;
      if (veiled.length > 0 && last.armed) {
        let near: SeenShip | null = null, d = Infinity;
        for (const o of shipsSeen(ctx)) {
          const dd = Math.hypot(o.x - last.x, o.z - last.z);
          if (dd < d) [near, d] = [o, dd];
        }
        if (near && veiledAt(ctx, near.x, near.z)) last.armed = { ...last.armed, lay: Infinity };
      }
    }
  }
  return out;
}

/** Plays a scene `seconds` long, her boat closing on the nearest foe, and checks the two at every tick. */
function play(scene: FoundScene, seed: number, seconds: number): { ticks: number; foes: number; veiled: number } {
  const r = readyScene(scene.from, seed, NOW, [], scene);
  const boat = { x: 0, z: 0, heading: 0 };
  let ctx: Ctx | null = null;
  let veil = false;
  const probe = defineRules<Record<string, never>, null>({
    name: 'probe',
    read: () => ({}),
    install: ({ ctx: c }) => {
      ctx = c;
      claimVeils(c, 'probe', () => (veil ? [{ x: boat.x, z: boat.z, r: 6 }] : []));
      return { api: null };
    },
  });
  const e = createEmpire(seed, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW, [...foundRules(), probe]);
  const g = contentOf(e, gun)!;
  const p0 = (e.snapshot() as { played?: number }).played ?? 0;
  // At the helm where the scene sets her, or else (on foot) a little off the first foe.
  const first = foesOf(ctx!)[0];
  const at = (r.boot.state.voyage as { x: number; z: number; heading: number } | undefined) ?? { x: (first?.x ?? 0) + 30, z: first?.z ?? 0, heading: 0 };
  boat.x = at.x;
  boat.z = at.z;
  boat.heading = at.heading;
  let ticks = 0, most = 0, veiled = 0;
  for (let t = 0.1; t <= seconds; t = Math.round((t + 0.1) * 1000) / 1000) {
    veil = t > seconds / 2;
    g.her({ ...boat, craft: { kind: 'first', ship: null } });
    const now = foesOf(ctx!);
    expect(now).toEqual(oldFoesOf(ctx!));
    for (const f of now) expect(foeById(ctx!, f.id)).toEqual(now.find((x) => x.id === f.id));
    expect(foeById(ctx!, 'nobody-0')).toBeUndefined();
    most = Math.max(most, now.length);
    veiled += now.filter((f) => f.armed?.lay === Infinity).length;
    const afloat = now.filter((f) => f.afloat);
    if (afloat.length) {
      const near = afloat.reduce((a, b) => (Math.hypot(a.x - boat.x, a.z - boat.z) <= Math.hypot(b.x - boat.x, b.z - boat.z) ? a : b));
      const d = Math.hypot(near.x - boat.x, near.z - boat.z);
      if (d > 8) {
        boat.x += ((near.x - boat.x) / d) * 0.2;
        boat.z += ((near.z - boat.z) / d) * 0.2;
      }
      g.fireAt({ x: near.x, z: near.z });
    }
    e.tick(NOW + Math.round(t * 1000), p0 + t);
    ticks++;
  }
  return { ticks, foes: most, veiled };
}

beforeAll(async () => {
  await loadContentRules();
});

// (Platform 32) 'two foes' cut: the two-foes scene lays no sloop since World 12's harbour home (its seaSpot finds no water).
describe('foesOf and foeById answer as the old foesOf', () => {
  for (const [name, scene] of [
    ['the fort', fort],
    ['fleet command', command],
  ] as const)
    test(name, () => {
      const got = play(scene as FoundScene, 7, 20);
      expect(got.foes).toBeGreaterThan(0);
      expect(got.veiled).toBeGreaterThan(0);
      process.stderr.write(`${name}: ${got.ticks} ticks, up to ${got.foes} foes, ${got.veiled} veiled\n`);
    }, 120_000);
});
