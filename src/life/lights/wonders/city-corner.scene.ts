// `?empire=new&ready=city-corner` (World 25)
import { defineScene } from '@/app/ready/scene';
import { lastScene } from '../fighting/last-battle/late-fleet';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';

const asked = (name: string): number | null => {
  const v = new URLSearchParams(globalThis.location?.search ?? '').get(name);
  return v ? Number(v) : null;
};

export default defineScene({
  id: 'city-corner',
  name: 'The walled city, its corner toward home',
  sees: '',
  from: 'voyage',
  make: (kit) => lastScene(kit, 'city-corner', { bearing: asked('b') ?? 225, r: asked('r') ?? 134 }, { toward: { bearing: 225, r: 60 } }),
  up: (lc) => { if (asked('helm') !== 0) helmLookingOut(lc, asked('up') ?? 20); },
});
