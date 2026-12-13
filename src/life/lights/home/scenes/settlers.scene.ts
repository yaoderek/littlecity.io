// Home 06a's prepared scene: `?empire=new&ready=settlers`. The first morning, homes standing empty and a boat
// about to be sighted: within a quarter of a minute she lands, her people stand on the sand with their bundles
// ("They need a roof each."), and each walks up to a door.

import { BOAT_SIGHTED } from '@/empire/lights/home/tuning';
import { defineScene } from '@/app/ready/scene';
import type { Piece, Stage } from '@/app/lights-ready';

/** Houses for the boat to fill, in seed 7's frame (turned to fit any landing): the first two that fit are built. */
const HOMES: readonly Piece[] = [
  { id: 'set-h2', kind: 'house', cols: [[71, 96], [72, 96]], floors: 1, color: 4, phase: 'town' },
  { id: 'set-h3', kind: 'house', cols: [[71, 98], [72, 98]], floors: 1, color: 1, phase: 'town' },
  { id: 'set-h4', kind: 'house', cols: [[68, 98], [69, 98]], floors: 1, color: 3, phase: 'town' },
  { id: 'set-h5', kind: 'house', cols: [[71, 94], [72, 94]], floors: 1, color: 5, phase: 'town' },
  { id: 'set-h6', kind: 'house', cols: [[74, 96], [75, 96]], floors: 1, color: 0, phase: 'town' },
  { id: 'set-h7', kind: 'house', cols: [[65, 96], [66, 96]], floors: 1, color: 2, phase: 'town' },
];

/** The first night with one spar on the fire (no boat is promised), then the morning: two more houses, standing empty. */
export function emptyHomes(st: Stage, houses = 2): string[] {
  st.tickTo(95);
  st.e.feedSpar();
  st.tickTo(200);
  // WRITTEN: the Blocks the houses took (felled and salvaged through the first day), spent at once below.
  st.grant({ blocks: 40 });
  const built: string[] = [];
  for (const p of HOMES) if (built.length < houses) built.push(...st.build([p]));
  st.look();
  return built;
}

export default defineScene({
  id: 'settlers',
  name: 'Settlers on the sand',
  sees: 'The first morning: houses standing empty and a sail about to show. In a quarter of a minute the boat lands, her people stand on the sand with their bundles, the note says "They need a roof each.", and each walks up to a door.',
  from: 'night',
  make({ st, look }) {
    const built = emptyHomes(st);
    // On until the boat is about to be sighted (the rules send her FIRST_BOAT after homes first stand empty and
    // show her sail BOAT_SIGHTED before she lands): the page that opens sees her come in.
    for (let i = 0; i < 240; i++) {
      const due = st.e.boatDue;
      if (due !== null && due <= BOAT_SIGHTED + 0.75) break;
      st.tick(0.25);
    }
    st.grant({ setBlocks: 6, setGold: 0 });
    const cols = ['h1', ...built].flatMap((id) => st.at.get(id) ?? []);
    if (cols.length === 0) return look;
    const x = cols.reduce((a, c) => a + c[0], 0) / cols.length + 0.5, z = cols.reduce((a, c) => a + c[1], 0) / cols.length + 0.5;
    return { x: (x + st.fire.x) / 2, z: (z + st.fire.z) / 2, zoom: 2.2 };
  },
});
