# Quiet moments (Home 08)

A quiet moment is something the town does by itself, worth watching for twenty seconds or more: the fire
circle at dusk, the lamplighter on her round. It pays nothing, changes no number, saves nothing and answers
no tap. It differs from day to day by who comes and where they sit.

Each moment is one folder, `moments/<name>/`, with five files found by name (nobody lists them):

- `<name>.rules.ts`: `defineRules` returning a `Moment` (`src/empire/lights/home/moments.ts`): its hour
  (dawn, day, dusk or night), its place (fire, paths, pier, plaza), `ready()` (what the town must have),
  `day()` and `people()`. Its numbers live here. It saves nothing (`read: () => ({})`).
- `<name>.show.ts`: the drawing. Before it begins it asks `momentsOf(stage).claim(name, place)`; false means
  another moment has the place tonight. It calls `release(name)` when its last person has gone. Never pick
  someone carrying a load.
- `<name>.lines.ts`: its name in all nine languages (a moment shows no words).
- `<name>.scene.ts`: `?empire=new&ready=<name>` opens on it.
- `<name>.test.ts`: the rules through `createEmpire` with this moment alone, and its scene opened as the
  shell opens it.

The deck (`moments.system.ts`) lets one moment at a place at a time. A visitor at the same place joins the
moment there (`join(place, who)`, `guestsAt(place)`).

## How to add one

1. Copy `_template/` to `moments/<name>/` and rename each `NAME.*.tmpl` to `<name>.*.ts`.
2. Replace `NAME` with your name; set the hour, the place and `ready()` in the rules.
3. Draw it in the show: claim the place as the hour begins, release it when everyone has gone.
4. Put its name in all nine languages in the lines.
5. Make the scene start `from` a listed scene and play on to the hour.
6. Test the rules alone and the scene as the shell opens it (copy `fire-circle/fire-circle.test.ts`).
7. Check `__lc.costs()` in your scene: life p95 at most 2 ms with 30 people.
8. Add its name to `docs/empire/glossary.md`.
9. Look at it in the built game; save the picture.
10. Commit your folder only.
