// Warm lights in the picture (Home 05b: the first night's fire is a light). Owner: Home, for the Empire only.
//
// A flame's light falls on what is round it: the composite pass (shaders/composite.ts, inside LIGHT_MIST,
// which is compiled only while an Empire's mist is on the page) reads the world point and the facing under
// each pixel and brings back the thing's own colours, warmed, by how near the flame is and how squarely the
// surface faces it. No edge anywhere (the falloff ends level), and it breathes a little with the flame.
// Free build never sets a light, and its shader has none of this in it.
//
// The arithmetic here is the shader's: change both together.

/** Lights the composite reads at most. */
export const WARM_LIGHTS = 3;

export interface WarmLight {
  /** The flame, world units. */
  x: number;
  y: number;
  z: number;
  /** How far its light reaches, columns. */
  reach: number;
  /** 0 (none) upward: 1 lights what faces the flame beside it fully, more carries that farther out. */
  strength: number;
}

const slots: (WarmLight | null)[] = Array.from({ length: WARM_LIGHTS }, () => null);

/** A flame's light is on the page (or, null, gone). Slot 0 is the landing's fire, 1 the promised boat's lantern, 2 (World 21) the lamps of the town she is by. */
export function useWarmLight(slot: number, light: WarmLight | null): void {
  if (slot >= 0 && slot < WARM_LIGHTS) slots[slot] = light && light.strength > 0.004 && light.reach > 0.01 ? light : null;
}

/** The lights as they are now (the renderer, each frame; null: none in that slot). */
export const warmLights = (): readonly (WarmLight | null)[] => slots;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How the flame breathes: a few hundredths either way, never a jump (`i` the slot, so two flames are not in step). */
export function flicker(time: number, i: number): number {
  return 1 + 0.03 * Math.sin(time * 7.3 + i * 2.1) + 0.022 * Math.sin(time * 12.9 + 1.7 + i) + 0.014 * Math.sin(time * 23.1 + i * 0.7);
}

/**
 * How much of a thing's colour is the flame's light's (pure, 0 to under 1): `d` columns from the flame, on a surface whose
 * normal makes `facing` (a cosine, -1 to 1) with the way to the flame. Level at the reach (no edge), and a
 * face turned away keeps a little (light off the ground), never as much as one turned to it.
 */
export function warmAt(light: WarmLight, d: number, facing: number, breath = 1): number {
  const fall = 1 - smooth(0, light.reach * breath, d);
  const k = light.strength * breath * Math.pow(fall, 1.2) * (0.16 + 0.84 * smooth(-0.35, 0.5, facing));
  // (Never a level patch by the flame: the share only nears one.)
  return 1 - Math.exp(-1.5 * k);
}
