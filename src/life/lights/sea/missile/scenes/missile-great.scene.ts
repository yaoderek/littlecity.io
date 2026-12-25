// `?empire=new&ready=missile-great` (Fighting 38): the submersible off the Great Lighthouse, lit, her missile aboard.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { offWonder } from '@/life/lights/wonders/world-tree.scene';
import { helmLookingOut } from './missile.scene';

/** The submersible `off` columns from the middle of the wonder `slot`, her bow to it, her missile aboard. */
export function offMonument(kit: SceneKit, slot: string, off: number, turn = 0): SceneKit['look'] {
  const { st } = kit;
  kit.state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  if (!layBoatyard(st, st.fire.x, st.fire.z, 5)) return kit.look;
  const [boat] = writtenBoats(st, ['submersible']), at = offWonder(kit, slot, off, turn);
  if (boat === undefined || !at) return kit.look;
  st.grant({ gold: 20000 });
  helmAt(kit, boat, (kit.state as unknown as { voyage: { x: number; z: number; heading: number } }).voyage);
  return at;
}

export default defineScene({
  id: 'missile-great',
  name: 'The Great Lighthouse, and your missile',
  sees: 'At the helm of the submersible off the Great Lighthouse, lit, her missile aboard and aimed at it. Click to fire and fly it into the tower: it breaks where you hit it and comes down the way you were flying. Hit it at the foot, at its middle, at its lantern. About three minutes later it stands again.',
  from: 'voyage',
  make(kit) {
    writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    return offMonument(kit, 'great-lighthouse', 128);
  },
  up: (lc) => helmLookingOut(lc, 34),
});
