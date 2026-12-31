// Dev site only: F8 at the helm keeps what is drawn round her ship when something looks wrong (Derek, 2026-12-30: the sea
// under a tan sheet nobody could make again): a small file in Downloads with every face standing over the water about her,
// by name, the graphics level and the place. Nothing is sent anywhere.
import type { TownView } from '@/render/api';

const SPOTS: readonly (readonly [number, number])[] = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [12, 12], [-12, -12]];

export function caught(view: TownView, at: { x: number; z: number } | null, more: object): void {
  const round = at ? SPOTS.map(([dx, dz]) => ({ dx, dz, faces: view.covers?.(at.x + dx, at.z + dz) ?? [] })) : [];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ at, gpu: view.gpu?.(), agent: navigator.userAgent, ...more, round }, null, 1)], { type: 'application/json' }));
  a.download = 'little-empire-caught.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
