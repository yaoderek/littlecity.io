// `?empire=new&ready=boat-towboat` (Sea 43): at the helm of the tug in the open sea, by day.
import { boatScene } from '@/app/ready/boat-at-helm';
import { writtenBoats } from '@/app/ready/boatyard-kit';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleet from '../../../fighting/fleet/fleet.rules';

export default boatScene('towboat', 'At the helm of the tug', 'By day, at the helm of the tug: a short stout green boat ringed with black tyres, and a cog of hers lying hurt close by. F takes it in tow and it mends as she goes. W sails, A and D steer.', ({ st }, her) => {
  // A cog of hers off the tug's bow, one more ball from sinking.
  const [cog] = writtenBoats(st, ['cog'], 3), [fx, fz] = directionOf(her.heading), f = contentOf(st.e, fleet);
  f?.lay(her.id, her.x, her.z, her.heading);
  if (cog !== undefined) f?.lay(cog, her.x + fx * 6 - fz * 3.5, her.z + fz * 6 + fx * 3.5, her.heading + 30);
});
