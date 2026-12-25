// Every ship of hers on a map (Sea 47; Derek, 2026-12-25: "show all the boats that you have, like in all when you're
// fully zoomed out"). Owner: Sea.
//
// Each by the map's own boat, small, pointing her way; the one she steers larger, in a gold ring. Those close together on
// the map stand as one mark with their number, and part as she comes nearer. One look on the helm's two maps
// (./world-map.ts, ./chart.ts) and the town's (./town-map.show.ts).

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import type { Voyage } from '@/empire/voyage/voyage';
import type { LifeStage } from '@/life/api';
import fleetRules from '@/life/lights/fighting/fleet/fleet.rules';
import { dockShips } from '../../ships/dock';
import { fleetOf } from '../../ships/fleet.system';
import { herName } from '../../ships/names';
import lines from './chart.lines';

export interface HerShip {
  ship: 'first' | number;
  x: number;
  z: number;
  /** A heading as the helm's (0 north, growing to the west). */
  heading: number;
  /** She sails a trade route: her helm is not to be had. */
  route: boolean;
  name: string;
}

/** A ship's mark (CSS pixels): a ring round the one steered, the count's badge. */
export const SHIP_MARK = { size: 20, ring: 15, gap: 17 } as const;

/** Every ship of hers but the voyage's own craft (the maps have that one from the voyage), where she is drawn. */
export function herShips(stage: LifeStage, e: Empire, v: Voyage): HerShip[] {
  const drawn = new Map(fleetOf(stage).map((s) => [s.id, s]));
  const out = new Map((contentOf(e, fleetRules)?.ships() ?? []).map((s) => [s.ship, s]));
  const list: HerShip[] = [];
  for (const s of dockShips(e, null)) {
    if (s.ship === 'first' ? v.craft.kind === 'first' : v.craft.ship === s.ship) continue;
    const at = out.get(s.ship);
    let { x, z } = s, heading = at?.heading ?? 0;
    if (s.ship === 'first') {
      if (!at?.out) ({ x, z, heading } = v.first);
    } else if (!at?.out) {
      const d = drawn.get(s.ship);
      if (d) [x, z, heading] = [d.x, d.z, (d.yaw * 180) / Math.PI + 180];
    }
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    list.push({ ship: s.ship, x, z, heading, route: s.where === 'route', name: s.ship === 'first' ? lines.line('chart.first-boat') : herName(s.ship) });
  }
  return list;
}

export interface ShipMark {
  /** CSS pixels. */
  x: number;
  y: number;
  ships: HerShip[];
  /** The one she steers is of it (not among `ships`): the mark stands where she is. */
  hers: boolean;
}

/** The marks: ships nearer each other than `gap` pixels stand as one. `her`: where the one she steers is on the map. */
export function gathered(ships: readonly HerShip[], at: (x: number, z: number) => readonly [number, number], her: readonly [number, number] | null, gap: number = SHIP_MARK.gap): ShipMark[] {
  const out: ShipMark[] = her ? [{ x: her[0], y: her[1], ships: [], hers: true }] : [];
  for (const s of ships) {
    const [x, y] = at(s.x, s.z);
    const by = out.find((m) => Math.hypot(m.x - x, m.y - y) < gap);
    if (by) by.ships.push(s);
    else out.push({ x, y, ships: [s], hers: false });
  }
  return out;
}

export const countOf = (m: ShipMark): number => m.ships.length + (m.hers ? 1 : 0);

/** The number at a mark's shoulder, as the town's map has it (src/render/mapmarks.ts `badge`). */
export function drawCount(g: CanvasRenderingContext2D, x: number, y: number, n: number, face: string): void {
  g.save();
  g.beginPath();
  g.arc(x, y, 7, 0, Math.PI * 2);
  g.fillStyle = '#3a2f2a';
  g.fill();
  g.fillStyle = '#fbf7ee';
  g.font = `700 10px ${face}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n), x, y + 0.5);
  g.restore();
}
