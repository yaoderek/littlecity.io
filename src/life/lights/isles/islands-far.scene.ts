// `?empire=new&ready=islands-far` (World 23): her boat at the helm far out, an ordinary island of another water before her.
// `&isle=x,z` (columns) looks at another.

import { defineScene } from '@/app/ready/scene';
import { offIsle } from './islands-near.scene';

export default defineScene({
  id: 'islands-far',
  name: 'The islands far out',
  sees: 'Her boat at the helm by day in the warm water of the Middle, an ordinary island before her and others beyond it.',
  from: 'voyage',
  make: (kit) => offIsle(kit, 'islands-far', 600, 600),
  up: (lc) => void lc.sea?.takeHelm(),
});
