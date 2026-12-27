// `?empire=new&ready=islands-near` (World 23): her first boat at the helm in the near sea, an ordinary island before her.
// `&isle=x,z` (columns) looks at another; a third number is how many columns off it she lies, a fourth on which side (degrees, 0 east, 90 south).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { helmIn } from '../lands/highlands.scene';

/** Her boat off the ordinary island nearest (x, z), on the side toward home, the cloud cleared and the water lit. */
export function offIsle(kit: SceneKit, id: string, x: number, z: number, off = 24): SceneKit['look'] {
  // (The island nearest that place: where each lies goes by the start.)
  const near = kit.st.g.plan.isles?.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
  const said = new URLSearchParams(globalThis.location?.search ?? '').get('isle')?.split(',').map(Number);
  const [ix, iz, far = off, way] = said && said.length >= 2 && said.every(Number.isFinite) ? (said as [number, number, number?, number?]) : [near?.x ?? x, near?.z ?? z];
  const fire = kit.st.g.plan.landing.fire, d = Math.hypot(fire.x - ix, fire.z - iz) || 1;
  if (way !== undefined) return helmIn(kit, id, ix + Math.cos((way * Math.PI) / 180) * far, iz + Math.sin((way * Math.PI) / 180) * far, ix, iz) ?? kit.look;
  return helmIn(kit, id, ix + ((fire.x - ix) / d) * far, iz + ((fire.z - iz) / d) * far, ix, iz) ?? kit.look;
}

export default defineScene({
  id: 'islands-near',
  name: 'The islands of the near sea',
  sees: 'Her boat at the helm by day, an ordinary island of the near sea before her and others beyond it.',
  from: 'voyage',
  make: (kit) => offIsle(kit, 'islands-near', 440, 393),
  up: (lc) => void lc.sea?.takeHelm(),
});
