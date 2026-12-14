# Visits (Home 08)

A visit is someone or something that comes to the town because of a fact: the tide bringing back a piece
of the wreck, the storyteller with his lantern. It comes where it can be seen for eight seconds or more,
waits until it is tapped (one tap on it) or leaves at a named hour, says its words on a paper tag, and
saves only what it leaves behind.

Each visit is one folder, `visits/<name>/`, with five files found by name (nobody lists them):

- `<name>.rules.ts`: `defineRules` that calls `joinVisits(ctx, entry)` (`src/empire/lights/home/visits.ts`):
  `comes` (the hour it arrives), `leaves` (an hour, or null: it waits), `owed()` (calls not yet answered,
  from facts, never the clock), `here()` (is it here, from the save), `arrive()`, `act()`, `gone(acted)`.
  Its numbers live here. Its bag saves what it left and whether it is here.
- `<name>.show.ts`: the drawing, its tap target (`addTapTargets`, on the visitor itself) and its paper tag.
  A visitor from the sea keeps off hulls and piers. At a place a moment holds, `visitorsOf(stage).come(name,
  place)` sits it in with the moment.
- `<name>.lines.ts`: its words in all nine languages.
- `<name>.scene.ts`: `?empire=new&ready=<name>` opens with it here (`visits.bring(name)`).
- `<name>.test.ts`: the rules through `createEmpire` with this visit alone; owed, held, saved and reloaded.

The deck lets one visitor in at a time; the rest wait in the order they were called. None comes before
people are known or while a raid is on. `visits.system.ts` keeps who is drawn where in the town.

## How to add one

1. Copy `_template/` to `visits/<name>/` and rename each `NAME.*.tmpl` to `<name>.*.ts`.
2. Replace `NAME`; say in the rules which fact calls it (`owed`) and what one tap does (`act`).
3. Save in its bag only what it leaves, and whether it is here now (`here`).
4. Draw it coming (eight seconds or more), waiting, and going; make it tappable on itself.
5. Put its words in all nine languages in the lines; show them on a paper tag.
6. Make the scene start `from` a listed scene and `bring` it.
7. Test it alone, owed once per fact, through a save and a reload (copy `tide/tide.test.ts`).
8. Check `__lc.costs()` in your scene: life p95 at most 2 ms with 30 people.
9. Add its name to `docs/empire/glossary.md`; look at it in the built game and save the picture.
10. Commit your folder only.
