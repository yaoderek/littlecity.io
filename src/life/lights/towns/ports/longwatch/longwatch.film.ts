// The beacons of Longwatch (World 26): dusk; the first is lit over the gate, and the fire goes from tower to tower, over every
// hill, both ways, till the whole coast's wall burns. Owner: World.

import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { defineDeed, dusks } from '../deed-film';
import { beaconsLaid, tellFires } from './fires';

const LONG = 12;

export default defineDeed({
  id: 'longwatch',
  seconds: LONG,
  named: 8.6,
  still: 10.5,
  shots: [
    { till: 3.6, from: [[56, 6.5, 86], [63, 6.4, 75], 44], to: [[57.5, 7.2, 84], [63, 6.8, 75], 44] },
    { till: LONG, into: 3, move: 'rest', from: [[57, 15, 100], [55, 5, 62], 48], to: [[56, 25, 116], [51, 2, 54], 50] },
  ],
  plays(k) {
    const hour = dusks(-0.6, 3.4), at = beaconsLaid();
    let from: number | null = null, lit = 0, sung = false;
    return {
      step(t, _dt, signals) {
        from ??= signals.time.phase;
        tellFires(t);
        if (k.still || t < 0) return;
        // (Horns answer along the wall as the fire comes.)
        for (; lit < at.length && at[lit]!.on <= t; lit++) if (lit % 4 === 0) soundAt(k.stage, lit ? 'war-horn-away' : 'war-horn', at[lit]!, { gain: lit ? 0.55 : 0.8, rate: 1 + 0.06 * ((lit / 4) % 3) });
        if (!sung && t > 7) {
          sung = true;
          momentOf(k.stage, 'light');
        }
      },
      hour: (t) => (from === null ? null : hour(t, from)),
      close: () => tellFires(null),
    };
  },
});
