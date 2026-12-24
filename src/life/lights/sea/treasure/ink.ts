// The route and its X drawn on paper: on the helm's small chart (../chart/chart.ts), on the big map (./map.show.ts) and on
// the parchment (./parchment.ts), by one hand. Owner: Sea.

import { CROSS, INK } from './inks';
import type { P } from './maps';

type G = CanvasRenderingContext2D;
/** Where a point of the world falls on the paper (written into `out`). */
export type Place = (x: number, z: number, out: [number, number]) => void;

const AT: [number, number] = [0, 0];

/** The dashed line from its point `from` on: a brown pen over a pale edge, so it reads on land, water and mist. `px`: the pen's width;
 * `apart`: pixels from one point of the line to the next. */
export function inkRoute(g: G, pts: readonly P[], from: number, place: Place, px: number, apart: number, step = 1): void {
  if (pts.length - from < 2) return;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = from; i < pts.length; i += step) {
    place(pts[i]!.x, pts[i]!.z, AT);
    if (i === from) g.moveTo(AT[0], AT[1]);
    else g.lineTo(AT[0], AT[1]);
  }
  const last = pts[pts.length - 1]!;
  place(last.x, last.z, AT);
  g.lineTo(AT[0], AT[1]);
  // (The dashes hold still on the map as she eats the line up: counted from where the line began.)
  g.setLineDash([px * 2.9, px * 2.5]);
  g.lineDashOffset = (from * apart) % (px * 5.4);
  g.strokeStyle = 'rgba(251, 243, 222, 0.92)';
  g.lineWidth = px * 2.1;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = px;
  g.stroke();
  g.restore();
}

/** The red X, `r` from its middle to its tips: two strokes of a full brush. */
export function inkCross(g: G, x: number, y: number, r: number): void {
  const stroke = (ax: number, ay: number, bx: number, by: number, bend: number): void => {
    g.beginPath();
    g.moveTo(x + ax * r, y + ay * r);
    g.quadraticCurveTo(x + bend * r, y - bend * r, x + bx * r, y + by * r);
    g.stroke();
  };
  g.save();
  g.lineCap = 'round';
  for (const [w, c] of [[0.78, 'rgba(251, 243, 222, 0.95)'], [0.4, CROSS]] as const) {
    g.lineWidth = r * w;
    g.strokeStyle = c;
    stroke(-0.86, -0.78, 0.9, 0.84, 0.1);
    stroke(0.8, -0.9, -0.84, 0.82, -0.08);
  }
  g.restore();
}

/** Where a map lies: a little rolled chart with its thread. */
export function inkScroll(g: G, x: number, y: number, r: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(-0.5);
  g.lineJoin = 'round';
  g.beginPath();
  g.roundRect(-r, -r * 0.42, r * 2, r * 0.84, r * 0.3);
  g.lineWidth = r * 0.62;
  g.strokeStyle = 'rgba(251, 247, 238, 0.95)';
  g.stroke();
  g.fillStyle = '#f0dfae';
  g.fill();
  g.lineWidth = Math.max(1, r * 0.17);
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = CROSS;
  g.fillRect(-r * 0.16, -r * 0.46, r * 0.32, r * 0.92);
  g.restore();
}
