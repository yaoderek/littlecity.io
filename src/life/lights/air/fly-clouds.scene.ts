// `?empire=new&ready=fly-clouds` (Look 07): in the air among the clouds, off the Great Lighthouse, lit.
import { defineScene } from '@/app/ready/scene';
import { SIZE_X, SIZE_Z } from '@/core/grid';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { offWonder } from '@/life/lights/wonders/world-tree.scene';
import { SLOTS } from '@/world/big/chart';

interface Fly { active: boolean; phase: string; enter(): boolean; testPlace(eye: readonly [number, number, number], yaw: number, pitch: number): void }
const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }): number => (Math.atan2(a.x - b.x, a.z - b.z) * 180) / Math.PI;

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
    const l = lc as unknown as { ui?: { fly?: Fly }; view: { airNow?(): { body: readonly [number, number, number] | null } | null } };
    const tower = SLOTS.find((s) => s.id === 'great-lighthouse')!;
    // (Off the tower on the world's inner side.) In the air at once, level, and before the nearest cloud with body, the tower past it: W flies into it.
    let tries = 200, waits = 0;
    const go = (): void => {
      if (tries-- <= 0) return;
      const fly = l.ui?.fly;
      if (fly && !fly.active) fly.enter();
      if (fly?.phase !== 'flying') return void window.setTimeout(go, 100);
      const mx = SIZE_X / 2 - tower.x, mz = SIZE_Z / 2 - tower.z, off = 100 / (Math.hypot(mx, mz) || 1), at = { x: tower.x + mx * off, z: tower.z + mz * off }, body = l.view.airNow?.()?.body;
      if (waits++ === 0) fly.testPlace([at.x, 27, at.z], yawTo(at, tower), 0);
      if (waits < 4 || !body) return void window.setTimeout(go, 100);
      const [x, y, z] = body, dx = tower.x - x, dz = tower.z - z, far = Math.hypot(dx, dz) || 1, eye = { x: x - (dx / far) * 58, z: z - (dz / far) * 58 };
      fly.testPlace([eye.x, y, eye.z], yawTo(eye, tower), 0);
    };
    window.setTimeout(go, 600);
  },
});
