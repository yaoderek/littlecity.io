import { bootLights, type LightsBoot } from '@/app/lights';

/** A prepared scene's boot, or a new Empire's (`new`). */
export const goodStart = (scene: string): Promise<LightsBoot | null> =>
  bootLights(new URLSearchParams(scene === 'new' ? 'empire=new&seed=7' : `empire=new&seed=7&ready=${scene}`), 1_800_000_000_000);
