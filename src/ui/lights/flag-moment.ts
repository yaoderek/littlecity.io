// The flag's moment, as the view and the interface play it (discovery-a mend 11). Owner: Shore (src/ui/lights).
//
// When the town gathers for the home Flag (src/life/lights/flag.system.ts), the view eases to it once a game,
// turned so no roof hides the banner (src/life/lights/shore/flagview.ts); while the banner runs up the pole,
// the build ghost, the hands and the rest of the interface are put away (the interface's own `hud.hide`, as a
// job does), and they come back with the cheer. A player who moves the view meanwhile keeps it: the ease is
// asked once, never held.

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { LifeStage } from '@/life/api';
import { flagOn } from '@/life/lights/flag.system';
import { flagPose } from '@/life/lights/shore/flagview';
import type { CameraPose } from '@/render/api';

export interface FlagMoment {
  /** Once a frame. */
  frame(): void;
  /** Whether this game's flag moment has had its ease (tests, the console). */
  readonly eased: boolean;
}

export function createFlagMoment(o: {
  stage: LifeStage;
  getCamera(): CameraPose;
  /** Eases the view to a pose (the map controls' aim: the shown pose follows the goal). */
  aim(pose: CameraPose): void;
  hud: { hide(on: boolean): void; readonly hidden: boolean } | null;
  /** The town's blocks (for the roofs between the eye and the banner). */
  blocks(): Iterable<CellKey>;
}): FlagMoment {
  let eased = false;
  let hid = false;
  let sid: number | null = null;
  const tops = (): ((x: number, z: number) => number) => {
    const m = new Map<number, number>();
    for (const c of o.blocks()) {
      const k = keyX(c) * 4096 + keyZ(c);
      const top = (keyY(c) + 1) * CELL_H;
      if (top > (m.get(k) ?? 0)) m.set(k, top);
    }
    return (x, z) => m.get(x * 4096 + z) ?? 0;
  };
  return {
    get eased() {
      return eased;
    },
    frame() {
      const f = flagOn(o.stage);
      const at = f?.at ?? null;
      if (at && at.sid !== sid) {
        sid = at.sid;
        // Once a game: the first flag the town gathers for.
        if (!eased) {
          eased = true;
          o.aim(flagPose(o.getCamera(), { x: at.x, z: at.z, level: at.level, top: at.top }, tops()));
        }
      }
      // (Home 06b4) From the tap that plants the Flag until the banner is up, the boat's "Mend her" pill is put
      // away too (it lives in the sea's own layer, outside the interface the hud hides); guide.css `.lc-flag-hush`.
      document.documentElement.classList.toggle('lc-flag-hush', f?.phase === 'gather' || f?.phase === 'raise');
      const raising = f?.phase === 'raise';
      if (raising && !hid && o.hud && !o.hud.hidden) {
        hid = true;
        o.hud.hide(true);
      } else if (!raising && hid) {
        hid = false;
        o.hud?.hide(false);
      }
      if (!at) sid = null;
    },
  };
}
