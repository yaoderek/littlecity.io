# The squads

One kind of squad is one folder here, `<name>/`, found by its file names (`squads.ts`); nobody edits a list.

## Adding one

1. Copy `ladders/` and rename. `<name>.rules.ts` default-exports `defineSquad({...})` (`define.ts`): `name` (the
   folder's); `price` (gold), `people` (of its town), `seconds` (of the clock, to train); `home`: the kind of piece
   a squad of it ready at its barracks is to the defences' slot (`../defences/`: the defence that `rides` that kind
   acts for it; `'barracks'` is the `squad` defence, null does nothing); `ashore`: `men`, and `ladders`
   (`over`, `opens` seconds: over a timber wall, then the gate open from inside) or `shoots` (`reach` columns: it
   fells from off, and is not felled while another squad of hers stands nearer the foe).
2. Pure, like any `*.rules.ts`: its numbers live in it. Training, the ground fight and the defences read its
   fields, never its name. One kind says `first: true` (`spears`): the one the Empire's `train(key)` trains, and
   the kind of every squad an old save holds.
3. `<name>.lines.ts`: `defineLines('<name>', …)` in all nine languages, keys `<name>.name` and `<name>.price`
   ("{name} · {n} gold").
4. `<name>.test.ts`: trained through `createEmpire` (`testing.ts`), and what it does ashore (`ground.rules.ts`).

## Saved

A squad is where it always was (`s.squads`). Its kind is written in Fighting's bag `s.content['@squads']` only when
it is not the first kind, so an old save's squads are `spears` and a town that trains only spears saves as before.
A squad that fell back is at its barracks, `ashore` until it is whole and ready (`mend`, seconds of play).

## The ground fight

`ground.rules.ts` (`defineRules('ground')`, numbers as `GROUND`): squads set down by the fleet (06a's `landed`) or
sent over a bridge (`cross`) are picked and ordered as ships are (`pick`, `add`, `all`, `drop`; `marchTo(x, z)`,
`storm(garrison)`). A garrison is claimed by other content in its install, `ctx.claimGarrison(id, where, men, wall,
gate)` (`garrisons.ts`), and `beaten(ctx, id)` answers. Life hands the defences her squads at home with
`homePieces(ctx, at)`: `spears` is a `barracks` piece (the `squad` defence marches it), `archers` an `archers`
piece (the `archers-home` defence, `../defences/archers-home/`, throws a raider near its barracks in the sea every
8 s, through the bell's `throws`), `ladders` nothing.

The kinds today: `spears` (2,000 gold, 8 people, 120 s; 8 men), `ladders` (1,200, 6, 90 s; 6 men, over a timber
wall), `archers` (1,500, 6, 90 s; 6 men who fell from 4 columns off).
