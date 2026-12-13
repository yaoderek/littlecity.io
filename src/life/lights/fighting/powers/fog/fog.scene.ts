// Fog's prepared scene (order 08a): `?empire=new&ready=power-fog`. The first boat out with her gun, the wreckers'
// sloop 10 columns ahead, a fog laid over them both (bought and spent through the powers' drawer, the rules' own
// calls); a second fog held. Fog is not drawn yet: the rings say it.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { lookAt, outWithSloop } from '../../guns/scenes';
import powers from '../powers.rules';

export default defineScene({
  id: 'power-fog',
  name: 'Fog',
  sees: 'The first boat out with her gun, the wreckers\' sloop 10 columns ahead and a fog laid over both. Take the helm: for 30 s of play neither her ring nor the sloop\'s draws tighter than wide; then it lifts and both draw tight as before. (The fog itself is not drawn yet.)',
  from: 'voyage',
  make(kit) {
    const out = outWithSloop(kit, [], { ahead: 10, turn: 180 });
    if (!out) return kit.look;
    kit.st.grant({ gold: 1000 }); // (the Stage's empire is made again: the drawer is asked after it)
    const p = contentOf(kit.st.e, powers);
    if (!p) return kit.look;
    p.buyPower('fog');
    p.usePower('fog', out.at(5, 0));
    p.buyPower('fog');
    return lookAt(out, kit.look);
  },
});
