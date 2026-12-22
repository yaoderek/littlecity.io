# The Empire's sound (Look 05)

Music by place, music of a fight, moments, and about thirty sounds. The Free game loads none of it.
Hear all of it on one page: `?empire=new&ready=sound-room`.

| file | what |
| --- | --- |
| `which.ts` | rules, no sound: which place's music, and when a fight's begins, thickens and ends |
| `facts.ts` | what the game says of itself (duel, kraken, guns, storm), read off the rules |
| `score.ts` | plays the music: calm pieces stream, fights loop from memory, on the beat |
| `desk.ts` | the mix: volumes, the dip under a big sound, 16 voices at most, near and far, left and right |
| `moments.ts` | a few notes each, in the key that is playing |
| `sound.show.ts` | hears what happens and plays it |
| `hooks.ts` | what other content may ask for (below) |
| `bank.ts`, `beats.ts` | made by `tools/empire-sound.mjs` and `tools/empire-beats.mjs`: do not edit |

## Asking for a sound

From a `*.show.ts` (a drawing), never from rules. With sound off, in Free build or in a test, every call does nothing.

```ts
import { bossAt, momentOf, soundAt } from '@/life/lights/sound/hooks';

soundAt(stage, 'serpent-call', { x, z });                 // from a place on the map (columns)
soundAt(stage, 'splash-big', { x, z }, { rate: 0.7 });    // lower; also `gain` (times as loud), `wait` (seconds)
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

A sound: a recipe in `tools/empire-sound.mjs` with its source (public domain, CC0, or made here), then run it; it writes
the file and `bank.ts`; give it a name in `sound-room.lines.ts` (nine languages). A piece: `tools/music/empire/pieces.mjs`
with its source, `tools/empire-music.mjs <id>`, `tools/empire-beats.mjs`, a line in `pieces.ts`, and
`tools/empire-music-check.mjs` (seams, rubs, silences).
