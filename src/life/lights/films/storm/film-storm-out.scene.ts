// `?empire=new&ready=film-storm-out` (Slice 06): her bow just inside a storm's rim; W, and she is out of it: its short film.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import roughSea, { STORM } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { inRough } from '../../sea/hostile/rough-sea/rough-sea.scene';
import films from '../films.rules';

export default defineScene({
  id: 'film-storm-out',
  name: 'Film: out of the first storm',
  sees: 'At the helm of her frigate just inside the rim of a storm, her bow to clear water: sail on (W), and as she comes out a short film plays: the rain standing behind her, then the light over open water, her crew waving. Any key skips.',
  from: 'launch',
  make(kit) {
    const r = inRough(kit, 'film-storm-out', ['frigate']);
    if (!r) return kit.look;
    const [dx, dz] = directionOf(r.her.heading), back = STORM.r - 4;
    contentOf(kit.st.e, roughSea)?.prepareStorm({ x: r.her.x - dx * back, z: r.her.z - dz * back }, true);
    contentOf(kit.st.e, films)?.begin('storm', r.her);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
