// `?empire=new&ready=fly-clouds` (Look 07): in the air among the clouds, off the Great Lighthouse, lit.
import { defineScene } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { offWonder } from '@/life/lights/wonders/world-tree.scene';

export default defineScene({
  id: 'fly-clouds',
  name: 'Clouds to fly through',
  sees: 'Flying at once, off the Great Lighthouse, lit. Torn wisps and a few clouds with body drift on the wind at the height you fly at, their shadows sliding over the sea and the land; some hang about the tower’s head. Fly into one: it closes round you, white, and opens again. (F lands; `&at=dusk` or `&at=night` for the hour.)',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    const at = offWonder(kit, 'great-lighthouse', 104);
    return at ? { x: at.x, z: at.z, zoom: 1.6 } : kit.look;
  },
  up(lc) {
    const { ui } = lc as unknown as { ui?: { fly?: { active: boolean; enter(): boolean } } };
    let tries = 80;
    const go = (): void => {
      if (ui?.fly && !ui.fly.active && !ui.fly.enter() && tries-- > 0) window.setTimeout(go, 150);
    };
    window.setTimeout(go, 600);
  },
});
