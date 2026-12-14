# A town's wants

One want is one folder here, `<name>/`, found by its file names; nobody edits a list. A town asks for one want
at a time; the player carries it in the boat's hold (one load) from Home's pier to hers and gives it.

## Adding one

1. Copy `_template/` (or `apples/`) and rename the folder and its files to `<name>`, dropping `.txt`.
2. `<name>.rules.ts` default-exports `defineWant({...})` (`src/empire/lights/neighbours/slots.ts`):
   - `name`: the folder's;
   - `good`: the good she wants (a `Good`: grain, flour, loaves, fish, apples, wool, herbs, honey);
   - `loads`: loads carried to meet it (the hold takes one at a time);
   - `standing`: what meeting it gives (8, `STANDING.want`, unless this want is worth more or less);
   - `lines`: `{ asks, thanks }`, keys of its lines file ({town}, {good});
   - `sets`: what stands on her pier once it is met (drawn by the towns' show).
   Pure, like any `*.rules.ts`: its numbers live in it, it imports core to empire, never life or ui.
3. `<name>.lines.ts`: `defineLines('<name>', …)` in all nine languages, keys `<name>.asks` and `<name>.thanks`.
4. Add `<name>` to the `wants` list of each kind that asks for it (`../kinds/<kind>/<kind>.rules.ts`): a town
   asks for her kind's wants in order, from the one of the good the town-maker gave her, skipping her own make.
5. `<name>.test.ts`: its numbers and its lines (copy `apples/apples.test.ts`).

## How it is used

`neighboursOf(empire)` (`src/empire/lights/neighbours/rules.ts`): `wantOf(id)` is her want now (null: none
left, or no want installed); `takeOn(good)` at Home's pier; `give(id)` at hers. What is met is saved in the
neighbours' bag (`state.content['@neighbours']`), by the want's name: never rename a folder once shipped.
