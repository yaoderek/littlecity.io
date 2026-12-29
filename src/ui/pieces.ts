// The tray's contents (design sections 6, 7 and 20): every placeable piece
// and the three tools, grouped into drawers so the tray never becomes one
// long row. Owner: Interface.
//
// The list of pieces is read from the kind table, so a new kind shows up in
// the tray by existing. To give it a home and a name, add it to PIECE_INFO;
// to give it a picture, add an icon of the same id in ./icons.ts. Without
// either it lands in the Build drawer with a plain box icon.

import { EARNER_KINDS, HARBOUR_KINDS, isWhole, type EarnerKind, type HarbourKind } from '@/core/whole';
import { ALL_KINDS, EMPIRE_KINDS, FLOOR_KINDS, type EdgeKind, type FloorKind, type PlacedKind } from '@/core/kinds';
import { t } from '@/i18n';

export type PieceId = PlacedKind | FloorKind;
/** Mischief (design section 13b): tools that wreck and mend, in their own drawer. */
export type MischiefToolId = 'torch' | 'bomb' | 'nuke' | 'raid' | 'mallet' | 'hand' | 'ufo' | 'mend';
export type ToolId = 'change' | 'paint' | 'erase' | MischiefToolId;
/** Shaping the land (design section 6): the Land group at the start of the Nature drawer. */
export type LandId = 'raise' | 'dig' | 'level';
/** (Home 18) Empire's block works, and (Sea 43) an older town's boathouse (Home 37: a Shipyard by name, no longer sold), each laid whole by one click (./lights/works/stamp.ts); (Home 30) and what her harbour is given. */
export type WorkItemId = 'sawpit' | 'quarry' | 'brickworks' | 'factory' | 'boatyard' | 'runway' | HarbourKind | EarnerKind;
export type ItemId = PieceId | ToolId | LandId | WorkItemId;
/**
 * `buildings`, `harbour`, `defence`: Empire only (Home 20; 2026-12-29, one row had grown to 23): whole things bought with gold, the town's
 * own (named Town), what stands by the water, what fights. There `build` is named Blocks and holds the Ground pieces and the works that make Blocks too.
 */
export type DrawerId = 'build' | 'buildings' | 'harbour' | 'defence' | 'ground' | 'nature' | 'tools' | 'mischief';

export const TOOL_IDS: readonly ToolId[] = ['change', 'paint', 'erase'];
export const MISCHIEF_TOOL_IDS: readonly MischiefToolId[] = ['torch', 'bomb', 'nuke', 'raid', 'mallet', 'hand', 'ufo', 'mend'];
export const LAND_IDS: readonly LandId[] = ['raise', 'dig', 'level'];
export const WORK_IDS: readonly WorkItemId[] = [...EARNER_KINDS, 'sawpit', 'quarry', 'brickworks', 'factory', 'boatyard', ...HARBOUR_KINDS, 'runway'];

export interface TrayItem {
  id: ItemId;
  label: string;
  /** One short line for the tooltip. */
  hint: string;
  drawer: DrawerId;
  /** A group within the drawer that starts with this item (the tray sets it off with a little gap). */
  group?: 'land';
}

/**
 * Empire, chapter 4 (CONTRACTS Stage 3, Interface): the Tools drawer holds the Hand and the Mallet (free), Mend
 * and the three powers after Change, Paint and Erase. Free build's Tools and Mischief drawers are unchanged. (Slice 04f:
 * the Axe of 04d is gone; a right-click on a tree fells it, ./lights/index.ts `fell`.)
 */
export const EMPIRE_TOOL_IDS: readonly MischiefToolId[] = ['hand', 'mallet', 'mend', 'torch', 'bomb', 'nuke'];

/** Empire: the special pieces bought with gold, in the Buildings drawer (Home 20), in the order they arrive (the block works after the Stall). */
export const EMPIRE_SPECIALS: readonly PieceId[] = ['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'longgun', 'greatgun', 'mortar', 'greatmortar', 'monument'] as PieceId[];
/** The tab of what is bought whole, where it is not the town's own. */
const BOUGHT_IN: Readonly<Partial<Record<ItemId, DrawerId>>> = {
  sawpit: 'build', quarry: 'build', brickworks: 'build', factory: 'build',
  fishmarket: 'harbour', boatyard: 'harbour', marketpost: 'harbour', greatmarket: 'harbour', drydock: 'harbour', runway: 'harbour', lighthouse: 'harbour',
  cannon: 'defence', longgun: 'defence', greatgun: 'defence', mortar: 'defence', greatmortar: 'defence', seafort: 'defence',
};
/** (Slice 03b) Empire's tray has no Flag: it is deleted from the game. The kind stays for towns' scenery. */
const NOT_ON_EMPIRE_TRAY: ReadonlySet<string> = new Set(['flag']);

const pieceInfo = (empire = false): Partial<Record<PieceId, { label: string; hint: string; drawer: DrawerId; order: number }>> => {
  const info = freeInfo(empire);
  if (!empire) return info;
  // (Home 20) Derek: "the layout of the menus in the bottom to be like blocks, buildings and nature". What is laid square
  // by square is a Block, the ground's pieces after the walls'; what is bought whole is a Building.
  for (const was of Object.values(info)) if (was.drawer === 'ground') Object.assign(was, { drawer: 'build', order: 50 + was.order });
  EMPIRE_SPECIALS.forEach((id, i) => {
    const was = info[id];
    if (was) info[id] = { ...was, drawer: BOUGHT_IN[id] ?? 'buildings', order: 100 + i };
  });
  return info;
};

const freeInfo = (empire: boolean): Partial<Record<PieceId, { label: string; hint: string; drawer: DrawerId; order: number }>> => ({
  auto: { label: t('Auto'), hint: t('Decides for itself what to be'), drawer: 'build', order: 0 },
  house: { label: t('House'), hint: t('House'), drawer: 'build', order: 1 },
  tower: { label: t('Tower'), hint: t('Tower'), drawer: 'build', order: 2 },
  lighthouse: { label: t('Light'), hint: t('Lighthouse'), drawer: 'build', order: 3 },
  arch: { label: t('Arch'), hint: t('Arch or bridge'), drawer: 'build', order: 4 },
  dock: { label: t('Dock'), hint: t('Dock, on the water'), drawer: 'build', order: 5 },
  marble: { label: t('Marble'), hint: t('Marble block'), drawer: 'build', order: 6 },
  pillar: { label: t('Pillar'), hint: t('Pillar'), drawer: 'build', order: 7 },
  stairs: { label: t('Stairs'), hint: t('Stairs'), drawer: 'build', order: 8 },
  windmill: { label: t('Mill'), hint: t('Windmill'), drawer: 'build', order: 9 },
  // Empire only (pieces owner's kinds): on the Ground drawer, where the Build drawer has no room left for
  // two more (ten at most, so keys 1–9 and 0 reach them all) and like the stall they stand on a walkable top.
  cannon: { label: t('Cannon'), hint: t("Cannon: fires on raiders' ships, on a tower, a wall top or the shore"), drawer: 'ground', order: 5 },
  // (Fighting 40) What it grows into, held after one is taken up, and the Mortar.
  longgun: { label: t('Long gun'), hint: t('Long gun: reaches further and hits harder'), drawer: 'ground', order: 5.1 },
  greatgun: { label: t('Great gun'), hint: t('Great gun: two heavy shots, close together'), drawer: 'ground', order: 5.2 },
  mortar: { label: t('Mortar'), hint: t('Mortar: fires far and high, and its burst hurts every ship close by'), drawer: 'ground', order: 5.3 },
  greatmortar: { label: t('Great mortar'), hint: t('Great mortar: further still, and a wider burst'), drawer: 'ground', order: 5.4 },
  flag: { label: t('Flag'), hint: t('Flag: plant it to make an island yours'), drawer: 'ground', order: 6 },
  // Stage 4 (pieces owner): Empire only, like the Flag.
  monument: { label: t('Monument'), hint: t('Monument: a marble column with a lamp held high, for the town to be proud of'), drawer: 'ground', order: 6.5 },
  // (A playtester's, on the dev site only: ./lights/tray.ts. Never translated.)
  goldblock: { label: '100k gold', hint: 'Dev block: set it down for 100,000 gold, once', drawer: 'build', order: 60 },
  path: { label: t('Path'), hint: t('Path'), drawer: 'ground', order: 0 },
  plaza: { label: t('Plaza'), hint: t('Plaza'), drawer: 'ground', order: 1 },
  // Empire asks for "a wheat field", and wheat grows on Garden by a Mill: a button called Field beside it sent
  // players to lay a sports ground. In Empire it is called what it makes.
  field: empire
    ? { label: t('Pitch'), hint: t('Pitch for games: its shape makes the court. Wheat grows on Garden squares by a Mill.'), drawer: 'ground', order: 1.5 }
    : { label: t('Field'), hint: t('Playing field: its shape makes the court, and people come to play'), drawer: 'ground', order: 1.5 },
  fence: { label: t('Fence'), hint: t('Fence: the middle of a square, or along its edge'), drawer: 'ground', order: 2 },
  wall: { label: t('Wall'), hint: t('Low wall: the middle of a square, or along its edge'), drawer: 'ground', order: 3 },
  stall: { label: t('Stall'), hint: t('Market stall'), drawer: 'ground', order: 4 },
  tree: { label: t('Tree'), hint: t('Tree'), drawer: 'nature', order: 0 },
  garden: { label: t('Garden'), hint: t('Garden'), drawer: 'nature', order: 1 },
  fountain: { label: t('Fountain'), hint: t('Fountain'), drawer: 'nature', order: 2 },
});

const landInfo = (): Record<LandId, { label: string; hint: string }> => ({
  raise: { label: t('Raise'), hint: t('Raise the ground a level (Shift-drag to paint; scroll for a wider brush)') },
  dig: { label: t('Dig'), hint: t('Dig the ground down a level; at the bottom it fills with water') },
  level: { label: t('Level'), hint: t('Bring the ground to one height: click, or Shift-drag from the height you want') },
});

const toolInfo = (): Record<ToolId, { label: string; hint: string }> => ({
  change: { label: t('Change'), hint: t('Change what a block is, or turn stairs') },
  paint: { label: t('Paint'), hint: t('Recolour a block') },
  erase: { label: t('Erase'), hint: t('Remove a piece') },
  torch: { label: t('Lightning'), hint: t('Strike a building with lightning') },
  bomb: { label: t('Bomb'), hint: t('Drop a bomb') },
  nuke: { label: t('Nuke'), hint: t('The big one: a mushroom cloud and a crater') },
  raid: { label: t('Raid'), hint: t('Click a shore: raiders land there. Click again for more.') },
  mallet: { label: t('Mallet'), hint: t('Knock a building down a stage') },
  mend: { label: t('Mend'), hint: t('Mend a building a stage (Shift: all at once)') },
  ufo: { label: t('UFO'), hint: t('Call a flying saucer: it beams up somebody near where you click, and brings them back') },
  hand: { label: t('Hand'), hint: t('Pick up a person, an animal or a boat and throw it: press on it, drag, let go') },
});

const workInfo = (): Record<WorkItemId, { label: string; hint: string }> => ({
  sawpit: { label: t('Sawpit'), hint: t('Sawpit') },
  quarry: { label: t('Quarry'), hint: t('Quarry') },
  brickworks: { label: t('Brickworks'), hint: t('Brickworks') },
  factory: { label: t('Factory'), hint: t('Factory') },
  marketpost: { label: t('Market post'), hint: t('Market post') },
  greatmarket: { label: t('Great market'), hint: t('Great market') },
  drydock: { label: t('Dry dock'), hint: t('Dry dock') },
  seafort: { label: t('Sea fort'), hint: t('Sea fort') },
  boatyard: { label: t('Shipyard'), hint: t('Shipyard') },
  fishmarket: { label: t('Fish market'), hint: t('Fish market') },
  runway: { label: t('Runway'), hint: t('Runway') },
  countinghouse: { label: t('Counting house'), hint: t('Counting house') },
  glassworks: { label: t('Glassworks'), hint: t('Glassworks') },
  exchange: { label: t('Great exchange'), hint: t('Great exchange') },
  mint: { label: t('Mint'), hint: t('Mint') },
  rocketworks: { label: t('Fireworks workshop'), hint: t('Fireworks workshop') },
  charthouse: { label: t('Chart house'), hint: t('Chart house') },
});

export const drawerLabels = (): Record<DrawerId, string> => ({ build: t('Build'), buildings: t('Town'), harbour: t('Harbour'), defence: t('Defence'), ground: t('Ground'), nature: t('Nature'), tools: t('Tools'), mischief: t('Mischief') });
export const DRAWER_IDS: readonly DrawerId[] = ['build', 'buildings', 'harbour', 'defence', 'ground', 'nature', 'tools', 'mischief'];

const titleCase = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Every piece the kind table knows, Auto first; with `empire`, Empire's own kinds too (Cannon, Flag: never on Free build's tray; not those laid whole, which are works: WORK_IDS). */
export function allPieceIds(empire = false): PieceId[] {
  return empire ? ['auto', ...ALL_KINDS, ...EMPIRE_KINDS.filter((k) => !isWhole(k)), ...FLOOR_KINDS] : ['auto', ...ALL_KINDS, ...FLOOR_KINDS];
}

export function isToolId(id: ItemId): id is ToolId {
  return id === 'change' || id === 'paint' || id === 'erase' || isMischiefTool(id);
}
export function isMischiefTool(id: ItemId): id is MischiefToolId {
  return (MISCHIEF_TOOL_IDS as readonly string[]).includes(id);
}
/** Raise, Dig or Level: they shape the ground instead of placing a piece. */
export function isLandTool(id: ItemId): id is LandId {
  return id === 'raise' || id === 'dig' || id === 'level';
}
export function isWorkItem(id: ItemId): id is WorkItemId {
  return (WORK_IDS as readonly string[]).includes(id);
}
export function isFloorPiece(id: ItemId): id is FloorKind {
  return (FLOOR_KINDS as readonly string[]).includes(id);
}
export function isEdgePiece(id: ItemId): id is EdgeKind {
  return id === 'fence' || id === 'wall';
}
/** Pieces a Shift-drag paints as a run (design section 7); the land tools paint strokes. */
export function paintsRuns(id: ItemId): boolean {
  return isFloorPiece(id) || isEdgePiece(id) || id === 'marble' || isLandTool(id);
}

/** One tray item; `empire`: as Empire's tray names it. */
export function trayItem(id: ItemId, empire = false): TrayItem {
  if (empire && (EMPIRE_TOOL_IDS as readonly string[]).includes(id)) return { id, drawer: 'tools', ...toolInfo()[id as ToolId], ...(id === 'nuke' ? { label: t('Big One'), hint: t('The Big One: a mushroom cloud and a crater') } : {}) };
  if (isToolId(id)) return { id, drawer: isMischiefTool(id) ? 'mischief' : 'tools', ...toolInfo()[id] };
  if (isLandTool(id)) return { id, drawer: 'nature', ...landInfo()[id], ...(id === 'raise' ? { group: 'land' as const } : {}) };
  if (isWorkItem(id)) return { id, drawer: BOUGHT_IN[id] ?? 'buildings', ...workInfo()[id] };
  const info = pieceInfo(empire)[id];
  return { id, label: info?.label ?? titleCase(id), hint: info?.hint ?? titleCase(id), drawer: info?.drawer ?? 'build' };
}

/** The items of one drawer, in tray order (`empire`: with Empire's own pieces). Keys 1–9 and 0 pick them by position. */
export function drawerItems(drawer: DrawerId, empire = false): TrayItem[] {
  if (drawer === 'tools') return [...TOOL_IDS, ...(empire ? EMPIRE_TOOL_IDS : [])].map((id) => trayItem(id, empire));
  if (drawer === 'mischief') return MISCHIEF_TOOL_IDS.filter((id) => !empire || !(EMPIRE_TOOL_IDS as readonly string[]).includes(id)).map((id) => trayItem(id));
  // The Land group comes first in the Nature drawer.
  const land = drawer === 'nature' ? LAND_IDS.map((id) => trayItem(id)) : [];
  return land.concat(pieceItems(drawer, empire));
}

function pieceItems(drawer: DrawerId, empire: boolean): TrayItem[] {
  const info = pieceInfo(empire);
  const works = empire ? WORK_IDS.map((id) => trayItem(id, true)).filter((i) => i.drawer === drawer) : [];
  const list = allPieceIds(empire)
    .filter((id) => !empire || !NOT_ON_EMPIRE_TRAY.has(id))
    .map((id, index) => ({ item: trayItem(id, empire), order: info[id]?.order ?? 100 + index }))
    .filter(({ item }) => item.drawer === drawer)
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
  // (Home 18) The works after the Stall, the first building there is, and before the other special pieces; the Blocks' own last.
  const at = drawer === 'build' ? list.length : list.findIndex((i) => i.id === 'stall') + 1;
  return works.length ? [...list.slice(0, at), ...works, ...list.slice(at)] : list;
}

/** The drawer an item is in (`empire`: as Empire's tray has it: the Hand, Mallet, Mend and powers in Tools). */
export function drawerOf(id: ItemId, empire = false): DrawerId {
  return trayItem(id, empire).drawer;
}
