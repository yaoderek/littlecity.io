// `?empire=new&ready=incoming` (Fighting 35): where a shot will land. In the Grey Court's water by day (the patrol's own
// scene, ../foes/grey-navy/grey-patrol.scene.ts): she at the helm of her frigate, a galleon of hers astern, and a ship of
// the line and a frigate of the Court close before her with their sides to her: their first broadsides are in the air a
// few seconds after the page comes up, and each ball's small red circle lies on the water where it will come down.
import { defineScene } from '@/app/ready/scene';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';

/** Her ships, and how far off her bow the Court's lie (columns: inside their reach). */
export const INCOMING = { ships: ['frigate', 'galleon'], ahead: 13 } as const;

export default defineScene({
  id: 'incoming',
  name: 'Where a shot will land',
  sees: 'At the helm of her frigate by day, a galleon of hers astern, a Grey Court ship of the line and a frigate before her, their sides to her. As a broadside flies, a small red circle lies on the water where each ball will come down and fills till it lands: turn and sail out of them. Circles at her galleon are fainter. No pins, no rings round hulls; T lays a red crosshair on a ship.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, INCOMING.ships);
    if (!r) return kit.look;
    const across = (r.her.heading + 90) % 360;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0, heading: across },
      { kind: 'frigate', across: -8, along: 1, heading: across },
    ], INCOMING.ahead);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
