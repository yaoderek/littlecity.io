// (Neighbours 03) The logbook's stop for the nearest town in sight: Hail her while unmet, Carry her want while it
// is open, Ask her to join once she is friendly; with her picture. None while nothing is in sight.

import { afterEach, describe, expect, it } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { addLines } from '@/i18n';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import apples from '@/life/lights/towns/wants/apples/apples.rules';
import { noteSighted, useTownsAtSea } from '@/life/lights/towns/hail';
import lines from '@/life/lights/sea/acts/towns.lines';
import type { WorldTown } from '@/world/big/towns';
import { townStops } from './todo';

addLines(lines.byLang);
const HALE = { ...TOWNS[0]!, character: 'harbour' as const };

function empire(extra: Record<string, unknown> = {}): Empire {
  const base = createEmpire(1, null, 0, [harbour, apples]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true, ...extra }, 0, [harbour, apples]);
  e.setTowns([HALE]);
  e.setLighthouses([]);
  const t = town(orchardTown);
  e.see(t.world, t.shape, t.dressing, null);
  play(e, 1);
  return e;
}
const hale = { ...HALE, berth: { x: 110, z: 90 }, banner: { x: 120, y: 2, z: 90 }, cells: 0 } as WorldTown;
const texts = (): string[] => townStops().map((s) => s.text(null as never));

afterEach(() => useTownsAtSea(null));

describe("the logbook's stop for a town", () => {
  it('Hail her while unmet, Carry her apples while her want is open, with her picture; none out of sight', () => {
    const e = empire();
    useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0, bell: () => {} });
    expect(townStops()).toEqual([]);
    noteSighted('hale');
    expect(texts()).toEqual(['Hail Hale']);
    expect(townStops()[0]!.picture(null as never)).toEqual({ icon: 'town-harbour' });
    neighboursOf(e).hail('hale');
    expect(texts()).toEqual(['Carry Hale her apples']);
  });

  it('Ask her to join for her price once she is friendly and her want is met', () => {
    const snap = empire().snapshot() as { towns: Record<string, { standing: number; met: boolean }>; content: Record<string, unknown> };
    snap.towns.hale = { ...snap.towns.hale!, met: true, standing: 80 };
    snap.content['@neighbours'] = { towns: { hale: { hailed: true, met: ['apples'], loads: 0, quiet: 0 } }, hold: null, joins: 0 };
    const e = empire(snap as unknown as Record<string, unknown>);
    useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0, bell: () => {} });
    noteSighted('hale');
    expect(texts()).toEqual(['Ask Hale to join: 800 gold']);
  });
});
