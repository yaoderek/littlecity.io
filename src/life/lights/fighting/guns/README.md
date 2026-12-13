# Her weapons (Fighting, order 08a)

A weapon is one folder, `guns/<name>/`, found by its file name; nobody edits a list.
- `<name>.rules.ts` default-exports `defineGun({ name, price, fits, reach, bears, lay, reload, circle, hit })` (./define.ts): pure numbers.
- `<name>.lines.ts`: `<name>.name`, `<name>.price` and `<name>.fire` (the act's word when it is the gun that fires) in all nine languages.
- `<name>.test.ts`, and a scene if it shows something new (`*.scene.ts`, see ./scenes.ts).

The gun's rules (src/life/lights/sea/acts/gun.rules.ts) fire, at the foe in the ring, the fitted gun that bears, the
longest reach first (a loaded one before one loading); the ring draws tight over that gun's `lay`. Reach is measured
from her bow, middle or stern. A `hit.hull` of 0.5 counts two hits as one; `hit.cuts` strikes at once on a foe whose
grapnels are on her, so the duel cuts them and holds it off 10 s.

Fitted once at her own pier (`fitGun(name, lies, craft?)`, gold): the first boat and a cog carry the long gun and one
other, a galleon all three (CARRIES). Saved in the gun's bag: `fits` by craft key, `part` the halves owed per foe.
Today: long-gun (250, sides, 12), bow-chaser (150, within 35° of her bow, 9), swivel (120, all round, 5).
