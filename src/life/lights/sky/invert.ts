// Inverted pitch (2026-12-31, a beta player asked): with it on, W and the mouse pushed away drop a plane's nose, and S and the mouse
// drawn back lift it, as a stick does. Kept in the browser; the menu's switch. Her planes and every missile and rocket she flies.

const KEY = 'lc:invert-pitch';
let on: boolean | null = null;

export function invertedPitch(): boolean {
  if (on === null) {
    try {
      on = localStorage.getItem(KEY) === '1';
    } catch {
      on = false;
    }
  }
  return on;
}

export function setInvertedPitch(to: boolean): void {
  on = to;
  try {
    localStorage.setItem(KEY, to ? '1' : '0');
  } catch {
    // (No storage: till the page is closed.)
  }
}

/** A hand's up and down, the way she has it. */
export const pitched = (v: number): number => (invertedPitch() ? -v : v);
