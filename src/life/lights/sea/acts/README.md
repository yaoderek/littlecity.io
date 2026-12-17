# The acts at sea

One way to act: at the helm the nearest thing in reach of her wears one ring on the water and one word above
it. E, Enter or a click does it; a click on another thing in reach moves the ring to that one.

## Adding an act

1. Add `<name>.act.ts` here. Its default export is `defineAct({ name, targets, word, can, do })` with `name`
   the file's name. It is found by its file name (`index.ts`); nobody edits a list.
2. `targets(w)` gives everything it may be done to: `{ id, x, z, reach, r?, foe?, long?, heading?, firing? }`
   (columns; `r` is the hull's radius, `long` and `heading` its drawn length and the way it points, so the ring
   lies round it; `firing` says a foe's aim is on her now). `word(w, t)` is the one word: the act's name, its
   price, or what is lacking. `can(w, t)` says whether it can be done now; `do(w, t)` does it and returns true
   if it was begun. `offered(acts, w)` (`act.ts`) gives the offers in reach and every foe, in reach or not.
3. An act reads and calls only the `ActWorld` it is handed (`act.ts`): the rules, the boat, the finds.
4. Its words go through `t()` or `acts.lines.ts`, in all nine languages. Rules of its own go in a
   `<name>.rules.ts` beside it (`gun.rules.ts`), what is drawn in a `<name>.show.ts` (`gun.show.ts`). (Sea 29: the old
   shoal net act is retired; fishing is Life 01's, at its fishing spots, with a net from the Shop.)

## What a show may ask of the sea

A `<name>.show.ts` is handed the `SeaShow` (`../show.ts`). `show.say({ ui, text, x, y, z, life?, name? })` says
a line in the sea's own pill over a place on the water, kept wholly on screen, and returns a way to take it
back (`sayAtSea(line)` for a show with no stage at hand). `show.hidden()` says whether the sea's pills are put
away this frame. `show.pier` is where the pier lies beside her berth and which side of her is seaward, or null.

## The gun

`gun.act.ts` is Fighting's act, in this folder: its targets are the things marked a foe (`foe: true`: the hulk,
a bandit sloop, a serpent), offered through the same ring and word and done by the same key and click.

- Her weapons are not listed here. Each is a folder, `src/life/lights/fighting/guns/<name>/`, found by its
  file name (see that folder's README): `<name>.rules.ts` (`defineGun`) and `<name>.lines.ts`. Today: the long
  gun, the bow chaser, the swivel.
- `gun.rules.ts` exports the same names as before the weapons had a slot (`GUN`, `own`, `landing`, the rules
  themselves as its default, with `fit`, `aimed` and the rest on them), and `GUNS`, every weapon in the slot;
  so nothing that read it changed. For the foe in the ring it fires the fitted weapon that bears and is
  loaded, the longest reach first.
- The act's word is the word of the gun that fires: `<name>.fire` from that weapon's own lines (the long gun's
  is the gun's own "Fire"); else it says what is lacking.
- A foe that says no drawn length gets one from its radius (`FOE_LONG` in `gun.act.ts`). `firing` is the
  duel's answer (`duel.rules.ts`, `ring(id)`); the helm's view takes in a second foe that is firing, or marks
  it at the screen's edge (`../fight-view.ts`).
- `gun.show.ts` draws the gun, the smoke and the ball; its lines ("A hit!") are said through `show.say`, and
  its price tag lies on `show.pier`'s seaward side.
