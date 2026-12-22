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
