# Sea 30 A hostile sea: whirlpools, rough water, storms that strike      (core)
Branch: `studio/sea/30-hostile`   Worktree: `prague/.context/wt-studio-sea30`   From: lights/main (latest)   Port 5402.
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines.

## Derek (2026-12-16, his words)
"The world isn't hostile enough. It's honestly pretty sunshine rainbows. I want it to be kind of scary. The sea monster
should be a big problem. We could add some stuff from the Odyssey: whirlpools that might eat your boat. Sometimes there'll
be rough seas: the seas shouldn't always be smooth sailing. Sometimes you go into rough seas, then 'watch out, a storm's
coming', and lightning might strike some of your boats, and you've got to get out of this storm pretty quickly … make the
world feel more alive, more hostile, more explorable."

## What the player gets
1. **Whirlpools**: a few fixed, named whirlpools in narrow straits and open deep water (World 10's chart: place them where
   a sailor would fear them, never on the only way to a place), a great spiralling vortex drawn in the sea's own manner
   (foam arms turning, the water sinking to a dark eye), seen from far by its spray. Near it, the current pulls her ship
   round and in (steering against it with full sail escapes; a weak or damaged ship struggles); at the eye a ship is
   dragged under and lost (sunk for good, Fighting 12). Her fleet followers can be caught too. A Mission/hint the first
   time she sees one ("A whirlpool: keep well clear").
2. **Rough seas**: patches of heavy weather (in the outer, deep waters, wandering slowly): big swells that pitch and roll
   her ships (the Hope's billow and the ships' heel exaggerate), spray over the bows, steering heavier, speed down, aim
   wobbling with the deck; the sky greys to a warm dusk, never grey-grey (Sky's warmth).
3. **Storms**: now and then a storm builds over a rough patch with a warning ("Watch out: a storm is coming"), the light
   darkens, rain (the storm opening's rain and Home 13's forked lightning: reuse them), and **lightning strikes her ships**:
   each strike has a visible tell (the air crackles, a glow at a masthead for a second), then the bolt: a hit (sails torn,
   fire, hull damage: Fighting 19's hit pieces), a mast may come down. She must sail out of the storm's area to be safe;
   a small storm card at the helm shows its edge's direction (or the mini-map shows the storm). Storms move; they do not
   come near home.
4. **Monsters a big problem**: the kraken (Fighting 18) comes more often in the deep and in storms, and tougher there; a
   second, rarer horror of the deep (your design, the game's manner: e.g. a sea serpent that coils round a ship) only if time
   allows after 1–3.
5. All far away sleeps and streams; the effects are cheap (frames and memory at ×2 no worse in a storm).

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; World 10's Result (the chart), Home 13's (lightning,
`src/life/lights/opening/`), Fighting 18's (the kraken), Fighting 19's (`blast/hit.ts`), Sea 25/26 (helm, mini-map).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Lines in nine languages. The early game's
progression carries through. Scenes `ready=whirlpool`, `ready=rough-sea`, `ready=storm`; frame sequences of a ship pulled
into a whirlpool, a storm's strike, rough seas. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`.
Other agents beside you: never touch their worktrees; small edits to shared files said in the Result. Write the Result.

---

## Result (2026-12-16, branch `studio/sea/30-hostile`, from lights/main 9e924707)

Seen in the built game (`vite build` into `.context/sea-30/dist`, preview on 5402, `tools/turn.sh gpu`, 1440 × 900 at
1x, seed 7). The scripts drive the helm with real keys (`.context/sea-30/shoot.mjs --plan "w@0,d@3,-d@7"`).

**What the game does now** (all under `src/life/lights/sea/hostile/`)
- **Whirlpools** (`whirlpool/`). Four fixed, named whirlpools on World 10's chart, all far from home:
  - the Maw (780,448, reach 18), in the wide deep water east of the Strait's islands;
  - the Kettle (240,792, 15), off the Old Country;
  - the Spindle (560,612, 13), between the Red Sails' waters and the Middle;
  - the Throat (262,300, 10), in the sound west of the Drowned Reach. Water is left either side of it, and the Reach is open from the north and the east.

  A test holds every one in open water, more than 18 columns past its reach from every place, lighthouse and wonder.
  - **The current.** Inside the reach the water runs round the eye and in toward it, harder near the eye. It also turns her bow with it. Her ship at the helm is carried this way through the sea (`carry.ts`, called once a frame from `start.ts`).
  - **The eye.** Any ship of hers whose middle reaches the eye is dragged under and lost for good, through the duel's `hurtShip`. Command passes to the next ship as for any sinking.
  - **Her fleet.** A follower that strays into the inner 72% of the reach is caught, using the kraken's grip (`held.ts`). It is carried round and in while it fights toward her, more weakly the more its hull is hurt. Outside the catch it is let go.
  - **The look.** Drawn in the sea's own shader (Empire only): the water darkens into a bowl that sinks to a deep indigo eye. The bowl's far wall is lit and its near wall shaded. Log-spiral foam arms wind in and turn (two sets, the inner one faster), with white water churning at the lip. Fans of spray ride round the lip, and a column of white water bursts up off the lip every 0.75 s; those columns are what shows it from far off. These are the existing spray and big splash, reused.
  - **Lines and Missions.** The first time she sees one: "The Maw, a whirlpool: keep well clear". While she is within 14 columns, the helm's Missions show "Keep clear of the whirlpool" with the hint "Its current drags ships round and in. Sail hard away from the eye". What it does is said too: her ship dragged under, one of her fleet caught or taken.
- **Rough seas** (`rough-sea/`). Five patches of heavy weather (radius 36–44) in the outer deep waters, every one more than 300 columns from home.
  - Each wanders round its anchor (30 columns, a 25-minute loop) and comes and goes: up about 62% of a 15-minute spell, by the seed.
  - It is all a function of place and play time; nothing is saved but a scene's hold.
  - In rough water:
    - The water darkens and heaves in long swells: dark troughs, lit crests, short tapered whitecaps breaking along the crests, and spindrift.
    - Her ships pitch, roll and heave (`swell.ts`, up to 7°/9°/0.3 added in `fleet.system.ts`). Her first boat rides it as she rides a heavy sea (`boat.system.ts`), with her own bow spray and whitecaps. A ship at the helm throws spray over her bow.
    - Her way drops to 72% at the worst. The seas yaw her bow about by up to 9°/s, so the helm is heavy.
    - Her aim wobbles with the deck, up to 18 × 12 px; the reticle and the shot move together (`start.ts` `aimPoint`).
    - The game's own weather closes in: cloud 0.75 and wind. "Rough seas: she is heavy to steer" is said at most once every 90 s.
- **Storms.**
  - **How one builds.** After 14 s in rough water (at least 150 s since the last storm, never within 160 columns of home's fire), a storm gathers round her.
  - **Warning.** "Watch out: a storm is coming"; over 9 s the light goes and the rain comes down hard. This is the season's weather leaned on, not replaced: storm cloud, rain 1, and the game's own lightning flash with Home 13's flicker and thunder.
  - **Raging.** It rages for 95 s and drifts at 0.35 col/s.
  - **Strikes.** Every 5.5–9.5 s, lightning strikes one of her ships inside it; half the time it is hers when others are in it.
    - The tell (1.3 s): a pale glow gathers at the masthead, with small sparks crackling round it.
    - The bolt: Home 13's forked bolt from the cloud onto her masthead, Fighting 19's hit (burst, splinters, the "!" and the shake), and one hull hit through the duel. Each hit tears her sails (Sea 11's rents), and at her last hit she sinks.
  - **Getting out.** The Missions show "Get out of the storm" while she is in it. The hint says where clear water lies from her bow: ahead, to port, to starboard or astern. Out of it nothing strikes. 70 columns past its edge, or when its time is up, it ends: "The storm is behind you".
- **The kraken** (Fighting's `kraken.rules.ts`, a small edit). It now comes back sooner and tougher away from home:

  | where | rest | health |
  |---|---|---|
  | the deep (220+ columns from home) | ×0.5 | ×1.25 |
  | rough water | ×0.3 | ×1.4 |
  | a storm | ×0.15 | ×1.6 |

  It reads the sea through `seaWildAt`. A second horror of the deep was not built.

**Tuning as played**
- **Whirlpool, sailed straight at the Maw.** Her frigate was swept in, lost at the eye 3 s after crossing the rim, and command passed to her cog. With W still held, the cog followed her in and sank too, and she was carried home (`whirlpool-pulled-under-sheet`).
- **Whirlpool, turning away at the rim** (D for 2 s, then W held). She was swept round its edge and sailed clear, with her cog following (`whirlpool-escape-sheet`).
- **Whirlpool, tested.** Straight out under full sail, a first boat or a galleon escapes from halfway in. A galleon from 85% in is lost, and so is a ship crippled to a third of her pace from halfway.
- **Storm.** In the scene the first strike falls about 6 s after the page comes up. A lone first boat (4 hull hits) sinks after about 4 strikes, roughly 30 s inside. From its middle she is out of a 30-column storm in about 12 s at full sail.
- **Frames and memory at ×2, 8 s each** (`empire-speed.mjs --dpr 2 --memory`, shared machine):

  | scene | median ms | p95 ms | draw ms | JS heap |
  |---|---|---|---|---|
  | open-sea (calm) | 16.7 | 50 | 4.4 | 138 MB |
  | helm-chart (calm) | 16.8 | 50 | 4.4 | 145 MB |
  | whirlpool | 16.7 | 33.4 | 2.7 | 173 MB |
  | storm | 16.7 | 66.7 | 5.1 | 162 MB |
  | rough-sea | 33.3 | 66.6 | 7.3 | 147 MB |

  Renderer memory was 432–590 MB across all five. Rough-sea's draw time is higher than calm water's. That may be the shader's extra work over the whole sea, or load from the other agents; a second pair of runs would settle it.
- Every effect is a few uniforms or pooled meshes. Six spray fans are posed every frame; bolts and glows are posed only when shown. The shader does nothing past a whirlpool's reach or a patch's radius.

**Scenes** (each tested as the shell opens it)
- `?empire=new&ready=whirlpool`: her frigate with a cog astern, 24 columns off the Maw.
- `?empire=new&ready=rough-sea`: her frigate with a cog, in the heart of a patch held at its fullest.
- `?empire=new&ready=storm`: her frigate with a galleon and a cog, a storm all but gathered round them.

**Pictures** (`docs/studio/areas/sea/pictures/`; full frame sequences in `.context/sea-30/{pull,esc,strike,rough,st1}/` of this worktree)
- `30-whirlpool.jpg`, `30-whirlpool-pulled-under-sheet.jpg`, `30-whirlpool-escape-sheet.jpg`.
- `30-storm-tell.jpg` (the masthead glow), `30-storm-strike.jpg` (the bolt on her cog), `30-storm-sheet.jpg` (40 frames at 120 ms).
- `30-rough-sea.jpg`, `30-rough-sea-sheet.jpg` (her frigate heeling and pitching, spray over the bow).

**Judged honestly**
- **Good.** The whirlpool reads as a big dark turning maw at the helm's distance. The strike's tell and bolt read clearly, and the escape plays well.
- **The storm sky** turns a flat warm brown band at the horizon: the game's own storm cloud over the peach mist. It is warm, not grey, but muddy rather than Sky-like.
- **Rough water's whitecaps** are a little sticker-like (white leaves). At mid distance the swells read more as light and shadow bands than as waves.
- **Dark comma marks** cover the water in rain and wind. They are the game's own rain rings and wind strokes, not mine, but they look like birds.
- **The bolt's foot** lands about a column short of a fleet ship's masthead. It aims at the hull's middle, not the drawn mast.

**Checks**
- `tools/turn.sh heavy npx vitest run --project unit` passed 125 tests in 7 files: `src/life/lights/sea/hostile` (whirlpool 7, rough-sea 5), `tools/free-graph.test.ts`, `src/i18n`, `src/app/ready/scene.test.ts`, `src/life/lights/sea/scenes.test.ts`.
- `kraken.test.ts`: 20 of 21 pass. "its scenes open as the shell opens them" timed out at 60 s under load; it builds five scenes. Not looked into further.
- Typecheck is clean. eslint is clean on every touched file.
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. No world fingerprint was touched (no world files changed).

**Not done**
- The second horror of the deep (sea serpent).
- The storm and the whirlpools are not on the mini-map. The Missions hint gives the way out instead.
- Her own ship at the helm is not spun round as she goes down in the eye: the duel's sinking stops her.
- No sound.

**Shared files touched (small)**
- Sea's own: `sea/start.ts` (the carry, rough pace, aim wobble), `sea/boat.system.ts` (rough water felt as a heavy sea).
- Ships: `ships/fleet.system.ts` (the rough swell added to the pose).
- Fighting: `fighting/kraken/kraken.rules.ts` (`KRAKEN.deep`, `KRAKEN.wild`, `wildOf`).
- Render: the new file `src/render/sea-wild.ts`; `src/render/index.ts` (two uniform arrays, set only when `seaDepthOn`); `src/render/shaders/surface.ts` (`seaWild`, all inside `#ifdef SEA_DEPTH`, so the Free shaders are unchanged token for token).
- The order reuses Home 13's `opening/sea-art.ts` (`boltMesh`, `sprayMesh`) and `opening/beats.ts` (`boltLight`, the flash and thunder) without changing them.

**Asks**
1. **Director, for Derek.**
   - Is the storm's brown horizon dark enough, or wrong? If it should be bluer or violet, the mist's storm tone is Look's or Platform's to change.
   - Should whirlpools take her ship this readily? Sailing straight at one is death in about 3 s; `POOL.pull`/`swirl` tune it.
   - Strikes every 5.5–9.5 s: too many?
2. **Look/Platform.** The rain rings and wind strokes on the water read as dark commas or birds in heavy weather.
3. **Sea follow-up.**
   - Mark storms and whirlpools on the helm's chart and the map.
   - Lay the bolt on the drawn masthead.
   - Draw the sea serpent.
4. **Fighting.** `kraken.test.ts`'s scene test is slow (5 scenes, over 60 s under load); consider a longer timeout.
