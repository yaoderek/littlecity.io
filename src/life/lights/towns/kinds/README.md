# Kinds of town

One kind of town is one folder here, `<name>/`, found by its file names; nobody edits a list. Each town the
world draws has a character (`src/world/big/towns.ts`: harbour, marble, castle, market, river, farming, hill,
gardens); the kind covering it decides what she makes and who comes from her pier. What a town says is its
voice's, by its name (`src/empire/lights/neighbours/voices.ts`), whatever its kind. Today `harbour/` covers every character.

## Adding one

1. Copy `_template/` (or `harbour/`) and rename the folder and its files to `<name>`, dropping `.txt`.
2. Take the characters it covers off `harbour/`'s `covers` (two kinds covering one character throws).
3. `<name>.rules.ts` default-exports `defineKind({...})` (`src/empire/lights/neighbours/slots.ts`):
   - `name`: the folder's; `covers`: the characters;
   - `makes`: by character, the goods one of which a town of it makes (match the town-maker's `MAKES`);
   - `pier`: by stance, `{ trader: 'seldom' | 'calls', crew, fishers, ashore }`, drawn by the towns' show.
   Pure, like any `*.rules.ts`.
4. `<name>.test.ts`: covers and makes (copy `harbour/harbour.test.ts`).

## How it is used

`neighboursOf(empire).kindOf(id)` is a town's kind; `hailWords(id)` is what she says when first talked to, as keys and
details (said by `src/life/lights/towns/hail.ts`). A town of a character no kind covers takes the first kind by name.
