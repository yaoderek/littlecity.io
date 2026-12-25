import { appendFileSync } from 'node:fs';
import { beforeAll, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { goesOn } from './goes-on.sea';
import { PLACE } from '../wonder-fights/colossus/place';
beforeAll(async () => { await loadContentRules(); });
const say = (s: string) => appendFileSync('/tmp/mate.txt', s + '\n');
const K = ['frigate', 'cog', 'cog'] as const;
for (const hand of [false, true]) for (const seed of [1, 3, 5, 8]) {
  test(`serpent ${seed} ${hand}`, { timeout: 100000 }, () => {
    const s = goesOn({ kinds: K, at: { x: 400, z: 784, heading: 0 }, deal: 'serpent', seed });
    s.run(6, () => (s.helm.throttle = 1));
    hand ? s.player() : s.leave();
    const t0 = s.now();
    let log = '';
    s.run(240, () => { if (Math.round((s.now() - t0) * 20) % 600 === 0) log += `${s.fl.lead}:${s.serpent.now?.taken}/${s.serpent.now?.of} `; }, () => s.serpent.won > 0 || !s.serpent.now || s.left() === 0);
    say(`${hand ? 'HAND' : 'away'} serpent ${seed} won ${s.serpent.won} ${Math.round(s.now() - t0)}s left ${s.left()} hits ${s.hits()}/${s.of()} ${log} bites ${s.serpent.told.length} known`);
  });
  test(`kraken ${seed} ${hand}`, { timeout: 100000 }, () => {
    const s = goesOn({ kinds: K, at: { x: 700, z: 354, heading: 0 }, deal: 'kraken', seed });
    s.run(8, () => (s.helm.throttle = 1));
    hand ? s.player() : s.leave();
    const t0 = s.now();
    let log = '';
    s.run(300, () => { if (Math.round((s.now() - t0) * 20) % 600 === 0) log += `${s.kraken.now?.head.taken}/${s.kraken.now?.head.of} `; }, () => s.kraken.won > 0 || !s.kraken.now || s.left() === 0);
    say(`${hand ? 'HAND' : 'away'} kraken ${seed} won ${s.kraken.won} ${Math.round(s.now() - t0)}s left ${s.left()} hits ${s.hits()}/${s.of()} ${log}`);
  });
  test(`colossus ${seed} ${hand}`, { timeout: 100000 }, () => {
    const M = PLACE.middle;
    const s = goesOn({ kinds: K, at: { x: M.x + 2, z: M.z - 26, heading: 180 }, slot: 'colossus', seed });
    s.run(6, () => (s.helm.throttle = 1));
    hand ? s.player() : s.leave();
    const t0 = s.now();
    let log = '';
    s.run(400, () => { if (Math.round((s.now() - t0) * 20) % 600 === 0) log += `${s.colossus!.now.phase}:${JSON.stringify(s.colossus!.now.chains)}@${Math.round(s.boat.x - M.x)},${Math.round(s.boat.z - M.z)} `; }, () => s.colossus!.won || s.left() === 0);
    say(`${hand ? 'HAND' : 'away'} colossus ${seed} won ${s.colossus!.won} ${Math.round(s.now() - t0)}s left ${s.left()} hits ${s.hits()}/${s.of()} ${log}`);
  });
}

import { FIGHTS, HERS, type FightId, type HersId } from '../sizing/fights';
import { sizeUp } from '../sizing/captain.sea';
for (const [f, h] of [['longship', 'boat'], ['sloop', 'boat'], ['sloop', 'cogs'], ['pair', 'frigate'], ['court', 'three'], ['iron', 'five'], ['near', 'boat'], ['far', 'three']] as [FightId, HersId][])
  test(`${f} ${h}`, { timeout: 100000 }, () => {
    for (const who of ['careless', 'plain', 'good', 'away'] as const) say(`${f} ${h} ${who} ${JSON.stringify(sizeUp(FIGHTS[f], HERS[h], who, 4))}`);
  });
