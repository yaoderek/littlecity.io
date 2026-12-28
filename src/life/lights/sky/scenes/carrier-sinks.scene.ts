// `?empire=new&ready=carrier-sinks` (Fighting 48): her aircraft carrier, alone, goes down under her hand five seconds in.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '@/life/lights/fighting/duel/duel.rules';
import { carrierAtSea } from './carrier-deck.scene';

export default defineScene({
  id: 'carrier-sinks',
  name: 'The aircraft carrier goes down',
  sees: 'At the helm of her aircraft carrier, no other ship with her. Five seconds in it takes its last hit and goes down in three seconds; then the view darkens and she is home.',
  from: 'launch',
  make: (kit) => carrierAtSea(kit, 'carrier-sinks', []),
  up(lc) {
    lc.sea?.takeHelm();
    setTimeout(() => {
      const e = lc.lights, her = e?.ships().find((q) => q.kind === 'carrier');
      if (e && her) contentOf(e, duel)?.wounded({ kind: 'carrier', ship: her.id }, 99);
    }, 5000);
  },
});
