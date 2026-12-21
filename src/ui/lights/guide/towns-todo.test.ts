// (Neighbours 03) The logbook's stop for the nearest town in sight: Hail her while unmet, Ask her to join once she
// is friendly; with her picture. None while nothing is in sight. (05) The Mole town's: the Mole Light.

import { afterEach, describe, expect, it } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { addLines } from '@/i18n';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import { noteSighted, useTownsAtSea } from '@/life/lights/towns/hail';
import lines from '@/life/lights/sea/acts/towns.lines';
import type { WorldTown } from '@/world/big/towns';
import mole from '@/life/lights/lighthouses/mole/mole.rules';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import type { Find, Town } from '@/empire/lights-api';
import { todoDone, townStops } from './todo';
import { factsAt } from './steps';

addLines(lines.byLang);
addLines(chainLines.byLang);
const HALE = { ...TOWNS[0]!, character: 'harbour' as const };

function empire(extra: Record<string, unknown> = {}): Empire {
  const base = createEmpire(1, null, 0, [harbour]).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true, ...extra }, 0, [harbour]);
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
  it('Hail her while unmet, with her picture; none out of sight; hailed (neutral), Ask her to join, and the hail is done (Neighbours 09)', () => {
    const e = empire();
    useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0, bell: () => {} });
    expect(townStops()).toEqual([]);
    noteSighted('hale');
    expect(texts()).toEqual(['Hail Hale']);
    expect(townStops()[0]!.picture(null as never)).toEqual({ icon: 'town-harbour' });
    const hail = townStops()[0]!.id;
    expect(hail).toBe('town-hale:hail');
    // (The Missions want it from chapter 4; a tap on it is the guide's `town` step.)
    expect(townStops()[0]!.steps).toEqual(['town']);
    expect(todoDone(factsAt({ chapter: 4 }), hail)).toBe(false);
    neighboursOf(e).hail('hale');
    expect(e.towns()[0]!.stance).toBe('neutral');
    expect(texts()).toEqual(['Ask Hale to join: 800 gold']);
    expect(townStops()[0]!.cost?.(null as never)).toEqual({ gold: 800 });
    // Gone from the list, the hail's line is read as done (the Missions tick it as it leaves).
    expect(todoDone(factsAt({ chapter: 4 }), hail)).toBe(true);
  });

  it('wary of her (a gun fired by her pier): nothing for her, and the next town in sight is asked instead', () => {
    const FAR = { ...TOWNS[1]!, character: 'harbour' as const };
    const far = { ...FAR, berth: { x: 150, z: 60 }, banner: { x: 152, y: 2, z: 60 }, cells: 0 } as WorldTown;
    const e = empire({ towns: { hale: { met: true, standing: 10 } }, content: { '@neighbours': { towns: { hale: { hailed: true, quiet: 0 } }, joins: 0 } } });
    e.setTowns([HALE, FAR]);
    useTownsAtSea({ empire: e, towns: [hale, far], piers: new Map(), stand: () => 0, bell: () => {} });
    noteSighted(['hale', far.id]);
    expect(texts()).toEqual([`Hail ${far.name}`]);
  });

  it('Ask her to join for her price once she is friendly', () => {
    const snap = empire().snapshot() as { towns: Record<string, { standing: number; met: boolean }>; content: Record<string, unknown> };
    snap.towns.hale = { ...snap.towns.hale!, met: true, standing: 80 };
    snap.content['@neighbours'] = { towns: { hale: { hailed: true, quiet: 0 } }, joins: 0 };
    const e = empire(snap as unknown as Record<string, unknown>);
    useTownsAtSea({ empire: e, towns: [hale], piers: new Map(), stand: () => 0, bell: () => {} });
    noteSighted('hale');
    expect(texts()).toEqual(['Ask Hale to join: 800 gold']);
  });

  it('the Mole town: its relight', () => {
    const PEN: Town & { character: 'harbour' } = { id: 'pen', name: 'Penmarsh', x: 214, z: 104, landmass: 3, seed: 5, makes: 'wool', wants: 'apples', character: 'harbour' };
    const finds = [1, 2, 3, 4, 5].map((n) => ({ id: n === 1 ? 'beacon' : `beacon-${n}`, kind: 'beacon', x: 60 + n * 30, z: 100, landmass: 1 }) as Find);
    const open = (content: Record<string, unknown>): Empire => {
      const all = [harbour, mole];
      const base = createEmpire(1, null, 0, all).snapshot() as Record<string, unknown>;
      const e = createEmpire(1, { ...base, chapter: 4, gold: 0, boatRepaired: true, towns: { pen: { met: true, standing: 80 } }, content }, 0, all);
      e.setTowns([HALE, PEN]);
      e.setFinds(finds);
      return e;
    };
    const pen = { ...PEN, berth: { x: 210, z: 100 }, banner: { x: 214, y: 2, z: 104 }, cells: 0 } as WorldTown;
    const see = (e: Empire) => {
      useTownsAtSea({ empire: e, towns: [hale, pen], piers: new Map(), stand: () => 0, bell: () => {} });
      noteSighted('pen');
    };
    see(open({ '@neighbours': { towns: { pen: { hailed: true } } } }));
    expect(texts()).toEqual(['Relight The Mole Light: Penmarsh joins you']);
  });
});
