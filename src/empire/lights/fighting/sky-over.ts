// The sky over her town as it was last told (Fighting 40): it keeps its own time, so the seconds played do not say it. Never saved.
import type { Ctx } from '../shared/context';
import type { SkyPart } from '../sky';

type Sky = { part: SkyPart; progress: number };
const told = new WeakMap<Ctx, Sky>();
export const toldSky = (ctx: Ctx, part: SkyPart, progress: number): void => void told.set(ctx, { part, progress });
export const skyOver = (ctx: Ctx): Sky => told.get(ctx) ?? { part: 'day', progress: 0 };
