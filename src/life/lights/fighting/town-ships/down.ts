// (Fighting 19) A town's ship going down, as its drawing says it to whoever draws that ship (the trader's cog:
// ../../towns/towns.system.ts). Its own small module, so the two drawings do not import each other. Owner: Fighting.

/** Each stage's town ships going down: id to its share of the way under (0 struck, 1 under and gone). */
const downs = new WeakMap<object, Map<string, number>>();

/** The share of the way under of a town's ship (`id`, as its claim names it), or null to say it is afloat. */
export function setTownShipDown(stage: object, id: string, share: number | null): void {
  let m = downs.get(stage);
  if (share === null) {
    m?.delete(id);
    return;
  }
  if (!m) downs.set(stage, (m = new Map()));
  m.set(id, Math.max(0, Math.min(1, share)));
}

/** How far under a town's ship is (0 to 1), or null: afloat. */
export function townShipDown(stage: object, id: string): number | null {
  return downs.get(stage)?.get(id) ?? null;
}

/** The trader's cog's id among the foes (one trader in the world: the first town's). */
export const TRADER_SHIP = 'town-ships-trader';
