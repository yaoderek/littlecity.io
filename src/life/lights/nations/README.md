# Nations

One nation is one folder here, `<name>/`, found by its file names; nobody edits a list. Today `red-sails/`.
The shared life (her fort drawn, her harbour, her fleets, her notice) is `nations.system.ts` and `start.ts`;
an entry only says what is hers.

## Adding one

1. Copy `_template/` and rename the folder and files to `<name>`, dropping `.txt`.
2. `<name>.rules.ts` default-exports `defineNation({...})` (`src/empire/lights/neighbours/nations.ts`):
   - `id`: hers in the world and the save (`NationId`). The world must place her (`src/world/big/nations.ts`,
     Platform's): a world once made is made the same, so a new nation is a new world version, never a change.
   - `home`: `parts`, the pieces of `src/parts/lights/nations.ts` `NATION_PIECES` she is built of; `share`,
     where along the way out the world sets her fort.
   - `sends`: Fighting's raider kind (`src/life/lights/fighting/raiders/`) and foe (`fighting/foes/`) by name.
   - `notices`: from `chapter`, the player's light within `reach` columns of her waters.
   - `lines.noticed`: the key told once, large, when she notices you (her own lines file).
   - `warns`: the key of a town kind's lines a friendly or neutral town says of her while she is unseen.
   - `colours`: her sail, its stripe, and her smudge on the map before she is met.
   - `falls`: `{ by: 'war', lighthouse }` (Fighting's); `tribute`: `{ gold, every }` or `null`.
   Pure, like any `*.rules.ts`. Named `nation-<id>` (her raider may have the bare name).
3. `<name>.lines.ts`: `defineLines('nation-<id>', …)` in all nine languages.
4. `<name>.show.ts` and `.css`: her own look on the noticed moment (the line in large type).
5. `<name>.scene.ts`: a ready scene opening on her (`?empire=new&ready=<id>`).
6. `<name>.test.ts`: her numbers, her warning, her notice and an old save (copy `red-sails/red-sails.test.ts`).

## What the slot does with her

- **Heard of.** While she is placed, unnoticed and standing, a hailed town that is not wary says her `warns`
  line, and the map shows her smudge over her waters (`marks().smudges`) until her fort is seen.
- **Noticed.** Her horn, her sails shaken out, her `noticed` line in large type, once. Her fort and sails are
  on the map from then (`marks()`). One longship (her watcher) sails to the first open water of your light and
  lies there, sail half set, until her first assault; an old save already noticed finds her lying there.
- Her saved state stays the rules' (`state.nations[id]`, `state.forts`); her entry keeps no bag.

`nationOf(empire, rules)` gives `unseen()`, `heard()` and `watching()`; `entries.ts` `entryOf(id)` her entry.
