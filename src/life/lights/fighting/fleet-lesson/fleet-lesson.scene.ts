// `?empire=new&ready=fleet-lesson` (Home 34): her first ship, a cog, a few seconds from her launch, her mended boat (its gun
// aboard) at its berth, by day. She slides in: "Add her to your fleet". Then "Learn to lead your fleet" in the Missions.
import { defineScene } from '@/app/ready/scene';
import { byDay } from '../../ships/scenes/yard-kit';
import { homePier } from '../fleet/scenes';

type Snap = { ships: { state: string }[]; content: Record<string, unknown>; seen?: string[] };

export default defineScene({
  id: 'fleet-lesson',
  name: 'Her first ship: learning to lead a fleet',
  sees: 'By day her first ship, a cog, slides off the slip in about ten seconds. She glows with “Add her to your fleet” over her; clicked, she casts off and lies by the first boat. Then click “Learn to lead your fleet” in the Missions: a small fight off the harbour, T for the target, R for the other ship, and what happens when hers goes down.',
  from: 'launch',
  make({ st, seed, look }) {
    // WRITTEN: her boat's gun aboard, nothing learned yet; the base scene's cog still on the slip is her first ship.
    const s = st.e.snapshot() as unknown as Snap;
    s.content = { ...s.content, gun: { ...(s.content.gun as object | undefined), fitted: true }, fleet: undefined, 'fleet-lesson': undefined };
    delete s.content.fleet;
    s.content['fleet-lesson'] = { state: 'new' };
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    st.look();
    homePier(st, seed);
    return look;
  },
  up: byDay,
});
