// The chart's compass rose and its rhumb lines (design 8.3), drawn on the page rather than painted on the
// chart: it stays the same size on screen, lies on the chart wherever the view is, and keeps inside the
// part of the canvas the interface leaves free (SeaView.setSafeArea), so it never sits under the coin
// count or the tray. A flat mesh of radius 1 lying on the water; the sea scales and places it.

import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { PALETTE } from '@/style/palette';

/** Where the rose stands on the canvas: in from the safe area's lower left corner (CSS pixels). */
export const ROSE_PX = 54;

/** The rose, radius 1, flat at y = 0 (its parts a hair apart, so none fights another). */
export function roseMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'chart-rose' });
  type P = [number, number, number];
  // Every face up, whichever way round its corners are given.
  const tri = (p: P, q: P, r: P): void => {
    const cy = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]);
    if (cy >= 0) b.tri(p, q, r);
    else b.tri(p, r, q);
  };
  const quad = (p: P, q: P, r: P, t: P): void => {
    tri(p, q, r);
    tri(p, r, t);
  };
  const ring = (r0: number, r1: number, y: number, n = 64): void => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const p = (a: number, r: number): [number, number, number] => [Math.cos(a) * r, y, Math.sin(a) * r];
      quad(p(a0, r1), p(a1, r1), p(a1, r0), p(a0, r0));
    }
  };
  // Rhumb lines: sixteen, out across the chart.
  b.setColor('#9c948a').setInk('rhumb');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, w = 0.006;
    const dx = Math.cos(a), dz = Math.sin(a), nx = -dz * w, nz = dx * w;
    const r0 = 1.02, r1 = 70;
    quad([dx * r0 - nx, 0, dz * r0 - nz], [dx * r1 - nx, 0, dz * r1 - nz], [dx * r1 + nx, 0, dz * r1 + nz], [dx * r0 + nx, 0, dz * r0 + nz]);
  }
  // A paper disc under it all, its two rings and the ticks between them.
  b.setColor(PALETTE.paper).setInk('disc');
  ring(0, 1, 0.0004);
  b.setColor(PALETTE.ink).setInk('rings');
  ring(0.985, 1.0, 0.0008);
  ring(0.81, 0.825, 0.0008);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, w = 0.006;
    const dx = Math.cos(a), dz = Math.sin(a), nx = -dz * w, nz = dx * w;
    quad([dx * 0.82 - nx, 0.0008, dz * 0.82 - nz], [dx * 0.99 - nx, 0.0008, dz * 0.99 - nz], [dx * 0.99 + nx, 0.0008, dz * 0.99 + nz], [dx * 0.82 + nx, 0.0008, dz * 0.82 + nz]);
  }
  // Sixteen points, each a dark half and a pale half; north in red.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const len = i % 4 === 0 ? 0.97 : i % 2 === 0 ? 0.66 : 0.42;
    const w = i % 4 === 0 ? 0.12 : 0.07;
    const tip: [number, number, number] = [Math.cos(a) * len, 0.0012, Math.sin(a) * len];
    const l: [number, number, number] = [Math.cos(a - Math.PI / 2) * w, 0.0012, Math.sin(a - Math.PI / 2) * w];
    const r: [number, number, number] = [Math.cos(a + Math.PI / 2) * w, 0.0012, Math.sin(a + Math.PI / 2) * w];
    const o: [number, number, number] = [0, 0.0012, 0];
    b.setColor(i === 0 ? PALETTE.red : PALETTE.ink).setInk(`pt${i}d`);
    tri(o, r, tip);
    b.setColor(i === 0 ? '#f0b3a8' : PALETTE.paper).setInk(`pt${i}l`);
    tri(o, tip, l);
  }
  return b.build();
}
