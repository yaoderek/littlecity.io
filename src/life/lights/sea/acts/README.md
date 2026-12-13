# The acts at sea

One way to act: at the helm the nearest thing in reach of her wears one ring on the water and one word above
it. E, Enter or a click does it; a click on another thing in reach moves the ring to that one.

## Adding an act

1. Add `<name>.act.ts` here. Its default export is `defineAct({ name, targets, word, can, do })` with `name`
   the file's name. It is found by its file name (`index.ts`); nobody edits a list.
2. `targets(w)` gives everything it may be done to: `{ id, x, z, reach, r?, foe? }` (columns; `r` is the ring's
   size). `word(w, t)` is the one word: the act's name, its price, or what is lacking. `can(w, t)` says whether
   it can be done now; `do(w, t)` does it and returns true if it was begun.
3. An act reads and calls only the `ActWorld` it is handed (`act.ts`): the rules, the boat, the finds.
4. Its words go through `t()` or `acts.lines.ts`, in all nine languages. Rules of its own go in a
   `<name>.rules.ts` beside it (`net.rules.ts`), what is drawn in a `<name>.show.ts` (`net.show.ts`).

## The gun

Fighting adds `gun.act.ts` here: its targets are the things marked a foe (`foe: true`: a bandit sloop, a
serpent), it is offered through the same ring and word and done by the same key and click. Nothing else in
Sea changes for it.
