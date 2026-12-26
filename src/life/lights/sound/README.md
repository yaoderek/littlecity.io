# The Empire's sound (Look 05)

Music by place, music of a fight, moments, and about ninety sounds. The Free game loads none of it.
Hear all of it on one page: `?empire=new&ready=sound-room`.

| file | what |
| --- | --- |
| `which.ts` | rules, no sound: which place's music, and when a fight's begins, thickens and ends |
| `facts.ts` | what the game says of itself (duel, kraken, guns, storm), read off the rules |
| `score.ts` | plays the music: calm pieces stream, fights loop from memory, on the beat |
| `desk.ts` | the mix: volumes, the dip under a big sound, 22 voices at most, near and far, left and right |
| `moments.ts` | a few notes each, in the key that is playing |
| `sound.show.ts` | hears what happens and plays it |
| `around.ts` | the town, the trees and the shore round the listener: their loops, and an animal, a cart, a hammer now and then |
| `told.ts` | the Empire's events and what the fleets and forts tell of, each with its sound |
| `doing.ts` | every button and card of the page, every act at her helm |
| `hooks.ts` | what other content may ask for (below) |
| `bank.ts`, `beats.ts` | made by `tools/empire-sound.mjs`, `tools/music/sounds.py` and `tools/empire-beats.mjs`: do not edit |

## The orchestra, and the opening film's score (Look 06)

`tools/music/orchestra.py` plays notes with sampled instruments (Versilian Studios' VSCO 2 Community Edition and VCSL, CC0 1.0), a choir made of
its own harmonics (no recording), and a hall made there. `--fetch` gets the recordings into `.context/orchestra.noindex` (1 GB, never committed).
`tools/music/opening.py` is the opening's score, every cue hung on the film's own names (`AT`, `FILM`, `TITLE`), with `storm.py` the storm it sits in.

- Hear it: `?empire=new&ready=opening-film`, or alone, whole or in its two halves, at the top of the sound room.
- The film is cut again: `python3 tools/music/opening.py check` says what moved; then `score`, `mix`, `ship`.
- `../films/sound.ts` plays it beside the film's clock: quiet where the clock waits, taken up again at the right place where it leaps.

**The Empire's tune**: C D G—, F E♭ C—, D B♭—. In the night it stops there, unfinished; on the beach, in the major, it goes on: D B—C.

## The calm scores (Look 06)

`tools/music/calm.py`: the Empire's tune at rest. `check`, `score <piece>`, `ship` (which also writes the beats: then `node tools/empire-beats.mjs`).

| where | what | the quiet after it |
| --- | --- | --- |
| home, by day | `home-1`, `home-2`, and the Free game's three for the piano, in turn | 24 s |
| home, by night | `home-night` | 30 s |
| at the helm, by day | `sail-1`, `sail-2` | 18 s |
| at the helm, by night | `stars` | 24 s |
| the deep, a storm | `deep` | 24 s |

## Combat's scores (Look 06)

`tools/music/battle.py` holds them, note by note, all from the Empire's tune: `check` reads the notes for half steps that rub, `score` plays them,
`mix` closes each loop on itself (what rings past its last bar is laid over its first) and brings it to its level, `reel` joins three fights as the game does, `ship` writes the files.

| file | when |
| --- | --- |
| `tension` | a gun is laid on her and nobody has fired; four seconds after it is off her, it goes |
| `fight-1`, `fight-2` `-a` | the first shot, a blade, raiders ashore: the two take turns. It comes in on the next beat |
| `boss-a` | a great foe: the tune upside down |
| `…-b` | laid over `-a`, on a bar: she is half gone, the foe nearly beaten, or three are after her. It stays. In the boss's it is her own tune, the right way up |
| `…-won`, `…-lost` | on the next beat: the tune in the major, finished; or a blow, and the lone string of the film's night |

They are decoded at 32 kHz (about 22 MB for a fight's two layers, where the piano fights took about 40) and let go 40 s after.

## The big sounds (Look 06)

`tools/music/sounds.py` builds them in layers (the crack, the body, the weight under it, the sky's answer, what falls after) from CC0 recordings, two to five
takes each: the missile, its hit, guns, hits, towers falling, raiders, the kraken, the serpent. `--check <group>` only measures and draws the
spectrogram; `<group>` makes the file and its rows. `tools/music/reel.py` lays them out as four short scenes to listen to.

- **At most 19.5 MB of them is held at once** (`BUDGET` in `desk.ts`): past it, whatever has gone longest unused is let go. Raiders ashore and what breaks up are files of their own.
- They are decoded at 24 kHz, and the seldom heard ones let go after 45 s. A group is fetched when it may be wanted: `soonAt(stage, 'missile')`.
- At a helm she is heard from aboard, not from where the view stands (`aboard`): her own guns are near, a foe's are as far as it is.
- The Free game's made-up blasts, horn and bell are silent in the Empire (`quietBlasts`, `quietRaid`); in Free they are as they were.
- What a scene sounds like in the game: `tools/turn.sh gpu node tools/film/hear.mjs <scene> --keys "8:click"` records it and lists what was asked for and not heard.

## Life (Look 06)

- **Round the listener** (`around.ts`): 84 columns about the ear are looked at twice a second (never the map). Houses murmur, trees have birds by day and rustle with the wind,
  open ground has crickets on warm nights, sand has surf and rock has breakers, the first fire crackles. The wind rises as she looks from higher. A rooster at dawn, three strokes of
  the bell at dusk, hens and sheep where they are drawn, an owl, a frog, a dog, a cart; hammers and a saw for nine seconds where she has just built.
- **A new card or button** needs nothing: `doing.ts` hears the page (a tap, paper opening, a shut, a dull "no" where it shakes with `lc-shake` or is `aria-disabled`). A new kind of sheet
  that is not `.lc-lights-card` or `.lc-pop` goes in `SHEETS`.
- **A new act at the helm** has a tap, or its own row in `ACTS`. **A new event** has its row in `told.ts`.
- The groups in `WAITS` (`sound.show.ts`) are waited for up to 1.6 s when asked for before their file is here; every other sound is dropped rather than late.

## Asking for a sound

From a `*.show.ts` (a drawing), never from rules. With sound off, in Free build or in a test, every call does nothing.

```ts
import { bossAt, loopAt, momentOf, soonAt, soundAt } from '@/life/lights/sound/hooks';

soundAt(stage, 'serpent-call', { x, z });                 // from a place on the map (columns)
soundAt(stage, 'splash-big', { x, z }, { rate: 0.7 });    // lower; also `gain` (times as loud), `wait` (seconds)
loopAt(stage, 'rocket', 0.8, 0.2, { rate: 1.1 });           // what goes on: how loud now (0: it stops)
momentOf(stage, 'light');                                 // light, wonder, launch, lost, won, mission
```

**A great foe** (the serpent) has the boss's music while it is claimed. Say it when it rises and as it is hurt
(`nearly`: 0 whole to 1 beaten; from 0.6 the second layer is in), and `null` when it is gone:

```ts
bossAt(stage, 'serpent', { nearly: taken / hits });
bossAt(stage, 'serpent', null, true);    // beaten: the music ends in its close
bossAt(stage, 'serpent', null);          // it, or she, got away: it fades
```

A foe claimed by `ctx.claimFoes('serpent', …)` has the boss's music by its owner's name as soon as its ring is on her
(`facts.ts` `GREAT_FOES`): then `bossAt` is needed only for what the duel does not know.

- **The serpent's sounds**: `serpent-up` (it surfaces), `serpent-call` (low, far heard), `serpent-warn` (just before a
  strike: 1.3 s long), `serpent-strike`, `serpent-dive`.
- **A new lighthouse**: relighting it plays the `light` moment and then its `horn` by itself, once (`relit.ts`, the Empire's `relit` event; lit while the win's own notes still sound, it waits its turn).
  A sound of its own as it gives its gift: `soundAt` with any name of `bank.ts`.

## Adding a sound or a piece

A sound: a recipe in `tools/empire-sound.mjs` (a big one: `tools/music/sounds.py`) with its source (public domain, CC0, or made here), then run it; it writes
the file and `bank.ts`; give it a name in `sound-room.lines.ts` (nine languages). A piece: a function in
`tools/music/calm.py` or `battle.py`, its `check`, `score` and `ship`, `node tools/empire-beats.mjs` for a calm one, and a line in `pieces.ts`.
