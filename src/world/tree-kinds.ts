// What tree a tree block is, where whoever planted it says so (World 23: the Empire's islands): kept in the block's `style`,
// which nothing else gives a tree. None said (every tree of the Free game): the ground decides (rules/roles R-P01).

export const TREE_KIND = { palm: 1, willow: 2, pine: 3, fruit: 4, grove: 5, round: 6, cypress: 7, bush: 8 } as const;

const ROLES = [null, 'palm', 'willow', 'pine', 'fruit-tree', 'grove-tree', 'round-tree', 'cypress', 'bush'] as const;
/** The species said by a tree block's `style`, or null. */
export const saidTree = (style: number | undefined): Exclude<(typeof ROLES)[number], null> | null => (style ? (ROLES[style] ?? null) : null);
