// The working stage at a tower's foot (Lighthouses 05): how it is laid, for ./plain.show.ts and a lighthouse's own
// drawing. (Slice 01: nothing is carried out to a lighthouse any more; Platform 26 took away the casks and the
// courses of blocks that once stood on it.)

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/** How a tower's foot is laid. */
export interface FootLay {
  /** The working stage of planks on the side of its landing, level with the tower's foot whatever the rock does under it. */
  stage: Spot & { wide: number; deep: number };
  /** A lantern at each seaward corner of the stage, and one on the ground behind the tower (the last). */
  lanterns: Spot[];
  /** The watch fire on the stage's end, the thin smoke rises from it. */
  fire: { x: number; z: number };
}

/** What stands at a tower's foot, drawn this many times a thing's own size, to be seen from 20 columns. */
export const FOOT = { lantern: 1.35, out: 1.7, aside: 1, deep: 1.4, wide: 2.6 } as const;

/**
 * The layout at a tower's foot (`x`, `z`: the tower's middle; `front`: the yaw toward its landing): a working
 * stage of planks out from the tower on that side and a little to one hand of it (`aside`: seen from the
 * landing the tower's own shape does not stand over it), a watch fire at its far end, a lantern at each seaward
 * corner; one more lantern behind the tower.
 */
export function footLay(x: number, z: number, front: number): FootLay {
  const fx = Math.sin(front), fz = Math.cos(front);
  const sx = fz, sz = -fx;
  const at = (out: number, side: number): { x: number; z: number } => ({ x: x + fx * out + sx * (side + FOOT.aside), z: z + fz * out + sz * (side + FOOT.aside) });
  const wide = FOOT.wide;
  const corner = (side: number): Spot => ({ ...at(FOOT.out + FOOT.deep / 2 - 0.1, side * (wide / 2 - 0.1)), yaw: front + (side > 0 ? -Math.PI / 2 : Math.PI / 2) });
  const behind: Spot = { x: x - fx * 1.25 - sx * 0.5, z: z - fz * 1.25 - sz * 0.5, yaw: front + Math.PI };
  return {
    stage: { ...at(FOOT.out, 0), yaw: front, wide, deep: FOOT.deep },
    lanterns: [corner(1), corner(-1), behind],
    fire: at(FOOT.out - 0.1, wide / 2 - 0.45),
  };
}
