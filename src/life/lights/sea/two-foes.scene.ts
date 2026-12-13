// `?empire=new&ready=duel-two`: two armed foes at once (Sea, order 10). The duel's own scene (the first boat out
// with her gun, the wreckers' sloop 14 columns off her bow) and a second sloop on her port quarter, its bow to
// her. Take the helm: the one the ring is on is the one the view holds; the second, once it bears on her, is on
// the screen too while it is near, else a mark at the screen's edge points to it.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { DUEL_SCENE, duelMake } from '@/life/lights/fighting/foes/sloop/duel.scene';
import sloop from '@/life/lights/fighting/foes/sloop/sloop.rules';

/** The second sloop: degrees clockwise off her bow, columns off, its name in the record. */
export const TWO_FOES = { bearing: 230, far: 11, id: 'scene-2' } as const;

const first = duelMake(0);

export default defineScene({
  id: 'duel-two',
  name: 'Two ships against one',
  sees: 'The duel, and a second sloop on her port quarter. Take the helm: the view holds the one that wears the ring; the second, once its ring is on her, is on the screen too while it is near, else a small mark at the screen\'s edge points to it.',
  from: 'voyage',
  make(by) {
    const look = first(by);
    const at = by.state.voyage as { x: number; z: number; heading: number } | undefined;
    if (!at) return look;
    const [dx, dz] = directionOf(at.heading - TWO_FOES.bearing);
    const [fx, fz] = directionOf(at.heading);
    // (Its home the first sloop's: the water round them both.)
    const home = { x: at.x + (fx * DUEL_SCENE.ahead) / 2, z: at.z + (fz * DUEL_SCENE.ahead) / 2, r: DUEL_SCENE.home };
    contentOf(by.st.e, sloop)?.lay(TWO_FOES.id, at.x + dx * TWO_FOES.far, at.z + dz * TWO_FOES.far, (at.heading - TWO_FOES.bearing + 180) % 360, home);
    return look;
  },
});
