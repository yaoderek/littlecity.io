# Engine (branch `empire/oneworld`)

## Running note

**Done**
- One world (size as data to 256, the district resolve, life following the view): see
  `docs/empire/requests/oneworld.md` for the design, numbers and proofs.
- The world of the design: `generateEmpireWorld(seed)` in `src/world/big/empire-world.ts` →
  `{ world, terrain, plan }` (`WorldPlan`: the landing with its fire, cove and stream; every landmass with
  its band, share of the way, box and what it holds; the capital and Great Lighthouse; pairs near enough
  to bridge). Bands by share of the way from the landing (near one corner) to the capital (near the
  other). Finds, towns and forts are placeholders (a kind and a column). Test: 20 seeds
  (`empire-world.test.ts`).
- The shell: `src/app/lights.ts`. `?empire=1` (saved, or new) and `?empire=new&seed=N` (a throwaway,
  never saved) open the big world as Empire, taken before the old lattice path in `main.ts` is reached;
  imports nothing from the lattice. Lit by the landing's fire (`FIRE_REACH`, 16, as the Light owner set
  it: the landing island is about 20 columns across, so 16 lights all of it; not raised). After every
  edit `lightsOf` then `setLights`; `mayBuild` is the gate (`setBuildGate` in `src/world/world.ts`, asked
  after the game's own checks); the field is handed to `view.setMist` whenever its version moves (the
  call is made if the view has it: the Look owner's branch). Saved in its own database
  (`little-city-lights`, store `empires`, record `main`; `src/world/big/save.ts`): `.prev` kept before
  each write; a record that cannot be read is put aside as `main.kept.<time>` and a new empire begun; a
  newer one is never written; a second tab takes over and the first stops writing; storage blocked: the
  player is told. Test: `src/app/lights.test.ts`, `src/world/big/save.test.ts`.
- The debug claim key and its two untranslated lines are gone.

**Numbers** (`?empire=new&seed=7`, desk 1440×900): load 2.7 s, an edit 9.9 ms, the ghost 1.1 ms, 60 fps
at every zoom, fly 60 fps.

**Free build's proof** (at `Stage 0: the shell`): `node tools/digest.mjs` identical to the base, all 422
lines (every scenario's shape, dressing, meshes, parts, walking graph, share code; islands and grown
towns). `npm run bench` once, alone: Node shape 11.9 ms (base 12.8), dressing 26.2 (27.7); browser shape
9.1 (10.7), dressing 16.2 (18.3), geometry 2.6 (3.0); 14 draw calls, 585,621 triangles, 59.5 fps, the
same as the base.

**Next**
- The boat: not done. The helm (`src/ui/empire/sea`) is the lattice's; Stage 2 owns sailing. The shell
  calls nothing for the boat yet (`field.look` is ready for it).
- `main.ts` still imports the lattice modules for its old `?empire` path, now never reached: the
  orchestrator removes them at the join.
- Big worlds' load still ~3 s and the page heap ~0.9 GB (see the one-world note's open items).
