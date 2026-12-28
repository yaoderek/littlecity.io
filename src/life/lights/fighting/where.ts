// Which way something lies, in words to put in a line (Home 41): "to the north". The chart's own north (-z).
import lines from './where.lines';

export function whereFrom(from: { x: number; z: number }, to: { x: number; z: number }): string {
  const dx = to.x - from.x, dz = to.z - from.z;
  return lines.line(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'where.east' : 'where.west') : dz > 0 ? 'where.south' : 'where.north');
}
