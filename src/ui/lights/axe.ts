// (Slice 04d) The Axe, a tool in the Tools drawer. Derek, 2026-12-16: "For cutting down trees: instead of hover to
// click, [put an Axe] in Tools, like [the other tools] act, and when you click on a tree with an axe, it will just do
// the cutting down thing." With it in hand the pointer is an axe; over a tree she may fell it is raised to chop, and a
// click sends somebody to fell that tree (the town's own felling: src/life/lights/work/lend.system.ts, Blocks in).
// Its picture and cursors are drawn here (Free build's icons are not touched); its words are ./axe.lines.ts.
// Owner: Slice.

import { PALETTE, RAMPS } from '@/style/palette';
import lines from './axe.lines';

/** The Axe's drawing in the tray's own manner (48 × 48, ink outline, the tools' wood and metal). */
const BODY =
  `<path d="M9.4 42.2 L29.4 11.6 L32.8 13.8 L12.8 44.4 Z" fill="${PALETTE.wood}"/>` +
  `<path d="M27.6 8.6 L33.8 12.6 L36 11.6 Q41 9.6 43.4 12.2 Q44.4 21.4 38.2 27.4 Q35.4 25.4 33 23.2 L29 20.4 L23.8 16.4 Z" fill="#d9d4cc"/>` +
  `<path stroke-width="1.2" d="M38.6 14.4 Q40.4 19.4 37.2 23.4"/>` +
  `<path stroke-width="1.2" d="M15.4 37.4 L18.2 39.2"/>`;

/** The tray's picture of the Axe (as ../icons.ts draws a tool). */
export const AXE_ICON =
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" ` +
  `stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">${BODY}</g></svg>`;

/** A cursor of the Axe, 32 px, turned `deg` about its handle's foot; its point is the blade's edge. */
const cursorOf = (deg: number, x: number, y: number): string => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="${PALETTE.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
    `<g transform="rotate(${deg} 11 43)">${BODY.replaceAll(PALETTE.wood, RAMPS.wood[2] ?? PALETTE.wood)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, pointer`;
};
/** The Axe held: over a tree she may fell it is raised to chop (turned back); elsewhere it rests. */
export const AXE_CURSOR = cursorOf(0, 26, 12);
export const AXE_READY = cursorOf(-28, 18, 6);
export const isAxeCursor = (c: string): boolean => c === AXE_CURSOR || c === AXE_READY;

/** The Axe's name and tooltip on the tray. */
export const axeLabel = (): string => lines.line('axe.label');
export const axeHint = (): string => lines.line('axe.hint');
