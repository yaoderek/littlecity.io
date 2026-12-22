// (Fighting 24) Every attack is heard before it comes: the warning as its sign begins, the strike no sooner than its time after.
import { beforeAll, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { bossesOf, hearStage } from '../../sound/hooks';
import { sailWell, serpentSea, shootWell } from './serpent.sea';
import { music, phaseSounds } from './serpent.sounds';

beforeAll(async () => {
  await loadContentRules();
});

test('a whole fight: a warning with every sign, then its strike; the boss is up from its rising to its end', () => {
  let signs = 0;
  for (const seed of [1, 5]) {
    const stage = {} as LifeStage, heard: { id: string; at: number }[] = [];
    const s = serpentSea({ seed });
    s.helm.throttle = 1;
    s.run(2);
    s.d.prepare('serpent');
    s.run(0.1);
    const k = s.k.now!;
    hearStage(stage, { sound: (id) => void heard.push({ id, at: k.t }), moment: () => undefined });
    let was = '', last = -1, warned = -1, nearly = 0;
    s.run(200, () => {
      sailWell(s);
      shootWell(s);
      last = music(stage, k, last);
      if (!k.ending) {
        expect(bossesOf(stage).up).toBe(true);
        expect(bossesOf(stage).nearly).toBeGreaterThanOrEqual(nearly);
        nearly = bossesOf(stage).nearly;
      }
      if (k.phase === was) return;
      const n = heard.length;
      phaseSounds(stage, k, was);
      was = k.phase;
      const now = heard.slice(n).map((h) => h.id);
      if (['aim', 'ring', 'mark', 'tail'].includes(k.phase)) {
        expect(now).toEqual(['serpent-warn']);
        warned = k.t;
        signs++;
      } else expect(now).not.toContain('serpent-warn');
      if (now.includes('serpent-strike')) expect(k.t - warned).toBeGreaterThanOrEqual(1.5);
    }, () => !!k.ending);
    expect(k.ending).toBe('won');
    expect(nearly).toBeGreaterThan(0.6);
    music(stage, k, last);
    expect(bossesOf(stage)).toMatchObject({ up: false, beaten: 1 });
  }
  expect(signs).toBeGreaterThan(6);
});
