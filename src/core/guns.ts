// Her town's guns (Fighting 40): the Cannon and what it grows into, the Mortar and what it grows into. Pure.
//
// Each step is a kind of its own, so the save keeps it with the gun, a gun moved keeps it, and one taken up comes back to
// the bar as what it was. A step up is a change of kind (src/world/world.ts `setKind`), paid for by
// src/life/lights/fighting/town-guns/town-guns.rules.ts. Only the first of each line is ever sold on the bar.

export const GUN_KINDS = ['cannon', 'longgun', 'greatgun', 'mortar', 'greatmortar'] as const;
export type GunPiece = (typeof GUN_KINDS)[number];

/** What each grows into. */
export const NEXT_GUN: Readonly<Partial<Record<string, GunPiece>>> = { cannon: 'longgun', longgun: 'greatgun', mortar: 'greatmortar' };
const GUNS: ReadonlySet<string> = new Set(GUN_KINDS);
const GROWN: ReadonlySet<string> = new Set(Object.values(NEXT_GUN) as string[]);

export const isGun = (kind: string | undefined): kind is GunPiece => kind !== undefined && GUNS.has(kind);
/** A gun only an upgrade makes: on the bar while she holds one, never sold. */
export const isGrownGun = (kind: string): boolean => GROWN.has(kind);
/** Fires up and over, a shell and not a ball. */
export const isMortar = (kind: string | undefined): boolean => kind === 'mortar' || kind === 'greatmortar';
