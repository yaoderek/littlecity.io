// `?empire=new&ready=last-field` (World 24): her ship in the drowned field, inside the wall (`&b=`, `&r=`: bearing and radius from its middle; `&to=`: the bearing her bow points, on the chart; `&up=`: how high she looks; `&helm=0&zoom=`: from the builder's view instead).
import { defineScene } from '@/app/ready/scene';
import { headingOf } from '@/empire/voyage/sailing';
import { seeWonder } from '../sea/first-sight/first-sight';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { MID, placeOf } from './great-lighthouse.plan';
import { offWonder } from './world-tree.scene';

const ask = (k: string, d: number): number => {
  const v = new URLSearchParams(globalThis.location?.search ?? '').get(k);
  return v === null || v === '' ? d : Number(v);
};

export default defineScene({
  id: 'last-field',
  name: 'The last ring, inside the wall',
  sees: 'Her ship in the sea inside the outer wall: the drowned capital, the outposts on their islands, the black inner ring and the tower over it.',
  from: 'voyage',
  make: (kit) => {
    const look = offWonder(kit, 'great-lighthouse', 134) ?? kit.look;
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    const great = kit.st.g.plan.wonders?.find((w) => w.id === 'great-lighthouse');
    if (great) seeWonder(kit.st.field, great);
    const p = placeOf({ bearing: ask('b', 234), r: ask('r', 83.5) }), a = (ask('to', NaN) * Math.PI) / 180;
    const heading = Number.isNaN(a) ? headingOf(MID.x - p.x, MID.z - p.z) : headingOf(Math.cos(a), Math.sin(a));
    kit.state.voyage = { ...p, heading };
    return look && typeof look === 'object' ? { ...look, ...p, ...(ask('helm', 1) ? {} : { zoom: ask('zoom', 1) }) } : look;
  },
  up: (lc) => (ask('helm', 1) ? helmLookingOut(lc, ask('up', 18)) : undefined),
});
