// The block works at every size (Home 18): `?empire=new&ready=block-works`. The chapter 2 town, then, laid as the build bar
// lays them: a sawpit in the woods built up to its third level (the wind engine), a quarry or a second sawpit at its second,
// a brickworks as it is first built (its own scene: brickworks.scene.ts). Gold and Blocks in hand for the next levels, so every card can be tried.

import { defineScene } from '@/app/ready/scene';
import { keyX, keyZ, type CellKey } from '@/core/grid';
import { applyEdit, canApply } from '@/world/world';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fitView, isTall } from '@/app/ready/fit';
import { layWorks, lotFor } from '@/app/ready/works-lots';

/** The works as they are drawn, round their columns and up to their tops, for the page's framing (one scene to a page). */
let laid: [number, number, number][] = [];

export default defineScene({
  id: 'block-works',
  name: 'The block works',
  sees: 'By the town: a sawpit in deep woods built up twice (its wind engine turning), a quarry built up once (its gantry), a brickworks as first built (its furnace smoking). Point at one and click it for its card; they are on the build bar.',
  from: 'town',
  make({ st }) {
    st.grant({ gold: 20000, blocks: 260 });
    while (st.feedFire());
    st.look();
    const off: CellKey[] = [];
    const taken = (c: readonly CellKey[]): void => void off.push(...c);
    // The sawpit where the wood is, and trees set round it as a player would where it is thin (trees are free).
    const saw = lotFor(st, 'sawpit', st.fire.x, st.fire.z, { good: true }) ?? lotFor(st, 'sawpit', st.fire.x, st.fire.z);
    const at = saw ? { x: keyX(saw.house), z: keyZ(saw.house) } : { x: st.fire.x, z: st.fire.z };
    if (saw) {
      const k = layWorks(st, saw);
      taken([saw.house, ...saw.yard]);
      st.e.growWork(k);
      st.e.growWork(k);
    }
    // WRITTEN: where the lit land has no rock face, two columns are raised for one (the land tools do it in play).
    let rock = lotFor(st, 'quarry', at.x, at.z, { off, reach: 11 });
    if (!rock) {
      const flat = lotFor(st, 'factory', at.x, at.z, { off, apart: 6 });
      if (flat) {
        // (A factory's room is a quarry's: from its bay back to its middle, the rock where its back would be: the usual view sees the quarry before it.)
        const [first, end] = [4, 2].map((part) => flat.edits.flatMap((e) => (e.type === 'placeBlock' && e.color === part ? [e.cell] : []))[0]!) as [CellKey, CellKey];
        const dx = keyX(end) - keyX(first), dz = keyZ(end) - keyZ(first);
        const up = [0, 1, -1].flatMap((side) => [1, 2].map((deep) => keyX(end) + dx * deep + dz * side + (keyZ(end) + dz * deep + dx * side) * EMPIRE_SIZE));
        for (let i = 0; i < 3; i++) {
          const e = { type: 'land', up, down: [] } as const;
          if (canApply(st.b.world, st.g.terrain, e).ok) st.b.world = applyEdit(st.b.world, st.g.terrain, e);
        }
        st.look();
        rock = lotFor(st, 'quarry', keyX(end), keyZ(end), { off, reach: 6, apart: 3 });
      }
    }
    if (rock) {
      st.e.growWork(layWorks(st, rock));
      taken([rock.house, ...rock.yard]);
    }
    const kiln = lotFor(st, 'brickworks', at.x, at.z, { off, apart: 5, good: true }) ?? lotFor(st, 'brickworks', at.x, at.z, { off, apart: 5 });
    if (kiln) {
      layWorks(st, kiln);
      taken([kiln.house, ...kiln.yard]);
    }
    st.tick(65);
    st.grant({ setGold: 2600, setBlocks: 60 });
    laid = off.flatMap((c) => [[keyX(c) - 1, 0.6, keyZ(c) - 1], [keyX(c) + 2, 0.6, keyZ(c) + 2], [keyX(c) - 1, 0.6, keyZ(c) + 2], [keyX(c) + 2, 0.6, keyZ(c) - 1], [keyX(c) + 0.5, 4, keyZ(c) + 0.5]] as [number, number, number][]);
    const xs = off.map(keyX), zs = off.map(keyZ);
    const mid = (v: number[]): number => (Math.min(...v) + Math.max(...v)) / 2 + 0.5;
    return { x: mid(xs), z: mid(zs), zoom: 2.6 };
  },
  up({ view }) {
    // A phone: all three works in the part above an open card's sheet, and clear of the buttons at the right.
    if (view && isTall()) fitView(view, laid, { left: 14, right: 62, top: 76, bottom: 230 });
  },
});
