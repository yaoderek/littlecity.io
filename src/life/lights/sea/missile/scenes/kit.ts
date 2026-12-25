// Her submersible off the Iron City, by day, its water lit and its mist cleared: what the missile's scenes share. Owner: Sea.
// (Shell code by its use: only the scene files beside it import it.)
import type { SceneKit } from '@/app/ready/scene';
import { layBoatyard, helmAt, writtenBoats } from '@/app/ready/boatyard-kit';
import { ironScene } from '@/life/lights/fighting/iron-city/iron-city.scene';

export function submersibleOffIron(kit: SceneKit, id: string, off: number, bearing: number, fleet = false): { her: { x: number; z: number; heading: number }; look: SceneKit['look'] } | null {
  const { st } = kit;
  if (!layBoatyard(st, st.fire.x, st.fire.z, 5)) return null;
  const r = ironScene(kit, id, ['frigate'], off, bearing, { fleet });
  const [boat] = writtenBoats(st, ['submersible']);
  if (!r || boat === undefined) return null;
  st.grant({ gold: 20000 });
  helmAt(kit, boat, r.her);
  return { her: r.her, look: { x: r.her.x, z: r.her.z, zoom: 2.4, on: 'boat' } };
}
