// A light lit is heard exactly once (Look 05 with Lighthouses 10's "win a place, light its light"): its notes and its
// horn, through createEmpire with every rule of the game, however it is lit and whatever is sounding.
import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type Find } from '@/empire/lights-api';
import { GREAT, LIGHTS } from '@/empire/lights/lighthouses/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { play } from '@/empire/lights/testing';
import { SLOTS } from '@/world/big/chart';
import { hearRelit, RELIT } from './relit';

const near: Find[] = [1, 3, 4].map((n) => ({ id: n === 1 ? 'beacon' : `beacon-${n}`, kind: 'beacon', x: 60 + n * 30, z: 100, landmass: 1 }) as Find);
const wonders = SLOTS.filter((s) => s.id !== 'great-lighthouse');
const base = createEmpire(1, null, 0).snapshot() as Record<string, unknown>;

/** An Empire whose places are won as the test says, and what is heard of it. `busy`: something else is sounding. */
function heard(over: Record<string, unknown> = {}) {
  const won = new Set<string>();
  const places = defineRules<object>({
    name: 'test-places',
    read: () => ({}),
    install({ ctx }) {
      ctx.claimLighthouse({ n: 4, name: 'four', won: () => won.has('beacon-4') });
      return {};
    },
  });
  const e: Empire = createEmpire(1, { ...base, chapter: 4, boatRepaired: true, seen: near.map((f) => f.id), ...over }, 0, [places]);
  e.setFinds(near);
  const out: string[] = [];
  const now = { busy: false };
  const ears = hearRelit(e, {
    notes: () => (now.busy ? false : (out.push('notes'), true)),
    horn: (at, wait) => void out.push(`horn ${Math.round(at.x)} ${wait}`),
  });
  return { e, won, out, now, ears };
}
const run = (ears: { step(dt: number): void }, s: number): void => {
  for (let i = 0; i < s * 20; i++) ears.step(0.05);
};

describe('a light lit is heard once', () => {
  test('winning a place says nothing here; lighting it, its notes and its horn, once; asked again, nothing', () => {
    const { e, won, out, ears } = heard();
    expect(e.relight('beacon-4')).toBeNull();
    won.add('beacon-4');
    play(e, 1);
    run(ears, 2);
    expect(out).toEqual([]);
    expect(e.relight('beacon-4')).not.toBeNull();
    run(ears, 20);
    play(e, 5);
    expect(e.relight('beacon-4')).toBeNull();
    expect(out).toEqual(['notes', `horn 180 ${RELIT.horn}`]);
  });

  test("lit while the win's own notes still sound: it waits its turn, and is still heard once", () => {
    const { e, won, out, now, ears } = heard();
    won.add('beacon-4');
    now.busy = true;
    e.relight('beacon-4');
    run(ears, 2);
    expect(out).toEqual([`horn 180 ${RELIT.horn}`]);
    now.busy = false;
    run(ears, 20);
    expect(out).toEqual([`horn 180 ${RELIT.horn}`, 'notes']);
  });

  test('a fight still going on all round it: its horn, and its notes are let go', () => {
    const { e, out, now, ears } = heard();
    now.busy = true;
    e.relight('beacon');
    run(ears, RELIT.wait + 1);
    now.busy = false;
    run(ears, 5);
    expect(out.filter((o) => o === 'notes')).toEqual([]);
  });

  test('the sixth wonder: once for it, and the Great Lighthouse waking is no light lit; lit itself, once more', () => {
    expect(wonders.length).toBeGreaterThanOrEqual(LIGHTS.wake);
    const { e, out, ears } = heard({ seen: [...wonders.map((s) => `wonder-${s.id}`), GREAT.id], relit: wonders.slice(0, LIGHTS.wake - 1).map((s) => ({ id: `wonder-${s.id}`, x: s.x, z: s.z })) });
    // (The world's finds as the shell hands them: a wonder's light is one too.)
    const far = [...wonders.map((w) => ({ id: `wonder-${w.id}`, x: w.x, z: w.z })), { id: GREAT.id, x: 900, z: 500 }].map((f) => ({ ...f, kind: 'beacon', landmass: 1 }) as Find);
    e.setFinds([...near, ...far]);
    e.setLighthouses?.([...wonders.map((s, i) => ({ id: `wonder-${s.id}`, n: 20 + i, kind: 'wonder', x: s.x, z: s.z, off: { x: s.x, z: s.z } })), { id: GREAT.id, n: GREAT.n, kind: 'great', x: 900, z: 500, off: { x: 900, z: 500 } }] as never);
    expect(e.lightsLit().awake).toBe(false);
    expect(e.relight(`wonder-${wonders[LIGHTS.wake - 1]!.id}`)).not.toBeNull();
    run(ears, 10);
    expect(e.lightsLit().awake).toBe(true);
    expect(out.filter((o) => o === 'notes')).toHaveLength(1);
    expect(e.relight(GREAT.id)).not.toBeNull();
    run(ears, 10);
    expect(out.filter((o) => o === 'notes')).toHaveLength(2);
    expect(out.filter((o) => o.startsWith('horn'))).toHaveLength(2);
  });
});
