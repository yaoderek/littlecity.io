// `?empire=new&ready=ironclad-fleet` (Sea 40): her ironclad leading her fleet into a fight. By day at its helm in the Grey
// Court's waters, a galleon, a frigate and a galleon of hers astern (upgraded as after the Iron City's war), the Iron City
// hers (WRITTEN), and the Court's patrol (its ship of the line and three frigates) coming down on them from the north.
import { defineScene } from '@/app/ready/scene';
import { ironCityHers } from '@/life/lights/ships/scenes/her-ironclad.scene';
import { layPatrol, PATROL_SCENE, patrolScene } from '../foes/grey-navy/grey-patrol.scene';

export default defineScene({
  id: 'ironclad-fleet',
  name: 'Her ironclad leads her fleet',
  sees: 'By day at the helm of her own ironclad, funnels smoking, a galleon, a frigate and a galleon of hers astern; a Grey Court ship of the line and three frigates coming down on them. Her guns open before any other ship’s of hers.',
  from: 'launch',
  make(kit) {
    ironCityHers(kit);
    const r = patrolScene(kit, ['ironclad', 'galleon', 'frigate', 'galleon']);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: 0, along: 10 },
      { kind: 'frigate', across: -7, along: -5 },
      { kind: 'frigate', across: 7, along: -5 },
    ], PATROL_SCENE.ahead);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
