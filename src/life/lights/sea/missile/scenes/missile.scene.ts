// `?empire=new&ready=missile` (Fighting 36): the submersible off the Iron City, her missile aboard.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene, type SceneHandle, type SceneKit } from '@/app/ready/scene';
import { HELM_VIEW, TILT } from '@/empire/jobs/helm';
import { ironScene } from '@/life/lights/fighting/iron-city/iron-city.scene';

/** Her submersible off the Iron City, by day, its water lit and its mist cleared. */
export function submersibleOffIron(kit: SceneKit, id: string, off: number, bearing: number, fleet = false): { her: { x: number; z: number; heading: number }; look: SceneKit['look'] } | null {
  const { st } = kit;
  if (!layBoatyard(st, st.fire.x, st.fire.z, 5)) return null;
  const r = ironScene(kit, id, [], off, bearing, { fleet });
  const [boat] = writtenBoats(st, ['submersible']);
  if (!r || boat === undefined) return null;
  st.grant({ gold: 20000 });
  helmAt(kit, boat, r.her);
  return { her: r.her, look: { x: r.her.x, z: r.her.z, zoom: 2.4, on: 'boat' } };
}

/** Her helm taken and, once the view has come down to her, the mouse moved up so far (degrees): what she would fire at stands well in sight. */
export function helmLookingOut(lc: SceneHandle, up = 20, tries = 60): void {
  if (tries === 60) lc.sea?.takeHelm();
  const frame = (lc as unknown as { jobs?: { frame?: { gliding: boolean; active: string | null; testInput(i: { dy: number }): void } } }).jobs?.frame;
  if (frame?.active === 'helm' && !frame.gliding) frame.testInput({ dy: -up / (HELM_VIEW.look * TILT.per) });
  else if (tries > 0) window.setTimeout(() => helmLookingOut(lc, up, tries - 1), 100);
}

export default defineScene({
  id: 'missile',
  name: 'The submarine’s missile, ready to fire',
  sees: 'By day at the helm of the submersible off the Iron City, her missile aboard. Click: it bursts out of the water and you fly it. W and S lift and drop its nose, A and D turn it, the mouse aims it too, Shift burns harder. Fly it into the city, or click to set it off.',
  from: 'voyage',
  make: (kit) => submersibleOffIron(kit, 'missile', 108, 204)?.look ?? kit.look,
  up: (lc) => helmLookingOut(lc),
});
