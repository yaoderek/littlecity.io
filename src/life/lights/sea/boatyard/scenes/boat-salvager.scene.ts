// `?empire=new&ready=boat-salvager` (Sea 43): at the helm of the salvage barge in the open sea, by day.
import { boatScene } from '@/app/ready/boat-at-helm';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import raise from '../salvager/raise.rules';

export default boatScene('salvager', 'At the helm of the salvage barge', 'By day, at the helm of the salvage barge: a broad ochre raft of a boat with a red crane over her bow; a frigate of hers lies sunk just ahead. F over it lifts it, for half of what a frigate costs. W sails, A and D steer.', ({ st }, her) => {
  st.grant({ setGold: 9000 });
  const [fx, fz] = directionOf(her.heading);
  contentOf(st.e, raise)?.lay({ id: 900, kind: 'frigate', x: her.x + fx * 12 - fz * 2, z: her.z + fz * 12 + fx * 2, heading: her.heading + 60, yard: st.e.yards()[0]?.key ?? '', levels: null, gear: [] });
});
