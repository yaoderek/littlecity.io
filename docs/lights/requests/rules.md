# Rules (Stage 1): running note

**Done**: unit 1, the first cut: `src/empire/lights-api.ts` and `createEmpire` (`src/empire/lights/empire.ts`):
8 blocks from the wreck; `allows`; spending read from the world; producers from the town's real roles; gold
and `rate`; `earned` in round sums; people by boat; happiness 50; chapter 1's goal and the home flag;
`snapshot`/restore; `tick`.

**Next**: unit 2 (chains by walking distance, ripe bonuses), then discovery, wants, chapters, away, blocks'
other sources, the simulator.

## For the other owners

- `import { createEmpire, type Empire } from '@/empire/lights-api'`.
- The shell calls `see(world, shape, dressing, mask)` after **every** edit (and when the dressing lands),
  before the next `allows`: spending is read from the world, so `allows` has no side effects (a ghost may
  ask it on every pointer move).
- `tick(now, play)`: `play` is seconds of play; only its differences count (it may restart at 0 each
  session). The first tick after `createEmpire` only anchors it.
- Undo and redo should be asked through `allows` too (an undone erase re-places what it erased).

## Changes from the contract's sketch

- `night` (0 until the first house, rising to 1 through the first night, 1 after): chapter 1's goal is "a
  house built and the first night passed", and the night's length is a rule (`FIRST_NIGHT`).
- `specials()` entries carry `held`. A piece not yet for sale this chapter is listed only while one is held
  (the home flag); `buySpecial` refuses it.
- `allows` answers the longest affordable prefix of the edits.
- `setRaided()`: safety counts from the first raid (a setter for Stage 3).
- `see(…, mask: LightMask | null)`: null means everything is clear (tests, a world without mist).
- `goal.line` is English made with `phrase()`; show it through `say()`.

## Design points settled

- **Chapter 2's flag vs. Flag joining the tray in chapter 5.** The flag of chapter 2 is the home flag: one
  is given when chapter 2 begins. Bought flags (second towns) come in chapter 5.
- **"One worker per three people"**: workers = ceil(people ÷ 3), so the first settler staffs the first stall.
- **Lighthouse and Windmill stack**: the base piece costs one held special; a storey on its own kind costs a
  block.
- **Erasing a ruin gives nothing**: the cost of a player's piece seen as a ruin and then erased is written
  off. Pieces in the world when the empire first saw it (`seq` below the first `nextSeq`) are free and give
  nothing.
