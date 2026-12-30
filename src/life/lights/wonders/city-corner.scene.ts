// `?empire=new&ready=city-corner` (World 25). `&b=` and `&r=`: where she lies; `&up=`: how far the eye looks up; `&helm=0`: not at the helm;
// `&lit=1`: the Great Lighthouse lit, so the city is in full colour from above too (for pictures).
import { defineScene } from '@/app/ready/scene';
import { lastScene } from '../fighting/last-battle/late-fleet';
import { writeLit } from '../lighthouses/scenes';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';

const asked = (name: string): number | null => {
  const v = new URLSearchParams(globalThis.location?.search ?? '').get(name);
  return v ? Number(v) : null;
};

export default defineScene({
  id: 'city-corner',
  name: 'The walled city, its corner toward home',
  sees: 'By day at the helm of the ironclad, the late fleet round her, before the corner of a walled city: red-capped towers with guns, a long wall, red roofs, a green-roofed harbour. Fire at the wall anywhere, down at the water: blocks fly, and when the hole is wide enough she sails in through it, her fleet behind her. C: her mortar. The submersible carries the missile, the carrier the planes.',
  from: 'voyage',
  make: (kit) => {
    if (asked('lit')) writeLit(kit, kit.st.e.lighthouses().filter((l) => l.step === 'great').map((l) => l.n));
    return lastScene(kit, 'city-corner', { bearing: asked('b') ?? 232, r: asked('r') ?? 130 }, { toward: { bearing: 225, r: 60 } });
  },
  up: (lc) => { if (asked('helm') !== 0) helmLookingOut(lc, asked('up') ?? 20); },
});
