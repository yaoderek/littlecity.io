# Look 05 Music, sounds and combat music      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5405.

## Derek, 2026-12-22
"There's no music for the game. Add default music + sounds + combat music."

## What there is
`src/app/music.ts` plays three slow piano pieces in the Free game (`public/music`, made by `tools/music.mjs`): first find why
nothing is heard in the Empire and mend it. `src/life/sound/` (context, synth, volume) makes the Free game's sounds. Derek's
taste: simple solo piano that sounds good, real pieces, the game's own piano renderer. No instrument loops, nothing cheesy.

## Build
1. **Music by place**, all rendered with the game's piano, from public-domain scores or simple pieces of your own. Note each
   source. Home: the calm three. Sailing: two pieces with a rolling left hand, like water. Deep or hostile sea: one sparse,
   low and uneasy. Night: the softest.
2. **Combat:** two pieces with drive (a fast left-hand figure, minor, under control) and one for bosses. Starts within a
   second of a real threat, on a beat; two layers, the second in when hurt or the foe is nearly beaten; ends in a short
   closing phrase on a win, fades on an escape. It must not flicker on and off at the edge of a fight. Low drum strokes are
   allowed under combat, soft and real.
3. **Moments:** a light lit, a wonder first seen, a ship launched, a ship lost: a few notes each, in the key that is playing.
4. **Sounds, all soft and natural:** sea and wind by speed and weather, the bow wave, sails, rope and timber creak; cannon
   near and far, splash, hit on wood and stone, reload ready; kraken and serpent (surfacing, a low call, a strike's
   warning); whales, dolphins, gulls; rain, thunder after lightning; harbour, hammering, bells; placing, buying, coins,
   mission done. Placed left/right and by distance, varied a little each time, at most about 16 at once.
5. **Mix:** music dips under big sounds; nothing clips; quiet by default; the menu's Music and Sound settings rule all;
   silent when the tab is hidden. Files small (128 kbps or less, fetched when needed); the start is no slower; under 0.3 ms a
   frame. The Free game sounds exactly as before.

You cannot hear: check with spectrograms, loudness (all pieces within 2 LUFS), clipping, onsets and seams, and read the
scores for wrong notes. Give Derek `?empire=new&ready=sound-room`: a plain page of buttons playing every piece and sound, so he
can throw out what he does not like in five minutes. Tests: which music plays when, and no flicker in a fight.

## Result

**Why nothing was heard, and the fix (`084eb7fe`).** A browser lets a page sound only from a tap or a key. At a helm
`src/empire/jobs/frame.ts` stops every key at the window, and the opening film stops every tap and key, so the music never
learned of one. `src/life/sound/gesture.ts` now listens before either of them. Checked under the browser's real autoplay
rule: the first tap on the film, or the first key at a helm, starts the music. Escape alone does not count (a browser rule).

**Music by place** (the game's own piano; `public/music/empire`; sources in `tools/music/empire/pieces.mjs`)

| where | piece | score |
| --- | --- | --- |
| home, by day | the Free game's calm three | as before |
| sailing | Mendelssohn, Gondola Song op. 30 no. 6; Debussy, Arabesque no. 1 (first part) | Mutopia |
| deep or hostile sea | "Under the Keel" | my own |
| night | Schumann, Träumerei | Mutopia |
| a fight | Bach, Prelude in C minor BWV 847; Beethoven, Sonata op. 2 no. 1, finale | Mutopia |
| a great foe (kraken, serpent) | Schubert, Erlkönig | Mutopia |

- A fight begins on a beat, takes its second layer when she is hurt or the foe is nearly beaten, ends in its own close on a
  win, and fades on an escape. Soft low drum strokes lie under it (BigSoundBank, CC0).
- "Deep or hostile" is a rough sea, a storm, a whirlpool's pull, or the deep more than 30 columns from any light.
- Six moments in the key that is playing: light, wonder, launch, lost, won, mission.

**Sounds.** Thirty and six loops, placed left/right and by distance, varied a little, 16 at once at most. Sources in
`tools/empire-sound.mjs`: BigSoundBank (CC0), NOAA's humpback (public domain), the rest made here. They replace the
synth cannon, bells and chime the Empire had, and the Free game's synth sea bed is silent under the Empire.

**Scene:** `?empire=new&ready=sound-room`, a page of buttons playing every piece, layer, close, moment and sound.

**Pictures** (1440 × 900, 1x, opened), in `.context/look-05/`: `sound-room.png`, `sound-room-de.png`.

**Hooks for other sessions:** `src/life/lights/sound/hooks.ts` (`soundAt`, `momentOf`, `bossAt`), explained in
`src/life/lights/sound/README.md`, tested. The serpent has five sounds waiting (`serpent-up`, `-call`, `-warn`, `-strike`,
`-dive`) and the boss's music. A relit lighthouse plays its moment and horn with no call at all.

**Numbers**

| what | measured | asked |
| --- | --- | --- |
| loudness, calm pieces | −18.0 LUFS | within 2 of each other |
| loudness, fights | −19 (one layer), −16.4 to −16.9 (both), about −17.5 (closes) | within 2 of the calm |
| peaks | music ≤ −1.2 dBFS, sounds ≤ −3.1 dBFS; the whole mix 0.33 of full scale at most, in a storm | no clipping |
| threat to first beat | 0.14–0.24 s; 0.65–0.84 s with the files not yet fetched | under 1 s |
| the edge of a fight, in and out five times | one start, one fade | no flicker |
| cost | 0.014–0.055 ms a frame, 0.139 at worst (kraken) | under 0.3 ms |
| files | 11 MB in all, none fetched before the first tap | fetched when needed |

One run with three pages loading cold at once took 6.8 s to bring a fight's music in. A slow connection could do the same
the first time.

**Tests:** `which` (what plays when, no flicker), `facts`, `sound` (desk, beats, moments, hooks), `sound-room` (opens as the
shell does), `gesture`. With `music.test.ts` and `free-graph.test.ts`: 10 files, 53 passed. Neighbours touched (ships,
conquest, towns, sea life, raid, logbook): 105 passed, 4 skipped, run before the last small changes, which are all inside
the sound folder and the music tools. tsc and eslint clean. Free digest `78d81893…`, unchanged.
`npm run perf:edit` is over budget here, and so is the untouched base: beside each other on the same busy machine, 366 ms
for this branch and 393 ms for `5633da47`. So the sound adds nothing that shows, but the budget itself is not proven today.

**Not done, not known**
- Nobody has listened. All of it was checked by scores, spectrograms and numbers: the sound room is for Derek's ears.
- Safari, Firefox and phones are not tried.
- A raid's music is proven by a unit test only: in the raid scenes no raid lasted long enough to hear it (below).

**Asks**
- **Fighting:** in `ready=raid` the first raid begins and is over (`repelled: true`) in the same tick, and `raid-red` showed none
  in 26 s. `ready=raid` does the same on `5633da47`. It is called from `raid.system.ts`; I did not find why.
- **Fighting:** in `ready=duel` and `duel-two` the sloop ended about 93 columns off and never fought in 25 s. Not looked into.
- **Director, at the merge:** shared files changed: `src/app/main.ts`, `src/app/music.ts`, `src/life/sound/`,
  `ships/launch-plate.ts`, `fighting/conquest/conquest.show.ts`, `towns/start.ts`, `sea/start.ts`,
  `sea/life/sealife.show.ts`, `src/ui/lights/` (`finds`, `index`, `logbook`). `raid/cannon-sound.system.ts` is deleted.
