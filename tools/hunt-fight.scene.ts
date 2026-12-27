// For tools/hunt-fight.mjs (Platform 37), copied among the scenes for a run only: her ships laid out of reach of a guarded place, ships and upgrades by the address.
import { defineScene } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
export default defineScene({
  id: 'zz-hunt', name: 'x', sees: 'x', from: 'launch',
  make(kit) {
    const q = new URLSearchParams(location.search), n = (k: string, d: number) => Number(q.get(k) ?? d);
    const w = kit.st.g.plan.wonders!.find((v) => v.id === q.get('place'))!, f = kit.st.g.plan.landing.fire, a = Math.atan2(f.z - w.z, f.x - w.x) + (n('turn', 0) * Math.PI) / 180, u = (q.get('up') ?? '000').split('').map(Number);
    kit.st.field.look(w.x, w.z, 60);
    kit.st.e.addSeaLight({ id: `wonder:${w.id}`, x: w.x, z: w.z, reach: 60 });
    const r = helmScene(kit, 'zz', q.get('ships')!.split('.'), { x: w.x + Math.cos(a) * n('off', 56), z: w.z + Math.sin(a) * n('off', 56) }, w, { hull: u[0]!, guns: u[1]!, sails: u[2]! });
    return r?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
