// A sea arch's prepared scenes (World card K2). Owner: World.
//
//   place-stack   `?empire=new&ready=place-stack`: her first boat at the helm off the Greenwood's arch (the Gull
//                 Arch), on the passage's line, her bow to it: the two stacks and the arch between them ahead of her
//                 (../place.scene.ts `offPlace`, its water lit).
//   (./stack-under.scene.ts, ./stack-far.scene.ts use `underArch` and `farOff` from here.)
//
// WRITTEN into the save the scene starts from, as every place scene is; nothing paid or done.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE, type WorldPlace } from '@/world/big/empire-world';
import { offPlace, placeIn } from '../place.scene';

type OnBoat = { x: number; z: number; zoom: number; on: 'boat' };

/** The arch's passage: its middle (under the crown) and the unit along it out toward its pier's side. */
export function passageOf(p: WorldPlace): { x: number; z: number; vx: number; vz: number } | null {
  const pier = p.marks.find((m) => m.kind === 'pier'), mid = p.marks.find((m) => m.kind === 'find');
  if (!pier || !mid) return null;
  const vx = pier.x - mid.x, vz = pier.z - mid.z, n = Math.hypot(vx, vz) || 1;
  return { x: mid.x + 0.5, z: mid.z + 0.5, vx: vx / n, vz: vz / n };
}

function boatAt(kit: SceneKit, x: number, z: number, heading: number): OnBoat {
  kit.st.field.look(Math.floor(x), Math.floor(z));
  kit.st.look();
  kit.state.voyage = { x, z, heading };
  return { x, z, zoom: 2.4, on: 'boat' };
}

/**
 * Her boat `back` columns out of the arch's passage on its pier's side, her bow along it toward the far side (0: in
 * under the crown). Its water lit as `offPlace` lights it. Null: no arch, or no room for her there.
 */
export function underArch(kit: SceneKit, back: number): OnBoat | null {
  const p = placeIn(kit, 'stack');
  if (!p || !offPlace(kit, 'stack')) return null;
  const a = passageOf(p);
  if (!a) return null;
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  const heading = headingOf(-a.vx, -a.vz);
  for (const d of [back, back + 1, back - 1, back + 2]) {
    const x = a.x + a.vx * d, z = a.z + a.vz * d;
    if (hullFits(solid, x, z, heading)) return boatAt(kit, x, z, heading);
  }
  return null;
}

/**
 * Her boat about `off` columns from the arch toward home, her bow to it, the arch left in the mist (nothing lit round
 * it): its far shape stands over the cloud. Null: no arch, or no open water out there.
 */
export function farOff(kit: SceneKit, off: number): OnBoat | null {
  const p = placeIn(kit, 'stack');
  if (!p) return null;
  const fire = kit.st.g.plan.landing.fire;
  const toward = Math.atan2(fire.z - p.z, fire.x - p.x);
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  for (let k = 0; k <= 16; k++) {
    for (const s of k === 0 ? [1] : [1, -1]) {
      const ang = toward + (s * k * Math.PI) / 48;
      for (const r of [off, off - 8, off + 8, off - 16]) {
        const x = p.x + 0.5 + r * Math.cos(ang), z = p.z + 0.5 + r * Math.sin(ang);
        const heading = headingOf(p.x + 0.5 - x, p.z + 0.5 - z);
        if (x < 4 || z < 4 || x > EMPIRE_SIZE - 4 || z > EMPIRE_SIZE - 4 || !hullFits(solid, x, z, heading)) continue;
        kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
        // Her own water lit (out in the mist a hull takes water), the arch's left dark.
        kit.st.field.look(Math.floor(x), Math.floor(z), 16);
        kit.st.e.addSeaLight({ id: 'stack-far', x: Math.floor(x), z: Math.floor(z), reach: 16 });
        return boatAt(kit, x, z, heading);
      }
    }
  }
  return null;
}

export default defineScene({
  id: 'place-stack',
  name: 'A sea arch',
  sees: 'Her boat at the helm off the Gull Arch, by day, her bow on its passage: two sheer stacks of warm layered rock, green on their tops, the birds’ white on their rims, joined high over the water by a natural arch she can sail under, its whole height in view.',
  from: 'voyage',
  make: (kit) => underArch(kit, 40) ?? offPlace(kit, 'stack') ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
