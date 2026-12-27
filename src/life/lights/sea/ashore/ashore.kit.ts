// The islands' scenes' shared making (Sea 51): her first boat at the helm off the nearest island to home that has `what`. Owner: Sea.

// (The scenes' helper, as ../wrecks/kit.ts is: a type of the throwaway empire's kit.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { CELL_H, SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { shortOf } from '../wrecks/kit';
import { fitted } from '../scenes';
import rules, { type StopWhat } from './ashore.rules';

/** `&stop=what` (any of ./ashore.rules.ts's), `&nth=2` and `&afloat=0` (none off a shore) look at another. */
export function offStop(kit: SceneKit, what: StopWhat): SceneKit['look'] {
  fitted(kit.st);
  // (No wonder near takes the helm's eye for its first look round.)
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
  const { st } = kit, said = new URLSearchParams(globalThis.location?.search ?? ''), want = said.get('stop') ?? what, nth = Math.max(0, Number(said.get('nth')) || 0);
  const api = contentOf(st.e, rules), fire = st.g.plan.landing.fire;
  api?.begin(st.g.plan.isles, fire, (x, z) => { const h = st.g.terrain.height[Math.floor(x) + Math.floor(z) * EMPIRE_SIZE] ?? 0; return h > 0 ? h * CELL_H : SEA_Y; });
  const far = (q: { x: number; z: number }): number => Math.hypot(q.x - fire.x, q.z - fire.z);
  // (The nearest she can lie off with open water ahead.)
  for (const q of [...(api?.stops ?? [])].filter((s) => s.what === want && far(s) > 60 && !(s.afloat && said.get('afloat') === '0')).sort((a, b) => far(a) - far(b)).slice(nth)) {
    const look = shortOf(kit, q, q.afloat ? [4, 5] : [6, 7, 8, 9, 10], [26, 22, 18]);
    if (look) return look;
  }
  return kit.look;
}
