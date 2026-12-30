// `?empire=new&ready=city-corner` (World 25). `&b=` and `&r=`: where she lies; `&up=`: how far the eye looks up; `&helm=0`: not at the helm;
// `&from=112,27&to=135,30`: she lies there instead and looks there, in the city's own columns, her fleet astern (`&holes=98:22.5:6`:
// holes through the walls, by their middle and how wide);
// `&lit=1`: the Great Lighthouse lit, so the city is in full colour from above too (for pictures).
import { defineScene } from '@/app/ready/scene';
import { asked as listed, cityPlace, lastScene } from '../fighting/last-battle/late-fleet';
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
    const [from, to] = ['from', 'to'].map((n) => { const p = listed(n)?.map(Number); return p ? cityPlace(p[0]!, p[1]!) : null; });
    if (from && to) return lastScene(kit, 'city-corner', from, { toward: to, holes: (listed('holes') ?? []).map((h) => h.split(':').map(Number) as [number, number, number]) });
    return lastScene(kit, 'city-corner', { bearing: asked('b') ?? 232, r: asked('r') ?? 130 }, { toward: { bearing: 225, r: 60 } });
  },
  up: (lc) => { if (asked('helm') !== 0) helmLookingOut(lc, asked('up') ?? 20); },
});
