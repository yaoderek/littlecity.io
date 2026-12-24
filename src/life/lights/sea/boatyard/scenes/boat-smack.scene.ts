// `?empire=new&ready=boat-smack` (Sea 43): at the helm of the fishing smack by day, a shoal a few columns off her bow.
import { boatScene } from '@/app/ready/boat-at-helm';
import { helmAt } from '@/app/ready/boatyard-kit';
import { watersOf } from '@/life/lights/sea/life/waters';
import { SPOTS, spotsOf } from '@/life/lights/sea/fishing/spots';

export default boatScene('smack', 'At the helm of the fishing smack', 'By day, a shoal ahead: a round red boat, a rust sail, a brown net hung out on a boom either side. Hold W and sail straight through at full speed: both nets come up full, "Mackerel: +63 gold". W sails, A and D steer.', (kit, her) => {
  const { st, seed } = kit, w = watersOf(st.g.terrain);
  const spot = spotsOf((st.g as { world?: { seed?: number } }).world?.seed ?? seed).near(w, her.x, her.z, 160, 12).find((r) => w.open(r.x, r.z, 9));
  if (!spot) return;
  const dx = her.x - spot.x, dz = her.z - spot.z, d = Math.hypot(dx, dz) || 1, off = SPOTS.radius + 6;
  const x = spot.x + (dx / d) * off, z = spot.z + (dz / d) * off;
  for (let i = -8; i <= 8; i += 2) for (let j = -8; j <= 8; j += 2) st.field.look(spot.x + i, spot.z + j);
  st.e.addSeaLight({ id: 'smack', x: spot.x, z: spot.z, reach: 24 });
  st.look();
  helmAt(kit, her.id, { x, z, heading: (Math.atan2(-(spot.x - x), -(spot.z - z)) * 180) / Math.PI });
  return { x, z };
});
