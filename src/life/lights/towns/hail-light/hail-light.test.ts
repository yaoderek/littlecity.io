// (Sea 33) A town lit by hailing it: hailed and not wary, its shore is lit for her (a great light of hers round it, its
// water lit), for good and saved; a wary town is not, until she has warmed it; an old save's hailed town lights on its
// first tick; and at the shell, the ring round the town is hers to build on while its own ground stays theirs.
import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { createEmpire } from '@/empire/lights/empire';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { maskOf, mayBuild, TOWN_REACH, townLight } from '@/empire/light';
import { key } from '@/core/grid';
import { STANDING } from '@/empire/lights/tuning';
import type { Empire, Town } from '@/empire/lights-api';
import hailLight, { HAIL_LIGHT, hailLightOf } from './hail-light.rules';

const TOWN: Town = { id: 'gull', name: 'Gullhaven', x: 100, z: 100, landmass: 1, seed: 3, makes: 'fish', wants: 'apples' };
const WARY: Town = { ...TOWN, id: 'crag', name: 'Cragmoor', x: 200, z: 60 };

function made(saved: Record<string, unknown> = {}) {
  const base = createEmpire(1, null, 0, [hailLight]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, ...saved }, 0, [hailLight]);
  e.setTowns([TOWN, WARY]);
  return { e, h: contentOf(e, hailLight)! };
}
const reborn = (e: Empire) => createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 10_000, [hailLight]);

describe('a town lit by her hail', () => {
  test('not hailed: nothing; hailed (neutral): lit at once, its land light hers and its water lit; said once', () => {
    const { e, h } = made();
    const relit: string[] = [];
    e.on('relit', (p) => relit.push(p.id));
    expect(h.light(TOWN.id)).toBe(false);
    expect(e.lights().some((l) => l.id === `hail:${TOWN.id}`)).toBe(false);
    neighboursOf(e).hail(TOWN.id);
    expect(e.towns().find((t) => t.id === TOWN.id)!.stance).toBe('neutral');
    expect(h.light(TOWN.id)).toBe(true);
    expect(h.light(TOWN.id)).toBe(false);
    expect(h.lit(TOWN.id)).toBe(true);
    expect(relit).toEqual([`hail:${TOWN.id}`]);
    const l = e.lights().find((q) => q.id === `hail:${TOWN.id}`)!;
    expect(l).toMatchObject({ x: TOWN.x, z: TOWN.z, great: true, reach: HAIL_LIGHT.land });
    expect(l.town).toBeUndefined();
    expect(e.litWater().find((q) => q.id === `hail:${TOWN.id}`)).toMatchObject({ reach: HAIL_LIGHT.water });
  });

  test('kept: saved and loaded, still lit, its light given at boot', () => {
    const { e, h } = made();
    neighboursOf(e).hail(TOWN.id);
    h.light(TOWN.id);
    // (Its light is given before the world's towns are handed in, as the shell boots it.)
    const back = reborn(e);
    expect(back.lights().some((q) => q.id === `hail:${TOWN.id}`)).toBe(true);
    back.setTowns([TOWN, WARY]);
    expect(contentOf(back, hailLight)!.lit(TOWN.id)).toBe(true);
    expect(back.lights().some((q) => q.id === `hail:${TOWN.id}`)).toBe(true);
    expect(back.litWater().some((q) => q.id === `hail:${TOWN.id}`)).toBe(true);
  });

  test('a wary town is not lit by the hail; warmed to neutral, its shore lights on the next tick', () => {
    const { e } = made();
    const snap = e.snapshot() as { towns: Record<string, { standing: number; met: boolean }> };
    snap.towns[WARY.id] = { ...(snap.towns[WARY.id] ?? { met: false }), standing: STANDING.neutral - 10 };
    const w = createEmpire(1, snap, 0, [hailLight]);
    w.setTowns([TOWN, WARY]);
    const hw = contentOf(w, hailLight)!;
    neighboursOf(w).hail(WARY.id);
    expect(w.towns().find((t) => t.id === WARY.id)!.stance).toBe('wary');
    expect(hw.light(WARY.id)).toBe(false);
    const warm = w.snapshot() as { towns: Record<string, { standing: number }> };
    warm.towns[WARY.id]!.standing = STANDING.neutral + 1;
    const w2 = createEmpire(1, warm, 0, [hailLight]);
    w2.setTowns([TOWN, WARY]);
    w2.tick(0, 0);
    w2.tick(1000, 1);
    expect(contentOf(w2, hailLight)!.lit(WARY.id)).toBe(true);
  });

  test('a save from before Sea 33 with a town already hailed: lit on its first tick', () => {
    const { e } = made();
    neighboursOf(e).hail(TOWN.id);
    const old = e.snapshot() as { content: Record<string, unknown> };
    delete old.content['hail-light'];
    const back = createEmpire(1, old, 0, [hailLight]);
    back.setTowns([TOWN, WARY]);
    expect(contentOf(back, hailLight)!.lit(TOWN.id)).toBe(false);
    back.tick(0, 0);
    back.tick(1000, 1);
    expect(contentOf(back, hailLight)!.lit(TOWN.id)).toBe(true);
    expect(contentOf(back, hailLight)!.lit(WARY.id)).toBe(false);
  });

  test('a broken bag reads as none lit, never throws', () => {
    for (const bad of [null, 3, 'x', { lit: 'no' }, { lit: [1, 'gull', { id: 'a' }, { id: 'b', x: 1, z: NaN }] }]) expect(hailLight.read(bad).lit).toEqual([]);
    expect(hailLight.read({ lit: [{ id: 'gull', x: 1, z: 2 }, { id: 'gull', x: 3, z: 4 }] }).lit).toEqual([{ id: 'gull', x: 1, z: 2 }]);
  });

  test('in the field: the ring round the town is hers to build on; the town\'s own ground stays theirs', () => {
    const size = 256;
    const field = maskOf(size, [townLight(TOWN), hailLightOf(TOWN)], new Uint8Array(size * size));
    const at = (dx: number) => key(TOWN.x + dx, 1, TOWN.z);
    // Its own ground: theirs. The ring past it, within the hail's light: hers. Past the hail's light: mist.
    expect(mayBuild(field, { type: 'placeBlock', cell: at(TOWN_REACH - 3), block: { kind: 'house' } } as never).ok).toBe(false);
    expect(field.theirs(TOWN.x + TOWN_REACH - 3, TOWN.z)).toBe(true);
    expect(mayBuild(field, { type: 'placeBlock', cell: at(TOWN_REACH + 6), block: { kind: 'house' } } as never).ok).toBe(true);
    expect(mayBuild(field, { type: 'placeBlock', cell: at(HAIL_LIGHT.land + 3), block: { kind: 'house' } } as never).ok).toBe(false);
  });
});
