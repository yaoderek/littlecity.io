// The towns' acts at sea (Neighbours 03): "Talk to <name>" on her berth once she is in sight, once; the net not
// offered while a town's act is. (Slice 03: take-on, give and the bringing alongside are cut.)

import { afterEach, describe, expect, it } from 'vitest';
import { createEmpire } from '@/empire/lights-api';
import type { Empire } from '@/empire/lights-api';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { addLines } from '@/i18n';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import { says } from '@/life/lights/towns/mood/mood.show';
import voices from '@/life/lights/towns/voices/voices.lines';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import { ringOf, tickHail, useTownsAtSea } from '@/life/lights/towns/hail';
import { useSea, type SeaLine } from '../show';
import type { WorldTown } from '@/world/big/towns';
import actsLines from './acts.lines';
import { allActs, inReach, ringed, type ActWorld } from './index';
import lines from './towns.lines';

addLines(lines.byLang);
addLines(actsLines.byLang);
addLines(voices.byLang);

const CONTENT = [harbour, blocks, aLoad];
const HALE = { ...TOWNS[0]!, character: 'harbour' as const };
const HOME = { x: 30.5, z: 30.5 };
const BERTH = { x: 110, z: 90 };

/** An empire in chapter 4 seeing the orchard town, Hale a harbour. */
function empire(): Empire {
  const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true }, 0, CONTENT);
  e.setTowns([HALE, TOWNS[1]!]);
  e.setLighthouses([]);
  const t = town(orchardTown);
  e.see(t.world, t.shape, t.dressing, null);
  play(e, 1);
  return e;
}

const hale: WorldTown = { ...HALE, berth: BERTH, banner: { x: 120, y: 2, z: 90 }, cells: 0 } as WorldTown;
let bells = 0;
const said: SeaLine[] = [];

function atSea(e: Empire): void {
  useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0.8, bell: () => bells++ });
  useSea({} as never, { say: (l: SeaLine) => (said.push(l), () => {}) } as never);
}

/** Her at (x, z), bow to the north; a shoal beside Hale's berth; everything seen unless `mist` says. */
function world(e: Empire, at: { x: number; z: number }, mist = 2): ActWorld {
  return {
    empire: e,
    voyage: { boat: { x: at.x, z: at.z, heading: 0, speed: 0, throttle: 0 }, berth: HOME, reached: null, offersRelight: () => false, relight: () => 'far', relighting: null } as unknown as ActWorld['voyage'],
    finds: [{ id: 'shoal-1', kind: 'shoal', x: 107, z: 92 }] as unknown as ActWorld['finds'],
    status: () => ({ found: true, done: false }),
    mist: () => mist,
    town: () => true,
    tell: () => {},
  };
}

afterEach(() => {
  useTownsAtSea(null);
  bells = 0;
  said.length = 0;
});

describe("the towns' acts at sea", () => {
  it('her berth wears "Talk to Hale" once she is in sight, and only near her', () => {
    const e = empire();
    atSea(e);
    const near = inReach(allActs(), world(e, { x: 106, z: 90.5 }));
    expect(ringed(near, null)?.act.name).toBe('hail');
    expect(ringed(near, null)?.target.id).toBe('hale');
    expect(ringed(near, null)!.act.word(world(e, { x: 106, z: 90.5 }), ringed(near, null)!.target)).toBe('Talk to Hale');
    // (In the mist, or far off: not offered.)
    expect(inReach(allActs(), world(e, { x: 106, z: 90.5 }, 0)).some((o) => o.act.name === 'hail')).toBe(false);
    expect(inReach(allActs(), world(e, { x: 90, z: 90.5 })).some((o) => o.act.name === 'hail')).toBe(false);
  });

  // (Sea 29) The old E-cast net at the near shoals is retired: fishing is Life 01's spots with a bought net, never an
  // act, so a town's act never competes with it.
  it("no net act is offered beside a town's act, nor away from her", () => {
    const e = empire();
    atSea(e);
    expect(inReach(allActs(), world(e, { x: 106, z: 90.5 })).map((o) => o.act.name)).not.toContain('net');
    useTownsAtSea(null);
    expect(inReach(allActs(), world(e, { x: 106, z: 90.5 })).map((o) => o.act.name)).not.toContain('net');
  });

  it('E hails her: met by it, the bell and her name, then her lines one at a time over her pier; hailed, nothing more is offered', () => {
    const e = empire();
    atSea(e);
    const w = world(e, { x: 106, z: 90.5 });
    const o = ringed(inReach(allActs(), w), null)!;
    expect(e.towns().find((q) => q.id === 'hale')!.met).toBe(false);
    expect(o.act.do(w, o.target)).toBe(true);
    expect(e.towns().find((q) => q.id === 'hale')!.met).toBe(true);
    expect(bells).toBe(1);
    expect(said).toEqual([expect.objectContaining({ ui: 'town-name', text: 'Hale', name: true })]);
    // Its lines, in its own voice: a greeting, what its trader pays for; each held a few seconds before the next.
    for (let i = 0; i < 40; i++) tickHail(0.5);
    // (Neighbours 09) And her terms: hailed and not wary of her, she may be asked to join.
    expect(said.slice(1).map((l) => l.text)).toEqual((['neutral', 'wants', 'terms'] as const).map((m) => says('Hale', m, { good: 'apples', gold: '1,000' })));
    expect(said.slice(1).every((l) => l.ui === 'town-says' && !l.name)).toBe(true);
    // Hailed: no second hail at her pier; the join is offered there now.
    expect(inReach(allActs(), w).some((q) => q.act.name === 'hail')).toBe(false);
    expect(inReach(allActs(), w).some((q) => q.act.name === 'join')).toBe(true);
  });

  it('a town’s ring lies on the water by her pier, never over land or the pier (Sea 21)', () => {
    // (Land west of x 111 and her pier out along z 90 to x 113, east of her berth.)
    const stand = (x: number, z: number): number | null => (x < 111 || (Math.floor(z) === 90 && x < 114) ? 0.8 : null);
    useTownsAtSea({ empire: empire(), towns: [hale], piers: new Map(), stand, bell: () => {} });
    const r = ringOf(hale);
    expect(Math.hypot(r.x - (BERTH.x + 0.5), r.z - (BERTH.z + 0.5))).toBeLessThanOrEqual(4.5);
    expect(r.r).toBeGreaterThanOrEqual(1.2);
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      for (const f of [0, 0.5, 1]) expect(stand(r.x + Math.cos(a) * r.r * f, r.z + Math.sin(a) * r.r * f)).toBeNull();
    }
    useTownsAtSea(null);
  });
});
