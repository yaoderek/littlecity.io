// The places' prepared scenes (World 07): `?empire=new&ready=place-<kind>`, `ready=greenhaven`, `ready=greenwood`.
// Owner: World.
//
// As a wonder's (../wonders/world-tree.scene.ts `offWonder`): WRITTEN into the save the scene starts from, her
// first boat lying in open water off the place on the side its pier (or its find) is, her bow to it, the mist
// cleared round it and its water lit (a sea light of the Sea rules' own: her lamp would founder her out there), the
// helm taken. Nothing is paid or done. It holds no scene of its own: it is named a scene for the shell's kit
// (a `*.scene.ts` is shell code, eslint.config.js).

import type { SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE, type WorldPlace } from '@/world/big/empire-world';
import { SLOTS } from '@/world/big/chart';

/** A scene's look on her boat. */
type OnBoat = { x: number; z: number; zoom: number; on: 'boat' };

/** The Greenwood's place of a kind (its first in the table), or the place of that id. */
export function placeIn(kit: SceneKit, which: string, region = 'greenwood'): WorldPlace | null {
  const list = (kit.st.g.plan.places ?? []).filter((p) => p.region === region);
  return list.find((p) => p.id === which) ?? list.find((p) => p.kind === which) ?? null;
}

/** Clears the mist and lights the water within `r` of (x, z), under the sea light `id`. */
function lightRound(kit: SceneKit, id: string, x: number, z: number, r: number): void {
  kit.st.field.look(x, z, r);
  kit.st.e.addSeaLight({ id, x, z, reach: r });
}

/** Her boat at (x, z), her bow on `heading`: the save's voyage, the look on her. */
function boatAt(kit: SceneKit, x: number, z: number, heading: number): OnBoat {
  kit.st.field.look(Math.floor(x), Math.floor(z));
  kit.st.look();
  kit.state.voyage = { x, z, heading };
  return { x, z, zoom: 2.4, on: 'boat' };
}

/**
 * Her first boat `off` columns off the place (from its edge for a big one: never closer than 12 to its box), on its
 * pier's side (else its first mark's, else home's), in open water, her bow to it. Null: no such place, no water.
 */
export function offPlace(kit: SceneKit, which: string, off = 25): OnBoat | null {
  const p = placeIn(kit, which);
  if (!p) return null;
  const across = p.box[2] - p.box[0];
  const r0 = Math.max(off, across / 2 + 12);
  lightRound(kit, `place:${p.id}`, p.x, p.z, Math.ceil(r0 + 24));
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  const mark = p.marks.find((m) => m.kind === 'pier') ?? p.marks[0];
  const fire = kit.st.g.plan.landing.fire;
  const toward = mark && (mark.x !== p.x || mark.z !== p.z) ? Math.atan2(mark.z - p.z, mark.x - p.x) : Math.atan2(fire.z - p.z, fire.x - p.x);
  for (let k = 0; k <= 24; k++) {
    for (const s of k === 0 ? [1] : [1, -1]) {
      const a = toward + s * k * (Math.PI / 24);
      for (const r of [r0, r0 + 4, r0 + 8, r0 - 4]) {
        const x = p.x + 0.5 + r * Math.cos(a), z = p.z + 0.5 + r * Math.sin(a);
        const heading = headingOf(p.x + 0.5 - x, p.z + 0.5 - z);
        if (hullFits(solid, x, z, heading)) {
          // (A wonder near by has had its look round: the scene is the place, not the wonder; src/life/lights/sea/start.ts `seaWondersSeen`.)
          kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
          return boatAt(kit, x, z, heading);
        }
      }
    }
  }
  return null;
}

/** Where the Greenwood's scene starts: just over the near sea's edge (column 256), toward the World Tree. */
export const GREENWOOD_START = { x: 268, z: 176 } as const;

/**
 * Her first boat on the Greenwood's open water by the near sea's edge, her bow to the World Tree; the water lit and
 * the mist cleared along the way out to it (rounds of 30 every 24 columns), as if a chart had been sailed. Null: no
 * water near the start.
 */
export function intoGreenwood(kit: SceneKit): OnBoat | null {
  const tree = SLOTS.find((s) => s.id === 'world-tree')!;
  const { solid } = solidOf(EMPIRE_SIZE, kit.st.g.terrain.height, []);
  for (let r = 0; r <= 24; r += 3) {
    for (let k = 0; k < (r ? 12 : 1); k++) {
      const a = (k * Math.PI) / 6;
      const x = GREENWOOD_START.x + 0.5 + r * Math.cos(a), z = GREENWOOD_START.z + 0.5 + r * Math.sin(a);
      const heading = headingOf(tree.x - x, tree.z - z);
      if (!hullFits(solid, x, z, heading)) continue;
      const d = Math.hypot(tree.x - x, tree.z - z);
      const n = Math.ceil(d / 24);
      for (let i = 0; i <= n; i++) lightRound(kit, `greenwood:${i}`, Math.round(x + ((tree.x - x) * i) / n), Math.round(z + ((tree.z - z) * i) / n), 30);
      return boatAt(kit, x, z, heading);
    }
  }
  return null;
}
