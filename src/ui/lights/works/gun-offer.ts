// A gun of hers on its tag (Fighting 40): "Upgrade: 200 gold", what the step gains, its reach on the water while it is
// pointed at, and the click that buys it (src/life/lights/fighting/town-guns). Owner: Fighting.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import { isGun, type GunPiece } from '@/core/guns';
import type { Edit } from '@/core/world';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import { showReach } from '@/life/lights/fighting/town-guns/reach';
import lines from '@/life/lights/fighting/town-guns/town-guns.lines';
import rules, { reachOf } from '@/life/lights/fighting/town-guns/town-guns.rules';
import { growing, gunGrown } from '@/life/lights/fighting/town-guns/town-guns.show';
import { soundAt } from '@/life/lights/sound/hooks';
import { goldText } from '../words';
import { attackOf } from './attack-alert';
import type { TellsOffer } from './tells-ui';

export interface GunOffers {
  /** What a click on this building of hers buys; null: nothing. */
  offer(cell: CellKey): TellsOffer | null;
  /** The pointer rests on this building (null: on none): a gun's reach shows. */
  pointed(cell: CellKey | null): void;
  /** A piece in her hand over this square (null: none): a gun's reach from there. */
  held(kind: string | null, cell: CellKey | null): void;
}

export function createGunOffers(o: {
  empire(): Empire;
  stage: LifeStage;
  game: { can(e: Edit): { ok: boolean }; amendThrough(edits: readonly (Edit & { cell: CellKey })[]): number };
  /** Not enough gold for `price`: how much more is said. */
  short(price: number): void;
  track?(event: string, props?: Record<string, unknown>): void;
}): GunOffers {
  const api = () => contentOf(o.empire(), rules);
  /** In a raid a click on a gun mans it; while their sails are only in sight there is still time to better one. */
  const busy = (): boolean => o.empire().raiding !== null && !attackOf(o.empire())?.now?.ships.every((s) => s.mode === 'waits');
  let carried = false;
  const ring = (kind: GunPiece, cell: CellKey): void => showReach(o.stage, { x: keyX(cell) + 0.5, z: keyZ(cell) + 0.5, ...reachOf(kind) });
  const buy = (cell: CellKey): boolean => {
    const g = api()?.at(cell);
    if (!g?.to || busy() || growing(o.stage, cell)) return false;
    if (!g.can) return o.short(g.price), false;
    const edit = { type: 'setKind', cell, kind: g.to } as const;
    if (!o.game.can(edit).ok || !api()!.pay(cell)) return false;
    // (Told first: the town drawn anew has the new gun in it, and the moment hides it till it is set down.)
    gunGrown(o.stage, { cell, from: g.kind, to: g.to });
    o.game.amendThrough([edit]);
    soundAt(o.stage, 'buy');
    o.track?.('empire_gun_upgraded', { to: g.to });
    return true;
  };
  return {
    offer(cell) {
      const g = api()?.at(cell);
      if (!g?.to || busy() || growing(o.stage, cell)) return null;
      return { label: lines.line('town-guns.up', { gold: goldText(g.price) }), gain: lines.line(`town-guns.${g.to}`), can: g.can, act: () => buy(cell) };
    },
    pointed(cell) {
      if (carried) return;
      const g = cell === null ? null : api()?.at(cell);
      if (g) ring(g.kind, g.cell);
      else showReach(o.stage, null);
    },
    held(kind, cell) {
      const on = kind !== null && isGun(kind) && cell !== null;
      if (on) ring(kind, cell);
      else if (carried) showReach(o.stage, null);
      carried = on;
    },
  };
}
