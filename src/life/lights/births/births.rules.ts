// Tells the one rule for where things come into being (src/empire/lights/shared/births.ts) what the camera shows (Sea 52).
// Nothing saved. Owner: Sea.
import { inSight, tellSight, type Sight } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';

export interface Births {
  told(sight: Sight | null, film: boolean): void;
  inSight(x: number, z: number, tall?: number, wide?: number): boolean;
}

export default defineRules<Record<string, never>, Births>({
  name: 'births',
  read: () => ({}),
  install: ({ ctx }) => ({ tick: () => false, api: { told: (sight, film) => tellSight(ctx, sight, film), inSight: (x, z, tall, wide) => inSight(ctx, x, z, tall, wide) } }),
});
