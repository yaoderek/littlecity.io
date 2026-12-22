// How far each of the Floating Isles hangs below its place now (world units; Fighting 25: an isle whose chain is broken comes down).
// Said by its fight's drawing, asked by the isles' own (./floating-isles.show.ts: no water falls and no bridge hangs from one that
// has moved). Owner: World.
const moved = new WeakMap<object, readonly number[]>();
export const setIslesMoved = (stage: object, by: readonly number[] | null): void => void (by ? moved.set(stage, by) : moved.delete(stage));
export const isleMoved = (stage: object, isle: number): boolean => (moved.get(stage)?.[isle] ?? 0) > 0.01;
